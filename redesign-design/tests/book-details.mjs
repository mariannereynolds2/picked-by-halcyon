import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const catalog=JSON.parse(readFileSync(new URL("../../public/redesign/catalog.json",import.meta.url),"utf8"));
const main=readFileSync(new URL("../../public/redesign/redesign.js",import.meta.url),"utf8");
const render=main.slice(main.indexOf("function retailerPrice("),main.indexOf("function amazonButton("));
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ctx=vm.createContext({esc});
vm.runInContext(render,ctx);
const price=b=>{ctx.book=b;return vm.runInContext("retailerPrice(book)",ctx)};
const expected={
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
 "legacy-118":["Paperback","unavailable",null,"Unavailable"],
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
assert.equal(catalog.books.filter(b=>b.retailerOffer).length,42);
for(const [id,[format,kind,amount,text]] of Object.entries(expected)){
 const b=catalog.books.find(b=>b.id===id);assert(b);
 assert(b.description.length>250);assert.equal(b.descriptionSource,"Synopsis based on the supplied Amazon listing.");
 assert.deepEqual([b.retailerOffer.format,b.retailerOffer.kind,b.retailerOffer.amountCents??null],[format,kind,amount]);
 const html=price(b);assert(html.includes(text));assert(html.includes(format));assert(html.includes("Dec 31, 2026"));
 assert(b.amazon.startsWith("https://www.amazon."));assert(b.image);
 if(kind==="unavailable")assert(!html.includes("US$"));else assert(html.includes("Price may change"));
}
assert(price(catalog.books.find(b=>b.id==="legacy-122")).includes("Used (very good)"));
assert(price(catalog.books.find(b=>b.id==="legacy-115")).includes("Audiobook (purchase)"));
const collector=catalog.books.find(b=>b.id==="legacy-090");
assert(collector.description.length>250);assert.equal(collector.descriptionSource,"Synopsis based on the supplied Goodreads listing.");
assert.equal(price(collector),"");
assert.deepEqual(catalog.books.find(b=>b.id==="legacy-070").retailerOffer,catalog.books.find(b=>b.id==="legacy-089").retailerOffer);
assert.equal(price({}),"");
assert.equal(price({retailerOffer:{retailer:"Amazon",currency:"USD",format:"Paperback",kind:"price",observedOn:"2026-12-31",amountCents:-1}}),"");
assert(main.includes("retailerPrice(b)+amazonButton(b,'detail-amazon')"));
assert(main.includes('reviewEditor(b)'));
console.log("Book details tests passed: 42 matched listing-price records plus a Goodreads synopsis, 1 unavailable, 1 from-price; no unsupported prices.");
