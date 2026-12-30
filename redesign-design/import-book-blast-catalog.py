"""Merge only published, approved Book Blast spotlights into the existing catalog.
Never replace an existing book/author ID; no accounts, reviews, or ratings are created.
"""
import json
from pathlib import Path
from lxml import html
CAT=Path("public/redesign/catalog.json")
PAGES=Path("public/redesign/content")
d=json.loads(CAT.read_text())
# Explicit editorial classification from the approved spotlights, not retailer guesses.
records=[
 ("jade-christy","blast-immortals-lie","The Immortal’s Lie","Jade Christy",["Fantasy","Romance"],"Vampire Romantasy"),
 ("jim-walker","legacy-018","Kenya Safari","Jim Walker",["Nonfiction"],"Travel"),
 ("jenna-hendricks","blast-christmas-key","The Christmas Key","Jenna Hendricks",["Romance"],"Holiday Romance"),
 ("edward-krauss","blast-geecee","GeeCee","Edward M. Krauss",["Horror & Science Fiction"],"Speculative Fiction"),
 ("solomon-accountant","blast-solomon-accountant","Solomon the Accountant","Edward M. Krauss",["Historical Fiction","Romance"],"Historical Romance"),
 ("story-bad","blast-story-bad","A Story of Bad","Edward M. Krauss",["Mystery & Thriller","Romance"],"Romantic Mystery"),
 ("tale-two-ends","legacy-016","Tale of Two Ends","Edward M. Krauss",["Literary Fiction","Romance"],"Contemporary Fiction"),
]
def txt(e):return " ".join(e.text_content().split())
def unique(a):return list(dict.fromkeys(a))
existing={b["id"]:b for b in d["books"]}
authors={a["name"]:a for a in d["authors"]}
new_ids=[]
for i,(slug,id,title,author,genres,tag) in enumerate(records):
 page=json.loads((PAGES/f"blast-{slug}.json").read_text())
 doc=html.fragment_fromstring(page["html"],create_parent=True)
 imgs=doc.xpath(".//img")
 cover=imgs[0].get("src")
 approved_amazon=next(e.get("href") for e in doc.xpath(".//a[@href]") if "amazon." in e.get("href"))
 # Extract exactly the approved story paragraphs, not a generated review.
 story=doc.xpath('.//div[contains(concat(" ",normalize-space(@class)," ")," story ")]')[0]
 paragraphs=[txt(e) for e in story.xpath(".//p[not(@class)]")]
 if slug=="jim-walker":paragraphs=[txt(e) for e in doc.xpath('.//p[@class="intro"]')]+[txt(e) for e in doc.xpath('.//div[contains(concat(" ",normalize-space(@class)," ")," reading ")]//p[not(@class)]')]
 assert paragraphs and cover and approved_amazon,(slug,paragraphs)
 bio_nodes=doc.xpath('.//div[contains(concat(" ",normalize-space(@class)," ")," profile ")]//p[not(@class)]|.//section[@id="author"]//p[not(@class)]')
 if slug=="jenna-hendricks":bio_nodes=doc.xpath('.//section[@id="author"]//p[not(@class)]') or doc.xpath('.//section//p[contains(.,"Jenna Hendricks writes")]')
 bio="\n\n".join(txt(e) for e in bio_nodes)
 photo=imgs[1].get("src") if len(imgs)>1 else ""
 b=existing.get(id)
 if not b:
  assert not any(x['title'].casefold()==title.casefold() and x['author'].casefold()==author.casefold() for x in d['books']),f"duplicate {title}"
  b={"id":id,"title":title,"author":author,"feature":"","goodreads":"","editorial":"","bestselling":False,"sort_index":len(d["books"]),"status":"current","description":"\n\n".join(paragraphs),"descriptionSource":"From the approved Book Blast spotlight (sponsored).","hook":paragraphs[0]}
  d["books"].append(b);new_ids.append(id)
 # Existing editorial prose and feature remain intact; display the approved spotlight's cover and retail link.
 b.update({"genres":genres,"image":cover,"amazon":approved_amazon,"tag":tag,"blastSlug":slug,"blastDate":"2026-12-23","blastOrder":i,"featured_date":"2026-12-23","authorBio":b.get("authorBio") or bio,"photo":photo or b.get("photo","")})
 a=authors.get(author)
 if not a:
  a={"id":"blast-author-jenna-hendricks","name":author,"books":[],"photo":photo,"feature":"","genres":[],"bio":bio}
  d["authors"].append(a);authors[author]=a
 a["books"]=unique(a["books"]+[title])
 a["genres"]=unique(a["genres"]+genres)
 if photo:a["photo"]=photo
 if not a.get("bio") and bio:a["bio"]=bio
 if not a.get("blastSlug"):a["blastSlug"]=slug
assert len({b["id"] for b in d["books"]})==len(d["books"])
assert len({a["id"] for a in d["authors"]})==len(d["authors"])
CAT.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n")
sql="-- Additive catalog-ID registration only. Apply to preview READER_DB; preserves existing reader activity.\n"
sql+="INSERT OR IGNORE INTO reader_catalog_books(id) VALUES "+",".join("('"+id+"')" for _,id,*_ in records)+";\n"
sql+="INSERT OR IGNORE INTO reader_catalog_authors(id) VALUES "+",".join("('"+authors[a]["id"]+"')" for a in unique(r[3] for r in records))+";\n"
Path("redesign-design/reader-book-blast-catalog.sql").write_text(sql)
print(f"Integrated {len(records)} approved titles ({len(new_ids)} new IDs), {len(d['books'])} unique books, {len(d['authors'])} authors.")
