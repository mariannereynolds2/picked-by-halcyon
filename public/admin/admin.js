(()=>{"use strict";
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const api="/api/pbh/",fields={
 books:[["title","Book title","text",1],["author","Author's name","text",1],["genres","Choose the main book genre","genre",1],["image","Book cover image link","url",1],["amazon","Link to buy or learn more about the book","url",1],["hook","One-sentence introduction for readers","textarea",1],["description","Full book description","textarea",1],["status","Where should this book appear?","select",1,["current","archive","draft"]],["tag","Short category label (optional)","text"],["photo","Author portrait image link (optional)","url",1],["feature","Existing detailed book article link (optional)","url",1],["featured_date","Date featured (optional)","date"],["sort_index","Display order (optional)","number"]],
 authors:[["name","Author's name","text",1],["bio","Author biography","textarea",1],["status","Show this author on the website?","select",1,["published","hidden"]],["books","Books by this author — separate with commas","textarea",1],["photo","Author photo link","url",1],["feature","Link to an existing feature article (optional)","url",1],["genres","Genres — separate with commas","text",1]],
 team:[["name","Team member's name","text",1],["role","Job title or role","text",1],["bio","Description for the website","textarea",1],["photo","Team member photo link","url",1],["visible","Show this person on the website?","select",0,["1","0"]],["sort_index","Display order (optional)","number"]]
};
const titles={overview:["Your Dashboard","Your Picked by Halcyon website at a glance."],books:["Manage Books","Add new books, choose today's four featured picks, and edit older titles."],authors:["Manage Authors","Add authors and update their photos, books and links."],team:["Your Team","Edit the people and descriptions shown on your website."],submissions:["Book Requests","See new books sent to you for consideration."],messages:["Contact Messages","Read messages visitors have sent from the website."],newsletter:["Email Subscribers","See people who signed up for your book updates."],analytics:["Visitors & Reports","See visits to your website and download simple reports."]};
let store=null,active="overview",filter="",statusFilter="",editing=null;
async function request(action,body,method="POST"){const isForm=body instanceof FormData;const r=await fetch(api+action,{method,credentials:"same-origin",headers:body&&!isForm?{"Content-Type":"application/json"}:{},body:body?(isForm?body:JSON.stringify(body)):undefined});const j=await r.json().catch(()=>null);if(!r.ok||!j||j.ok===false)throw Object.assign(new Error(j?.error||(r.status===404?"The admin API is not available on this deployment.":r.status===500?"The server encountered an error.":"The server returned an unexpected response (HTTP "+r.status+").")),{status:r.status});return j;}
const notify=(s,err=false)=>{const el=$("#notice");el.textContent=s;el.style.borderColor=err?"#b64b46":"";if(s)setTimeout(()=>{if(el.textContent===s)el.textContent=""},6500)};
const short=s=>String(s||"").length>75?String(s).slice(0,75)+"…":String(s||"");
const pill=(label,cls)=>'<span class="pill '+esc(cls||label)+'">'+esc(label)+'</span>';
const buttons=x=>'<div class="actions"><button class="mini" data-edit="'+esc(x.entity)+":"+esc(x.id)+'">Edit</button><button class="danger" data-delete="'+esc(x.entity)+":"+esc(x.id)+'">Remove</button></div>';
const empty=s=>'<p class="empty">'+esc(s)+'</p>';
const table=(heads,rows)=>'<div class="table-wrap"><table class="table"><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table></div>';
const panel=(title,body,tool="")=>'<section class="panel"><div class="panel-head"><h2>'+esc(title)+'</h2>'+tool+'</div>'+body+'</section>';
const metric=(label,n,hint)=>'<div class="metric"><span>'+esc(label)+'</span><strong>'+Number(n||0).toLocaleString()+'</strong><small>'+esc(hint)+'</small></div>';
const statCards=()=>'<div class="cards">'+metric("Books in the directory",store.books.length,"Includes drafts and archive")+metric("Today's picks",store.books.filter(x=>x.status==="current").length,"Visible at the top of the site")+metric("Author records",store.authors.length,"Published and hidden")+metric("Page views • last 30 days",store.views30,"Real tracked page loads")+'</div>';
function daysChart(){const items=new Map(store.days.map(x=>[x.date,x.views]));const end=new Date(),data=[];for(let i=29;i>=0;i--){const d=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth(),end.getUTCDate()-i));const k=d.toISOString().slice(0,10);data.push({date:k,views:items.get(k)||0})}const max=Math.max(1,...data.map(x=>x.views));return '<div class="bars" role="img" aria-label="Page views over the past 30 days">'+data.map(x=>'<div class="bar" style="height:'+Math.max(1,x.views/max*100)+'%"><span>'+esc(x.date)+": "+Number(x.views).toLocaleString()+' views</span></div>').join("")+'</div><div class="chart-footer"><span>'+esc(data[0].date)+'</span><span>Daily page views</span><span>'+esc(data.at(-1).date)+'</span></div>';}
function topPages(){const max=Math.max(1,...store.pages.map(x=>x.views));return store.pages.length?store.pages.slice(0,12).map(x=>'<div class="listitem"><div style="width:100%"><div style="display:flex;justify-content:space-between"><strong>'+esc(x.path)+'</strong><span>'+Number(x.views).toLocaleString()+'</span></div><div class="chart-track"><i style="width:'+Math.min(100,x.views/max*100)+'%"></i></div></div></div>').join(""):empty("No page views have been recorded yet. Tracking begins when the new website script is active.");}
function overview(){
 const today=store.books.filter(x=>x.status==="current"),recent=store.submissions.filter(x=>x.status==="new");
 const shortcut=(icon,title,desc,action)=>'<button type="button" class="shortcut" data-action="'+action+'"><span class="shortcut-icon">'+icon+'</span><strong>'+title+'</strong><small>'+desc+'</small><span class="shortcut-arrow">Open →</span></button>';
 return '<div class="welcome"><div><span class="eyebrow">START HERE</span><h2>What would you like to do today?</h2><p>Changes are saved to your live website automatically. You don’t need to use GitHub or Cloudflare to manage your content.</p></div><a href="/" target="_blank" rel="noopener" class="view-site">↗ Open public website</a></div>'+
 '<div class="shortcut-grid">'+shortcut("＋","Add a Book","Add a cover, author, and book link.","new-book")+shortcut("★","Today’s Picks","Manage the four books on your homepage.","today")+shortcut("✎","Edit Existing Books","Change covers, names, links and genres.","edit-books")+shortcut("♙","Manage Authors","Add photos and update author details.","authors")+shortcut("✉","Review Book Requests","Read new book submissions.","submissions")+shortcut("↗","See Website Visitors","View charts and download reports.","analytics")+'</div>'+
 statCards()+'<div class="split">'+panel("Books currently on your homepage",today.length?today.map((b,i)=>'<div class="listitem"><div><strong>'+(i+1)+'. '+esc(b.title)+'</strong><small style="display:block">'+esc(b.author)+'</small></div><button class="mini" data-edit="books:'+esc(b.id)+'">Edit</button></div>').join(""):empty("No books are featured yet. Select Add a Book to publish one."),'<button class="ghost" data-action="today">Manage Today’s Picks</button>')+
 panel("New book requests",recent.length?recent.slice(0,5).map(x=>'<div class="listitem"><div><strong>'+esc(x.book_title)+'</strong><small style="display:block">'+esc(x.author_name)+'</small></div>'+pill(x.status)+'</div>').join(""):empty("No book requests waiting."),'<button class="ghost" data-action="submissions">View Requests</button>')+'</div>';
}
function filtered(rows,cols){const q=filter.toLowerCase().trim();return rows.filter(x=>(!q||cols.some(c=>String(x[c]||"").toLowerCase().includes(q)))&&(!statusFilter||String(x.status||"")===statusFilter))}
function filterBar(type,statuses){return '<div class="filterbar"><input id="search" type="search" placeholder="Search '+esc(type)+'..." value="'+esc(filter)+'"><select id="statusFilter"><option value="">All statuses</option>'+statuses.map(s=>'<option value="'+esc(s)+'"'+(s===statusFilter?" selected":"")+'>'+esc(s.charAt(0).toUpperCase()+s.slice(1))+'</option>').join("")+'</select><button class="ghost" data-export="'+esc(active)+'">↓ Export CSV</button></div>';}
function books(){
 const list=filtered(store.books,["title","author","genres"]);
 const statusNames={current:"Today's Pick",archive:"In the Archive",draft:"Not Published"};
 const rows=list.map(b=>'<tr><td><div class="book-cell">'+(b.image?'<img class="thumb" src="'+esc(b.image)+'" loading="lazy" alt="">':'<span class="cover-placeholder">No cover</span>')+'<div><strong>'+esc(short(b.title))+'</strong><small>'+esc(b.author)+'</small></div></div></td><td class="genres-cell">'+esc((b.genres||[]).join(", ")||"—")+'</td><td>'+pill(statusNames[b.status]||b.status,b.status)+'</td><td><div class="actions"><button class="mini" data-edit="books:'+esc(b.id)+'">✎ Edit</button>'+(b.status!=="draft"?'<a class="mini" target="_blank" rel="noopener" href="/picks.html#book-'+esc(b.id)+'">↗ View on site</a>':'')+(b.status==="current"?'<button class="mini" data-move="'+esc(b.id)+':archive">Move to Archive</button>':'<button class="mini" data-move="'+esc(b.id)+':current">★ Make Today’s Pick</button>')+'<button class="danger" data-delete="books:'+esc(b.id)+'">Delete</button></div></td></tr>');
 const tabs=[["","All books"],["current","Today’s Picks"],["archive","Past Picks"],["draft","Unpublished"]];
 const pills='<div class="book-tabs">'+tabs.map(([v,l])=>'<button type="button" class="'+(statusFilter===v?'active':'')+'" data-status-tab="'+v+'">'+l+' <span>'+store.books.filter(x=>!v||x.status===v).length+'</span></button>').join("")+'</div>';
 return '<div class="howto"><strong>How books work</strong><span><b>Today’s Picks</b> = your four homepage books.</span><span><b>Archive</b> = older books readers can still find.</span><span><b>Unpublished</b> = saved privately until ready.</span></div>'+
 panel("All your books",pills+'<div class="filterbar"><input id="search" type="search" placeholder="Search by book or author…" value="'+esc(filter)+'"><button class="ghost" data-export="books">↓ Download book list</button></div>'+(rows.length?table(["Book","Genre","Where it appears","What to do"],rows):empty("No matching books. Try another search or add a book.")))+'<p class="badge-note">When you add a fifth Today’s Pick, the oldest featured book automatically moves to the Archive. All older book listings are preserved.</p>';
}
function authors(){const rows=filtered(store.authors,["name","books"]).map(a=>'<tr><td><div class="book-cell">'+(a.photo?'<img class="thumb" src="'+esc(a.photo)+'" alt="" loading="lazy">':"")+'<div><strong>'+esc(a.name)+'</strong><small>'+esc((a.books||[]).slice(0,2).join(", "))+'</small></div></div></td><td>'+esc((a.books||[]).length)+'</td><td>'+pill(a.status)+'</td><td>'+buttons({entity:"authors",id:a.id})+'</td></tr>');return panel("Author records",filterBar("authors",["published","hidden"])+table(["Author","Books","Visibility","Manage"],rows));}
function team(){const rows=filtered(store.team,["name","role"]).map(a=>'<tr><td><div class="book-cell">'+(a.photo?'<img class="thumb" src="'+esc(a.photo)+'" loading="lazy" alt="">':"")+'<div><strong>'+esc(a.name)+'</strong><small>'+esc(a.bio)+'</small></div></div></td><td>'+esc(a.role)+'</td><td>'+pill(a.visible?"visible":"hidden")+'</td><td>'+buttons({entity:"team",id:a.id})+'</td></tr>');return panel("Editorial & outreach team",filterBar("team",[])+table(["Team member","Role","On website","Manage"],rows));}
function submissions(){let rows=filtered(store.submissions,["book_title","author_name","genre","email"]).map(a=>'<tr><td><strong>'+esc(a.book_title)+'</strong><small>'+esc(a.author_name)+" · "+esc(a.email)+'</small></td><td>'+esc(a.genre)+'</td><td>'+esc(short(a.why_fit))+'</td><td>'+pill(a.status)+'</td><td><div class="actions"><button class="mini" data-detail="'+esc(a.id)+'">Details</button><select data-submission="'+esc(a.id)+'">'+["new","reviewing","approved","declined"].map(v=>'<option value="'+v+'"'+(a.status===v?" selected":"")+'>'+v+'</option>').join("")+'</select></div></td></tr>');return panel("Book submissions",filterBar("submissions",["new","reviewing","approved","declined"])+table(["Submission","Genre","Why it fits","Status","Review"],rows)+'<p class="badge-note">Approving a submission marks it reviewed; it does not publish the book automatically. Create the listing separately after editorial verification.</p>');}
function messages(){const rows=filtered(store.messages,["name","email","subject","message"]).map(x=>'<tr><td><strong>'+esc(x.name)+'</strong><small>'+esc(x.email)+'</small></td><td>'+esc(x.subject||"—")+'</td><td>'+(String(x.subject||'').startsWith('Book Blast signup |')?'<details><summary>View signup</summary><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(x.message)+'</div></details>':esc(short(x.message)))+'</td><td>'+esc(x.created_at)+'</td></tr>');return panel("Contact enquiries",filterBar("messages",[])+table(["Sender","Subject","Message","Received"],rows));}
document.addEventListener("change",e=>{
 if(e.target.id==="readerAuthor"){
  $("#readerAfter").value="0";
  $("#readerResult").textContent="";
 }
});
function authorExports(){
 return panel("Book Blast · Author newsletters",`
 <p>Choose an author. Leave the starting number at 0 for the complete confirmed list. For later handoffs, enter the last number you sent to this author. Apply unsubscribe rows before sending any newsletter.</p>
 <label>Author <select id="readerAuthor"><option value="jenna-hendricks">Jenna Hendricks</option><option value="edward-krauss">Edward M. Krauss</option></select></label>
 <label>Changes after <input id="readerAfter" type="number" min="0" step="1" value="0" style="max-width:110px"></label>
 <button type="button" class="primary" id="readerDownload">Download CSV</button>
 <p id="readerResult" role="status"></p>`);
}
document.addEventListener("click",async e=>{
 if(e.target.id!=="readerDownload")return;
 const author=$("#readerAuthor").value, after=Number($("#readerAfter").value);
 const note=$("#readerResult"),button=e.target;
 if(!Number.isSafeInteger(after)||after<0){note.textContent="Enter a whole number of 0 or more.";return}
 button.disabled=true;
 try{
  const {rows,name}=await request("author-news?author="+encodeURIComponent(author)+"&after="+after,null,"GET");
  if(!rows.length){note.textContent="No confirmed signups or changes to export.";return}
  const last=rows[rows.length-1].id;
  const records=rows.map(r=>({email:r.email,action:r.event,recorded_utc:new Date(r.recorded).toISOString(),number:r.id}));
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\ufeff"+csv(records)],{type:"text/csv;charset=utf-8"}));
  a.download=author+"-newsletter-after-"+after+"-through-"+last+".csv";
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  note.textContent=name+" · "+rows.length+" records. After sharing this file, use "+last+" as the next starting number."+(rows.length===1000?" Download the next batch to check for more.":"");
 }catch{note.textContent="Unable to export. Refresh and sign in again."}
 finally{button.disabled=false}
});
function newsletter(){const rows=filtered(store.newsletter,["email"]).map(x=>'<tr><td>'+esc(x.email)+'</td><td>'+esc(x.created_at)+'</td></tr>');return authorExports()+panel("Halcyon subscriber list",filterBar("subscribers",[])+table(["Email","Joined"],rows)+'<p class="badge-note">Only signups captured in this Cloudflare database are included. Existing historical subscribers are not automatically imported.</p>');}
function analytics(){return '<div class="cards">'+metric("Page views • last 30 days",store.views30,"Counted on each page load")+metric("Pages with visits",store.pages.length,"Distinct page paths")+metric("Newsletter signups",store.newsletter.length,"Recorded in this database")+metric("Book submissions",store.submissions.length,"Recorded in this database")+'</div><div class="split">'+panel("Visits over time",daysChart())+panel("Top page paths",topPages())+'</div>'+panel("Download records",'<p class="muted">Export daily traffic totals or page-by-page visits as CSV. Analytics start when the tracking script is enabled; older traffic cannot be reconstructed from these records.</p><div class="actions"><button class="ghost" data-export="days">Export daily views CSV</button><button class="ghost" data-export="pages">Export page views CSV</button></div>');}
function draw(){const t=titles[active];$("#heading").textContent=t[0];$("#subtitle").textContent=t[1];$("#nav").querySelectorAll("button").forEach(b=>b.classList.toggle("selected",b.dataset.tab===active));const f={overview,books,authors,team,submissions,messages,newsletter,analytics}[active];$("#content").innerHTML=store?f():empty("Loading…");$("#add").hidden=false;$("#add").textContent=active==="authors"?"+ Add Author":active==="team"?"+ Add Team Member":"+ Add a Book";$("#content").querySelector("#search")?.addEventListener("input",e=>{const start=e.target.selectionStart;filter=e.target.value;draw();const input=$("#search");if(input){input.focus();input.setSelectionRange(start,start)}});$("#content").querySelector("#statusFilter")?.addEventListener("change",e=>{statusFilter=e.target.value;draw()})}
async function load(){try{store=await request("admin",null,"GET");$("#loginScreen").hidden=true;draw()}catch(e){if(e.status===401){$("#loginScreen").hidden=false;$("#loginError").textContent=""}else{$("#loginScreen").hidden=false;$("#loginError").textContent=e.message}}}
const cfg={books:{},authors:{},team:{}};
const statusLabels={current:"★ Today's Picks — show on homepage",archive:"Past Picks — show in the archive",draft:"Save privately — don't show yet",published:"Yes — show the author",hidden:"No — hide the author","1":"Yes — show on website","0":"No — hide from website"};
function fieldHtml(v,record){
 let [key,label,type,wide,options]=v,value=record[key]??(type==="select"?(options||[])[0]:"");
 if(Array.isArray(value))value=value.join(", ");
 if(type==="genre"){
   const shelfGenres=["Mystery & Thriller","Romance","Fantasy","Historical Fiction","Literary Fiction","Nonfiction","Memoir & Biography","Young Adult","Horror & Science Fiction","Faith & Spirituality"];
   const existing=Array.isArray(record.genres)?record.genres:String(record.genres||"").split(",").map(x=>x.trim()).filter(Boolean);
   const first=existing[0]||"";
   if(first&&!shelfGenres.includes(first))shelfGenres.push(first);
   return '<label class="wide">'+esc(label)+'<select name="primary_genre" required><option value="">Select a genre…</option>'+shelfGenres.map(g=>'<option value="'+esc(g)+'"'+(first===g?" selected":"")+'>'+esc(g)+'</option>').join("")+'</select><span class="field-help">Your book will appear in this genre’s shelf.</span><input type="text" name="additional_genres" value="'+esc(existing.slice(1).join(", "))+'" placeholder="Optional: extra genre, e.g. Romance"><span class="field-help">Other genres are optional. Separate them with commas.</span></label>';
 }
 const c=' class="'+(wide?"wide":"")+'"',help={
 image:"Paste a direct image link ending in .jpg, .png or .webp, or an existing /images/... path. A visible book needs a cover.",
 amazon:"Use the Amazon product link, official bookstore link or your author website.",
 hook:"Example: ‘A missing heir, an old secret, and one impossible choice.’",
 genres:"For example: Fantasy, Romance. Pick a genre already used on the website when possible.",
 feature:"Only use this if the book already has its own article on Picked by Halcyon.",
 status:"Today's Picks: appears prominently on your homepage. Archive: stays browseable. Private: save without publishing.",
 photo:"Leave this empty if the author does not have a suitable photograph yet.",
 books:"These titles appear beneath the author’s name on your Authors page."
 };
 const input=type==="textarea"?'<textarea name="'+key+'" rows="3" placeholder="'+esc(label)+'">'+esc(value)+'</textarea>':type==="select"?'<select name="'+key+'">'+options.map(o=>'<option value="'+esc(o)+'"'+(String(value)===o?" selected":"")+'>'+esc(statusLabels[o]||o)+'</option>').join("")+'</select>':'<input name="'+key+'" type="'+(type==="url"?"text":type)+'" value="'+esc(value)+'" '+(key==="title"||key==="name"||key==="author"?"required":"")+' '+(type==="number"?"min=0":"")+' placeholder="'+esc(key==="image"?"https://example.com/book-cover.jpg":key==="genres"?"Fantasy, Romance":key==="amazon"?"https://www.amazon.com/dp/…":"")+'">';
 const uploader=(type==="url"&&["image","photo"].includes(key))?'<span class="image-upload"><input type="file" accept="image/jpeg,image/png,image/webp" data-image-upload="'+key+'"><small>Or choose an image from your computer (JPG, PNG or WebP; max 8 MB).</small></span>':"";
 return '<label'+c+'>'+esc(label)+input+uploader+(help[key]?'<span class="field-help">'+esc(help[key])+'</span>':"")+'</label>';
}
const defaultRecord=(entity,id)=>({status:entity==="books"?"current":"published",visible:1,sort_index:0});
function edit(entity,id=""){
 const arr=store[entity],record=arr.find(x=>x.id===id)||defaultRecord(entity,id);
 editing={entity,id,original:record};
 $("#editorKicker").textContent=entity==="books"?"BOOK EDITOR":entity==="authors"?"AUTHOR EDITOR":"TEAM EDITOR";
 $("#editorTitle").textContent=(id?"Edit ":"Add ")+(entity==="books"?"Book":entity==="authors"?"Author":"Team Member");
 let formHtml="";
 if(entity==="books"){
   formHtml='<div class="editor-intro"><strong>1. Book details</strong><p>Enter these details once. The book will be shown on the live site when you choose a public location.</p></div>'+
   '<div class="fields">'+fields.books.slice(0,7).map(f=>fieldHtml(f,record)).join("")+'</div>'+
   '<div class="cover-check"><img id="coverPreview" alt="Cover preview" hidden><div><strong>Book cover preview</strong><p id="coverNote">Paste the cover image link above to see how it looks.</p></div></div>'+
   '<details class="more-fields"><summary>Optional details (click to open)</summary><div class="fields">'+fields.books.slice(7).map(f=>fieldHtml(f,record)).join("")+'</div></details>';
 }else {
   formHtml='<div class="editor-intro"><strong>'+(entity==="authors"?"Edit the author’s information":"Edit your team member")+'</strong><p>Save your changes and they will appear on the public website.</p></div><div class="fields">'+fields[entity].map(f=>fieldHtml(f,record)).join("")+'</div>';
 }
 $("#editFields").innerHTML=formHtml;
 $("#editError").textContent="";
 $("#editor").showModal();
 const imageInput=$("#editFields [name=image]"),preview=$("#coverPreview"),note=$("#coverNote");
 if(imageInput){const show=()=>{const url=imageInput.value.trim();if(!url||!url.startsWith("/")&&!/^https:\/\//.test(url)){preview.hidden=true;note.textContent="Paste a direct image link or an /images/... path.";return}preview.hidden=false;preview.src=url;note.textContent="If the image looks correct, it will be used on the public website."};imageInput.addEventListener("input",show);preview.addEventListener("error",()=>{preview.hidden=true;note.textContent="That link is not displaying an image. Try a direct .jpg, .png or .webp link."});show()}
}
async function save(e){
 e.preventDefault();if(!editing)return;
 const form=$("#editForm"),b=$("#saveEditor"),data={...editing.original,...Object.fromEntries(new FormData(form).entries())};
 if(editing.entity==="books"||editing.entity==="authors"){
   if(editing.entity==="books")data.genres=[String(data.primary_genre||"").trim(),...String(data.additional_genres||"").split(",").map(x=>x.trim()).filter(Boolean)].filter(Boolean);
   else for(const key of ["books","genres"])data[key]=String(data[key]||"").split(",").map(x=>x.trim()).filter(Boolean);
 }
 if(editing.entity==="team")data.visible=String(data.visible)==="1";
 if(editing.entity==="books"&&data.status!=="draft"){
   if(!String(data.image||"").trim()){ $("#editError").textContent="Add a book cover image link before publishing, or choose ‘Save privately’.";return}
   if(!String(data.amazon||data.feature||"").trim()){ $("#editError").textContent="Add a book purchase link or an existing feature article link before publishing.";return}
 }
 b.disabled=true;b.textContent="Saving…";
 try{
   const result=await request("admin",{entity:editing.entity,op:"save",id:editing.id,data});
   const what=editing.entity==="books"?data.status==="current"?"Book published in Today’s Picks!":data.status==="archive"?"Book published in Past Picks.":"Book saved privately.":"Changes saved to your public website.";
   $("#editor").close();filter="";await load();notify(what);
 }catch(err){$("#editError").textContent=err.message}finally{b.disabled=false;b.textContent="Save changes"}
}
async function del(entity,id){const x=store[entity].find(y=>y.id===id);if(!confirm("Permanently delete “"+(x?.title||x?.name||"this record")+"”?\n\nThis removes the listing from the website and cannot be undone."))return;try{await request("admin",{entity,op:"delete",id});notify("Record removed.");await load()}catch(e){notify(e.message,true)}}
async function move(id,status){try{const b=store.books.find(x=>x.id===id);await request("admin",{entity:"books",op:"save",id,data:{...b,status}});notify(status==="current"?"Book is now one of today’s featured picks. The previous fourth pick has moved to the archive.":status==="archive"?"Book moved to the archive. It is still available for readers.":"Book saved privately.");await load()}catch(e){notify(e.message,true)}}
function csv(rows){if(!rows.length)return"";const keys=Object.keys(rows[0]);const q=v=>'"'+String(Array.isArray(v)?v.join("; "):v??"").replace(/"/g,'""')+'"';return [keys.join(","),...rows.map(r=>keys.map(k=>q(r[k])).join(","))].join("\r\n")}
function exportCsv(type){const rows=store[type]||[];const blob=new Blob(["\ufeff"+csv(rows)],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="picked-by-halcyon-"+type+"-"+new Date().toISOString().slice(0,10)+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$("#nav").addEventListener("click",e=>{const x=e.target.closest("button[data-tab]");if(x){active=x.dataset.tab;filter="";statusFilter="";draw()}});
$("#refresh").addEventListener("click",()=>load());
$("#add").addEventListener("click",()=>edit(["books","authors","team"].includes(active)?active:"books"));
$("#editForm").addEventListener("submit",save);
$("#editFields").addEventListener("change",async e=>{const picker=e.target.closest("[data-image-upload]");if(!picker||!picker.files?.[0])return;const file=picker.files[0],key=picker.dataset.imageUpload,label=picker.closest("label"),input=label?.querySelector('input[name="'+key+'"]');if(!input)return;if(file.size>8*1024*1024){$("#editError").textContent="Each image must be 8 MB or smaller.";picker.value="";return}const data=new FormData();data.append("image",file);picker.disabled=true;$("#editError").textContent="Uploading image…";try{const result=await request("upload-image",data);input.value=result.url;input.dispatchEvent(new Event("input",{bubbles:true}));$("#editError").textContent="Image uploaded. Save the record to keep this image on the book or author."}catch(err){$("#editError").textContent=err.message}finally{picker.disabled=false;picker.value=""}});
$("#closeEditor").addEventListener("click",()=>$("#editor").close());
$("#cancelEditor").addEventListener("click",()=>$("#editor").close());
$("#logout").addEventListener("click",async()=>{await request("logout",{}).catch(()=>{});store=null;$("#loginScreen").hidden=false;$("#content").innerHTML=empty("Signed out")});
$("#loginForm").addEventListener("submit",async e=>{e.preventDefault();const f=e.target,b=f.querySelector("button"),d=Object.fromEntries(new FormData(f));b.disabled=true;b.textContent="Signing in…";$("#loginError").textContent="";try{await request("login",d);f.reset();await load()}catch(err){$("#loginError").textContent=err.message}finally{b.disabled=false;b.textContent="Sign in to the desk →"}});
$("#content").addEventListener("click",async e=>{const a=e.target.closest("[data-action],[data-status-tab],[data-edit],[data-delete],[data-move],[data-export],[data-detail]");if(!a)return;if(a.hasAttribute("data-status-tab")){statusFilter=a.dataset.statusTab;draw();return}if(a.dataset.action){const v=a.dataset.action;if(v==="new-book"){edit("books");return}active=v==="today"||v==="edit-books"?"books":v;filter="";statusFilter=v==="today"?"current":"";draw();return}if(a.dataset.edit){const [entity,id]=a.dataset.edit.split(":");edit(entity,id)}if(a.dataset.delete){const[entity,id]=a.dataset.delete.split(":");await del(entity,id)}if(a.dataset.move){const[id,status]=a.dataset.move.split(":");await move(id,status)}if(a.dataset.export)exportCsv(a.dataset.export);if(a.dataset.detail){const x=store.submissions.find(y=>y.id===Number(a.dataset.detail));if(x)alert("Book: "+x.book_title+"\nAuthor: "+x.author_name+"\nEmail: "+x.email+"\nGenre: "+x.genre+"\nLink: "+x.book_link+"\nWebsite: "+x.website+"\n\nWhy it fits:\n"+x.why_fit+"\n\nSummary:\n"+x.book_summary)}});
$("#content").addEventListener("change",async e=>{const x=e.target.closest("[data-submission]");if(!x)return;try{await request("admin",{entity:"submissions",op:"status",id:Number(x.dataset.submission),status:x.value});notify("Submission status updated.");await load()}catch(err){notify(err.message,true)}});
load();

/* ---- Forgot / reset / change password (added) ---- */
(()=>{const lf=$("#loginForm"),ff=$("#forgotForm"),rf=$("#resetForm");
 const show=w=>{lf.hidden=w!=="login";ff.hidden=w!=="forgot";rf.hidden=w!=="reset"};
 $("#forgotLink").addEventListener("click",e=>{e.preventDefault();$("#forgotMsg").textContent="";show("forgot")});
 document.querySelectorAll("[data-back]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();show("login")}));
 ff.addEventListener("submit",async e=>{e.preventDefault();const b=ff.querySelector("button");b.disabled=true;try{await request("forgot",{});$("#forgotMsg").textContent="If email is set up, a reset link is on its way to the Halcyon inbox. Check spam too."}catch(err){$("#forgotMsg").textContent=err.message}finally{b.disabled=false}});
 const token=new URLSearchParams(location.search).get("reset");
 if(token){show("reset");$("#loginScreen").hidden=false}
 rf.addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(rf)),err=$("#resetError");err.textContent="";
  if(d.password!==d.confirm){err.textContent="The two passwords do not match.";return}
  const b=rf.querySelector("button");b.disabled=true;
  try{await request("reset",{token,username:d.username,password:d.password});history.replaceState(null,"","/admin/");rf.reset();show("login");$("#loginError").textContent="Password saved. Sign in with your new details."}catch(x){err.textContent=x.message}finally{b.disabled=false}});
 const dlg=$("#pwDialog"),pf=$("#pwForm"),pe=$("#pwError");
 $("#changePw").addEventListener("click",()=>{pe.textContent="";pf.reset();dlg.showModal()});
 [$("#closePw"),$("#cancelPw")].forEach(x=>x.addEventListener("click",()=>dlg.close()));
 pf.addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(pf));pe.textContent="";
  if(d.password!==d.confirm){pe.textContent="The two new passwords do not match.";return}
  try{await request("change-password",{current:d.current,username:d.username,password:d.password});dlg.close();notify("Password changed.")}catch(x){pe.textContent=x.message}});
})();
})();

