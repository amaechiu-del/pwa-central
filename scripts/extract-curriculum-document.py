#!/usr/bin/env python3
"""Local read-only text extraction; no URLs, filesystem extraction, or macros."""
import io
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import PurePosixPath

MAX_INPUT = 5 * 1024 * 1024
MAX_EXPANDED = 20_000_000
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
S = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"

def xml(data):
    # Only UTF-8 XML and no DTD/entity declarations, including internal entities.
    text = data.decode("utf-8-sig", errors="strict")
    if "\x00" in text or re.search(r"<!\s*(DOCTYPE|ENTITY)", text, re.I):
        raise ValueError("unsafe XML")
    return ET.fromstring(text)

def office(data, kind, limit):
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        files = archive.infolist()
        if len(files) > 1000 or sum(x.file_size for x in files) > MAX_EXPANDED:
            raise ValueError("archive expansion limit")
        names = set()
        for info in files:
            path = PurePosixPath(info.filename)
            if (not info.filename or path.is_absolute() or ".." in path.parts
                or "\\" in info.filename or ":" in info.filename or info.filename in names
                or info.flag_bits & 1 or "vbaproject" in info.filename.lower()):
                raise ValueError("unsafe archive")
            names.add(info.filename)
        if "[Content_Types].xml" not in names:
            raise ValueError("missing office package information")
        xml(archive.read("[Content_Types].xml"))
        if kind == "docx":
            doc = xml(archive.read("word/document.xml"))
            if doc.tag != W + "document":
                raise ValueError("invalid word document")
            return "\n".join("".join(n.text or "" for n in p.iter(W+"t")) for p in doc.iter(W+"p"))
        workbook = xml(archive.read("xl/workbook.xml"))
        if workbook.tag != S+"workbook":
            raise ValueError("invalid workbook")
        shared = []
        if "xl/sharedStrings.xml" in names:
            shared = ["".join(t.text or "" for t in x.iter(S+"t")) for x in xml(archive.read("xl/sharedStrings.xml")).iter(S+"si")]
        output = []
        written = 0
        sheets = sorted((n for n in names if re.fullmatch(r"xl/worksheets/sheet[0-9]+\.xml", n)),
                        key=lambda n: int(re.search(r"([0-9]+)\.xml$", n).group(1)))
        if not sheets:
            raise ValueError("no worksheets")
        for name in sheets:
            sheet = xml(archive.read(name))
            if sheet.tag != S+"worksheet":
                raise ValueError("invalid worksheet")
            for row in sheet.iter(S+"row"):
                cells = []
                cell_chars = 0
                for c in row.findall(S+"c"):
                    if c.find(S+"f") is not None:
                        v = "[formula omitted]"
                        cell_chars += len(v)+1
                        if written+cell_chars > limit: raise ValueError("extracted text limit")
                        cells.append(v)
                        continue
                    v = c.findtext(S+"v") or ""
                    if c.get("t") == "s":
                        n = int(v)
                        if n < 0 or n >= len(shared):
                            raise ValueError("shared string index")
                        v = shared[n]
                    elif c.get("t")=="inlineStr":
                        v = "".join(t.text or "" for t in c.iter(S+"t"))
                    cell_chars += len(v)+1
                    if written+cell_chars > limit: raise ValueError("extracted text limit")
                    cells.append(v)
                written += cell_chars+1
                if written > limit: raise ValueError("extracted text limit")
                output.append("\t".join(cells))
        return "\n".join(output)

class PlainHTML(HTMLParser):
    blocked = {"script","style","template","noscript","iframe","object","embed","svg","canvas","head"}
    void = {"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = []
        self.parts = []
    def handle_starttag(self, tag, attrs):
        if tag in self.void:
            return
        if self.skip or tag in self.blocked or any(k=="hidden" for k,v in attrs):
            self.skip.append(tag)
    def handle_startendtag(self, tag, attrs):
        pass
    def handle_endtag(self, tag):
        if self.skip and self.skip[-1]==tag:
            self.skip.pop()
    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)

def main():
    kind = sys.argv[1]
    limit = int(sys.argv[2])
    if not 1 <= limit <= 2_000_000 or kind not in {"docx","xlsx","html"}:
        raise ValueError("invalid request")
    data = sys.stdin.buffer.read(MAX_INPUT+1)
    if not data or len(data)>MAX_INPUT:
        raise ValueError("document size limit")
    if kind == "html":
        parser = PlainHTML()
        parser.feed(data.decode("utf-8", errors="strict"))
        parser.close()
        result = " ".join(" ".join(parser.parts).split())
    else:
        result = office(data, kind, limit)
    if len(result) > limit or not result.strip():
        raise ValueError("empty or oversized extracted text")
    sys.stdout.buffer.write(result.encode("utf-8"))

if __name__ == "__main__":
    try:
        main()
    except Exception:
        sys.stderr.write("Document extraction rejected\n")
        sys.exit(1)
