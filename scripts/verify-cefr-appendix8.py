#!/usr/bin/env python3
"""Verify metadata-only Appendix 8 occurrence inventory. Never read or emit descriptor prose."""
import collections
import json
import pathlib
import re

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

folder = pathlib.Path(__file__).resolve().parents[1] / "curriculum" / "cefr-2020"
manifest = json.loads((folder / "appendix8-manifest.json").read_text(encoding="utf-8"))
lines = (folder / "appendix8-groups.tsv").read_text(encoding="utf-8").splitlines()
bands = ["Pre-A1","A1","A2","A2+","B1","B1+","B2","B2+","C1","C2","Above C2"]
rows, placeholders, seen, headings = [], [], set(), {}
last_page = 258
for line in lines:
    page_s, heading, category, counts = line.split("|")
    page = int(page_s)
    require(page in range(259,268) and page >= last_page, "Invalid source page order")
    last_page = page
    require(re.fullmatch(r"[a-z][a-z0-9-]+",heading) and category in ("scale","individual","signing"), "Invalid source heading metadata")
    require(headings.setdefault(heading,category)==category, "Inconsistent heading category")
    for cell in counts.split(","):
        band, count_s = cell.split(":")
        count = int(count_s)
        key = (page,heading,band)
        require(band in bands and key not in seen and count >= 0, "Invalid or duplicate band cell")
        seen.add(key)
        if count == 0:
            placeholders.append(key)
        for ordinal in range(1,count+1):
            identifier = f"cv2020-a8-p{page}-{heading}-{band.replace(' ','-')}-{ordinal}"
            rows.append({"id":identifier,"page":page,"heading":heading,"category":category,"band":band,"ordinal":ordinal})
require(len(rows)==179 and len({r["id"] for r in rows})==179, "Missing or duplicate occurrence")
require(len(headings)==31 and len(placeholders)==1 and placeholders[0]==(260,"interpreting","Pre-A1"), "Heading or placeholder mismatch")
require(collections.Counter(r["band"] for r in rows)==manifest["byBand"], "Band totals mismatch")
require(collections.Counter(str(r["page"]) for r in rows)==manifest["byPage"], "Page totals mismatch")
require(collections.Counter(r["category"] for r in rows)==manifest["byCategory"], "Category totals mismatch")
require(len(rows)==manifest["descriptorOccurrences"] and len(headings)==manifest["scaleHeadings"], "Manifest mismatch")
require([r["heading"] for r in rows if r["band"]=="Above C2"]==["setting-perspectives"], "Above C2 classification lost")
require(all(r["category"]=="signing" for r in rows if r["band"]=="Above C2"), "Above C2 scope mismatch")
require(all(r["id"].startswith("cv2020-a8-") for r in rows), "Must remain separate from workbook namespace")
print(json.dumps({"appendix":8,"occurrences":len(rows),"headings":len(headings),"placeholder_cells":len(placeholders),"by_band":manifest["byBand"],"by_page":manifest["byPage"],"by_category":manifest["byCategory"],"visual_source_reconciliation":"complete-ai-assisted","qualified_semantic_review_pending":True,"rights_and_review_pending":True}))
