#!/usr/bin/env python3
"""Check pinned workbook metadata and optionally reproduce it against the sponsor's original file."""
import collections
import hashlib
import itertools
import json
import pathlib
import re
import sys
import importlib.util

root = pathlib.Path(__file__).resolve().parents[1]
folder = root / "curriculum" / "cefr-2020"
manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
groups = (folder / "groups.tsv").read_bytes()
placeholders = (folder / "placeholders.tsv").read_bytes()
taxonomy = (folder / "taxonomy.tsv").read_text(encoding="utf-8")
def require(ok, msg):
    if not ok:
        raise ValueError(msg)
require(hashlib.sha256(groups).hexdigest() == manifest["groupsSha256"], "Group metadata differs from original extraction")
require(hashlib.sha256(placeholders).hexdigest() == manifest["placeholdersSha256"], "Placeholder metadata differs from original extraction")
bands = ["Pre-A1","A1","A2","A2+","B1","B1+","B2","B2+","C1","C2"]
dispositions = {int(n): status for n,status in (line.split("|") for line in placeholders.decode().splitlines())}
require(len(dispositions) == 120 and len(placeholders.decode().splitlines()) == 120, "Placeholder duplicates or omissions")
require(collections.Counter(dispositions.values()) == {"none":89,"C1":17,"B2":10,"B2+":4}, "Wrong disposition counts")
tax = {}
for line in taxonomy.splitlines():
    span, scheme, mode, activity = line.split("|")
    lo, hi = map(int,span.split("-"))
    for n in range(lo,hi+1):
        require(n not in tax,"Duplicate taxonomy record")
        tax[n]=(scheme,mode,activity)
rows = []
scale_count = 0
for line in groups.decode().splitlines():
    n,scale,codes=line.split("|")
    start=int(n); scale_count+=1
    require(start==len(rows)+1 and scale and codes and re.fullmatch(r"[0-9]+",codes),"Invalid scale group")
    for offset,c in enumerate(codes):
        num=start+offset
        require(num in tax,"Missing taxonomy")
        scheme,mode,activity=tax[num]
        d=dispositions.get(num)
        rows.append({"id":"cv2020-xlsx-"+str(num),"number":num,"worksheet":"English","worksheetRow":num+1,
                     "scheme":scheme,"mode":mode,"activity":activity,"scale":scale,"band":bands[int(c)],
                     "level":bands[int(c)].rstrip("+"),"disposition":"descriptor" if d is None else "no-descriptor" if d=="none" else "cross-reference",
                     **({"referencedBand":d} if d not in (None,"none") else {})})
require(len(rows)==1832 and set(tax)==set(range(1,1833)) and scale_count==99,"Wrong inventory dimensions")
require(collections.Counter(r["band"] for r in rows)==manifest["bandCounts"],"Wrong band totals")
actual=[r for r in rows if r["disposition"]=="descriptor"]
require(len(actual)==1712 and collections.Counter(r["band"] for r in actual)==manifest["descriptorBandCounts"],"Wrong descriptor totals")
require(sum(r["scheme"]=="Signing competences" for r in actual)==488,"Wrong signing total")
for r in rows:
    if r["disposition"]=="cross-reference":
        require(any(s["scheme"]==r["scheme"] and s["mode"]==r["mode"] and s["activity"]==r["activity"] and s["scale"]==r["scale"] and s["band"]==r["referencedBand"] for s in actual),"Dangling cross-reference: "+r["id"])
if len(sys.argv)>1:
    path=pathlib.Path(sys.argv[1])
    require(hashlib.sha256(path.read_bytes()).hexdigest()==manifest["sourceSha256"],"Original workbook hash mismatch")
    spec=importlib.util.spec_from_file_location("reconcile",root/"scripts"/"reconcile-cefr-workbook.py")
    mod=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    result=mod.reconcile(path)
    require(result["numberedRows"]==1832,"Workbook count mismatch")
    for a,b in zip(result["rows"],rows):
        require(all(a[k]==b[k] for k in ("number","scheme","mode","activity","scale","band")),"Workbook metadata mismatch at "+b["id"])
        require(a["status"]==({"descriptor":"descriptor-row-candidate","no-descriptor":"no-descriptor","cross-reference":"no-descriptor-reference"}[b["disposition"]]),"Workbook disposition mismatch at "+b["id"])
        if b["disposition"]=="cross-reference":
            require(b["referencedBand"] in a["referencedBands"],"Workbook cross-reference mismatch")
print(json.dumps({"source_sha256":manifest["sourceSha256"],"numbered_rows":len(rows),"descriptor_rows":len(actual),"scale_groups":scale_count,"source_rechecked":len(sys.argv)>1,"rights_and_review_pending":True,"appendix8_inventory":"separate-metadata-register","appendix8_visual_source_reconciliation":"complete-ai-assisted","appendix8_qualified_semantic_review_pending":True}))
