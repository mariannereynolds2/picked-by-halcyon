"use strict";
// Published reader reviews only. No speculative activity, ratings or profiles.
const activityURL=(scope="all",sort="latest",page=0,limit=15)=>"reader-activity?"+new URLSearchParams({scope,sort,page,limit});
const communitySignIn=()=>url("account",{return:"community"});
function activityAuthor(r){
 const name=r.username?"@"+r.username:"Verified reader";
 return r.username?'<a class="activity-handle" href="'+url("reader",{username:r.username})+'">'+esc(name)+'</a>':'<span class="activity-handle">'+esc(name)+'</span>';
}
function activityRating(r){
 const n=Number(r.rating);if(!Number.isInteger(n)||n<1||n>5)return "";
 return '<span class="activity-rating" aria-label="'+n+' out of 5 stars"><span aria-hidden="true">'+[1,2,3,4,5].map(i=>starGlyph(n>=i?100:0)).join("")+'</span><span>'+n+'/5</span></span>';
}
function activityExcerpt(r,max){const body=String(r.body||"");return esc(body.length>max?body.slice(0,max)+"…":body)}
function activityDate(r){return new Date(r.updatedAt).toLocaleDateString(undefined,{dateStyle:"medium"})}
function activityCard(r,compact=false){
 const b=findBook(r.bookId);if(!b)return "";
 const book=bookURL(b),mine=r.mine,liked=!!r.likedByMe,likes=Number(r.likes||0);
 const follow=!compact&&account?.username&&r.username&&!mine?'<button class="activity-follow" type="button" data-activity-follow="'+esc(r.username)+'" aria-pressed="'+!!r.followingByMe+'">'+(r.followingByMe?"Following · Unfollow":"Follow reader")+'</button>':"";
 const report="mailto:hello@halcyonliterary.com?subject="+encodeURIComponent("Report a reader review")+"&amp;body="+encodeURIComponent("Book: "+b.title+"\nReview reference: "+r.id+"\nReason: ");
 const likelabel=liked?"Unlike review":"Like review";
 const heart='<span aria-hidden="true">'+(liked?"♥":"♡")+'</span> '+likes;
 const like=compact||mine?'<span class="activity-like-count" aria-label="'+likes+' likes">'+heart+'</span>':account?'<button class="activity-like'+(liked?" liked":"")+'" type="button" data-activity-like="'+esc(r.id)+'" aria-pressed="'+liked+'" aria-label="'+likelabel+'">'+heart+'</button>':'<a class="activity-like" href="'+communitySignIn()+'" aria-label="Sign in to like review">'+heart+'</a>';
 return '<article class="activity-card'+(compact?" activity-compact":"")+'"><div class="activity-person"><span class="activity-initial" aria-hidden="true">'+esc(r.username?r.username[0].toUpperCase():"R")+'</span><div class="activity-person-copy">'+activityAuthor(r)+'<time datetime="'+esc(new Date(r.updatedAt).toISOString())+'">'+esc(activityDate(r))+'</time></div>'+follow+'</div><div class="activity-review"><a class="activity-cover" href="'+book+'" aria-label="'+esc(b.title)+'">'+cover(b)+'</a><div class="activity-review-copy"><h3><a href="'+book+'">'+esc(b.title)+'</a></h3><p class="activity-book-author">'+esc(b.author)+'</p>'+activityRating(r)+'<p class="activity-body">'+activityExcerpt(r,compact?210:850)+'</p></div></div><div class="activity-footer">'+like+'<a href="'+book+'#reviews">Book reviews</a>'+(!compact?'<a class="activity-report" href="'+report+'">Report review</a>':"")+'</div></article>';
}
function communityHomePanel(){
 return '<section class="section community-home"><div class="section-head"><h2>From the reading community</h2><a href="'+url("community")+'">Explore community</a></div><div id="community-home-reviews" aria-live="polite"><p class="loading">Loading reader reviews…</p></div></section>';
}
async function loadCommunityHome(){
 const panel=$("#community-home-reviews");if(!panel)return;
 try{
  let page=0,more=true,index=0,busy=false;
  const cards=[],seen=new Set();
  async function fetchPage(){
   const res=await readerAPI(activityURL("all","latest",page,15));
   page++;
   more=res.hasMore && res.reviews.length>0;
   for(const review of res.reviews){
    if(seen.has(review.id))continue;
    const html=activityCard(review,true);
    if(html){seen.add(review.id);cards.push(html)}
   }
  }
  while(panel.isConnected && cards.length<2 && more)await fetchPage();
  if(!panel.isConnected)return;
  if(!cards.length){
   panel.innerHTML='<div class="activity-empty"><h3>Be the first to share a review.</h3><p>Find a book you have read and tell fellow readers what you thought.</p><a class="button outline" href="'+url("catalog")+'">Explore books</a></div>';
   return;
  }
  panel.innerHTML='<div class="activity-home-grid">'+cards[0]+'</div>';
  if(cards.length===1)return;
  const grid=panel.firstElementChild;
  const controls=document.createElement("div");
  controls.className="review-controls";
  controls.innerHTML='<button type="button" class="rail-arrow previous" aria-label="Previous review" disabled>‹</button><button type="button" class="rail-arrow next" aria-label="Next review">›</button>';
  panel.previousElementSibling.append(controls);
  const [prev,next]=controls.children;
  const status=document.createElement("span");
  panel.append(status);
  async function move(step){
   if(busy)return;
   busy=true;
   status.textContent="";
   try{
    while(panel.isConnected && index+step>=cards.length && more)await fetchPage();
    if(!panel.isConnected || index+step<0 || index+step>=cards.length)return;
    // Keep likes and other changes when revisiting a review.
    cards[index]=grid.innerHTML;
    index+=step;
    grid.innerHTML=cards[index];
   }catch{status.textContent="Couldn’t load more reviews. Please try again."}
   finally{
    busy=false;
    prev.disabled=index===0;
    next.disabled=index===cards.length-1&&!more;
   }
  }
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
 }catch{if(panel.isConnected)panel.innerHTML='<div class="activity-empty"><p>Reader activity is temporarily unavailable.</p><a href="'+url("community")+'">Visit the community</a></div>'}
}
function communityRecommendations(){
 const genres=account?.genres||[];
 let available=blastFirst(data.books.filter(b=>!local.saved?.[b.id]));
 let selected=genres.length?available.filter(b=>b.genres.some(g=>genres.includes(g))):available;
 if(!selected.length)selected=available.length?available:blastFirst(data.books);
 return '<aside class="community-side"><section class="community-side-panel"><h2>'+(genres.length?"From your favourite genres":"Discover your next read")+'</h2>'+selected.slice(0,3).map(b=>'<a class="community-side-book" href="'+bookURL(b)+'"><span>'+cover(b)+'</span><div><strong>'+esc(b.title)+'</strong><small>'+esc(b.author)+'</small></div></a>').join("")+'<a class="text-button community-side-link" href="'+url("catalog")+'">Browse all books</a></section><section class="community-side-panel"><h2>Read together.</h2><p>Find a book club or start your own reading group.</p><a class="button outline" href="'+url("club")+'">Explore book clubs</a></section><section class="community-side-panel"><h2>Share your reading life.</h2><p>'+(account?"Make your profile your own and manage your reading lists.":"Create a reader account to publish reviews and connect with other readers.")+'</p><a class="button" href="'+url(account?"account":"signup")+'">'+(account?"My reader profile":"Create a reader account")+'</a></section></aside>';
}
function communityPage(){
 document.title="Reader Community | Picked by Halcyon";
 let scope=q.get("scope")==="following"&&account?"following":"all",sort=q.get("sort")==="liked"?"liked":"latest",rows=[],page=0,more=false,requestNumber=0,loading=false,failed=false,mutating=false;
 root.innerHTML='<div class="wrap section community-page"><header class="community-intro"><div><h1>Reader Community</h1><p>Discover books through real reader reviews, follow readers you enjoy and join the conversation.</p></div><a class="button" href="'+url("catalog")+'">Find a book to review</a></header><div class="community-layout"><section class="community-feed" aria-label="Reader reviews"><div class="community-toolbar"><div class="community-tabs" role="group" aria-label="Activity filter"><button class="community-tab" type="button" data-activity-scope="all">All reviews</button>'+(account?'<button class="community-tab" type="button" data-activity-scope="following">Following</button>':'<a class="community-tab" href="'+communitySignIn()+'">Sign in for following</a>')+'</div><label class="community-sort">Sort by <select id="activity-sort"><option value="latest">Latest reviews</option><option value="liked">Most liked</option></select></label></div>'+(account?.username?'<p class="activity-privacy-note">When you follow a reader, they can see your @username. Your private reading activity stays private.</p>':"")+'<div id="activity-list" aria-live="polite"></div><p id="activity-status" class="activity-status" role="status" aria-live="polite"></p><div id="activity-more"></div></section>'+communityRecommendations()+'</div></div>';
 const list=$("#activity-list"),status=$("#activity-status"),morePanel=$("#activity-more"),sortSelect=$("#activity-sort");
 sortSelect.value=sort;
 function draw(){
   document.querySelectorAll("[data-activity-scope]").forEach(btn=>{btn.classList.toggle("active",btn.dataset.activityScope===scope);btn.setAttribute("aria-pressed",String(btn.dataset.activityScope===scope))});
   const cards=rows.map(r=>activityCard(r)).filter(Boolean);
   list.innerHTML=cards.length?cards.join(""):loading?'<p class="loading">Loading reviews…</p>':failed?"":'<div class="activity-empty"><h2>'+(scope==="following"?"No reviews from readers you follow yet.":"No public reviews yet.")+'</h2><p>'+(scope==="following"?"Discover reviewers in the public feed and follow the ones you want to hear from.":"Share your thoughts on a book to start the conversation.")+'</p>'+(scope==="following"?'<button class="button outline" type="button" data-activity-all>Explore all reviews</button>':'<a class="button outline" href="'+url("catalog")+'">Explore books</a>')+'</div>';
   morePanel.innerHTML=failed?'<button class="button outline" type="button" id="activity-retry">Try again</button>':more?'<button class="button outline" type="button" id="activity-load-more" '+(loading?"disabled":"")+'>Load more reviews</button>':"";
   if($("#activity-retry"))$("#activity-retry").onclick=()=>load(rows.length?page+1:0);
   if($("#activity-load-more"))$("#activity-load-more").onclick=()=>load(page+1);
   if(list.querySelector("[data-activity-all]"))list.querySelector("[data-activity-all]").onclick=()=>select("all",sort);
 }
 async function load(next){
   const request=++requestNumber;loading=true;failed=false;if(next===0){rows=[];page=0;more=false}
   status.textContent="";draw();
   try{
     const res=await readerAPI(activityURL(scope,sort,next));
     if(request!==requestNumber)return;
     rows=next===0?res.reviews:[...rows,...res.reviews.filter(r=>!rows.some(x=>x.id===r.id))];page=next;more=res.hasMore;
     status.textContent="";
   }catch(e){if(request!==requestNumber)return;failed=true;status.textContent="Reviews could not be loaded. Please try again."}
   finally{if(request===requestNumber){loading=false;draw()}}
 }
 function select(nextScope,nextSort){
   scope=nextScope;sort=nextSort;sortSelect.value=sort;
   history.replaceState(null,"",url("community",scope==="following"?{scope,sort}:{sort}));
   load(0);
 }
 document.querySelectorAll("[data-activity-scope]").forEach(btn=>btn.onclick=()=>select(btn.dataset.activityScope,sort));
 sortSelect.onchange=()=>select(scope,sortSelect.value);
 list.addEventListener("click",async e=>{
   const btn=e.target.closest("button[data-activity-like],button[data-activity-follow]");
   if(!btn||mutating||loading)return;mutating=true;btn.disabled=true;status.textContent="";
   try{
    if(btn.dataset.activityLike){const id=btn.dataset.activityLike,r=rows.find(x=>x.id===id);if(!r)return;const d=await readerAPI("review-like",{id,like:!r.likedByMe});rows=rows.map(x=>x.id===id?{...x,likes:d.likes,likedByMe:d.likedByMe}:x);draw();status.textContent=d.likedByMe?"Review liked.":"Review unliked."}
    if(btn.dataset.activityFollow){const username=btn.dataset.activityFollow,r=rows.find(x=>x.username===username);if(!r)return;const d=await readerAPI("reader-follow",{username,follow:!r.followingByMe});if(scope==="following"&&!d.followingByMe){await load(0)}else{rows=rows.map(x=>x.username===username?{...x,followingByMe:d.followingByMe}:x);draw()}status.textContent=d.followingByMe?"You now follow @"+username+".":"You no longer follow @"+username+"."}
   }catch(e){status.textContent=e.message}
   finally{mutating=false;btn.disabled=false}
 });
 load(0);
}
