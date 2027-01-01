"use strict";
const blastLink=(slug="directory")=>url("blast",{slug});
const clubResource=slug=>url("club-resource",{slug});
const featureLink=path=>url("feature",{slug:String(path||"").split("/").filter(Boolean).at(-1).replace(/\.html$/,"")});
const infoLink=slug=>url("info",{slug});
function pageField(id,label,type="text",attrs=""){return '<label class="page-field" for="'+id+'"><span>'+esc(label)+'</span><input type="'+type+'" id="'+id+'" name="'+id+'" '+attrs+'></label>'}
// Evergreen author collection. A featured book is also an ordinary
// catalog record, so all cards, filters, rating/review and reading-list actions
// use the same stable book ID. The directory opens the approved spotlight.
function blastDirectory(){
 const books=blastFirst(data.books.filter(b=>b.blastSlug&&b.blastDate!==chapterDate));
 document.title="The First Chapter 2027 | Picked by Halcyon";
 root.innerHTML=legacyNav("blast","directory")+'<div class="wrap blast-directory">'+chapterFeatured(true)+lisaVideoFeature()+'<section class="section blast-shelf"><div class="section-head"><h2>Previous author spotlights</h2></div><p class="sponsorship-note">Explore sponsored author spotlights from December 2026.</p><div class="blast-cover-grid">'+books.map(b=>'<a class="blast-cover-card" href="'+blastLink(b.blastSlug)+'" aria-label="'+esc(b.title+" by "+b.author+" — open sponsored spotlight")+'"><span class="blast-cover-art">'+cover(b)+'</span></a>').join("")+'</div></section></div>';
}
function eventsPage(){
 document.title="Events & resources | Picked by Halcyon";
 root.innerHTML='<div class="wrap section catalog-head"><h1>Events &amp; resources</h1>'+lisaVideoFeature()+'<section class="section"><div class="tiles">'+tile("The First Chapter 2027","Featured authors and books",blastLink())+tile("Book club resources","Plan your next reading group",clubResource("book-club-reading-planner"))+tile("Featured books","Explore our latest selections",url("catalog",{featured:"yes"}))+'</div></section></div>';
 if(location.hash==="#lisa-author-video")requestAnimationFrame(()=>document.getElementById("lisa-author-video")?.scrollIntoView());
}
function authorHomePanel(){
 return '<section class="section author-home"><div class="author-home-copy"><h2>For authors</h2><p>Introduce your book to readers through a dedicated spotlight, author profile and a feature in The First Chapter 2027 newsletter.</p><a class="button" href="'+url("for-authors")+'">Submit your book</a></div><div class="author-home-price"><span>The First Chapter 2027</span><strong>$25</strong><span>USD per book</span><a href="'+url("for-authors")+'">View what’s included</a></div></section>';
}
function forAuthorsPage(){
 document.title="Book Promotion Services for Authors & Pricing | Picked by Halcyon";
 const description=document.querySelector('meta[name="description"]')||document.createElement("meta");
 description.name="description";
 description.content="Compare book promotion prices at Picked by Halcyon. Explore sponsored book placements, author profiles, newsletter features, video trailers and the $25 entry for The First Chapter 2027.";
 document.head.append(description);
 const services=[
  [
    "Sponsored homepage placement",
    "$149/week",
    "Introduce your book to readers as they browse the homepage. For seven days, your sponsored card features the cover, a short introduction and a link to your book page."
  ],
  [
    "Featured author profile",
    "$99/month",
    "Give readers a place to explore your work. Your featured profile brings together your portrait, biography, published titles and website link for a month."
  ],
  [
    "Sponsored genre placement",
    "$79/week",
    "Reach readers who already browse your genre. We’ll help you choose a relevant shelf and feature your cover, a short pitch and a book link there for seven days."
  ],
  [
    "Book of the Week sponsorship",
    "$199",
    "Give one title a week in the spotlight. A dedicated sponsored feature introduces the premise, explains who might enjoy it and directs readers to your book."
  ],
  [
    "Newsletter promotion",
    "$99",
    "Introduce your book in one reader newsletter. We’ll pair your cover with a concise description and a direct link so subscribers can explore the book as they read."
  ],
  [
    "Book trailer production",
    "$299",
    "Turn the premise of your book into a short promotional video. We’ll shape the script, edit the visuals and finish with your cover and a clear invitation to read. You’ll receive a video file to share."
  ],
  [
    "Author analytics dashboard",
    "$19/month",
    "See how readers interact with your promotion. Ask which page views, link clicks and date ranges are available for your book before you subscribe."
  ]
];
 const menu=`<section class="author-services" id="author-services" aria-labelledby="services-heading">
 <p class="section-kicker">For authors</p>
 <h2 id="services-heading">Book promotion services and pricing</h2>
 <p>Choose a service to see what’s included. Prices are in USD. We’ll confirm availability, timing and scope with you before booking.</p>
 ${services.map(([name,price,copy])=>`<details class="author-service">
 <summary><span>${name}</span><strong>${price}</strong></summary>
 <div><p>${copy}</p><a href="mailto:hello@halcyonliterary.com?subject=${encodeURIComponent('Picked by Halcyon inquiry – '+name)}">Ask about ${name.toLowerCase()}</a></div>
 </details>`).join("")}
 <p class="service-note">We label paid placements as sponsored. Readers choose what to rate and review independently.</p>
 </section>`;
 root.innerHTML='<div class="wrap section for-authors-page"><section class="blast-directory-hero author-submit-hero"><div><h1>Book promotion for authors</h1><p>Help readers discover your book on the shelves they browse, in their inbox or through a trailer they can share.</p><a href="#author-services" class="button">Compare services</a> <a href="#author-submission" class="button outline">The First Chapter 2027 · $25</a></div></section>'+menu+'<section class="section author-package" id="author-submission"><div class="author-package-details"><p class="section-kicker">The First Chapter 2027 · Paid promotion</p><h2>Your January 1 spotlight</h2><div class="package-price"><strong>$25</strong><span>USD per book</span></div><p>This standalone package includes all four features below.</p><ul><li><strong>Dedicated website spotlight</strong><span>Your cover, a personal introduction to your book and a retailer link.</span></li><li><strong>Author profile</strong><span>Your portrait, biography and link to your author website.</span></li><li><strong>Reader newsletter</strong><span>A feature in the reader newsletter for your confirmed campaign.</span></li><li><strong>Reader discovery</strong><span>Featured titles join our ongoing collection and appropriate genre shelves.</span></li></ul><p class="author-package-note">Your sponsored spotlight brings your book details, author profile and retailer link together in one place.</p><a href="'+blastLink()+'">Explore The First Chapter 2027</a></div><div class="author-submit-card"><h2>Submit your book</h2><p>Our team will confirm the campaign, collect your materials and arrange payment. No payment is taken here.</p><form class="page-form" id="author-submission-form">'+pageField("author-name","Author or pen name","text",'required maxlength="160" autocomplete="name"')+pageField("author-email","Contact email","email",'required maxlength="254" autocomplete="email"')+pageField("author-title","Book title","text",'required maxlength="230"')+pageField("author-listing","Book listing link (optional)","url",'maxlength="600" placeholder="https://"')+'<label class="page-field">Tell us about your book<textarea name="pitch" maxlength="1800" rows="4" placeholder="Genre, synopsis or release details"></textarea></label><label class="fee-consent"><input type="checkbox" name="fee" required><span>I understand that participation in The First Chapter 2027 costs $25 USD per book.</span></label><input name="honeypot" hidden tabindex="-1" autocomplete="off"><button class="button" type="submit">Submit book for consideration</button><p class="form-helper">We use your information to respond to your application. <a href="'+infoLink("privacy")+'">Privacy policy</a>.</p><p class="form-status" role="status" aria-live="polite"></p></form></div></section></div>';
 wireRequest($("#author-submission-form"),"blast-inquiry",f=>({name:f.get("author-name"),email:f.get("author-email"),title:f.get("author-title"),listing:f.get("author-listing"),pitch:f.get("pitch"),fee:f.get("fee")==="on",campaign:"upcoming",honeypot:f.get("honeypot")}),"Thank you. We’ve received your submission for The First Chapter 2027. Our team will contact you about your book.");
}
function plusPage(){
 root.innerHTML='<div class="wrap section plus-page"><section class="photo-banner plus-banner page-hero">'+plusPhoto()+'<div class="banner-text"><h1>Picked <em>Plus</em></h1><p>Make more room for the books you love.</p><a class="button" href="#plus-request">Request membership details</a></div></section><section class="section plus-benefits"><div class="section-head"><h2>More for your reading life</h2></div><div class="benefit-grid">'+[["Exclusive members-only book emails","Discover reading selections delivered to your inbox."],["First access to curated selections","Be among the first to explore our editorial picks."],["Discounted book offers, when available","Find eligible offers as they become available."],["Advance notice of upcoming reading offers","Plan ahead for new reading opportunities."]].map(([h,p])=>'<article><h3>'+esc(h)+'</h3><p>'+esc(p)+'</p></article>').join("")+'</div></section><section class="section plus-request" id="plus-request"><div class="plus-inquiry-copy"><p class="section-kicker">Paid reader membership</p><h2>Interested in Picked Plus?</h2><p>Request membership information. No payment is taken here.</p><p>Our team can explain membership details and how to join.</p></div><form id="plus-form" class="page-form">'+pageField("plus-name","Your name","text",'required maxlength="160" autocomplete="name" value="'+esc(account?.name||"")+'"')+pageField("plus-email","Your email address","email",'required maxlength="254" autocomplete="email" value="'+esc(account?.email||"")+'"')+'<input name="honeypot" hidden tabindex="-1" autocomplete="off"><button class="button" type="submit">Request details</button><p class="form-helper">We’ll use your details to respond to this request. <a href="'+infoLink("privacy")+'">Privacy policy</a>.</p><p class="form-status" role="status" aria-live="polite"></p></form></section><section class="section"><div class="section-head"><h2>Discover our bestselling picks</h2><a href="'+url("catalog",{best:"yes"})+'">Explore books</a></div><div class="grid-books plus-book-grid">'+data.books.filter(b=>b.plusFeatured).map(card).join("")+'</div></section><section class="section reader-letter-panel" id="reader-letter"><div><h2>Join our free newsletter</h2><p>Get curated book recommendations, author spotlights and reading lists.</p></div><form id="reader-letter-form" class="page-form">'+pageField("letter-email","Your email address","email",'required maxlength="254" autocomplete="email" value="'+esc(account?.email||"")+'"')+'<input name="honeypot" hidden tabindex="-1" autocomplete="off"><button class="button" type="submit">Subscribe</button><p class="form-status" role="status" aria-live="polite"></p></form></section></div>';
 wireRequest($("#plus-form"),"plus-inquiry",f=>({name:f.get("plus-name"),email:f.get("plus-email"),honeypot:f.get("honeypot")}),"Thank you. Your Picked Plus membership inquiry has been received.");
 wireRequest($("#reader-letter-form"),"reader-letter",f=>({email:f.get("letter-email"),honeypot:f.get("honeypot")}),"Thank you. Your newsletter signup has been received.");
}
function wireRequest(form,action,payload,success){
 if(!form)return;
 form.addEventListener("submit",async e=>{e.preventDefault();if(!form.reportValidity())return;const btn=form.querySelector('button[type="submit"],button:not([type])'),status=form.querySelector('[role="status"]');if(!btn||!status||btn.disabled)return;btn.disabled=true;status.textContent="Submitting…";try{await readerAPI(action,payload(new FormData(form)));status.textContent=success;form.reset()}catch(e){status.textContent=e.message}finally{btn.disabled=false}});
}
function clubPage(){
 root.innerHTML='<div class="wrap section club-page"><section class="image-tile photo-tile tile-wide tile-club club-hero"><div class="tile-copy"><h1>Book Club</h1><p>Read together. Discover new books, share reading plans and make space for meaningful conversations.</p><a class="button" href="#clubs-directory">Explore book clubs</a></div></section><section id="clubs-directory" class="section"><div class="section-head club-section-head"><div><h2>Find your reading community</h2><p>Join a group or start your own book club.</p></div>'+(account?.username?'<button class="button" id="create-club">Create a book club</button>':'<a class="button" href="'+url("account",{return:"club"})+'">Sign in to join or create</a>')+'</div><div id="club-editor" hidden></div><div class="club-toolbar"><div class="club-tabs" role="group" aria-label="Club filters"><button type="button" id="club-all" class="button">All clubs</button>'+(account?'<button type="button" id="club-mine" class="button outline">My clubs</button>':"")+'</div><input id="club-search" placeholder="Search book clubs" aria-label="Search book clubs"></div><div id="club-results" aria-live="polite"><p class="loading">Loading book clubs…</p></div><div id="club-paging"></div><p id="club-status" role="status"></p></section><section class="section"><div class="section-head"><h2>Book club resources</h2></div><div class="tiles">'+tile("Discussion questions","18 questions to start a meaningful conversation.",clubResource("book-club-discussion-questions"))+tile("Reading planner","A monthly schedule and meeting worksheet.",clubResource("book-club-reading-planner"))+tile("Choose a book","A practical shortlist, scoring and voting guide.",clubResource("how-to-choose-a-book-club-book"))+'</div></section><section class="section club-choose"><div><h2>Find your next club read</h2><p>Browse the collection by genre, author or title and choose a book to read together.</p></div><a class="button outline" href="'+url("catalog")+'">Explore the book collection</a></section></div>';
 let clubs=[],page=0,hasMore=false,loading=false,mine=false,editing=null;
 const status=()=>$("#club-status"),list=()=>$("#club-results");
 const cardHtml=c=>{const book=c.bookId?findBook(c.bookId):null;return '<article class="club-card"><div class="club-card-top"><div><h3>'+esc(c.name)+'</h3><p class="club-meta">'+c.members+' '+(c.members===1?"member":"members")+(c.owner?" · You host":c.joined?" · Joined":"")+'</p></div></div><p class="club-description">'+esc(c.description)+'</p>'+(book?'<a class="club-current-book" href="'+bookURL(book)+'">'+cover(book)+'<span><small>Currently reading</small><strong>'+esc(book.title)+'</strong><span>'+esc(book.author)+'</span></span></a>':'<p class="club-meta">No current book selected</p>')+(c.meetingDate?'<p class="club-meeting"><strong>Next meeting:</strong> <time datetime="'+esc(c.meetingDate)+'">'+esc(new Date(c.meetingDate+"T12:00:00").toLocaleDateString(undefined,{dateStyle:"long"}))+'</time></p>':'<p class="club-meta">Meeting date to be announced</p>')+'<div class="club-card-actions">'+(c.owner?'<button class="button outline" data-club-edit="'+esc(c.id)+'">Manage club</button>':account?.username?'<button class="button '+(c.joined?"outline":"")+'" data-club-join="'+esc(c.id)+'">'+(c.joined?"Leave club":"Join club")+'</button>':'<a class="button outline" href="'+url("account",{return:"club"})+'">Sign in to join</a>')+'</div></article>'};
 function display(){
   const query=$("#club-search").value.toLowerCase().trim(),shown=clubs.filter(c=>(!mine||c.joined)&&(!query||(c.name+" "+c.description+" "+(findBook(c.bookId)?.title||"")).toLowerCase().includes(query)));
   list().innerHTML=shown.length?'<div class="club-grid">'+shown.map(cardHtml).join("")+'</div>':(loading?'<p class="loading">Loading book clubs…</p>':'<div class="club-empty"><h3>'+esc(query?"No matching book clubs":mine?"You haven’t joined a book club yet":"A new chapter for book clubs")+'</h3><p>'+esc(query?"Try another search.":mine?"Explore available clubs or start a group.":"There are no active clubs yet. Start a reading group and invite others to join.")+'</p></div>');
   $("#club-paging").innerHTML=hasMore?'<button class="button outline" id="more-clubs">Load more clubs</button>':"";
   if($("#more-clubs"))$("#more-clubs").onclick=()=>load(page+1);
   list().querySelectorAll("[data-club-edit]").forEach(b=>b.onclick=()=>showEditor(clubs.find(c=>c.id===b.dataset.clubEdit)));
   list().querySelectorAll("[data-club-join]").forEach(b=>b.onclick=async()=>{let club=clubs.find(c=>c.id===b.dataset.clubJoin);b.disabled=true;try{await readerAPI("club-join",{id:club.id,join:!club.joined});await load(0);notify(club.joined?"You left the book club":"You joined the book club")}catch(e){status().textContent=e.message;b.disabled=false}});
 }
 async function load(n){if(loading)return;loading=true;if(n===0){clubs=[];display()}try{const d=await readerAPI("clubs?page="+n);clubs=n===0?d.clubs:[...clubs,...d.clubs.filter(c=>!clubs.some(x=>x.id===c.id))];page=n;hasMore=d.hasMore;loading=false;display()}catch(e){loading=false;display();status().textContent=e.message}}
 function showEditor(c=null){
   if(!account?.username)return;
   editing=c;const el=$("#club-editor");el.hidden=false;el.innerHTML='<section class="club-editor-panel"><h2>'+(c?"Manage book club":"Create your book club")+'</h2><p>Your club name, description, current book and meeting date are public. Do not include personal contact details or private meeting locations.</p><form id="club-form" class="page-form"><label class="page-field">Club name<input name="name" required maxlength="80" value="'+esc(c?.name||"")+'"></label><label class="page-field">About the club<textarea name="description" required maxlength="1200" rows="4" placeholder="What does your group like to read?">'+esc(c?.description||"")+'</textarea></label><label class="page-field">Current book<select name="bookId"><option value="">Choose later</option>'+[...data.books].sort((a,b)=>a.title.localeCompare(b.title)).map(b=>'<option value="'+esc(b.id)+'"'+(c?.bookId===b.id?" selected":"")+'>'+esc(b.title+" — "+b.author)+'</option>').join("")+'</select></label><label class="page-field">Next meeting date<input name="meetingDate" type="date" value="'+esc(c?.meetingDate||"")+'"></label><div class="link-row"><button class="button" type="submit">'+(c?"Save changes":"Create club")+'</button><button type="button" class="button outline" id="cancel-club">Cancel</button>'+(c?'<button type="button" class="button outline" id="close-club">Close club</button>':"")+'</div><p class="form-status" role="status"></p></form></section>';
   $("#cancel-club").onclick=()=>{el.hidden=true;editing=null};
   $("#club-form").onsubmit=async e=>{e.preventDefault();const form=e.target,btn=form.querySelector('[type=submit]'),f=new FormData(form);btn.disabled=true;try{await readerAPI("club-save",{id:editing?.id||null,name:f.get("name"),description:f.get("description"),bookId:f.get("bookId")||null,meetingDate:f.get("meetingDate")||null});el.hidden=true;editing=null;await load(0);notify(c?"Book club updated":"Book club created")}catch(e){form.querySelector('[role=status]').textContent=e.message;btn.disabled=false}};
   if($("#close-club"))$("#close-club").onclick=async()=>{if(!confirm("Close this club? It will no longer be visible or available to members."))return;try{await readerAPI("club-close",{id:c.id,confirm:true});el.hidden=true;editing=null;await load(0);notify("Book club closed")}catch(e){el.querySelector('[role=status]').textContent=e.message}};
   el.scrollIntoView({block:"start",behavior:"smooth"});
 }
 if($("#create-club"))$("#create-club").onclick=()=>showEditor();
 $("#club-all").onclick=()=>{mine=false;$("#club-all").className="button";if($("#club-mine"))$("#club-mine").className="button outline";display()};
 if($("#club-mine"))$("#club-mine").onclick=()=>{mine=true;$("#club-all").className="button outline";$("#club-mine").className="button";display()};
 $("#club-search").oninput=display;load(0);
}
function legacyNav(kind,slug){
 if(kind==="blast")return '<nav class="migrated-nav wrap" aria-label="The First Chapter 2027 navigation">'+[["Featured authors","directory"]].map(([label,id])=>'<a href="'+blastLink(id)+'"'+(slug===id?' aria-current="page"':"")+'>'+esc(label)+'</a>').join("")+'<a href="'+url("for-authors")+'">For authors</a></nav>';
 if(kind==="club-resource")return '<nav class="migrated-nav wrap" aria-label="Book club resources"><a href="'+url("club")+'">Book Club</a><a href="'+clubResource("book-club-discussion-questions")+'">Discussion questions</a><a href="'+clubResource("book-club-reading-planner")+'">Reading planner</a><a href="'+clubResource("how-to-choose-a-book-club-book")+'">Choose a book</a></nav>';
 return "";
}
function eventCopy(value){
 return value.replace(/(?:New Year |January 1 |Upcoming )?Book Blast\b/gi,"The First Chapter 2027")
  .replace(/End of Year The First Chapter 2027/g,"December 2026 sample")
  .replace(/the The First Chapter/g,"The First Chapter");
}
async function migratedPage(kind){
 const slug=q.get("slug")||(kind==="blast"?"directory":"");
 if(kind==="blast"&&(slug==="book-blast-2026"||slug==="directory")){blastDirectory();return}
 if(!/^[a-z0-9-]{1,100}$/.test(slug)){missing();return}
 root.innerHTML='<p class="loading">Loading page…</p>';
 try{
   const res=await fetch("/redesign/content/"+kind+"-"+slug+".json",{cache:"no-store"});if(!res.ok)throw Error("Page not found");
   const d=await res.json();if(d.kind!==kind||d.slug!==slug)throw Error("Page not found");
   document.title=eventCopy(d.title)+" | Picked by Halcyon";
   root.innerHTML=legacyNav(kind,slug)+'<div class="migrated-page migrated-'+kind+' '+esc(d.className)+'">'+d.html+'</div>';
   // Keep historical examples dated and preserve existing URLs and form identifiers.
   const page=$(".migrated-page");
   const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);
   while(walker.nextNode()){
    const node=walker.currentNode;
    if(!node.parentElement.closest("script,style") && /book blast/i.test(node.data)){
     node.data=eventCopy(node.data.replace(/Book Blast (website spotlight|email) sample/gi,"$1 sample"));
    }
   }
   page.querySelectorAll("[aria-label],[alt],[title]").forEach(el=>{
    for(const attr of ["aria-label","alt","title"])if(el.hasAttribute(attr))el.setAttribute(attr,eventCopy(el.getAttribute(attr)));
   });
   wireMigratedContent(kind,slug);
   if(location.hash&&!/^#(confirm|remove)=/.test(location.hash)){const anchor=document.getElementById(location.hash.slice(1));if(anchor)anchor.scrollIntoView()}
 }catch(e){missing()}
}
function wireMigratedContent(kind,slug){
 const scope=$(".migrated-page");
 // Remove the external-link decoration from legacy and future migrated pages,
 // retaining the link destination, accessible label, and other nested content.
 scope.querySelectorAll("a,button").forEach(link=>{
  link.querySelectorAll('span[aria-hidden="true"]').forEach(span=>{if(span.textContent.trim()==="↗")span.remove()});
  const walker=document.createTreeWalker(link,NodeFilter.SHOW_TEXT);
  let node;while((node=walker.nextNode())){if(node.nodeValue.includes("↗"))node.nodeValue=node.nodeValue.replace(/\s*↗/g,"")}
 });
 if(kind==="feature")scope.querySelectorAll(".source-note,.description-source").forEach(el=>el.remove());
 scope.querySelectorAll('a[href="?view=blast&slug=book-blast-2026"]').forEach(a=>a.setAttribute("href",blastLink()));
 // The original main body HTML is trusted, versioned repository content. All
 // external sites and purchase links remain as supplied; forms use the preview API.
 scope.querySelectorAll("[data-copy]").forEach(btn=>btn.onclick=async()=>{const el=scope.querySelector(btn.dataset.copy);if(!el)return;try{await navigator.clipboard.writeText(el.value??el.textContent);notify("Copied")}catch{el.focus();el.select?.();notify("Select and copy the text.")}});
 const planner=$("#planner-template");if(planner){planner.readOnly=false;try{const saved=localStorage.getItem("pbh-club-planner-v1");if(saved!==null)planner.value=saved}catch{}planner.addEventListener("input",()=>{try{localStorage.setItem("pbh-club-planner-v1",planner.value)}catch{}});const note=document.createElement("p");note.className="form-helper";note.textContent="Edit this template to make it your own. Changes are saved on this device.";planner.before(note)}
 scope.querySelectorAll("form[data-newsletter]").forEach(f=>wireRequest(f,"reader-letter",v=>({email:v.get("email"),honeypot:v.get("honeypot")}),"Thank you. Your newsletter signup has been received."));
 scope.querySelectorAll("form[data-contact]").forEach(f=>wireRequest(f,"editorial-contact",v=>Object.fromEntries(v),f.dataset.okText||"Thank you. Your message has been received."));
 const blast=$("#blast-form");if(blast){
   const btn=blast.querySelector('button[type="submit"]');btn.disabled=false;
   blast.onsubmit=async e=>{e.preventDefault();if(!blast.reportValidity())return;const f=new FormData(blast),status=$("#blast-status");btn.disabled=true;status.textContent="Submitting…";try{await readerAPI("blast-inquiry",{...Object.fromEntries(f),fee:!!f.get("fee")});blast.closest(".entry").hidden=true;$("#blast-receipt").hidden=false;$("#receipt-title").focus()}catch(e){status.textContent=e.message;btn.disabled=false}};
 }
 const form=scope.querySelector("form[data-author-news]");if(form){
   const btn=form.querySelector("button"),status=form.querySelector('[role="status"]'),link=location.hash.match(/^#(confirm|remove)=([a-f0-9]{64})$/);
   if(link){form.querySelector("fieldset").disabled=true;form.querySelector("fieldset").hidden=true;btn.textContent=link[1]==="confirm"?"Confirm subscription":"Withdraw my signup";status.textContent=link[1]==="confirm"?"Confirm to share your email with "+form.dataset.name+" for this newsletter.":"Remove your email from this author’s list at Halcyon.";form.scrollIntoView({block:"center"})}
   form.onsubmit=async e=>{e.preventDefault();if(btn.disabled)return;const f=new FormData(form),payload=link?{op:link[1],token:link[2]}:{op:"join",email:f.get("email"),consent:!!f.get("consent"),website:f.get("website")};btn.disabled=true;status.textContent="Please wait…";try{await readerAPI("showcase-author-news",{...payload,author:form.dataset.author});form.reset();form.querySelector("fieldset").hidden=true;btn.hidden=true;if(link)history.replaceState(null,"",location.pathname+location.search+"#newsletter");status.textContent=payload.op==="confirm"?"Thank you! Your subscription to "+form.dataset.name+"’s newsletter is confirmed.":payload.op==="remove"?"Your signup has been removed. If you already receive the author’s emails, please unsubscribe in those emails too.":"Check your inbox and spam folder for a confirmation link. If you’re already subscribed, you’re all set."}catch(e){status.textContent=e.message;btn.disabled=false}};
 }
}
