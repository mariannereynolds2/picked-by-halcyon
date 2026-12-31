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
assert.equal(catalog.books.filter(b=>b.retailerOffer).length,12);
for(const [id,[format,kind,amount,text]] of Object.entries(expected)){
 const b=catalog.books.find(b=>b.id===id);assert(b);
 assert(b.description.length>250);assert.equal(b.descriptionSource,"Synopsis based on the supplied Amazon listing.");
 assert.deepEqual([b.retailerOffer.format,b.retailerOffer.kind,b.retailerOffer.amountCents??null],[format,kind,amount]);
 const html=price(b);assert(html.includes(text));assert(html.includes(format));assert(html.includes("Dec 31, 2026"));
 assert(b.amazon.startsWith("https://www.amazon."));assert(b.image);
 if(kind==="unavailable")assert(!html.includes("US$"));else assert(html.includes("Price may change"));
}
assert.equal(price({}),"");
assert.equal(price({retailerOffer:{retailer:"Amazon",currency:"USD",format:"Paperback",kind:"price",observedOn:"2026-12-31",amountCents:-1}}),"");
assert(main.includes("retailerPrice(b)+amazonButton(b,'detail-amazon')"));
assert(main.includes('reviewEditor(b)'));
console.log("Book details tests passed: 12 matched descriptions and edition-specific price snapshots, 1 unavailable, 1 from-price; no unsupported prices.");
