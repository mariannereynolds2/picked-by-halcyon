"use strict";
// Reader profile/dashboard. Photos are resized in the browser before saving to the private account.
function profileAvatar(name,photo,cls="profile-avatar"){
 const initial=String(name||"Reader").trim().split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join("")||"R";
 return /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo||"")?'<img class="'+cls+'" src="'+esc(photo)+'" alt="Profile photograph">':'<span class="'+cls+' avatar-placeholder" aria-hidden="true">'+esc(initial)+'</span>';
}
async function prepareProfilePhoto(file){
 if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10000000)throw Error("Choose a JPEG, PNG or WebP photograph under 10 MB.");
 const u=URL.createObjectURL(file),img=new Image();
 try{
   await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(Error("The photograph could not be opened."));img.src=u});
   const canvas=document.createElement("canvas"),size=Math.min(img.naturalWidth,img.naturalHeight);
   if(!size)throw Error("Invalid photograph.");
   canvas.width=canvas.height=384;
   const ctx=canvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,384,384);
   ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,384,384);
   let photo=canvas.toDataURL("image/jpeg",.84);
   if(photo.length>180000)photo=canvas.toDataURL("image/jpeg",.65);
   if(photo.length>180000)throw Error("The photograph is too large. Try a smaller image.");
   return photo;
 }finally{URL.revokeObjectURL(u)}
}
function readerDashboard(){
 root.innerHTML='<div class="wrap reader-dashboard"><p class="loading">Loading your reader profile…</p></div>';
 readerAPI("profile-details").then(d=>{if(account&&route==="account")drawReaderDashboard(d.details)}).catch(e=>{
   root.innerHTML='<div class="wrap account-area"><div class="account-card"><h1>Reader account</h1><p role="alert">'+esc(e.message)+'</p><button class="button" id="retry-profile">Try again</button></div></div>';
   $("#retry-profile").onclick=readerDashboard;
 });
}
function drawReaderDashboard(details){
 let photo=details.avatar||null;
 const shelves=Object.values(local.saved||{}),count=s=>shelves.filter(v=>v===s).length;
 const stats=[["Books read",count("read")],["Currently reading",count("reading")],["Want to read",count("want")],["Published reviews",Object.values(local.publishedReviews||{}).filter(v=>!v.hidden).length]];
 const publicLink=account.username?'<a class="button outline" href="'+url("reader",{username:account.username})+'">View reader profile</a>':"";
 root.innerHTML='<div class="wrap reader-dashboard"><div class="dashboard-title"><div><h1>My reader profile</h1><p>Welcome back, '+esc(account.name||"reader")+'.</p></div><div class="dashboard-nav"><a href="'+url("library")+'" class="button">My reading lists</a><a href="'+url("notifications")+'" class="button outline">Notifications</a><a href="'+url("community")+'" class="button outline">Reader community</a></div></div><section class="reader-hero"><div class="profile-portrait">'+profileAvatar(account.name,photo)+'</div><div class="reader-hero-info"><h2>'+esc(account.name||"Reader")+'</h2>'+(account.username?'<p class="reader-handle">@'+esc(account.username)+'</p>':'<a href="'+url("signup")+'">Complete reader registration</a>')+'<p class="reader-bio-preview">'+esc(details.bio||"Add a bio to introduce yourself to the reading community.")+'</p><span class="profile-visibility">'+(details.publicProfile?"Public profile":"Private profile")+'</span><div class="reader-network"><a href="'+url("connections",{kind:"followers"})+'"><strong>'+Number(details.followers||0)+'</strong> Followers</a><a href="'+url("connections",{kind:"following"})+'"><strong>'+Number(details.following||0)+'</strong> Following</a></div></div>'+publicLink+'</section><div class="reader-stats">'+stats.map(([label,num])=>'<div><strong>'+num+'</strong><span>'+label+'</span></div>').join("")+'</div><div class="dashboard-columns"><div class="dashboard-editor"><form id="profile-form"><section class="dashboard-panel"><h2>Personal details</h2><p class="dashboard-description">Make your reader profile your own.</p><div class="photo-editor"><div id="avatar-preview">'+profileAvatar(account.name,photo,"profile-avatar small")+'</div><div><label class="button outline upload-photo" for="profile-photo">Upload photograph</label><input id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp"><button type="button" class="text-button remove-photo" id="remove-photo">Remove photo</button><p class="dashboard-description">JPEG, PNG or WebP, up to 10 MB. Photos are cropped to a square.</p></div></div><label for="display-name">Display name</label><input id="display-name" name="name" maxlength="80" value="'+esc(account.name||"")+'" required placeholder="Your name"><label for="profile-bio">About me</label><textarea id="profile-bio" maxlength="800" rows="5" placeholder="Tell us a little about yourself, your reading life and what you love.">'+esc(details.bio)+'</textarea><small class="dashboard-description" id="bio-count">'+details.bio.length+' / 800</small><label for="profile-interests">Reading interests</label><input id="profile-interests" value="'+esc(details.interests.join(", "))+'" maxlength="500" placeholder="Book clubs, poetry, historical fiction"><small class="dashboard-description">Separate up to 12 interests with commas.</small></section><section class="dashboard-panel"><h2>Favourite genres</h2><p class="dashboard-description">Choose the categories you enjoy most.</p><div class="profile-genres">'+F.concat(N).map(g=>'<label class="profile-genre"><input type="checkbox" name="genre" value="'+esc(g)+'"'+(account.genres.includes(g)?" checked":"")+'><span>'+esc(g)+'</span></label>').join("")+'</div></section><section class="dashboard-panel"><h2>Profile visibility</h2><label class="visibility-control"><input id="public-profile" type="checkbox"'+(details.publicProfile?" checked":"")+(account.username?"":" disabled")+'><span><strong>Make my reader profile public</strong><small>Anyone can see my display name, photograph, bio, interests and favourite genres. My email, reading lists and goals remain private. Published reviews show my username and link to my reader page. Readers I follow can see my username.</small></span></label><div class="dashboard-save"><button id="save-profile" class="button">Save profile</button><p id="profile-status" role="status" aria-live="polite"></p></div></section></form></div><aside class="dashboard-sidebar">'+goalSummary()+'<section class="dashboard-panel"><h2>Account settings</h2><label>Username</label><p class="account-detail">'+esc(account.username?"@"+account.username:"Not set")+'</p><label>Email address</label><p class="account-detail">'+esc(account.email)+'</p><p class="dashboard-description">Your email is always private.</p><button class="button outline" id="logout">Sign out</button>'+(Object.keys(guest.saved).length||Object.keys(guest.following).length?'<button class="button outline" id="import-guest">Copy device reading lists</button>':"")+'<p id="account-status" role="status"></p><details class="delete-account"><summary>Delete reader account</summary><p>This permanently removes your profile, photographs, reading lists, ratings, reviews and likes.</p><button id="delete-reader" class="button outline">Confirm deletion</button></details></section></aside></div></div>';
 const showPhoto=()=>{$("#avatar-preview").innerHTML=profileAvatar($("#display-name").value,photo,"profile-avatar small")};
 $("#profile-photo").onchange=async e=>{const file=e.target.files[0];if(!file)return;const save=$("#save-profile");save.disabled=true;try{photo=await prepareProfilePhoto(file);showPhoto();$("#profile-status").textContent="Photograph ready. Save your profile to keep it."}catch(e){$("#profile-status").textContent=e.message}finally{save.disabled=false;e.target.value=""}};
 $("#remove-photo").onclick=()=>{photo=null;showPhoto();$("#profile-status").textContent="Photograph removed. Save your profile to keep this change."};
 $("#profile-bio").oninput=e=>{$("#bio-count").textContent=e.target.value.length+" / 800"};
 $("#display-name").oninput=()=>{if(!photo)showPhoto()};
 $("#profile-form").onsubmit=async e=>{e.preventDefault();const btn=$("#save-profile");btn.disabled=true;$("#profile-status").textContent="Saving…";try{
   const d=await readerAPI("profile-details",{name:$("#display-name").value,bio:$("#profile-bio").value,interests:$("#profile-interests").value.split(",").map(v=>v.trim()).filter(Boolean),genres:[...document.querySelectorAll('[name="genre"]:checked')].map(el=>el.value),avatar:photo,publicProfile:$("#public-profile").checked});
   account=d.account;header();drawReaderDashboard(d.details);$("#profile-status").textContent="Profile saved successfully.";notify("Profile saved");
 }catch(e){$("#profile-status").textContent=e.message}finally{btn.disabled=false}};
 $("#logout").onclick=async()=>{try{await readerAPI("logout",{});account=null;local=guest;header();render();notify("Signed out")}catch(e){$("#account-status").textContent=e.message}};
 $("#delete-reader").onclick=async()=>{try{await readerAPI("delete",{confirm:true});account=null;local=guest;await loadCommunity();header();render();notify("Reader account deleted")}catch(e){$("#account-status").textContent=e.message}};
 if($("#import-guest"))$("#import-guest").onclick=async()=>{const btn=$("#import-guest");btn.disabled=true;try{for(const [id,shelf] of Object.entries(guest.saved)){if(!local.saved[id])local=(await readerAPI("book",{id,shelf})).state}for(const id of Object.keys(guest.following)){if(!local.following[id])local=(await readerAPI("follow",{id,follow:true})).state}drawReaderDashboard(details);notify("Saved books and followed authors copied")}catch(e){$("#account-status").textContent=e.message}finally{btn.disabled=false}};
}
function readerFollowButton(r){
 if(r.mine)return '<a class="button outline" href="'+url("account")+'">Edit my profile</a>';
 if(!account)return '<a class="button" href="'+url("account",{reader:r.username})+'">Sign in to follow</a>';
 if(!account.username)return '<a class="button" href="'+url("signup")+'">Complete registration to follow</a>';
 return '<button type="button" class="button '+(r.followingByMe?"outline":"")+'" id="follow-reader" aria-pressed="'+(r.followingByMe?"true":"false")+'">'+(r.followingByMe?"Following · Unfollow":"Follow reader")+'</button>';
}
function publicReaderPage(){
 root.innerHTML='<div class="wrap reader-dashboard"><p class="loading">Loading reader profile…</p></div>';
 readerAPI("public-profile?username="+encodeURIComponent(q.get("username")||"")).then(({reader:r})=>drawPublicReader(r)).catch(e=>{root.innerHTML='<div class="wrap account-area"><section class="account-card"><h1>Reader profile</h1><p>'+esc(e.message)+'</p><a class="button outline" href="'+url("catalog")+'">Explore books</a></section></div>'});
}
function drawPublicReader(r){
 const reviewRows=r.reviews.map(rev=>{
   const book=findBook(rev.bookId);if(!book)return "";
   const date=new Date(rev.updatedAt).toLocaleDateString(undefined,{dateStyle:"medium"});
   return '<article class="reader-profile-review"><a href="'+bookURL(book)+'" class="profile-review-cover">'+cover(book)+'</a><div><h3><a href="'+bookURL(book)+'">'+esc(book.title)+'</a></h3><p class="profile-review-meta">'+(rev.rating?esc(rev.rating)+" / 5 stars · ":"")+esc(date)+'</p><p class="profile-review-excerpt">'+esc(rev.body.length>280?rev.body.slice(0,280)+"…":rev.body)+'</p><a href="'+bookURL(book)+'#reviews" class="text-button">Read review</a></div></article>';
 }).filter(Boolean);
 root.innerHTML='<div class="wrap reader-dashboard public-reader"><a class="profile-back" href="'+url("catalog")+'">Explore books</a><section class="reader-hero"><div class="profile-portrait">'+profileAvatar(r.name||r.username,r.avatar)+'</div><div class="reader-hero-info"><h1>'+esc(r.name||"@"+r.username)+'</h1>'+(r.name?'<p class="reader-handle">@'+esc(r.username)+'</p>':"")+(r.bio?'<p class="reader-bio-preview">'+esc(r.bio)+'</p>':"")+(r.publicProfile?"":'<p class="dashboard-description">Personal profile details are private.</p>')+'<div class="reader-network"><span><strong id="reader-follower-count">'+r.followers+'</strong> Followers</span><span><strong>'+r.following+'</strong> Following</span>'+(r.followsMe?'<span class="follows-you">Follows you</span>':"")+'</div></div><div class="profile-follow-actions">'+readerFollowButton(r)+'</div></section>'+(account&&!r.mine&&account.username?'<p class="follow-privacy">When you follow a reader, they can see your @username.</p>':"")+'<p id="reader-follow-status" role="status" aria-live="polite"></p>'+(r.interests.length?'<section class="dashboard-panel"><h2>Reading interests</h2><div class="public-tags">'+r.interests.map(v=>'<span>'+esc(v)+'</span>').join("")+'</div></section>':"")+(r.genres.length?'<section class="dashboard-panel"><h2>Favourite genres</h2><div class="public-tags">'+r.genres.map(v=>'<a href="'+url("catalog",{genre:v})+'">'+esc(v)+'</a>').join("")+'</div></section>':"")+'<section class="dashboard-panel"><h2>Recent book reviews</h2>'+(reviewRows.length?'<div>'+reviewRows.join("")+'</div>':'<p class="dashboard-description">No attributed public reviews yet.</p>')+'</section></div>';
 const btn=$("#follow-reader");
 if(btn)btn.onclick=async()=>{btn.disabled=true;try{
   const d=await readerAPI("reader-follow",{username:r.username,follow:!r.followingByMe});
   if(!d.accessible){publicReaderPage();return}
   r.followingByMe=d.followingByMe;r.followers=d.followers;r.following=d.following;
   drawPublicReader(r);$("#reader-follow-status").textContent=d.followingByMe?"You now follow @"+r.username+".":"You no longer follow @"+r.username+".";
   notify(d.followingByMe?"Reader followed":"Reader unfollowed");
 }catch(e){$("#reader-follow-status").textContent=e.message}finally{btn.disabled=false}};
}
function readerConnectionsPage(){
 if(!account){location.replace(url("account"));return}
 const kind=q.get("kind")==="followers"?"followers":"following";
 let page=0,rows=[],loading=false,more=false,counts={followers:0,following:0};
 function draw(){
   root.innerHTML='<div class="wrap reader-dashboard public-reader"><a class="profile-back" href="'+url("account")+'">My reader profile</a><h1>My reader connections</h1><div class="connections-tabs"><a class="button '+(kind==="followers"?"":"outline")+'" href="'+url("connections",{kind:"followers"})+'">Followers ('+counts.followers+')</a><a class="button '+(kind==="following"?"":"outline")+'" href="'+url("connections",{kind:"following"})+'">Following ('+counts.following+')</a></div><section class="dashboard-panel"><h2>'+(kind==="followers"?"Readers following you":"Readers you follow")+'</h2><p class="dashboard-description">Only you can see this list.</p><div>'+rows.map(r=>'<article class="connection-row"><a class="connection-profile" href="'+url("reader",{username:r.username})+'">'+profileAvatar(r.name||r.username,null,"profile-avatar small")+'<span>'+(r.name?'<strong>'+esc(r.name)+'</strong>':"")+'<span class="reader-handle">@'+esc(r.username)+'</span></span></a><button type="button" class="button '+(r.followingByMe?"outline":"")+'" data-connect="'+esc(r.username)+'">'+(r.followingByMe?"Unfollow":"Follow back")+'</button></article>').join("")+(!rows.length&&!loading?'<p class="dashboard-description">'+(kind==="followers"?"No followers yet.":"You are not following any readers yet.")+'</p>':"")+'</div><p id="connections-status" role="status">'+(loading?"Loading readers…":"")+'</p>'+(more?'<button class="button outline" id="more-connections">Load more</button>':"")+'</section></div>';
   if($("#more-connections"))$("#more-connections").onclick=()=>load(page+1);
   document.querySelectorAll("[data-connect]").forEach(btn=>btn.onclick=async()=>{
     const row=rows.find(r=>r.username===btn.dataset.connect);if(!row)return;
     btn.disabled=true;try{const d=await readerAPI("reader-follow",{username:row.username,follow:!row.followingByMe});notify(d.followingByMe?"Reader followed":"Reader unfollowed");rows=[];await load(0)}catch(e){$("#connections-status").textContent=e.message;btn.disabled=false}
   });
 }
 async function load(n){
   if(loading)return;loading=true;draw();
   try{const d=await readerAPI("reader-connections?kind="+kind+"&page="+n);counts={followers:d.followers,following:d.following};rows=n===0?d.readers:[...rows,...d.readers.filter(r=>!rows.some(x=>x.username===r.username))];page=n;more=d.hasMore;loading=false;draw()}
   catch(e){loading=false;draw();$("#connections-status").textContent=e.message}
 }
 load(0);
}
