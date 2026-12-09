#!/usr/bin/env python3
"""Reconcile numbered English CEFR workbook rows. Metadata only; never emit descriptor prose.
Source workbook is local/temporary and is not committed or distributed.
"""
import argparse
import collections
import hashlib
import json
import pathlib
import posixpath
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

SOURCE = "https://rm.coe.int/cefr-descriptors-2020-/16809ed2c7"
NS = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
BANDS = {"Pre-A1", "A1", "A2", "A2+", "B1", "B1+", "B2", "B2+", "C1", "C2"}
HEADERS = ("no", "cefr descriptor scheme (updated)", "mode of communication",
           "activity, strategy or competence", "scale", "level", "descriptor")

def require(condition, message):
    if not condition:
        raise ValueError(message)

def normal(value):
    return " ".join(value.split()).casefold()

def xml(z, path):
    return ET.fromstring(z.read(path))

def texts(el):
    return "".join(t.text or "" for t in el.findall(".//s:t", NS))

def column(ref):
    match = re.fullmatch(r"([A-Z]+)([0-9]+)", ref)
    require(match, "Invalid workbook cell reference")
    return match[1]

def sheet_rows(z, path, shared):
    sheet = xml(z, path)
    for row in sheet.findall("s:sheetData/s:row", NS):
        values = {}
        for cell in row.findall("s:c", NS):
            key = column(cell.attrib.get("r", ""))
            kind = cell.attrib.get("t")
            value = cell.findtext("s:v", default="", namespaces=NS)
            require(cell.find("s:f", NS) is None, "Formula in source worksheet; manual reconciliation required")
            if kind == "s":
                value = shared[int(value)]
            elif kind == "inlineStr":
                value = texts(cell)
            values[key] = value.strip()
        yield int(row.attrib["r"]), values

def classify(value):
    n = normal(value)
    if not n:
        return "empty"
    if re.match(r"^no descriptors? available\b", n):
        return "no-descriptor-reference" if re.search(r"\bsee\b", n) else "no-descriptor"
    if re.match(r"^(?:see|same as|as for)\b", n):
        return "cross-reference-candidate"
    return "descriptor-row-candidate"

def reconcile(path):
    raw = path.read_bytes()
    require(len(raw) <= 30 * 1024 * 1024, "Source exceeds bounded workbook size")
    with zipfile.ZipFile(path) as z:
        require(sum(i.file_size for i in z.infolist()) <= 150 * 1024 * 1024, "Workbook expanded size exceeds limit")
        workbook = xml(z, "xl/workbook.xml")
        rels = {r.attrib["Id"]: r.attrib["Target"] for r in xml(z, "xl/_rels/workbook.xml.rels")}
        sheets = workbook.findall("s:sheets/s:sheet", NS)
        candidates = [s for s in sheets if normal(s.attrib["name"]) == "english"]
        require(len(candidates) == 1, "Expected exactly one English source sheet")
        sheet = candidates[0]
        target = rels[sheet.attrib[REL]]
        target = target.lstrip("/") if target.startswith("/") else posixpath.normpath(posixpath.join("xl", target))
        shared = [texts(si) for si in xml(z, "xl/sharedStrings.xml").findall("s:si", NS)] if "xl/sharedStrings.xml" in z.namelist() else []
        rows = list(sheet_rows(z, target, shared))
        header = [(n, v) for n, v in rows if set(HEADERS).issubset({normal(s) for s in v.values()})]
        require(len(header) == 1, "Expected exactly one authoritative seven-column header")
        header_row, header_values = header[0]
        cols = {name: [c for c, v in header_values.items() if normal(v) == name] for name in HEADERS}
        require(all(len(v) == 1 for v in cols.values()), "Duplicate workbook headers")
        cols = {k: v[0] for k, v in cols.items()}
        records = []
        ignored = []
        for row_num, row in rows:
            if row_num <= header_row:
                continue
            v = [row.get(cols[h], "") for h in HEADERS]
            if not any(v):
                if any(row.values()):
                    ignored.append(row_num)
                continue
            number, scheme, mode, activity, scale, band, descriptor = v
            require(re.fullmatch(r"[1-9][0-9]*", number), "Non-numeric source ID at worksheet row " + str(row_num))
            band = band.replace("–", "-").replace("‑", "-")
            require(band in BANDS, "Unrecognised band at worksheet row " + str(row_num))
            require(bool(scheme and scale), "Missing scheme or scale at worksheet row " + str(row_num))
            status = classify(descriptor)
            # Source taxonomy and identifiers are metadata; never retain descriptor text.
            record = {"number": int(number), "sheetRow": row_num, "scheme": scheme, "mode": mode,
                      "activity": activity, "scale": scale, "band": band, "status": status}
            if status in ("no-descriptor-reference", "cross-reference-candidate"):
                record["referencedBands"] = sorted(set(re.findall(r"\b(?:Pre-A1|[ABC][12]\+?)(?!\w)", descriptor)))
            records.append(record)
        require(not ignored, "Unexpected populated non-inventory rows: " + str(ignored))
        numbers = [r["number"] for r in records]
        require(bool(numbers) and numbers == list(range(1, len(numbers) + 1)), "Missing, duplicated, or out-of-order source numbers")
        require(set(r["band"] for r in records) == BANDS, "One or more official bands missing")
        require(any("signing" in normal(r["scheme"]) for r in records), "Signing scope not found")
        # Independent public presentation, worksheet rows 1051 and 1055: checks placeholders and plus bands.
        expected = {
            1050: ("adapting language", "A1", "no-descriptor"),
            1054: ("breaking down complicated information", "B2+", "descriptor-row-candidate"),
            1056: ("breaking down complicated information", "B1+", "descriptor-row-candidate"),
        }
        by_id = {r["number"]: r for r in records}
        for no, match in expected.items():
            r = by_id.get(no)
            require(r and (normal(r["scale"]), r["band"], r["status"]) == match,
                    "Independent numbered-row cross-check failed: " + str(no))
        return {
            "edition": "CEFR-CV-2020", "source": SOURCE, "sourceSha256": hashlib.sha256(raw).hexdigest(),
            "worksheet": sheet.attrib["name"], "headerRow": header_row, "worksheetNames": [s.attrib["name"] for s in sheets],
            "numberedRows": len(records), "statusCounts": dict(collections.Counter(r["status"] for r in records)),
            "bandCounts": dict(collections.Counter(r["band"] for r in records)),
            "schemeCounts": dict(collections.Counter(r["scheme"] for r in records)),
            "crossChecks": sorted(expected),
            "limitations": ["Numbered workbook row extraction; individual PDF table and Appendix 8 cross-reconciliation still required",
                            "No qualified sign-off or copyright permission asserted", "No descriptor prose retained"],
            "rows": records,
        }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("workbook", type=pathlib.Path)
    args = parser.parse_args()
    try:
        result = reconcile(args.workbook)
    except (ValueError, KeyError, IndexError, ET.ParseError, OSError, zipfile.BadZipFile) as exc:
        # Do not print potentially protected cell contents from unexpected parse exceptions.
        if type(exc) is ValueError:
            message = str(exc)
            if "invalid literal" in message or "could not convert" in message:
                message = "Malformed numeric workbook metadata"
            print("Reconciliation rejected: " + message, file=sys.stderr)
        else:
            print("Reconciliation rejected: " + type(exc).__name__, file=sys.stderr)
        return 1
    print(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
    return 0

if __name__ == "__main__":
    sys.exit(main())
