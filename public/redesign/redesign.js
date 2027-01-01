"use strict";
const $=s=>document.querySelector(s), root=$("#main"), q=new URLSearchParams(location.search), route=q.get("view")||"home";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const url=(view,params={})=>"?"+new URLSearchParams({view,...params});
const safe=v=>{let s=String(v||"");return (/^\/(?!\/)/.test(s)||/^https:\/\//i.test(s))?esc(s):""};
const slug=v=>String(v||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const F=["Romance","Fantasy","Mystery & Thriller","Historical Fiction","Literary Fiction","Horror & Science Fiction","Young Adult"];
const N=["Nonfiction","Memoir & Biography","Faith & Spirituality"];
const subgenres={"Romance":["Contemporary Romance","Historical Romance","Romantic Suspense","Romantic Fantasy"],"Fantasy":["Epic Fantasy","Dark Fantasy","Romantic Fantasy"],"Mystery & Thriller":["Crime Thriller","Psychological Thriller","Cozy Mystery","Military Mystery & Suspense"],"Historical Fiction":["Historical Mystery","Historical Romance"],"Literary Fiction":["Contemporary Fiction"],"Horror & Science Fiction":["Horror","Science Fiction","Dystopian"],"Young Adult":["YA Fantasy","YA Romance"],"Nonfiction":["Travel & Adventure","History","Science","Self-help","Philosophy"],"Memoir & Biography":["Memoir","Biography","Travel Memoir"],"Faith & Spirituality":["Christian Fiction","Faith","Spirituality"]};
// Verified with the books' publishers on 2026-12-30; use catalog IDs and existing original cover files.
const PLUS_BESTSELLERS={
 "legacy-021":"https://read.macmillan.com/holt/the-wedding-people/",
 "legacy-022":"https://www.penguinrandomhouse.com/books/646858/atmosphere-a-gma-book-club-pick-by-taylor-jenkins-reid/",
 "legacy-050":"https://global.penguinrandomhouse.com/announcements/streaming-now-on-netflix-people-we-meet-on-vacation-emily-henrys-1-bestseller/",
 "legacy-122":"https://www.penguinrandomhouse.com/books/176619/the-secret-history-by-donna-tartt/"
};
function enrichCatalog(d){return {...d,books:d.books.map(b=>PLUS_BESTSELLERS[b.id]?{...b,bestselling:true,plusFeatured:true,bestsellerSource:PLUS_BESTSELLERS[b.id],bestsellerVerified:"2026-12-30"}:b)}}
function isHiddenGem(b){return !!(b.blastSlug||b.status==="current"||b.feature)}
function isFeaturedBook(b){return !!(b.blastSlug||b.status==="current")}
function blastFirst(books){return [...books].sort((a,b)=>Number(!!b.blastSlug)-Number(!!a.blastSlug)||(a.blastSlug&&b.blastSlug?String(b.blastDate||"").localeCompare(String(a.blastDate||""))||(a.blastOrder??999)-(b.blastOrder??999):Number(b.status==="current")-Number(a.status==="current")))}
function hiddenBooks(){return blastFirst(data.books.filter(isHiddenGem))}

const emptyState=()=>({saved:{},following:{},ratings:{},reviews:{},publicRatings:{},publishedReviews:{},notifications:[],goalRead:0});
let data={books:[],authors:[]},local=emptyState(),account=null,serviceReady=false,timer,busy=false;
let communityAverages={},communityReady=false,publicReviews=[],publicReviewsReady=false,reviewsMore=false,reviewPage=0;
let guest=emptyState();
try{guest={...guest,...JSON.parse(localStorage.getItem("pbh-redesign-preview-v1")||"{}")};local=guest;Object.keys(local.saved).forEach(id=>{if(local.saved[id]===true)local.saved[id]="want"})}catch{}
const persist=()=>{if(account)return;try{localStorage.setItem("pbh-redesign-preview-v1",JSON.stringify(local))}catch{}};
async function readerAPI(action,body){
 const r=await fetch("/api/reader/"+action,{method:body===undefined?"GET":"POST",credentials:"same-origin",cache:"no-store",headers:body===undefined?{}:{"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body)});
 let d;try{d=await r.json()}catch{throw Error("Reader service is temporarily unavailable.")}
 if(!r.ok||!d.ok)throw Error(d.error||"Reader service is temporarily unavailable.");
 return d;
}
function applySession(d){account=d.account||null;local=account?{...emptyState(),...(d.state||{})}:guest;serviceReady=true}
async function loadSession(){try{applySession(await readerAPI("session"))}catch{serviceReady=false}}
async function loadCommunity(){try{const d=await readerAPI("community");communityAverages=d.averages||{};communityReady=true}catch{communityReady=false}}
async function loadPublicReviews(id,page=0,append=false){
 try{const d=await readerAPI("community-reviews?book="+encodeURIComponent(id)+"&page="+page);
   publicReviews=append?[...publicReviews,...d.reviews.filter(r=>!publicReviews.some(p=>p.id===r.id))]:d.reviews;
   reviewsMore=d.hasMore;reviewPage=page;publicReviewsReady=true;
 }catch{if(!append)publicReviewsReady=false;throw Error("Reader reviews could not be loaded. Please try again.")}
}
async function initPublicCommunity(){await Promise.all([loadCommunity(),route==="book"&&q.get("id")?loadPublicReviews(q.get("id")).catch(()=>{}):Promise.resolve()])}

function notify(s){$("#toast").textContent=s;$("#toast").classList.add("visible");clearTimeout(timer);timer=setTimeout(()=>$("#toast").classList.remove("visible"),2300)}
const genreLinks=genres=>genres.map(g=>'<div><h4><a href="'+url("catalog",{genre:g})+'">'+esc(g)+'</a></h4>'+subgenres[g].map(s=>'<a href="'+url("catalog",{genre:g,sub:s})+'">'+esc(s)+'</a>').join("")+'</div>').join("");
function syncNavPosition(){const nav=$(".nav");if(nav)nav.style.setProperty("--nav-bottom",Math.max(0,Math.round(nav.getBoundingClientRect().bottom))+"px")}
window.addEventListener("resize",syncNavPosition);window.addEventListener("scroll",syncNavPosition,{passive:true});
function header(){ $("#header").innerHTML='<div class="masthead"><div class="wrap mast-top"><form class="search" action="./"><input type="hidden" name="view" value="catalog"><button aria-label="Search">⌕</button><input aria-label="Search books and authors" name="search" placeholder="Search books, authors" value="'+esc(q.get("search")||"")+'"></form><a class="brand" href="./" aria-label="Picked by Halcyon home"><span class="wordmark">Picked <em>by</em> Halcyon</span></a><div class="account"><a href="'+url("library")+'">My reading list</a>'+(account?'<a class="account-alerts" href="'+url("notifications")+'">Alerts'+((local.notifications||[]).filter(n=>!n.seen).length?' <b>'+((local.notifications||[]).filter(n=>!n.seen).length)+'</b>':'')+'</a>':'')+'<a href="'+url(account&&["confirmed","books","goal"].includes(account.stage)?"onboarding":"account")+'">'+(account?(["confirmed","books","goal"].includes(account.stage)?"Continue setup":"My account"):"Reader account")+'</a></div></div><nav class="wrap nav" aria-label="Main navigation"><a href="'+url("catalog",{featured:"yes"})+'">Featured Books</a><details><summary>All Books</summary><div class="drop"><div><h4><a href="'+url("catalog")+'">Explore all books</a></h4><small>Fiction</small></div><div><h4>Nonfiction</h4></div><div></div>'+genreLinks(F.concat(N))+'</div></details><details><summary>News &amp; Press</summary><div class="drop"><div><h4>News &amp; Press</h4><a href="'+url("news")+'">News</a><a href="'+url("catalog",{recent:"yes"})+'">New book releases &amp; recent picks</a><a href="'+url("news",{tab:"blog"})+'">Blog</a></div><div><h4>Discover</h4><a href="'+url("events")+'">Events</a><a href="'+blastLink()+'">The First Chapter 2027</a><a href="'+url("catalog",{featured:"yes"})+'">Editorial picks</a></div></div></details><details><summary>Hidden Gems</summary><div class="drop"><div><h4><a href="'+url("hidden")+'">Hidden Gems</a></h4></div>'+F.concat(N).map(g=>'<div><a href="'+url("hidden",{genre:g})+'">'+esc(g)+'</a></div>').join("")+'</div></details><a href="'+url("library")+'">Reading Lists</a><a href="'+url("community")+'">Community</a><a href="'+url("authors")+'">All Authors</a><a href="'+url("club")+'">Book Club</a><a href="'+url("plus")+'">Picked Plus</a><a href="'+url("for-authors")+'">For Authors</a></nav></div>';document.querySelectorAll(".nav details").forEach(d=>d.addEventListener("toggle",()=>{if(d.open){syncNavPosition();document.querySelectorAll(".nav details").forEach(o=>{if(o!==d)o.open=false})}}));if(!document.body.dataset.navHandler){document.body.dataset.navHandler="1";document.addEventListener("click",e=>{if(!e.target.closest(".nav"))document.querySelectorAll(".nav details").forEach(d=>d.open=false)})}}
function footer(){ $("#footer").innerHTML='<div class="footer"><div class="wrap"><div class="footer-grid"><div><h3>Explore all categories</h3><div class="footer-cats">'+F.concat(N).map(g=>'<a href="'+url("catalog",{genre:g})+'">'+esc(g)+'</a>').join("")+'</div></div><div><h3>Picked by Halcyon</h3><a href="'+url("catalog")+'">All books</a><a href="'+url("authors")+'">All authors</a><a href="'+url("club")+'">Book club</a><a href="'+url("community")+'">Reader community</a><a href="'+url("events")+'">Events</a><a href="'+url("plus")+'">Picked Plus</a><a href="'+url("for-authors")+'">For authors</a><a href="'+infoLink("about")+'">About</a></div><div><h3>Legal</h3><a href="'+infoLink("privacy")+'">Privacy policy</a><a href="'+infoLink("terms")+'">Terms</a><a href="'+infoLink("standards")+'">Editorial standards</a><a href="/report">Report an issue</a></div><div><h3>The reader letter</h3><p>Book discoveries and literary updates, delivered to your inbox.</p><a class="button outline" style="color:#fff;border-color:#fff;padding:10px 15px" href="'+url("plus")+'#reader-letter">Join the newsletter</a></div></div><div class="footer-bottom">© '+new Date().getFullYear()+' Picked by Halcyon</div></div></div>'}
function bookURL(b){return url("book",{id:b.id})}function authorURL(a){return url("author",{id:a.id})}function authorFor(b){return data.authors.find(a=>a.name.toLowerCase()===b.author.toLowerCase())}
function cover(b,cls=""){return b.image?'<img class="'+cls+'" src="'+safe(b.image)+'" alt="'+esc(b.title)+' cover" loading="lazy" onerror="this.hidden=true">':'<span class="empty">Cover not available</span>'}
function avatar(a){const initials=esc(a.name.split(" ").filter(Boolean).map(s=>s[0]).slice(0,2).join(""));return a.photo?'<img class="author-avatar" src="'+safe(a.photo)+'" alt="'+esc(a.name)+'" loading="lazy" data-initials="'+initials+'">':'<span class="author-avatar">'+initials+'</span>'}
document.addEventListener("error",e=>{let image=e.target;if(image instanceof HTMLImageElement&&image.dataset.initials){const replacement=document.createElement("span");replacement.className="author-avatar";replacement.textContent=image.dataset.initials;image.replaceWith(replacement)}},true);
// Retailer snapshots are edition-specific, not a live checkout feed.
function validOffer(offer){
 return !!(offer&&offer.retailer==="Amazon"&&offer.currency==="USD"&&["Kindle","Paperback","Mass Market Paperback","Hardcover","Audiobook","Audio CD"].includes(offer.format)&&/^\d{4}-\d{2}-\d{2}$/.test(offer.observedOn)&&Number.isFinite(new Date(offer.observedOn+"T12:00:00Z").getTime())&&(["unavailable","check"].includes(offer.kind)||(["price","from"].includes(offer.kind)&&Number.isSafeInteger(offer.amountCents)&&offer.amountCents>0)));
}
function bookOffers(b){
 return [b.retailerOffer,...(Array.isArray(b.retailerAlternatives)?b.retailerAlternatives:[])].filter(validOffer).filter((o,i,all)=>all.findIndex(a=>a.format===o.format)===i);
}
let selectedBookEdition=null;
function selectedOffer(b){
 const offers=bookOffers(b);return offers.find(o=>selectedBookEdition?.id===b.id&&selectedBookEdition.format===o.format)||offers[0]||null;
}
function offerLabel(o){
 if(o.kind==="unavailable")return "Check availability";
 if(o.kind==="check")return "See retailer price";
 return (o.estimated===true?"Approx. ":"")+(o.kind==="from"?"From ":"")+"US$"+(o.amountCents/100).toFixed(2);
}
function detailIcon(kind){
 const paths={globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c4 4 4 14 0 18M12 3c-4 4-4 14 0 18"/>',pages:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6M9 11h6M9 15h4"/>',series:'<rect x="4" y="5" width="6" height="14" rx="1"/><rect x="12" y="3" width="7" height="16" rx="1"/>',audio:'<path d="M3 13v-2a9 9 0 0 1 18 0v2M3 13h4v6H5a2 2 0 0 1-2-2zm18 0h-4v6h2a2 2 0 0 0 2-2z"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 17h2M14 17h2"/>',publisher:'<path d="M3 20h18M5 20V7l7-4 7 4v13M9 20v-5h6v5M9 9h.01M15 9h.01"/>'};
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+(paths[kind]||paths.pages)+'</svg>';
}
function editionURL(b,offer){
 if(!safe(b.amazon))return "";
 // Preserve the supplied product link for its original edition. Alternatives go to an honest retailer search, not an invented product ID.
 if(!offer||offer.format===b.retailerOffer?.format)return safe(b.amazon);
 return safe("https://www.amazon.com/s?"+new URLSearchParams({k:b.title+" "+b.author+" "+offer.format}));
}
function retailerPrice(b,offer=selectedOffer(b)){
 if(!offer)return '<div class="purchase-unpriced">See current pricing at the retailer</div>';
 const priced=["price","from"].includes(offer.kind);
 const price=priced?'<div class="edition-price" title="Indicative price. Confirm current price and delivery charges with the retailer." aria-label="'+esc(offerLabel(offer))+'">'+(offer.estimated===true?'<span class="price-from">Approx.</span>':"")+(offer.kind==="from"?'<span class="price-from">From</span>':"")+'<span class="price-currency">US$</span><span class="price-whole">'+Math.floor(offer.amountCents/100)+'</span><sup>'+String(offer.amountCents%100).padStart(2,"0")+'</sup></div>':'<div class="purchase-unpriced">'+esc(offerLabel(offer))+'</div>';
 return '<div class="purchase-price">'+price+(offer.condition==="used-very-good"?'<span class="price-condition">Used · Very good</span>':offer.condition==="used-like-new"?'<span class="price-condition">Used · Like new</span>':"")+'</div>';
}
function purchasePanel(b){
 const offer=selectedOffer(b),offers=bookOffers(b),details=b.bookDetails||{},href=editionURL(b,offer);
 return '<aside class="purchase-panel" aria-label="Book editions and purchase options"><div class="purchase-top"><div class="purchase-heading"><h2>Choose an edition</h2>'+(href?'<span class="retailer-name">Amazon</span>':"")+'</div>'+
 (offers.length?'<div class="edition-options" role="group" aria-label="Book format">'+offers.map(o=>'<button type="button" class="edition-option" data-edition="'+esc(o.format)+'" aria-pressed="'+(offer?.format===o.format)+'"><span>'+esc(o.format)+'</span><small>'+esc(offerLabel(o))+'</small></button>').join("")+'</div>':'<p class="edition-empty">Explore available formats'+(href?' on Amazon':' at the retailer')+'.</p>')+
 '<div class="edition-language">'+detailIcon("globe")+'<span>Language</span><strong>'+esc(details.language||"Check retailer")+'</strong></div></div>'+
 '<div class="purchase-body">'+retailerPrice(b,offer)+(href?'<a class="button amazon-button detail-amazon" href="'+href+'" target="_blank" rel="noopener noreferrer">'+(offer&&offer.format!==b.retailerOffer?.format?'Find this edition on Amazon':'View on Amazon')+'</a>':"")+
 '<button class="button outline detail-save" data-save="'+esc(b.id)+'">'+(local.saved[b.id]?"Saved to reading list":"Add to my reading list")+'</button>'+
 (safe(b.goodreads)?'<a class="goodreads-link" href="'+safe(b.goodreads)+'" target="_blank" rel="noopener noreferrer">View on Goodreads</a>':"")+'</div></aside>';
}
function bookFacts(b){
 const d=b.bookDetails||{},o=bookOffers(b)[0],facts=[];
 if(d.series)facts.push(["series",d.seriesPosition||"Series",d.series]);
 if(Number.isSafeInteger(d.pages)&&d.pages>0)facts.push(["pages",o?"Length · "+o.format:"Print length",d.pages+" pages"]);
 if(d.duration)facts.push(["audio","Listening length",d.duration]);
 facts.push(["globe","Language",d.language||"See retailer"]);
 if(d.publisher)facts.push(["publisher","Publisher",d.publisher]);
 if(d.narrator)facts.push(["audio","Narrator",d.narrator]);
 if(/^\d{4}-\d{2}-\d{2}$/.test(d.publicationDate||"")&&Number.isFinite(new Date(d.publicationDate+"T12:00:00Z").getTime()))facts.push(["calendar","Publication date",new Date(d.publicationDate+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"})]);
 if(o)facts.push(["pages","Featured format",o.format]);
 return '<div class="book-facts" aria-label="Book details">'+facts.map(([icon,label,value])=>'<div class="book-fact">'+detailIcon(icon)+'<span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join("")+'</div>';
}
function cleanPublicBookText(value){
 // Retain internal provenance in the catalog, never render standalone sourcing boilerplate to readers.
 return String(value||"").split(/\n\s*\n/).filter(p=>!/^\s*(?:Selection note based on|Synopsis based on|Read the publisher['’]s opening excerpt|Author['’]s book page(?:\s*·| and discussion questions)|Listing snapshot\s*·)/i.test(p)).join("\n\n");
}

function amazonButton(b,cls=""){return safe(b.amazon)?'<a class="button amazon-button '+cls+'" href="'+safe(b.amazon)+'" target="_blank" rel="noopener noreferrer" aria-label="View '+esc(b.title)+' on Amazon">View on Amazon</a>':""}
function starGlyph(fill){return '<span class="star-glyph" style="--fill:'+Math.max(0,Math.min(100,fill))+'%" aria-hidden="true"><span class="star-base">☆</span><span class="star-solid">★</span></span>'}
function ratingStars(b,extraClass=""){
 const personal=extraClass==="review-stars",readOnly=extraClass==="detail-stars",own=Number(local.publicRatings?.[b.id]||0),average=Object.hasOwn(communityAverages,b.id)?Number(communityAverages[b.id]):null;
 const value=personal?own:(average??0),label=personal?"Your public rating":!communityReady?"Community ratings unavailable":average===null?"Not yet rated by readers":"Community rating "+average.toFixed(1)+" out of 5";
 const stars=[1,2,3,4,5].map(n=>{
   const glyph=starGlyph((value-n+1)*100);
   return readOnly?'<span class="readonly-star">'+glyph+'</span>':'<button type="button" aria-label="'+esc("Rate "+b.title+" "+n+(n===1?" star":" stars"))+'" aria-pressed="'+(own===n?"true":"false")+'" title="'+esc(account?"Rate this book "+n+" out of 5":"Sign in to rate this book")+'" class="'+(personal&&own>=n?"active":"")+'" data-rating="'+n+'" data-book="'+esc(b.id)+'">'+glyph+'</button>'
 }).join("");
 return '<div class="book-stars '+extraClass+(personal?" personal-stars":" community-stars")+'" data-star-group="'+esc(b.id)+'" data-star-class="'+esc(extraClass)+'" role="group" aria-label="'+esc(label)+'">'+stars+(personal?'': '<span class="rating-number" aria-hidden="true">'+(communityReady&&average!==null?average.toFixed(1):"—")+'</span>')+'</div>';
}
function redrawStars(id){
 const b=findBook(id);if(!b)return;
 document.querySelectorAll("[data-star-group]").forEach(el=>{if(el.dataset.starGroup===id)el.outerHTML=ratingStars(b,el.dataset.starClass||"")});
}
function reviewEditor(b){
 if(!account)return '<div class="review-signin"><p>Share your rating and review with other readers.</p><a href="'+url("account")+'" class="button">Sign in to review</a> <a href="'+url("signup")+'" class="text-button review-join">Create an account</a></div>';
 const pub=local.publishedReviews?.[b.id],privateDraft=local.reviews[b.id]||"";
 return '<div class="review-editor"><h3>Your rating</h3>'+ratingStars(b,"review-stars")+(local.publicRatings?.[b.id]?'<button class="text-button remove-rating" type="button" data-remove-rating="'+esc(b.id)+'">Remove my rating</button>':"")+'<p class="review-note">Your star rating contributes anonymously to the community average.</p><label for="review-text">Your review</label><textarea id="review-text" maxlength="4000" placeholder="What did you think of this book?">'+esc(pub?.body||privateDraft)+'</textarea><p class="review-note">'+(pub?.hidden?"This review has been hidden by the editorial team.":pub?"Your review is public. You can edit or unpublish it.":privateDraft?"This is your private draft. It will only become public if you publish it.":"Your review will be visible to everyone when published.")+' Publishing or updating a review displays your @username to everyone. Do not include personal information.</p>'+(pub?.hidden?"":'<div class="review-actions"><button type="button" class="button" data-review="'+esc(b.id)+'">'+(pub?"Update public review":"Publish review")+'</button>'+(pub?'<button type="button" class="button outline" data-unpublish="'+esc(b.id)+'">Unpublish review</button>':"")+'</div>')+'</div>'
}
function communityReviewList(b){
 if(!publicReviewsReady)return '<p class="review-note">Reader reviews are temporarily unavailable.</p><button type="button" class="button outline" data-review-retry="'+esc(b.id)+'">Try again</button>';
 if(!publicReviews.length)return '<p class="review-note">No reader reviews yet. Be the first to share your thoughts.</p>';
 return '<div class="public-review-list">'+publicReviews.map(r=>{
   const subject=encodeURIComponent("Report a reader review");
   const message=encodeURIComponent("Book: "+b.title+"\nReview reference: "+r.id+"\nReason: ");
   const date=new Date(r.updatedAt).toLocaleDateString(undefined,{dateStyle:"medium"});
   const rating=Number(r.rating);
   const handle=r.username?"@"+r.username:"Verified reader";
   const author=r.username?'<a class="review-handle" href="'+url("reader",{username:r.username})+'">'+esc(handle)+'</a>':esc(handle);
   const likeLabel=r.likedByMe?"Unlike review":"Like review";
   return '<article class="public-review"><div class="review-head"><span class="review-avatar" aria-hidden="true">'+esc(r.username?r.username[0].toUpperCase():"R")+'</span><div><strong>'+author+'</strong><time datetime="'+esc(new Date(r.updatedAt).toISOString())+'">'+esc(date)+'</time></div>'+(rating>=1&&rating<=5?'<div class="review-vote" aria-label="'+rating+' out of 5 stars">'+[1,2,3,4,5].map(n=>starGlyph(rating>=n?100:0)).join("")+'</div>':"")+'</div><p class="public-review-body">'+esc(r.body)+'</p><div class="review-footer"><button type="button" class="review-like'+(r.likedByMe?" liked":"")+'" data-review-like="'+esc(r.id)+'" data-liked="'+(r.likedByMe?"true":"false")+'" aria-pressed="'+(r.likedByMe?"true":"false")+'" aria-label="'+esc(r.mine?"Your review":likeLabel)+'" '+(r.mine?"disabled":"")+'><span aria-hidden="true">'+(r.likedByMe?"♥":"♡")+'</span> '+Number(r.likes||0)+'</button><a class="report-review" href="mailto:hello@halcyonliterary.com?subject='+subject+'&amp;body='+message+'">Report review</a></div></article>'
 }).join("")+'</div>'+(reviewsMore?'<button type="button" class="button outline" data-review-more="'+esc(b.id)+'">Load more reviews</button>':"")
}
function refreshReviewPanel(id,editor=false){
 const b=findBook(id);if(!b||route!=="book"||q.get("id")!==id)return;
 const list=$("#public-review-list");if(list)list.innerHTML=communityReviewList(b);
 if(editor){const edit=$("#reader-review-editor");if(edit)edit.innerHTML=reviewEditor(b)}
}
function card(b){return '<article class="book-card"><a href="'+bookURL(b)+'"><span class="book-cover">'+cover(b)+'</span><h3>'+esc(b.title)+'</h3></a><div class="author">'+esc(b.author)+'</div>'+ratingStars(b)+'</article>'}
function mini(b){return '<article class="mini"><a class="mini-cover" href="'+bookURL(b)+'" aria-label="'+esc(b.title)+'">'+cover(b)+'</a><div class="mini-info"><a href="'+bookURL(b)+'"><h3>'+esc(b.title)+'</h3></a><p>'+esc(b.author)+'</p><strong>'+esc(b.genres[0]||"Book")+'</strong>'+ratingStars(b,"mini-stars")+'</div></article>'}
function authorCard(a){return '<a class="author-tile" href="'+authorURL(a)+'">'+avatar(a)+'<h3>'+esc(a.name)+'</h3></a>'}
let rcount=0;
function section(title,items,renderer,{compact=false,authors=false,view="",note=""}={}){let id="rail"+(++rcount);return '<section class="section '+(rcount===1?"first":"")+'"><div class="section-head"><div><h2>'+title+'</h2>'+(note?'<div class="subtle">'+esc(note)+'</div>':"")+'</div>'+(view?'<a class="view-all" href="'+view+'">View all</a>':"")+'</div><div class="rail-frame"><div class="rail '+(compact?"compact":authors?"authors":"")+'" id="'+id+'" tabindex="0" aria-label="'+esc(title.replace(/<[^>]+>/g,""))+'">'+(items.length?items.map(renderer).join(""):'<div class="empty">Nothing to show yet.</div>')+'</div><button class="rail-arrow previous" data-scroll="'+id+'" data-dir="-1" aria-label="Previous items" hidden>‹</button><button class="rail-arrow next" data-scroll="'+id+'" data-dir="1" aria-label="Next items" hidden>›</button></div></section>'}
function updateRails(){document.querySelectorAll(".rail-frame").forEach(frame=>{const rail=frame.querySelector(".rail"),prev=frame.querySelector(".previous"),next=frame.querySelector(".next");if(!rail||!prev||!next)return;
 const update=()=>{prev.hidden=rail.scrollLeft<3;next.hidden=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-3;const target=rail.querySelector(".book-cover,.author-avatar,.mini");if(target){const rect=target.getBoundingClientRect();frame.style.setProperty("--arrow-top",Math.round(rect.top-frame.getBoundingClientRect().top+rect.height/2)+"px")}};
 rail.addEventListener("scroll",update,{passive:true});update();requestAnimationFrame(update);
 })}window.addEventListener("resize",()=>{document.querySelectorAll(".rail").forEach(r=>r.dispatchEvent(new Event("scroll")))});
function tile(title,sub,href){
 const kind=/blast|event|spotlight/i.test(title)?"blast":/discussion|planner|reading group|book club resources|plan your reading/i.test(title)?"planner":/choose a book|reading list|community/i.test(title)?"club":"editorial";
 return '<a class="image-tile photo-tile tile-'+kind+'" href="'+href+'"><div class="tile-copy"><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></div></a>'
}
function plusPhoto(){const books=data.books.filter(b=>b.plusFeatured);return '<div class="plus-visual"><img class="plus-background" src="/redesign/picked-plus-books.webp" alt="Physical mockups of Harbinger: The Prophet’s Game and The Wedding People beside a tablet and phone" width="1800" height="600"><div class="tablet-screen" aria-label="Four bestselling book covers">'+books.map(b=>cover(b)).join("")+'</div><div class="phone-screen">'+(books[0]?cover(books[0]):"")+'</div></div>'}
const homeGenreIcons={"Romance":"romance","Fantasy":"fantasy","Mystery & Thriller":"thriller","Historical Fiction":"historical","Literary Fiction":"literary","Horror & Science Fiction":"horror-scifi","Young Adult":"young-adult","Nonfiction":"nonfiction","Memoir & Biography":"memoir","Faith & Spirituality":"spirituality"};
function homeGenres(){
 return '<section class="section home-genres" aria-labelledby="home-genre-heading"><div class="section-head"><h2 id="home-genre-heading">Browse by genre</h2><a href="'+url("catalog")+'">All books</a></div><div class="home-genre-grid">'+F.concat(N).map(g=>'<a class="home-genre" href="'+url("catalog",{genre:g})+'"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="/redesign/homepage-genre-icons.svg?v=1#'+homeGenreIcons[g]+'"></use></svg><span>'+esc(g)+'</span></a>').join("")+'</div></section>';
}
function homeUnique(books){
 const seen=new Set();return books.filter(b=>{const key=b.title.toLowerCase()+"|"+b.author.toLowerCase();if(seen.has(key))return false;seen.add(key);return true});
}
function homeEditorialPool(books=data.books){
 const preferred=["legacy-006","legacy-008","legacy-005","legacy-002","oct2026-falling-like-snow","legacy-001","legacy-003","legacy-004","legacy-007","legacy-018"];
 const qualifying=b=>b.image&&b.editorial&&b.description&&!b.blastSlug;
 return homeUnique([...preferred.map(id=>books.find(b=>b.id===id)).filter(b=>b&&qualifying(b)),...books.filter(qualifying)]);
}
// A genre-specific editorial rotation. The first week includes the author's requested
// spotlight books; sponsorship is shown separately on any paid placement.
const homeWeeklyRotation={
 "Romance":["blast-christmas-key","legacy-008","legacy-098","legacy-096"],
 "Fantasy":["blast-immortals-lie","legacy-006","legacy-020","legacy-129"],
 "Mystery & Thriller":["a6034210-8a8a-4da6-bf61-6dfe988e2b71","blast-story-bad","seed-generals-wife-suzanne","legacy-079"],
 "Historical Fiction":["legacy-128","blast-solomon-accountant","legacy-099","legacy-124"],
 "Literary Fiction":["legacy-016","legacy-125","legacy-119","legacy-115"],
 "Horror & Science Fiction":["blast-geecee","legacy-010","legacy-009","oct2026-stellar-smoke"],
 "Young Adult":["oct2026-falling-like-snow","legacy-129","legacy-109"],
 "Nonfiction":["legacy-018","seed-meditation-laurent","legacy-004","legacy-130"],
 "Memoir & Biography":["seed-avalanche-dorota","legacy-005","legacy-130","legacy-014"],
 "Faith & Spirituality":["legacy-001","legacy-013","legacy-011","legacy-014"]
};
function homeWeeklyBooks(books=data.books,now=Date.now()){
 const week=Math.max(0,Math.floor((now-Date.UTC(2026,11,28))/604800000));
 const used=new Set(),seen=new Set(),chosen=[];
 for(const genre of F.concat(N)){
  const available=b=>b&&b.image&&b.description&&b.genres.includes(genre)&&!used.has(b.id)&&!seen.has(b.title.toLowerCase()+"|"+b.author.toLowerCase());
  const shortlist=(homeWeeklyRotation[genre]||[]).map(id=>books.find(b=>b.id===id)).filter(b=>b&&b.genres.includes(genre)&&b.image&&b.description);
  const start=shortlist.length?week%shortlist.length:0;
  const ordered=[...shortlist.slice(start),...shortlist.slice(0,start),...books.filter(available)];
  const book=ordered.find(available);
  if(book){chosen.push({genre,book});used.add(book.id);seen.add(book.title.toLowerCase()+"|"+book.author.toLowerCase())}
 }
 return chosen;
}
function homeWeeklyCard({genre,book:b}){
 return '<article class="mini home-weekly-card" data-weekly-genre="'+esc(genre)+'"><a class="mini-cover" href="'+bookURL(b)+'" aria-label="'+esc(b.title)+'">'+cover(b)+'</a><div class="mini-info"><a href="'+bookURL(b)+'"><h3>'+esc(b.title)+'</h3></a><p>'+esc(b.author)+'</p><strong>'+esc(genre)+'</strong>'+ratingStars(b,"mini-stars")+(b.blastSlug?'<span class="home-sponsored">Sponsored spotlight</span>':"")+'</div></article>';
}
function homeEditorialCard(b){
 return '<article class="home-editorial-book"><a href="'+bookURL(b)+'"><span class="book-cover home-editorial-cover">'+cover(b)+'</span><h3>'+esc(b.title)+'</h3><span class="author">'+esc(b.author)+'</span></a></article>';
}
function homeOpening(pool){
 const weekly=homeWeeklyBooks(),ids=new Set(weekly.map(x=>x.book.id));
 const picks=pool.filter(b=>!ids.has(b.id)).slice(0,24);
 return section("Book of the Week",weekly,homeWeeklyCard,{compact:true}).replace('class="section ','class="section home-weekly-shelf ')+
 section("Editor’s picks",picks,homeEditorialCard).replace('class="section ','class="section home-editorial-shelf ');
}
function homeDealOffer(b){
 // A paid membership or unverified, approximate, used-only, or from-price offer is not a confirmed purchase price.
 return bookOffers(b).filter(o=>o.kind==="price"&&!o.estimated&&!o.condition&&o.amountCents<500).sort((a,b)=>a.amountCents-b.amountCents)[0]||null;
}
function homeShelfCard(b){
 const item=card(b);
 return b.blastSlug?item.replace('</article>','<span class="home-sponsored">Sponsored spotlight</span></article>'):item;
}
function homeDealCard(b){
 const offer=homeDealOffer(b);
 return homeShelfCard(b).replace('</article>','<p class="home-deal-price"><strong>'+esc(offerLabel(offer))+'</strong><span>'+esc(offer.format)+'</span></p></article>');
}
function homeDiscoverCard(title,description,link,img,linkText){
 return '<a class="home-discovery-card" href="'+link+'"><img src="'+img+'" alt="" loading="lazy" width="400" height="270"><div><h3>'+esc(title)+'</h3><p>'+esc(description)+'</p><span>'+esc(linkText)+'</span></div></a>';
}
// Current campaign is separate from the evergreen sponsored archive.
const chapterDate="2027-01-01";
function currentChapterBooks(){return blastFirst(data.books.filter(b=>b.blastSlug&&b.blastDate===chapterDate))}
function chapterBookTile(b){return '<a class="chapter-book" href="'+blastLink(b.blastSlug)+'"><span class="chapter-cover">'+cover(b)+'</span><span class="chapter-book-copy"><small>'+esc(b.genres[0])+'</small><strong>'+esc(b.title)+'</strong><span>'+esc(b.author)+'</span><b>Read spotlight ›</b></span></a>'}
function chapterFeatured(homepage=false){
 const books=currentChapterBooks();if(!books.length)return "";
 return '<section class="chapter-feature" aria-label="The First Chapter 2027"><div class="chapter-intro"><p class="lisa-eyebrow">January 1 · Sponsored author spotlight</p><'+(homepage?"h1":"h2")+'>The First Chapter 2027</'+(homepage?"h1":"h2")+'><div class="chapter-author"><img src="/redesign/lisa-maxvill/portrait.webp" alt="Lisa Maxvill"><div><span>Featured author</span><a href="'+url("author",{id:"lisa-maxvill"})+'">Lisa Maxvill</a></div></div><a class="chapter-watch" href="'+url("events")+'#lisa-author-video">Watch Lisa’s author spotlight · 2:11 ›</a></div><div class="chapter-books">'+books.map(chapterBookTile).join("")+'</div></section>';
}
function lisaVideoFeature(){
 const books=currentChapterBooks();if(!books.length)return "";
 return '<section class="section lisa-event" id="lisa-author-video"><div class="section-head"><h2>Watch Lisa’s author spotlight</h2><span class="lisa-eyebrow">Recorded author video</span></div><div class="lisa-event-grid"><div class="lisa-video"><video controls playsinline preload="none" poster="/redesign/lisa-maxvill/video-poster.jpg" src="/redesign/lisa-maxvill/author-spotlight.mp4" aria-label="Lisa Maxvill author spotlight video"></video><p>Author-supplied video · Reader Intelligence Book Club · 2:11</p></div><div class="lisa-video-books"><p class="lisa-eyebrow">Sponsored author spotlight</p><h3>Explore Lisa Maxvill’s books</h3>'+books.map(chapterBookTile).join("")+'</div></div></section>';
}
function home(){
 const pool=homeEditorialPool(),cur=hiddenBooks().filter(b=>!b.blastSlug),best=data.books.filter(b=>b.bestselling).sort((a,b)=>Number(!!a.plusFeatured)-Number(!!b.plusFeatured)),recent=[...data.books].sort((a,b)=>String(b.featured_date).localeCompare(String(a.featured_date))).slice(0,15),authors=[...data.authors.filter(a=>a.blastSlug),...data.authors.filter(a=>!a.blastSlug&&a.photo)],deals=homeUnique(data.books.filter(b=>homeDealOffer(b))),sponsored=blastFirst(data.books.filter(b=>b.blastSlug&&b.blastDate!==chapterDate));
 root.innerHTML='<div class="wrap reader-home">'+chapterFeatured(true)+homeOpening(pool)+homeGenres()+
 (deals.length?section("Book deals under $5",deals,homeDealCard,{note:"Indicative US prices · Check the retailer for current offers"}):"")+
 section("Hidden Gems",cur,mini,{compact:true,view:url("hidden")})+
 section("New releases &amp; recent picks",recent,homeShelfCard,{view:url("catalog",{recent:"yes"})})+
 section("Best-selling authors",best,homeShelfCard,{view:url("catalog",{best:"yes"})})+
 '<section class="section home-reader-tools" aria-label="Your reading life"><div class="home-tool home-plus-tool"><div><h2>Picked <em>Plus</em></h2><p>Exclusive recommendations and first access to curated selections.</p></div><a class="button" href="'+url("plus")+'">Explore Picked Plus</a></div><div class="home-tool"><div><h2>A reading list of your own.</h2><p>Save discoveries and keep track of what you want to read.</p></div><a class="button outline" href="'+url(account?"library":"signup")+'">'+(account?"My reading lists":"Create your free account")+'</a></div></section>'+
 communityHomePanel()+
 '<section class="section home-discovery"><div class="section-head"><h2>Read, connect &amp; discover</h2></div><div class="home-discovery-grid">'+homeDiscoverCard("Book clubs","Find a reading group, choose books together and share reading ideas.",url("club"),"/redesign/homepage-book-club.webp","Explore book clubs")+homeDiscoverCard("Behind the book","Discover the people behind the stories, explore their profiles and find more of their books.",url("authors"),"/redesign/homepage-behind-book.webp","Meet the authors")+'</div></section>'+
 section("Discover new authors",authors,authorCard,{authors:true,view:url("authors")})+
 (sponsored.length?section("Previous author spotlights",sponsored,homeShelfCard,{view:blastLink(),note:"Sponsored book spotlights"}):"")+
 authorHomePanel()+
 '<section class="section home-events"><div class="section-head"><h2>Events &amp; resources</h2><a href="'+url("events")+'">View events</a></div><div class="home-events-grid"><a href="'+blastLink()+'"><strong>The First Chapter 2027</strong><span>Explore featured books and authors.</span></a><a href="'+clubResource("book-club-reading-planner")+'"><strong>Book club resources</strong><span>Plan your next reading group.</span></a><a href="'+url("catalog",{featured:"yes"})+'"><strong>Featured books</strong><span>Explore our latest selections.</span></a></div></section>'+
 lisaVideoFeature()+
 '<section class="section home-newsletter"><div><h2>The reader letter</h2><p>Curated book recommendations, author spotlights and reading lists in your inbox.</p></div><a class="button" href="'+url("plus")+'#reader-letter">Join our free newsletter</a></section></div>';
}
function findBook(id){return data.books.find(b=>b.id===id)}
function crumbs(b){let g=b.genres[0]||"Books";return '<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="./">Home</a> › <a href="'+url("catalog")+'">All books</a> › <a href="'+url("catalog",{genre:g})+'">'+esc(g)+'</a>'+(b.tag?' › <a href="'+url("catalog",{genre:g,sub:b.tag})+'">'+esc(b.tag)+'</a>':"")+'</nav>'}
function detail(){
 const b=findBook(q.get("id"));if(!b)return missing();
 const a=authorFor(b),other=data.books.filter(t=>t.author===b.author&&t.id!==b.id),related=data.books.filter(t=>t.id!==b.id&&t.genres.some(g=>b.genres.includes(g))).slice(0,15),content=cleanPublicBookText(b.description||b.hook||"A description is not yet available for this title. See the retailer listing for further details."),review=cleanPublicBookText(b.editorial),offer=selectedOffer(b);
 const author=a?'<div class="detail-author-card"><h3>Follow the author</h3><div class="detail-author-row"><a class="detail-author-profile" href="'+authorURL(a)+'">'+avatar(a)+'<span>'+esc(a.name)+'</span></a><button data-follow="'+esc(a.id)+'" class="button outline">'+(local.following[a.id]?"Following":"Follow")+'</button></div></div>':"";
 root.innerHTML='<div class="wrap detail">'+crumbs(b)+'<div class="detail-grid"><div class="detail-media"><div class="detail-cover">'+cover(b)+'</div>'+author+'</div><div class="detail-info"><h1>'+esc(b.title)+'</h1><p class="byline">By '+(a?'<a href="'+authorURL(a)+'">'+esc(b.author)+'</a>':esc(b.author))+'<span class="detail-format-label" id="detail-format-label">'+(offer?'Format: '+esc(offer.format):"")+'</span>'+(b.blastSlug?'<span class="detail-format-label">Sponsored spotlight</span>':"")+'</p><div class="meta-row">'+ratingStars(b,"detail-stars")+'</div><div class="description" id="description">'+esc(content)+'</div>'+(b.blastSlug&&b.blastDate===chapterDate?'<p><a class="button outline" href="'+blastLink(b.blastSlug)+'">Read full author spotlight</a></p>':"")+bookFacts(b)+'</div><div class="detail-purchase" id="detail-purchase">'+purchasePanel(b)+'</div></div><div class="detail-lower"><div>'+(review?'<h2>Why we picked it</h2><p class="description">'+esc(review)+'</p>':"")+'<section class="review-panel" id="reviews"><h2>Reader reviews</h2><div id="public-review-list" aria-live="polite">'+communityReviewList(b)+'</div><div class="reader-review-editor" id="reader-review-editor">'+reviewEditor(b)+'</div></section></div></div>'+(other.length?section("More from "+esc(b.author),other,card):"")+section("Related books",related,card)+'</div>';
 const purchase=$("#detail-purchase");
 purchase.addEventListener("click",e=>{
  const button=e.target.closest("button[data-edition]");if(!button)return;
  const format=button.dataset.edition;if(!bookOffers(b).some(o=>o.format===format))return;
  selectedBookEdition={id:b.id,format};
  purchase.innerHTML=purchasePanel(b);
  $("#detail-format-label").textContent="Format: "+format;
  [...purchase.querySelectorAll("[data-edition]")].find(el=>el.dataset.edition===format)?.focus();
 });
}

function authorPage(){let a=data.authors.find(a=>a.id===q.get("id"));if(!a)return missing();let books=blastFirst(data.books.filter(b=>b.author===a.name)),featured=books.find(b=>b.blastSlug)||books.find(b=>b.bestselling)||books[0];root.innerHTML='<div class="wrap"><nav class="breadcrumbs"><a href="./">Home</a> › <a href="'+url("authors")+'">Authors</a> › '+esc(a.name)+'</nav><div class="author-head"><div class="author-intro">'+avatar(a)+'<h1>'+esc(a.name)+'</h1><p>'+esc(a.genres.join(" · "))+'</p><button class="button outline" data-follow="'+esc(a.id)+'">'+(local.following[a.id]?"Following":"Follow author")+'</button></div>'+(featured?'<a class="author-feature" href="'+bookURL(featured)+'">'+cover(featured)+'<div><span class="pill">'+(featured.bestselling?"Featured bestselling author":"Featured book")+'</span><h2>'+esc(featured.title)+'</h2><p>'+esc(featured.hook||featured.genres.join(" · "))+'</p><strong>Explore the book ›</strong></div></a>':"")+'</div>'+(a.bio?'<div class="author-bio"><h2>About '+esc(a.name)+'</h2><p>'+esc(a.bio)+'</p></div>':"")+(a.blastSlug?'<a class="legacy spotlight-link" href="'+blastLink(a.blastSlug)+'">Read the sponsored spotlight</a>':"")+(a.feature?'<a class="legacy" href="'+featureLink(a.feature)+'">Read original feature</a>':"")+'<section class="section"><div class="section-head"><h2>All books</h2></div><div class="grid-books">'+books.map(card).join("")+'</div></section><section class="section"><h2>Author profile</h2><p class="page-note">Author claiming will open after identity verification and moderation are implemented. Reader activity will stay connected to this profile ID.</p></section></div>'}
function catalogue(hidden=false){const genre=q.get("genre")||"",sub=q.get("sub")||"",search=q.get("search")||"",recent=q.get("recent"),best=q.get("best"),featured=q.get("featured");let title=hidden?(genre?genre+" · Hidden Gems":"Hidden Gems"):genre|| (best?"Best-selling authors":recent?"New releases & recent picks":featured?"Featured books":"All books");root.innerHTML='<div class="wrap section catalog-head"><h1>'+esc(title)+'</h1><p>'+(hidden?"Explore sponsored selections and other editorial discoveries.": "Find your next read in the existing Picked by Halcyon catalog.")+'</p><div class="filters"><input id="filtertext" aria-label="Search collection" placeholder="Search titles and authors" value="'+esc(search)+'"><select aria-label="Genre" id="filtergenre"><option value="">All genres</option>'+F.concat(N).map(g=>'<option '+(genre===g?"selected":"")+'>'+esc(g)+'</option>').join("")+'</select><select aria-label="Sort" id="sort"><option value="editorial">Editorial order</option><option value="title">Title A–Z</option><option value="recent">Recently featured</option></select></div>'+(sub?'<p class="page-note">Subcategory: '+esc(sub)+'</p>':"")+'<p id="resultcount"></p><div id="grid" class="grid-books"></div></div>';function render(){let t=$("#filtertext").value.toLowerCase(),g=$("#filtergenre").value;let list=data.books.filter(b=>(!t||(b.title+" "+b.author).toLowerCase().includes(t))&&(!g||b.genres.includes(g))&&(!sub||String(b.tag||"").toLowerCase().includes(sub.toLowerCase()))&&(!best||b.bestselling)&&(!featured||isFeaturedBook(b))&&(!hidden||isHiddenGem(b)));let sort=$("#sort").value;list=blastFirst(list);if(sort==="title")list.sort((a,b)=>a.title.localeCompare(b.title));if(sort==="recent"||recent)list.sort((a,b)=>String(b.featured_date).localeCompare(String(a.featured_date)));$("#resultcount").textContent=list.length+" books";$("#grid").innerHTML=list.length?list.map(card).join(""):'<div class="empty">No matching books yet.</div>'}["#filtertext","#filtergenre","#sort"].forEach(id=>$(id).addEventListener("input",render));render()}
function allAuthors(){root.innerHTML='<div class="wrap section catalog-head"><h1>All authors</h1><div class="filters"><input placeholder="Search author names" id="authorsearch" aria-label="Search authors"></div><p id="authorcount"></p><div id="authorgrid" class="grid-authors"></div></div>';function render(){let t=$("#authorsearch").value.toLowerCase(),a=data.authors.filter(a=>a.name.toLowerCase().includes(t));$("#authorcount").textContent=a.length+" authors";$("#authorgrid").innerHTML=a.map(authorCard).join("")}$("#authorsearch").addEventListener("input",render);render()}
function library(){let authors=data.authors.filter(a=>local.following[a.id]);const shelves=[["want","Want to read"],["reading","Currently reading"],["read","Finished"]];root.innerHTML='<div class="wrap section catalog-head"><h1>My reading lists</h1><p class="page-note">'+(account?"Your lists are synced to your reader account.":"Your current lists are stored on this device. <a href='"+url("account")+"'>Sign in</a> to sync them across devices.")+'</p>'+(account?goalSummary():'<a class="button" href="'+url("signup")+'">Create your free reader account</a>')+shelves.map(([key,label])=>{let books=data.books.filter(b=>local.saved[b.id]===key);return '<section class="section shelf-section"><div class="section-head"><h2>'+label+'</h2><a href="'+url("catalog")+'">Discover books</a></div><div class="saved-list">'+(books.length?books.map(b=>'<div>'+card(b)+'<label class="shelf-label">Reading status<select data-shelf="'+esc(b.id)+'">'+shelves.map(([v,l])=>'<option value="'+v+'" '+(v===key?"selected":"")+'>'+l+'</option>').join("")+'<option value="remove">Remove from list</option></select></label></div>').join(""):'<div class="empty">No books in this list yet.</div>')+'</div></section>'}).join("")+'<section class="section"><div class="section-head"><h2>Authors you follow</h2></div><div class="grid-authors">'+(authors.length?authors.map(authorCard).join(""):'<div class="empty">Follow authors from their profile.</div>')+'</div></section></div>'}
function accountPage(){
 const verify=new URLSearchParams(location.hash.slice(1)).get("verify");
 if(verify){root.innerHTML='<div class="wrap account-area"><div class="account-card"><h1>Confirm your sign-in</h1><p>Use your one-time link to securely open your reader account.</p><button class="button" id="verify-link">Sign in</button><p id="account-status" role="status"></p><a href="'+url("account")+'">Request a new link</a></div></div>';
  $("#verify-link").onclick=async()=>{let btn=$("#verify-link");btn.disabled=true;try{applySession(await readerAPI("verify",{token:verify}));history.replaceState(null,"",url("account"));header();goAfterSignIn();notify("Signed in successfully")}catch(e){$("#account-status").textContent=e.message;btn.disabled=false}};return}
 if(account&&["confirmed","books","goal"].includes(account.stage)){location.replace(url("onboarding"));return}
 if(account){readerDashboard();return}
 signInForm();
}
function simple(){let t={account:["Reader account","Reader accounts, sign-in and secure synced libraries are the next development phase. You can try the local reading list now.",[["Try my reading list","Preview only",url("library")]]],plus:["Picked Plus","Discover a reading experience built around the books you love.",[["Explore our book collection","Find your next read",url("catalog")],["Plan your reading","Build a list",url("library")]]],club:["Book Club","Resources for meaningful reading conversations.",[["Discussion questions","Ideas for your group",clubResource("book-club-discussion-questions")],["Reading planner","Plan your next gathering",clubResource("book-club-reading-planner")],["Choose a book","Find a book for your club",clubResource("how-to-choose-a-book-club-book")]]],events:["Events","Stay up to date with existing events and editorial activities.",[["The First Chapter 2027","Featured authors and books",blastLink()],["Spotlight samples","See website and newsletter examples",blastLink("book-blast")]]],news:["News & Press","Read existing editorial coverage and recommendations.",[["Editorial picks","Browse featured books",url("catalog",{featured:"yes"})],["New releases & recent picks","Latest editorial selections",url("catalog",{recent:"yes"})],["Events","Book discovery events",url("events")]]]}[route];if(!t)return missing();root.innerHTML='<div class="wrap section catalog-head"><h1>'+esc(t[0])+'</h1><p>'+esc(t[1])+'</p><section class="section"><div class="tiles">'+t[2].map(x=>tile(...x)).join("")+'</div></section>'+(route==="plus"?'<section class="section"><div class="section-head"><h2>Discover our bestselling picks</h2></div><div class="grid-books plus-book-grid">'+data.books.filter(b=>b.plusFeatured).map(card).join("")+'</div></section>':'')+'</div>'}
function missing(){root.innerHTML='<div class="wrap section"><h1>Page not found</h1><a href="./">Return to the homepage</a></div>'}
function render(){
 const privatePage=["library","account","connections","signup","onboarding","notifications","goal"].includes(route);
 if(privatePage||location.hostname!=="picked.halcyonliterary.com"){
  const robots=document.createElement("meta");robots.name="robots";robots.content="noindex,follow";document.head.append(robots);
 }else{
  const canonical=document.createElement("link"),target=new URL("/",location.origin);
  canonical.rel="canonical";
  if(route!=="home")target.searchParams.set("view",route);
  for(const key of ["id","slug","genre","featured","username"])if(q.has(key))target.searchParams.set(key,q.get(key));
  canonical.href=target.href;document.head.append(canonical);
 }
 const label=({book:data.books.find(b=>b.id===q.get("id"))?.title,author:data.authors.find(a=>a.id===q.get("id"))?.name,catalog:q.get("genre")||"Book catalog",authors:"Authors",club:"Book clubs",community:"Reader community",hidden:"Hidden gems",events:"Events"})[route];
 if(label)document.title=label+" | Picked by Halcyon";
 rcount=0;switch(route){case "events":eventsPage();break;case "home":home();loadCommunityHome();break;case "community":communityPage();break;case "plus":plusPage();break;case "for-authors":forAuthorsPage();break;case "club":clubPage();break;case "blast":migratedPage("blast");break;case "club-resource":migratedPage("club-resource");break;case "feature":migratedPage("feature");break;case "info":migratedPage("info");break;case "book":detail();break;case "author":authorPage();break;case "catalog":catalogue();break;case "hidden":catalogue(true);break;case "authors":allAuthors();break;case "library":library();break;case "account":accountPage();break;case "reader":publicReaderPage();break;case "connections":readerConnectionsPage();break;case "signup":signup();break;case "onboarding":onboarding();break;case "notifications":notificationsPage();break;case "goal":if(accountReady())goalForm();else location.replace(url("account"));break;default:simple()}updateRails()}
async function changeBook(id,patch){if(account){local=(await readerAPI("book",{id,...patch})).state;header();return}if("shelf" in patch){if(patch.shelf)local.saved[id]=patch.shelf;else delete local.saved[id]}if("rating" in patch)local.ratings[id]=patch.rating;if("review" in patch)local.reviews[id]=patch.review;persist()}
async function changeFollow(id,follow){if(account){local=(await readerAPI("follow",{id,follow})).state;return}if(follow)local.following[id]=true;else delete local.following[id];persist()}
document.addEventListener("click",async e=>{const t=e.target.closest("button");if(!t)return;
 if(t.dataset.scroll){let el=document.getElementById(t.dataset.scroll);el?.scrollBy({left:el.clientWidth*.95*Number(t.dataset.dir),behavior:"smooth"});return}
 if(!(t.dataset.save||t.dataset.follow||t.dataset.rating||t.dataset.review||t.dataset.unpublish||t.dataset.removeRating||t.dataset.reviewMore||t.dataset.reviewRetry||t.dataset.reviewLike)||busy)return;
 busy=true;t.disabled=true;
 try{
  if(t.dataset.save){const id=t.dataset.save;await changeBook(id,{shelf:local.saved[id]?null:"want"});notify(local.saved[id]?"Added to your reading list":"Removed from reading list");render()}
  if(t.dataset.follow){const id=t.dataset.follow;await changeFollow(id,!local.following[id]);notify(local.following[id]?"Author followed":"Author unfollowed");render()}
  if(t.dataset.rating||t.dataset.removeRating){
    if(!account){notify("Sign in to add your rating.");location.href=url("account");return}
    const id=t.dataset.book||t.dataset.removeRating,rating=t.dataset.removeRating?null:Number(t.dataset.rating);
    const result=await readerAPI("community-rate",{id,rating});local={...emptyState(),...result.state};communityReady=true;
    if(result.average==null)delete communityAverages[id];else communityAverages[id]=result.average;
    // Only redraw star groups for this title; preserve the user's unfinished review draft.
    const draft=$("#review-text")?.value;
    if(route==="book"&&q.get("id")===id){try{await loadPublicReviews(id);refreshReviewPanel(id,true);if(draft!==undefined&&$("#review-text"))$("#review-text").value=draft}catch{refreshReviewPanel(id,true);if(draft!==undefined&&$("#review-text"))$("#review-text").value=draft}}
    redrawStars(id);notify(rating==null?"Your public rating was removed":"Your rating has been counted");
  }
  if(t.dataset.review||t.dataset.unpublish){
    if(!account){location.href=url("account");return}
    const id=t.dataset.review||t.dataset.unpublish,publish=!!t.dataset.review;
    const review=$("#review-text")?.value.trim()||"";
    if(publish&&!review){notify("Write a review before publishing.");return}
    const result=await readerAPI("community-review",{id,publish,review});local={...emptyState(),...result.state};
    publicReviews=result.reviews;reviewsMore=result.hasMore;reviewPage=0;publicReviewsReady=true;refreshReviewPanel(id,true);
    notify(publish?"Your review is now public":"Your review is no longer public");
  }
  if(t.dataset.reviewLike){
    if(!account){notify("Sign in to like a review.");location.href=url("account");return}
    const id=t.dataset.reviewLike,result=await readerAPI("review-like",{id,like:t.dataset.liked!=="true"});
    publicReviews=publicReviews.map(r=>r.id===id?{...r,likes:result.likes,likedByMe:result.likedByMe}:r);
    refreshReviewPanel(q.get("id"));
  }
  if(t.dataset.reviewMore||t.dataset.reviewRetry){
    const id=t.dataset.reviewMore||t.dataset.reviewRetry;await loadPublicReviews(id,t.dataset.reviewMore?reviewPage+1:0,!!t.dataset.reviewMore);refreshReviewPanel(id);
  }
 }catch(e){notify(e.message)}finally{busy=false;t.disabled=false}
});
document.addEventListener("change",async e=>{let t=e.target;if(!t.dataset.shelf||busy)return;busy=true;t.disabled=true;try{await changeBook(t.dataset.shelf,{shelf:t.value==="remove"?null:t.value});notify("Reading list updated");render()}catch(e){notify(e.message);render()}finally{busy=false;t.disabled=false}});
// A previously cached HTML shell may not yet include the new page script.
async function bootRedesign(){
 if(typeof blastLink==="undefined"){
   await new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="reader-pages.js?v=lisa-20270101";script.onload=resolve;script.onerror=reject;document.head.append(script)});
 }
 if(typeof communityPage==="undefined"){
   await new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="reader-community.js?v=20261231-catalog-batch18";script.onload=resolve;script.onerror=reject;document.head.append(script)});
 }
 header();footer();
 const [d]=await Promise.all([fetch("/redesign/catalog.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Catalog unavailable");return r.json()}),loadSession(),initPublicCommunity()]);
 data=enrichCatalog(d);header();render();
}
bootRedesign().catch(e=>{root.innerHTML='<div class="wrap error">Could not load the catalog. Please refresh.</div>';console.error(e)});
// Email links opened while the same account URL is already displayed change only the fragment.
window.addEventListener("hashchange",()=>{if(route==="account"&&data.books.length)render()});
