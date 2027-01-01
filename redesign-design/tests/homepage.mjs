import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=path=>readFileSync(new URL("../../"+path,import.meta.url),"utf8");
const main=read("public/redesign/redesign.js"),catalog=JSON.parse(read("public/redesign/catalog.json"));
const buttons=read("public/redesign/homepage-genre-icons.svg");
const genres=["Romance","Fantasy","Mystery & Thriller","Historical Fiction","Literary Fiction","Horror & Science Fiction","Young Adult","Nonfiction","Memoir & Biography","Faith & Spirituality"];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const url=(view,params={})=>"?"+new URLSearchParams({view,...params});
const mockRoot={innerHTML:""};
const ctx=vm.createContext({esc,url,F:genres.slice(0,7),N:genres.slice(7),data:catalog,root:mockRoot,account:null,URLSearchParams,bookURL:b=>url("book",{id:b.id}),cover:b=>'<img alt="'+esc(b.title)+' cover">',card:b=>'<article>'+esc(b.title)+'</article>',mini:b=>esc(b.title),ratingStars:()=>"<span>Rating</span>",authorCard:a=>esc(a.name),section:(title,items,render,opts={})=>'<section><h2>'+title+'</h2>'+items.map(render).join("")+'</section>',hiddenBooks:()=>catalog.books.filter(b=>b.blastSlug||b.feature||b.status==="current"),blastFirst:b=>b,blastLink:()=>url("blast"),clubResource:slug=>url("club-resource",{slug}),communityHomePanel:()=>"<section>Community</section>",authorHomePanel:()=>"<section>For authors</section>"});
vm.runInContext(main.slice(main.indexOf("function validOffer("),main.indexOf("function detailIcon(")),ctx);
vm.runInContext(main.slice(main.indexOf("let rcount=0;"),main.indexOf("function updateRails()")),ctx);
vm.runInContext(main.slice(main.indexOf("const homeGenreIcons="),main.indexOf("function findBook(")),ctx);
const html=vm.runInContext("homeGenres()",ctx);
assert.equal((html.match(/class="home-genre"/g)||[]).length,10);
for(const g of genres)assert(html.includes(url("catalog",{genre:g})),g);
for(const x of [...html.matchAll(/homepage-genre-icons\.svg\?v=1#([^"]+)/g)])assert(buttons.includes('id="'+x[1]+'"'));
assert.equal((buttons.match(/<symbol id=/g)||[]).length,10);
assert(!html.includes("<img"));
const pool=vm.runInContext("homeEditorialPool()",ctx);
assert(pool.length>=6);assert(pool.every(b=>b.editorial&&b.description&&b.image&&!b.blastSlug));
const weekA=vm.runInContext("homeWeeklyBooks(data.books, Date.UTC(2026,11,28))",ctx);
const weekB=vm.runInContext("homeWeeklyBooks(data.books, Date.UTC(2027,0,4))",ctx);
for(const picks of [weekA,weekB]){
 assert.equal(picks.length,10);
 assert.deepEqual(Array.from(picks,x=>x.genre),genres);
 assert.equal(new Set(picks.map(x=>x.book.id)).size,10);
 for(const {genre,book} of picks)assert(book.genres.includes(genre)&&book.description&&book.image);
}
for(const author of ["Jade Christy","Jim Walker","Jenna Hendricks","Edward M. Krauss"])assert(weekA.some(x=>x.book.author===author),author);
assert(weekA.some((x,i)=>x.book.id!==weekB[i].book.id));
ctx.mockWeekly=weekA;
for(const {genre,book} of weekA){
 ctx.weekEntry={genre,book};
 const card=vm.runInContext("homeWeeklyCard(weekEntry)",ctx);
 assert(card.includes(esc(genre)));assert(card.includes(esc(book.title)));
 if(book.blastSlug)assert(card.includes("Sponsored spotlight"));
}
const opening=vm.runInContext("homeOpening(homeEditorialPool())",ctx);
assert(opening.includes("Book of the Week"));assert(opening.includes("Editor’s picks"));
assert.equal((opening.match(/data-weekly-genre=/g)||[]).length,10);
assert((opening.match(/class="home-editorial-book"/g)||[]).length>7);
assert.equal((opening.match(/class="rail-arrow next"/g)||[]).length,2);
assert.equal((opening.match(/class="rail-arrow previous"/g)||[]).length,2);
assert(!opening.includes("More picks")&&!opening.includes("View all"));
assert(!opening.includes("hero")&&!opening.includes("photo-banner"));
assert(catalog.books.some(b=>{ctx.b=b;return vm.runInContext("homeDealOffer(b)",ctx)}));
for(const b of catalog.books){ctx.b=b;const o=vm.runInContext("homeDealOffer(b)",ctx);if(o){assert(o.amountCents<500&&o.amountCents>0&&o.currency==="USD"&&o.kind==="price"&&!o.estimated&&!o.condition)}}
vm.runInContext("home()",ctx);
for(const label of ["Book of the Week","Editor’s picks","Browse by genre","Book deals under $5","Hidden Gems","New releases","Best-selling authors","Picked","Community","Book clubs","Discover new authors","The First Chapter 2027","For authors","The reader letter"])assert(mockRoot.innerHTML.includes(label),label);
assert(mockRoot.innerHTML.indexOf("The First Chapter 2027")<mockRoot.innerHTML.indexOf("Book of the Week"));
assert(mockRoot.innerHTML.includes("Lisa Maxvill")&&mockRoot.innerHTML.includes("author-spotlight.mp4"));
assert(!mockRoot.innerHTML.includes("winter-banner"));assert(!mockRoot.innerHTML.includes("plus-banner"));assert(mockRoot.innerHTML.includes("Sponsored spotlight"));
const css=read("public/redesign/redesign.css");assert(css.includes(".home-genre-grid"));assert(css.includes(".reader-home"));
console.log("Homepage tests passed: book-led opening, 10 illustrated genre links, weekly editorial rotation, validated USD deals, sponsored disclosures, existing reader and author destinations.");
