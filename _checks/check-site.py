from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json, re, xml.etree.ElementTree as ET
root = Path(__file__).resolve().parents[1]
domain = (root / "CNAME").read_text().strip()
errors = []
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.named_anchors = set()
        self.canonical_urls = []
        self.duplicates = set()
        self.refs = []
        self.h1 = self.titles = self.canonicals = 0
        self.noindex = False
        self.ld = None
        self.json_errors = []
        self.missing_alt = 0
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("name"): self.named_anchors.add(a["name"])
        if a.get("id"):
            if a["id"] in self.ids:
                self.duplicates.add(a["id"])
            self.ids.add(a["id"])
        if tag == "h1": self.h1 += 1
        if tag == "title": self.titles += 1
        if tag == "link" and "canonical" in a.get("rel", "").split():
            self.canonicals += 1
            self.canonical_urls.append(a.get("href"))
        if tag == "meta" and a.get("name", "").lower() == "robots" and "noindex" in a.get("content", "").lower(): self.noindex = True
        if tag == "img" and "alt" not in a: self.missing_alt += 1
        if tag == "script" and a.get("type") == "application/ld+json": self.ld = []
        for key in ("href", "src", "poster"):
            if a.get(key): self.refs.append(a[key])
        for key in ("srcset", "imagesrcset"):
            # Read URL tokens and ignore width/density descriptors.
            self.refs.extend(re.findall(r"(?:^|,\s*)([^\s,]+)(?:\s+[^,]+)?(?=,|$)", a.get(key, "")))
    def handle_data(self, data):
        if self.ld is not None: self.ld.append(data)
    def handle_endtag(self, tag):
        if tag == "script" and self.ld is not None:
            try: json.loads("".join(self.ld))
            except ValueError as exc: self.json_errors.append(str(exc))
            self.ld = None
pages = {}
for path in sorted(root.glob("*.html")):
    if path.read_text(encoding="utf-8").lstrip().startswith("google-site-verification:"): continue
    p = Page()
    p.feed(path.read_text(encoding="utf-8"))
    pages[path.resolve()] = p
    if p.h1 != 1: errors.append(f"{path.name}: {p.h1} H1")
    if p.titles != 1: errors.append(f"{path.name}: {p.titles} titles")
    if not p.noindex and p.canonicals != 1: errors.append(f"{path.name}: {p.canonicals} canonicals")
    if p.canonical_urls:
        expected = f"https://{domain}/" + ("" if path.name == "index.html" else path.name)
        if p.canonical_urls != [expected]: errors.append(f"{path.name}: canonical must be {expected}")
    if p.duplicates: errors.append(f"{path.name}: duplicate IDs {p.duplicates}")
    if p.json_errors: errors.append(f"{path.name}: invalid JSON-LD {p.json_errors}")
    if p.missing_alt: errors.append(f"{path.name}: {p.missing_alt} images without ALT")
for path, page in pages.items():
    for ref in page.refs:
        if ref.startswith(("mailto:", "tel:", "data:", "javascript:")): continue
        try: u = urlsplit(ref)
        except ValueError: continue
        if u.netloc and u.netloc != domain: continue
        if u.scheme and u.scheme not in ("http", "https"): continue
        name = unquote(u.path)
        dest = (root / name.lstrip("/") if name.startswith("/") or u.netloc else path.parent / name) if name else path
        if dest.is_dir(): dest = dest / "index.html"
        if not dest.is_file():
            errors.append(f"{path.name}: missing {ref}")
            continue
        fragment = unquote(u.fragment.split(":~:", 1)[0])
        target = pages.get(dest.resolve())
        if target and fragment and fragment.lower() != "top" and fragment not in target.ids | target.named_anchors:
            errors.append(f"{path.name}: missing anchor #{fragment} in {dest.name} ({ref})")
ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
sitemap = ET.parse(root / "sitemap.xml")
urls = [e.text for e in sitemap.findall("s:url/s:loc", ns)]
if len(urls) != len(set(urls)): errors.append("Duplicate sitemap URLs")
for url in urls:
    u = urlsplit(url)
    dest = root / unquote(u.path.lstrip("/") or "index.html")
    if u.scheme != "https" or u.netloc != domain or not dest.is_file(): errors.append(f"Invalid sitemap URL: {url}")
    elif dest.resolve() in pages and pages[dest.resolve()].noindex: errors.append(f"Noindex URL in sitemap: {url}")
print(f"Checked {len(pages)} pages and {len(urls)} sitemap URLs")
for e in errors: print("ERROR:", e)
raise SystemExit(bool(errors))
