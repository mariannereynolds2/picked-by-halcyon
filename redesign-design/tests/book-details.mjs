import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const catalog=JSON.parse(readFileSync(new URL("../../public/redesign/catalog.json",import.meta.url),"utf8"));
const main=readFileSync(new URL("../../public/redesign/redesign.js",import.meta.url),"utf8");
const render=main.slice(main.indexOf("function validOffer("),main.indexOf("function amazonButton("));
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ctx=vm.createContext({esc,URLSearchParams,safe:v=>/^https:\/\//.test(v||"")?esc(v):"",local:{saved:{}}});
vm.runInContext(render,ctx);
const price=b=>{ctx.book=b;return vm.runInContext("purchasePanel(book)",ctx)};
const expected={
 "legacy-069":["Audiobook","price",1191,"US$11.91"],
 "legacy-073":["Audiobook","price",1827,"US$18.27"],
 "legacy-074":["Paperback","price",2599,"US$25.99"],
 "legacy-075":["Paperback","price",1424,"US$14.24"],
 "legacy-076":["Hardcover","price",1575,"US$15.75"],
 "legacy-077":["Paperback","price",1299,"US$12.99"],
 "legacy-078":["Hardcover","price",1873,"US$18.73"],
 "legacy-079":["Kindle","price",499,"US$4.99"],
 "legacy-080":["Kindle","price",499,"US$4.99"],
 "legacy-081":["Kindle","price",399,"US$3.99"],
 "legacy-082":["Hardcover","price",1724,"US$17.24"],
 "legacy-083":["Audiobook","price",1699,"US$16.99"],
 "legacy-084":["Kindle","price",99,"US$0.99"],
 "legacy-085":["Audiobook","price",1191,"US$11.91"],
 "legacy-086":["Kindle","price",299,"US$2.99"],
 "legacy-087":["Paperback","price",1510,"US$15.10"],
 "legacy-070":["Kindle","price",599,"US$5.99"],
 "legacy-088":["Audiobook","price",1899,"US$18.99"],
 "legacy-089":["Kindle","price",599,"US$5.99"],
 "legacy-091":["Kindle","price",399,"US$3.99"],
 "legacy-092":["Kindle","price",399,"US$3.99"],
 "legacy-093":["Paperback","price",1399,"US$13.99"],
 "legacy-094":["Kindle","price",99,"US$0.99"],
 "legacy-095":["Kindle","price",99,"US$0.99"],
 "legacy-096":["Kindle","price",99,"US$0.99"],
 "legacy-097":["Kindle","price",499,"US$4.99"],
 "legacy-098":["Paperback","price",1665,"US$16.65"],
 "legacy-099":["Paperback","price",1029,"US$10.29"],
 "legacy-100":["Kindle","price",99,"US$0.99"],
 "legacy-101":["Kindle","price",99,"US$0.99"],
 "legacy-102":["Kindle","price",99,"US$0.99"],
 "legacy-103":["Mass Market Paperback","price",799,"US$7.99"],
 "legacy-104":["Paperback","price",1250,"US$12.50"],
 "legacy-105":["Paperback","price",1345,"US$13.45"],
 "legacy-106":["Kindle","price",399,"US$3.99"],
 "legacy-107":["Kindle","price",299,"US$2.99"],
 "legacy-108":["Paperback","price",1995,"US$19.95"],
 "legacy-109":["Paperback","price",1595,"US$15.95"],
 "legacy-111":["Paperback","price",799,"US$7.99"],
 "legacy-112":["Paperback","price",1295,"US$12.95"],
 "legacy-113":["Paperback","price",1350,"US$13.50"],
 "legacy-114":["Kindle","price",399,"US$3.99"],
 "legacy-115":["Audiobook","price",1569,"US$15.69"],
 "legacy-116":["Kindle","price",99,"US$0.99"],
 "legacy-117":["Kindle","price",799,"US$7.99"],
 "legacy-122":["Paperback","price",1055,"US$10.55"],
 "legacy-118":["Paperback","unavailable",null,"Check availability"],
 "legacy-119":["Paperback","from",943,"From US$9.43"],
 "legacy-120":["Paperback","price",1029,"US$10.29"],
 "legacy-121":["Paperback","price",967,"US$9.67"],
 "legacy-123":["Paperback","price",916,"US$9.16"],
 "legacy-124":["Paperback","price",898,"US$8.98"],
 "legacy-125":["Kindle","price",1299,"US$12.99"],
 "legacy-126":["Paperback","price",1120,"US$11.20"],
 "legacy-127":["Kindle","price",599,"US$5.99"],
 "legacy-128":["Kindle","price",1199,"US$11.99"],
 "legacy-129":["Paperback","price",988,"US$9.88"],
 "legacy-130":["Paperback","price",1088,"US$10.88"]
};
assert.equal(catalog.books.filter(b=>b.retailerOffer).length,76);
for(const [id,[format,kind,amount,text]] of Object.entries(expected)){
 const b=catalog.books.find(b=>b.id===id);assert(b);
 assert(b.description.length>250);assert.equal(b.descriptionSource,"Synopsis based on the supplied Amazon listing.");
 assert.deepEqual([b.retailerOffer.format,b.retailerOffer.kind,b.retailerOffer.amountCents??null],[format,kind,amount]);
 const html=price(b);assert(html.includes(text));assert(html.includes(format));assert(!html.includes("Dec 31, 2026"));assert(!html.includes("price-date"));
 assert(b.amazon.startsWith("https://www.amazon."));assert(b.image);
 if(kind==="unavailable")assert(!html.includes("US$"));else {assert(html.includes("edition-price"));assert(html.includes("Indicative price."));}
}
assert(price(catalog.books.find(b=>b.id==="legacy-122")).includes("Used · Very good"));
assert(price(catalog.books.find(b=>b.id==="legacy-076")).includes("Used · Like new"));
assert.equal(catalog.books.find(b=>b.id==="legacy-069").title,"Bloodlines and Birthright");
assert.equal(catalog.books.find(b=>b.id==="legacy-085").title,"Bloodlines and Birthright");
assert.equal(catalog.books.find(b=>b.id==="legacy-080").title,"Hextreme Measures");
assert.deepEqual(catalog.books.find(b=>b.id==="legacy-069").retailerOffer,catalog.books.find(b=>b.id==="legacy-085").retailerOffer);
ctx.book=catalog.books.find(b=>b.id==="legacy-073");
const facts=vm.runInContext("bookFacts(book)",ctx);
assert(facts.includes("10 hours 28 minutes")); assert(facts.includes("Alison McGirr"));
assert(facts.includes("Jul 21, 2026")); assert(facts.includes("William Morrow"));
const buffalo=price(catalog.books.find(b=>b.id==="legacy-082"));
assert(buffalo.includes("US$17.24"));assert(buffalo.includes("US$17.00"));assert(buffalo.includes("See retailer price"));assert(!buffalo.includes("US$0.99"));

assert(price(catalog.books.find(b=>b.id==="legacy-115")).includes("Audiobook"));
const collector=catalog.books.find(b=>b.id==="legacy-090");
assert(collector.description.length>250);assert.equal(collector.descriptionSource,"Synopsis based on the supplied Goodreads listing.");
assert(price(collector).includes("See current pricing"));assert(!price(collector).includes("US$"));
assert.deepEqual(catalog.books.find(b=>b.id==="legacy-070").retailerOffer,catalog.books.find(b=>b.id==="legacy-089").retailerOffer);
assert(price({}).includes("See current pricing"));
assert(!price({retailerOffer:{retailer:"Amazon",currency:"USD",format:"Paperback",kind:"price",observedOn:"2026-12-31",amountCents:-1}}).includes("US$"));
assert(main.includes('class="detail-purchase"'));assert(main.includes("purchasePanel(b)"));assert(!main.includes("Listing snapshot ·"));
const isles=catalog.books.find(b=>b.id==="legacy-129");
assert.equal(isles.bookDetails.pages,480);
assert.equal(isles.bookDetails.language,"English");
const panel=price(isles);
for(const t of ["Paperback","Kindle","Audiobook","Hardcover","US$9.88","US$8.99","US$10.99","See retailer price","Language","English"])assert(panel.includes(t),t);
assert(!panel.includes("US$0.99"));
ctx.book=isles;vm.runInContext('selectedBookEdition={id:book.id,format:"Kindle"}',ctx);
assert(vm.runInContext('purchasePanel(book)',ctx).includes('aria-label="US$8.99"'));
assert(vm.runInContext('purchasePanel(book)',ctx).includes('www.amazon.com/s?'));
const cleaned=vm.runInContext('cleanPublicBookText(book.editorial)',ctx);
assert(!cleaned.includes("Read the publisher"));assert(!cleaned.includes("Selection note based"));
assert(cleaned.includes("Selly"));
assert(!main.includes("esc(b.descriptionSource)"));
for(const b of catalog.books){const h=price(b);assert(!h.includes("Listing snapshot ·"));assert(!h.includes("Synopsis based on"));}

const currentBatch={
 "blast-immortals-lie":["Kindle",99],
 "legacy-018":["Paperback",2976],
 "blast-christmas-key":["Kindle",499],
 "blast-geecee":["Kindle",1100],
 "legacy-016":["Kindle",499],
 "a6034210-8a8a-4da6-bf61-6dfe988e2b71":["Paperback",1151,true],
 "seed-generals-wife-suzanne":["Paperback",1599],
 "seed-avalanche-dorota":["Paperback",2432,true],
 "seed-meditation-laurent":["Hardcover",1400],
 "legacy-001":["Kindle",399],
 "legacy-005":["Hardcover",2046],
 "legacy-002":["Hardcover",2699],
 "legacy-006":["Paperback",1471],
 "legacy-003":["Kindle",399],
 "legacy-007":["Kindle",699],
 "oct2026-falling-like-snow":["Paperback",974],
 "legacy-004":["Kindle",299],
 "legacy-008":["Paperback",1110]
};
for(const [id,[format,amount,estimated]] of Object.entries(currentBatch)){
 const b=catalog.books.find(x=>x.id===id);
 assert(b.description.length>250,id);
 assert.equal(b.bookDetails.language,"English");
 assert.deepEqual([b.retailerOffer.format,b.retailerOffer.amountCents,b.retailerOffer.currency],[format,amount,"USD"]);
 assert.equal(Boolean(b.retailerOffer.estimated),Boolean(estimated));
 const h=price(b);assert(h.includes((estimated?"Approx. ":"")+"US$"+(amount/100).toFixed(2)));assert(h.includes(format));assert(!h.includes("NGN"));assert(!h.includes("price-date"));
 if(estimated)assert(h.includes('class="price-from">Approx.'));
}
const harbinger=catalog.books.find(b=>b.id==="a6034210-8a8a-4da6-bf61-6dfe988e2b71");
assert(price(harbinger).includes("Approx. US$20.48"));
for(const b of catalog.books)for(const offer of [b.retailerOffer,...(b.retailerAlternatives||[])].filter(Boolean))assert.equal(offer.currency,"USD");
assert.equal(catalog.books.filter(b=>b.description).length,92);
assert.equal(catalog.books.filter(b=>b.bookDetails).length,73);

const detailTemplate=main.slice(main.indexOf("function detail(){"),main.indexOf("\nfunction ",main.indexOf("function detail(){")+1));
assert(!detailTemplate.includes("Read the sponsored Book Blast spotlight"));
assert(!detailTemplate.includes("Read original editorial feature"));
assert(detailTemplate.includes("Sponsored Book Blast</span>"));
assert(!main.includes("↗"));
assert(main.includes('reviewEditor(b)'));
console.log("Book details tests passed: 76 matched listing-price records plus a Goodreads synopsis, 1 unavailable, 1 from-price; no unsupported prices.");
