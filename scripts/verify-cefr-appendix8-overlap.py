#!/usr/bin/env python3
"""Reproduce Appendix 8 overlap screening and validate candidate crosswalk without publishing text."""
import collections
import hashlib
import json
import pathlib
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

folder = pathlib.Path(__file__).resolve().parents[1] / "curriculum" / "cefr-2020"
e = json.loads((folder / "appendix8-overlap-evidence.json").read_text(encoding="utf-8"))
m = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
a8 = json.loads((folder / "appendix8-manifest.json").read_text(encoding="utf-8"))
def require(ok, msg):
    if not ok:
        raise ValueError(msg)
def sha(data):
    return hashlib.sha256(data).hexdigest()
require(e["sourceWorkbookSha256"] == m["sourceSha256"], "Workbook provenance mismatch")
raw = (folder / "appendix8-fingerprints.txt").read_bytes()
require(sha(raw) == e["fingerprintsSha256"], "Source fingerprints differ from local comparison")
fingerprints = {}
for line in raw.decode().splitlines():
    p, values = line.split(":")
    require(p not in fingerprints, "Repeated source page")
    fingerprints[p] = values.split()
require(all(re.fullmatch(r"[0-9a-f]{32}", v) for values in fingerprints.values() for v in values), "Bad fingerprint")
bands = ["Pre-A1","A1","A2","A2+","B1","B1+","B2","B2+","C1","C2"]
core = {}
placeholder_ids = {int(line.split("|")[0]) for line in (folder / "placeholders.tsv").read_text().splitlines()}
groups = (folder / "groups.tsv").read_bytes()
require(sha(groups) == m["groupsSha256"], "Core group provenance mismatch")
for line in groups.decode().splitlines():
    start, _, codes = line.split("|")
    for offset, code in enumerate(codes):
        number = int(start) + offset
        if number not in placeholder_ids:
            require(number not in core, "Duplicate core occurrence")
            core[number] = bands[int(code)]
require(len(core) == 1712, "Core occurrence count mismatch")
mapping = {}
for line in (folder / "appendix8-crosswalk.tsv").read_text().splitlines():
    heading, relation, spans = line.split("|")
    require(heading not in mapping and relation in ("same-heading","related"), "Invalid heading link")
    ids = set()
    for span in spans.split(","):
        lo, hi = map(int, span.split("-"))
        require(1 <= lo <= hi <= 1832, "Invalid core candidate range")
        ids.update(range(lo, hi + 1))
    mapping[heading] = (relation, ids)
occurrences = []
for line in (folder / "appendix8-groups.tsv").read_text().splitlines():
    page, heading, category, counts = line.split("|")
    for cell in counts.split(","):
        band, count = cell.split(":")
        for ordinal in range(1, int(count) + 1):
            occurrences.append((page, heading, band, ordinal))
require(set(mapping) == {h for _,h,_,_ in occurrences}, "Unmapped or extra heading")
require(len(mapping) == e["headingLinks"] == 31 and len(occurrences) == 179, "Incomplete crosswalk")
per_page = collections.Counter(p for p,_,_,_ in occurrences)
require(dict(per_page) == {p:len(v) for p,v in fingerprints.items()} == a8["byPage"], "Source fingerprint counts disagree")
same_heading = 0
candidate_occurrences = 0
candidate_ids = set()
missing = []
for p,h,b,i in occurrences:
    rel, ids = mapping[h]
    same_heading += rel == "same-heading"
    candidates = {n for n in ids if core.get(n) == b}
    if candidates:
        candidate_occurrences += 1
        candidate_ids.update(candidates)
    else:
        missing.append([p,h,b,i])
require(same_heading == e["sameHeadingOccurrences"] == 148 and len(occurrences)-same_heading == e["relatedHeadingOccurrences"] == 31, "Heading category mismatch")
require(candidate_occurrences == e["occurrencesWithSameBandCandidates"] == 174 and len(candidate_ids) == e["uniqueSameBandCoreCandidates"] == 472 and missing == e["noSameBandCandidates"], "Band crosswalk mismatch")
require(e["comparisonPairs"] == len(occurrences)*len(core) and e["exactNormalizedFingerprintMatches"] == 0, "Recorded comparison evidence mismatch")
require(sum(e["closestSimhashHammingHistogram"].values()) == len(occurrences), "Missing lexical screening result")
require(sum(e["visualVerifiedPages"].values()) == 179 and set(e["visualVerifiedPages"]).isdisjoint(map(str,e["visualOutstandingPages"])), "Visual review status mismatch")
require(set(map(int,e["visualVerifiedPages"])) | set(e["visualOutstandingPages"]) == set(range(259,269)), "Incomplete visual page register")
require(e["mandatoryCoreContribution"] == 0 and e["semanticEquivalenceStatus"] == "qualified-review-pending" and e["qualifiedReviewStatus"] == "not-evidenced" and e["reproductionPermissionStatus"] == "external-decision-pending", "Supplementary evidence must not approve or expand mandatory coverage")

# Check the exact reviewer queue against the candidate metadata, not a claimed approval.
import csv
with (folder / "appendix8-semantic-review.tsv").open(encoding="utf-8",newline="") as stream:
    review = list(csv.DictReader(stream,delimiter="\t"))
require(len(review)==len(occurrences)==179, "Incomplete semantic review queue")
for row,(p,h,b,i) in zip(review,occurrences):
    rel,ids = mapping[h]
    same = ",".join(str(n) for n in sorted(ids) if core.get(n)==b)
    other = ",".join(str(n) for n in sorted(ids) if n in core and core[n]!=b)
    expected = {"occurrence_id":f"cv2020-a8-p{p}-{h}-{b.replace(' ','-')}-{i}","page":p,"heading":h,"band":b,"candidate_relation":rel,"same_band_core_ids":same,"other_band_core_ids":other,"decision":"pending","reviewer_evidence":""}
    require(row==expected, "Review queue differs from pending source-bound candidate set")
require(e["qualifiedReviewRegister"]["decisionsApproved"]==0, "No qualified review approval supplied")
require(e["visualVerifiedPages"] == {**a8["byPage"], "268":0} and e["visualOutstandingPages"] == [], "Visual counts differ from source register")

require(e["visualSource"]["sha256"] == a8["visualVerification"]["sourceSha256"] == m["appendix8"]["visualVerification"]["sourceSha256"], "Visual source provenance mismatch")
require(re.fullmatch(r"[0-9a-f]{64}", e["visualSource"]["sha256"]), "Invalid PDF hash")
require(a8["visualVerification"]["pagesVerified"] == 10 and a8["visualVerification"]["descriptorOccurrencesVerified"] == 179, "Visual totals mismatch")
require(e["visualSource"]["blankPage"] == 268 and e["visualSource"]["blankPagePixelRange"] == [255,255] and e["visualSource"]["followingAppendixStarts"] == 269, "Blank page evidence missing")
require(set(e["visualSource"]["renderSha256"]) == {"264","265","266","267","268"} and all(re.fullmatch(r"[0-9a-f]{64}", h) for h in e["visualSource"]["renderSha256"].values()), "Missing render provenance")

# AI-assisted provisional decisions are separate from the independent reviewer queue.
audit = e["aiSemanticAudit"]
with (folder / audit["register"]).open(encoding="utf-8", newline="") as stream:
    provisional = list(csv.DictReader(stream, delimiter="\t"))
require(len(provisional)==len(review)==179, "Provisional audit incomplete")
decision_counts = collections.Counter()
for p, pending in zip(provisional, review):
    require(all(p[k]==pending[k] for k in ("occurrence_id","page","heading","band")), "Occurrence audit order or locator mismatch")
    require(p["provisional_classification"] in ("equivalent-candidate","partial","distinct-candidate","uncertain"), "Invalid provisional classification")
    candidate_ids = list(map(int,p["compared_core_ids"].split(",")))
    require(candidate_ids and len(set(candidate_ids))==len(candidate_ids) and all(n in core for n in candidate_ids), "Invalid compared core descriptor")
    require(p["compared_core_bands"]==",".join(core[n] for n in candidate_ids), "Candidate band mismatch")
    require(len(p["analytical_rationale"])>=40 and p["curriculum_disposition"].startswith("retain-separately;") and p["independent_review"]=="pending", "Missing rationale or improper release decision")
    decision_counts[p["provisional_classification"]]+=1
require(dict(decision_counts)==audit["classificationCounts"]==a8["aiSemanticAudit"]["classificationCounts"]==m["appendix8"]["aiSemanticAudit"]["classificationCounts"], "Audit totals mismatch")
require(audit["reviewedOccurrences"]==179 and audit["coreDescriptorOccurrences"]==1712 and audit["comparisonPairsScreened"]==179*1712, "Screening scope mismatch")
require(audit["sourcePdfSha256"]==e["visualSource"]["sha256"] and audit["sourceWorkbookSha256"]==m["sourceSha256"], "Audit source hash mismatch")
require(audit["qualifiedApprovalCount"]==0 and audit["mandatoryCoreContribution"]==0 and audit["qualifiedApprovalStatus"]=="pending" and audit["copyrightPermissionStatus"]=="external-decision-pending" and audit["sponsorApprovalStatus"]==a8["aiSemanticAudit"]["sponsorApprovalStatus"]==m["appendix8"]["aiSemanticAudit"]["sponsorApprovalStatus"]=="approved-restricted-development", "Unapproved release or review decision")
approval = audit["sponsorApproval"]
require(approval["status"]==audit["sponsorApprovalStatus"] and approval["reviewedCommit"]=="848278b7c3259b60dc559c4490c6311ee2034c38" and approval["date"]=="2026-12-09" and approval["decision"]=="I APPROVE", "Sponsor approval provenance mismatch")
require(approval["independentQualifiedApproval"] is False and approval["copyrightPermissionGranted"] is False and approval["mandatoryCoreContribution"]==0, "Sponsor approval must not waive release gates")
print(json.dumps({"ai_provisional_reviewed":len(provisional),"classification_counts":dict(decision_counts),"qualified_approved":0,"visual_pages_verified":10}))

# Optional source-bound reproduction; CI deliberately does not acquire or distribute the protected workbook.
stop = set("a an the of in to can for and or with is are as at by on from be that they their them it its this these those which who when where how what have has had may must if so not without using use able about into than also such e g".split())
def norm(s):
    return re.sub("[\u0300-\u036f]", "", unicodedata.normalize("NFKD",s)).lower()
def fnv(s):
    h = 14695981039346656037
    for c in s:
        h = ((h ^ ord(c))*1099511628211) & ((1<<64)-1)
    return h
def sim(s):
    bits = [0]*64
    for w in set(re.findall("[a-z0-9]+",norm(s))) - stop:
        if len(w) <= 2:
            continue
        h = fnv(w)
        for i in range(64):
            bits[i] += 1 if h>>i & 1 else -1
    return sum(1<<i for i in range(64) if bits[i]>0)
def workbook_rows(path):
    require(sha(path.read_bytes()) == m["sourceSha256"], "Source workbook hash mismatch")
    ns = {"s":"http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(path) as z:
        w = ET.fromstring(z.read("xl/workbook.xml"))
        require(w.find("s:sheets/s:sheet",ns).attrib["name"] == "English", "Unexpected canonical worksheet")
        strings = ["".join(t.text or "" for t in si.findall(".//s:t",ns)) for si in ET.fromstring(z.read("xl/sharedStrings.xml"))]
        for row in ET.fromstring(z.read("xl/worksheets/sheet1.xml")).findall("s:sheetData/s:row",ns):
            values = {}
            for cell in row.findall("s:c",ns):
                col = cell.attrib["r"].rstrip("0123456789")
                value = cell.findtext("s:v",default="",namespaces=ns)
                values[col] = strings[int(value)] if cell.attrib.get("t") == "s" else value
            if values.get("A","").isdigit() and int(values["A"]) in core:
                yield int(values["A"]), values["F"].strip(), values["G"].strip()
if len(sys.argv) > 2:
    raise SystemExit("Usage: verify-cefr-appendix8-overlap.py [ORIGINAL_WORKBOOK]")
if len(sys.argv) == 2:
    source = list(workbook_rows(pathlib.Path(sys.argv[1])))
    require({n:b for n,b,_ in source} == core and len(source) == len(core), "Workbook metadata differs from pinned core")
    fingerprints_core = [(fnv(re.sub("[^a-z0-9]","",norm(t))),sim(t)) for _,_,t in source]
    literal, hist = 0, collections.Counter()
    for values in fingerprints.values():
        for v in values:
            exact, sig = int(v[:16],16),int(v[16:],16)
            literal += sum(h == exact for h,_ in fingerprints_core)
            hist[str(min((s^sig).bit_count() for _,s in fingerprints_core))] += 1
    require(literal == e["exactNormalizedFingerprintMatches"] and dict(hist) == e["closestSimhashHammingHistogram"], "Source-bound comparison differs")
print(json.dumps({"occurrences":len(occurrences),"candidate_headings":len(mapping),"same_band_candidates":candidate_occurrences,"recorded_comparisons":e["comparisonPairs"],"recorded_exact_matches":e["exactNormalizedFingerprintMatches"],"source_workbook_rechecked":len(sys.argv)==2,"semantic_review_pending":True,"visual_pages_verified":sorted(e["visualVerifiedPages"]),"mandatory_core_contribution":0}))
