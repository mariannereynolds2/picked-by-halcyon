"""Package approved public main content into the redesign without rewriting text."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import quote, urlsplit, urlencode
from lxml import html, etree

SOURCE=Path(sys.argv[1]) if len(sys.argv)>1 else Path("public")
OUT=Path("public/redesign/content")
OUT.mkdir(parents=True, exist_ok=True)
BLAST=["book-blast-2026","book-blast","book-blast-email","book-blast-signup","jenna-hendricks","jade-christy","jim-walker","edward-krauss","solomon-accountant","story-bad","tale-two-ends"]
CLUB=["book-club-discussion-questions","book-club-reading-planner","how-to-choose-a-book-club-book"]
INFO=["privacy","terms","standards","about","share","author-media-kit-checklist","submit"]
GENRES={"romance":"Romance","fantasy":"Fantasy","mystery-thriller":"Mystery & Thriller","historical-fiction":"Historical Fiction","literary-fiction":"Literary Fiction","horror-science-fiction":"Horror & Science Fiction","young-adult":"Young Adult","nonfiction":"Nonfiction","memoir-biography":"Memoir & Biography","faith-spirituality":"Faith & Spirituality"}
FEATURES=[p.stem for p in sorted((SOURCE/"books").glob("*.html"))]
def route(view, slug=None, **kwargs):
    params={"view":view}
    if slug: params["slug"]=slug
    return "?"+urlencode({**params,**kwargs})
def remap(href):
    if not href or href.startswith("#"): return href
    p=urlsplit(href)
    if p.netloc and p.netloc!="picked.halcyonliterary.com": return href
    if p.scheme not in ("","https","http"): return href
    if not p.path.startswith("/"): return href
    path=p.path.rstrip("/").removesuffix(".html")
    slug=path.lstrip("/")
    if slug in BLAST: new=route("blast","directory" if slug=="book-blast-2026" else slug)
    elif slug in CLUB: new=route("club-resource",slug)
    elif slug in INFO: new=route("info",slug)
    elif path.startswith("/books/") and path.split("/")[-1] in FEATURES: new=route("feature",path.split("/")[-1])
    elif path.startswith("/genres/") and path.split("/")[-1] in GENRES: new=route("catalog",genre=GENRES[path.split("/")[-1]])
    elif path in ("/picks","/genres"): new=route("catalog")
    elif path=="/authors": new=route("authors")
    elif path=="": new="./"
    else: return href
    return new+("#"+p.fragment if p.fragment and p.fragment not in ("archive",) else "")
def extract(path,kind,slug):
    d=html.parse(str(path))
    main=d.xpath("//main")[0]
    for tag in main.xpath(".//script|.//style"):
        tag.drop_tree()
    before=" ".join(main.text_content().split())
    images_before=[(x.get("src"),x.get("alt")) for x in main.xpath(".//img")]
    for a in main.xpath(".//a[@href]"): a.set("href",remap(a.get("href")))
    for e in main.iter():
        if not isinstance(e.tag,str):continue
        for k in list(e.attrib):
            if k.lower().startswith("on"):del e.attrib[k]
    for form in main.xpath(".//form"):
        # All submission handlers are provided by the new redesign script.
        form.attrib.pop("action",None)
        form.set("method","post")
    assert before==" ".join(main.text_content().split()),path
    assert images_before==[(x.get("src"),x.get("alt")) for x in main.xpath(".//img")],path
    body=(main.text or "")+"".join(etree.tostring(ch,encoding="unicode",method="html") for ch in main)
    title=d.xpath("string(//title)").split(" | Picked by Halcyon")[0].strip()
    if kind=="info" and slug=="privacy":
        body=body.replace("<h2>What we do not do</h2>","<p>Public book clubs display their name, description, selected book, meeting date and member total; they do not publicly list member identities. Membership inquiries and Book Blast registration details are used to respond to your request. The preview keeps these requests and author-newsletter subscriptions separate from the live website.</p><p>Reviews you choose to publish can appear on individual book pages, the homepage and the Reader Community feed. Older anonymous reviews remain anonymous. The Following feed displays only attributed public reviews from readers you follow; private reading lists, drafts, goals and profile details are not included.</p><h2>What we do not do</h2>")
    payload={"title":title,"kind":kind,"slug":slug,"className":main.get("class",""),"html":body}
    (OUT/(kind+"-"+slug+".json")).write_text(json.dumps(payload,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    return {"slug":slug,"kind":kind,"title":title}
pages=[]
for kind,slugs in [("blast",BLAST),("club-resource",CLUB),("info",INFO),("feature",FEATURES)]:
    for slug in slugs:
        path=SOURCE/("books" if kind=="feature" else "")/(slug+".html")
        pages.append(extract(path,kind,slug))
(OUT/"index.json").write_text(json.dumps(pages,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
print(f"Preserved all main body text and image references for {len(pages)} pages.")
