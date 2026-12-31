/* Verified reader accounts for the isolated redesign preview.
   No production PBH_DB reads/writes; private data is scoped to a verified session. Public data contains anonymous aggregate ratings and explicitly published reviews. */
const FROM="Picked by Halcyon <kate@support.halcyonliterary.com>";
const COOKIE="pbh_reader_session";
const TTL=30*24*60*60*1000;
const H={"Content-Type":"application/json; charset=utf-8","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{...H,...headers}});
const err=(message,status=400)=>json({ok:false,error:message},status);
const hex=buf=>[...new Uint8Array(buf)].map(n=>n.toString(16).padStart(2,"0")).join("");
const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const cookie=v=>COOKIE+"="+v+"; Path=/api/reader; Max-Age="+(v?Math.floor(TTL/1000):0)+"; HttpOnly; Secure; SameSite=Strict";
const validToken=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const getToken=req=>(req.headers.get("Cookie")||"").split(/;\s*/).find(s=>s.startsWith(COOKIE+"="))?.slice(COOKIE.length+1)||"";
const str=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const emailValue=v=>typeof v==="string"?v.trim().toLowerCase():"";
const validEmail=e=>e.length<=254&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(e);
async function readBody(req,limit=10000){let body=await req.text();if(body.length>limit)throw Error("body_too_large");try{return JSON.parse(body)}catch{return {}}}
async function auth(req,db){
 const raw=getToken(req);if(!validToken(raw))return null;
 const session=await hash(raw);
 const account=await db.prepare("SELECT a.id,a.email,a.display_name FROM reader_sessions s JOIN reader_accounts a ON a.id=s.reader_id WHERE s.token_hash=? AND s.expires_at>?").bind(session,Date.now()).first();
 return account?{...account,session}:null;
}
async function state(db,id){
 const [books,authors,notifications,goalRows,publicVotes,publicReviews]=await db.batch([
   db.prepare("SELECT book_id,shelf,rating,review FROM reader_book_state WHERE reader_id=?").bind(id),
   db.prepare("SELECT author_id FROM reader_follows WHERE reader_id=?").bind(id),
   db.prepare("SELECT id,message,created_at,seen FROM reader_notifications WHERE reader_id=? ORDER BY created_at DESC LIMIT 30").bind(id),
   db.prepare("SELECT COUNT(*) AS n FROM reader_goal_reads r JOIN reader_profiles p ON p.reader_id=r.reader_id AND p.goal_year=r.year WHERE r.reader_id=?").bind(id),
   db.prepare("SELECT book_id,rating FROM reader_public_ratings WHERE reader_id=?").bind(id),
   db.prepare("SELECT book_id,body,hidden FROM reader_public_reviews WHERE reader_id=?").bind(id)
 ]);
 const saved={},ratings={},reviews={},following={};
 for(const row of books.results){if(row.shelf)saved[row.book_id]=row.shelf;if(row.rating)ratings[row.book_id]=row.rating;if(row.review)reviews[row.book_id]=row.review}
 for(const row of authors.results)following[row.author_id]=true;
 const publicRatings={},publishedReviews={};
 for(const row of publicVotes.results)publicRatings[row.book_id]=row.rating;
 for(const row of publicReviews.results)publishedReviews[row.book_id]={body:row.body,hidden:!!row.hidden};
 return {saved,ratings,reviews,following,publicRatings,publishedReviews,notifications:notifications.results,goalRead:Number(goalRows.results[0]?.n||0)};
}
const GENRES=["Romance","Fantasy","Mystery & Thriller","Historical Fiction","Literary Fiction","Horror & Science Fiction","Young Adult","Nonfiction","Memoir & Biography","Faith & Spirituality"];
const enc=new TextEncoder();
const validProof=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
async function keyed(secret,message){
 const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return hex(await crypto.subtle.sign("HMAC",key,enc.encode(message)));
}
function equal(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let v=0;for(let i=0;i<a.length;i++)v|=a.charCodeAt(i)^b.charCodeAt(i);return v===0}
function code6(){const v=new Uint32Array(1);do{crypto.getRandomValues(v)}while(v[0]>=4294000000);return String(v[0]%1000000).padStart(6,"0")}
async function profile(db,a){const p=await db.prepare("SELECT first_name,last_name,username,genres,stage,goal,goal_year FROM reader_profiles WHERE reader_id=?").bind(a.id).first();
 return {email:a.email,name:a.display_name||"",firstName:p?.first_name||"",lastName:p?.last_name||"",username:p?.username||"",genres:p?JSON.parse(p.genres):[],stage:p?.stage||"legacy",goal:p?.goal||null,goalYear:p?.goal_year||null};
}
async function sessionResponse(db,a){const raw=token();await db.prepare("INSERT INTO reader_sessions(token_hash,reader_id,expires_at) VALUES(?,?,?)").bind(await hash(raw),a.id,Date.now()+TTL).run();return json({ok:true,account:await profile(db,a),state:await state(db,a.id)},200,{"Set-Cookie":cookie(raw)})}
async function attempt(db,req,email,kind,maxEmail,maxIP,windowMs=3600000){
 const now=Date.now();const [eh,ih]=await Promise.all([hash(kind+":email:"+email),hash(kind+":ip:"+(req.headers.get("CF-Connecting-IP")||"unknown"))]);
 const r=await db.prepare("INSERT INTO reader_login_attempts(id,email_hash,ip_hash,created_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM reader_login_attempts WHERE email_hash=? AND created_at>?)<? AND (SELECT COUNT(*) FROM reader_login_attempts WHERE ip_hash=? AND created_at>?)<?").bind(crypto.randomUUID(),eh,ih,now,eh,now-windowMs,maxEmail,ih,now-windowMs,maxIP).run();
 return !!r.meta.changes;
}
function notification(db,id,message){return db.prepare("INSERT INTO reader_notifications(id,reader_id,message,created_at) VALUES(?,?,?,?)").bind(crypto.randomUUID(),id,message,Date.now())}
// Public endpoints expose selected opt-in profile information, usernames on explicitly attributed reviews, like totals and anonymous rating averages. Never expose reader IDs or email addresses.
async function communityAverage(db,id){
 const row=await db.prepare("SELECT ROUND(AVG(rating),1) AS average FROM reader_public_ratings WHERE book_id=?").bind(id).first();
 return row?.average==null?null:Number(row.average);
}
async function communityAverages(db){
 const {results}=await db.prepare("SELECT book_id,ROUND(AVG(rating),1) AS average FROM reader_public_ratings GROUP BY book_id").all();
 return Object.fromEntries(results.map(r=>[r.book_id,Number(r.average)]));
}
const REVIEW_PAGE_SIZE=20;
async function connectionCounts(db,id){
 const r=await db.prepare("SELECT (SELECT COUNT(*) FROM reader_connections WHERE followed_id=?) AS followers,(SELECT COUNT(*) FROM reader_connections WHERE follower_id=?) AS following").bind(id,id).first();
 return {followers:Number(r.followers),following:Number(r.following)};
}
// A username is discoverable when the reader has opted into a public profile or
// published an attributed, visible review. A connection also permits its two
// participants to see each other's username-only profiles, never private details.
async function readerByUsername(db,username,viewer=null){
 if(typeof username!=="string"||!(/^[a-z0-9_]{3,24}$/).test(username))return null;
 return db.prepare("SELECT p.reader_id,p.username,p.genres,a.display_name,d.bio,d.interests,d.avatar,COALESCE(d.public_profile,0) AS public_profile,EXISTS(SELECT 1 FROM reader_public_reviews r JOIN reader_review_attribution x ON x.review_id=r.id WHERE r.reader_id=p.reader_id AND r.hidden=0) AS has_reviews,EXISTS(SELECT 1 FROM reader_connections c WHERE c.follower_id=? AND c.followed_id=p.reader_id) AS following_by_me,EXISTS(SELECT 1 FROM reader_connections c WHERE c.follower_id=p.reader_id AND c.followed_id=?) AS follows_me FROM reader_profiles p JOIN reader_accounts a ON a.id=p.reader_id LEFT JOIN reader_profile_details d ON d.reader_id=p.reader_id WHERE p.username=?").bind(viewer,viewer,username).first();
}
function readerAccessible(p,viewer){
 return !!p&&(!!p.public_profile||!!p.has_reviews||p.reader_id===viewer||!!p.following_by_me||!!p.follows_me);
}
async function readerConnections(db,id,kind,page){
 const reverse=kind==="followers",own=reverse?"followed_id":"follower_id",other=reverse?"follower_id":"followed_id";
 const {results}=await db.prepare("SELECT p.username,CASE WHEN d.public_profile=1 THEN a.display_name ELSE '' END AS name,EXISTS(SELECT 1 FROM reader_connections f WHERE f.follower_id=? AND f.followed_id=p.reader_id) AS following_by_me FROM reader_connections c JOIN reader_profiles p ON p.reader_id=c."+other+" JOIN reader_accounts a ON a.id=p.reader_id LEFT JOIN reader_profile_details d ON d.reader_id=p.reader_id WHERE c."+own+"=? ORDER BY c.created_at DESC,p.username LIMIT 21 OFFSET ?").bind(id,id,page*20).all();
 return {readers:results.slice(0,20).map(r=>({username:r.username,name:r.name||"",followingByMe:!!r.following_by_me})),hasMore:results.length>20};
}
async function profileDetails(db,id){
 const p=await db.prepare("SELECT bio,interests,avatar,public_profile FROM reader_profile_details WHERE reader_id=?").bind(id).first();
 return {bio:p?.bio||"",interests:p?JSON.parse(p.interests):[],avatar:p?.avatar||null,publicProfile:!!p?.public_profile,...await connectionCounts(db,id)};
}
function validAvatar(v){
 if(v===null)return true;
 if(typeof v!=="string"||v.length>180000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v))return false;
 try{const b=atob(v.slice(23));return b.length>4&&b.charCodeAt(0)===255&&b.charCodeAt(1)===216&&b.charCodeAt(b.length-2)===255&&b.charCodeAt(b.length-1)===217}catch{return false}
}
async function communityReviews(db,id,page=0,viewer=null){
 const {results}=await db.prepare("SELECT r.id,r.body,r.updated_at,v.rating,CASE WHEN x.review_id IS NOT NULL THEN p.username END AS username,CASE WHEN x.review_id IS NOT NULL AND d.public_profile=1 THEN 1 ELSE 0 END AS profile_public,(SELECT COUNT(*) FROM reader_review_likes l WHERE l.review_id=r.id) AS likes,EXISTS(SELECT 1 FROM reader_review_likes l WHERE l.review_id=r.id AND l.reader_id=?) AS liked,r.reader_id=? AS mine FROM reader_public_reviews r LEFT JOIN reader_public_ratings v ON v.reader_id=r.reader_id AND v.book_id=r.book_id LEFT JOIN reader_review_attribution x ON x.review_id=r.id LEFT JOIN reader_profiles p ON p.reader_id=r.reader_id LEFT JOIN reader_profile_details d ON d.reader_id=r.reader_id WHERE r.book_id=? AND r.hidden=0 ORDER BY r.updated_at DESC,r.id DESC LIMIT ? OFFSET ?").bind(viewer,viewer,id,REVIEW_PAGE_SIZE+1,page*REVIEW_PAGE_SIZE).all();
 return {reviews:results.slice(0,REVIEW_PAGE_SIZE).map(r=>({id:r.id,body:r.body,updatedAt:r.updated_at,rating:r.rating==null?null:Number(r.rating),username:r.username||null,profilePublic:!!r.profile_public,likes:Number(r.likes),likedByMe:!!r.liked,mine:!!r.mine})),hasMore:results.length>REVIEW_PAGE_SIZE};
}
// Site-wide feed uses only visible, explicitly public reviews. Older anonymous
// reviews remain anonymous even to followers; relationship and private profile
// fields are never returned. Only the authenticated reader's own follow status
// is included, not other readers' identities or private shelves.
async function readerActivity(db,viewer,scope,sort,page,limit){
 const following=scope==="following"?" AND x.review_id IS NOT NULL AND EXISTS(SELECT 1 FROM reader_connections c WHERE c.follower_id=? AND c.followed_id=r.reader_id)":"";
 const order=sort==="liked"?"likes DESC,r.updated_at DESC,r.id DESC":"r.updated_at DESC,r.id DESC";
 const args=[viewer,viewer,viewer,...(scope==="following"?[viewer]:[]),limit+1,page*limit];
 const {results}=await db.prepare("SELECT r.id,r.book_id,r.body,r.updated_at,v.rating,CASE WHEN x.review_id IS NOT NULL THEN p.username END AS username,(SELECT COUNT(*) FROM reader_review_likes l WHERE l.review_id=r.id) AS likes,EXISTS(SELECT 1 FROM reader_review_likes l WHERE l.review_id=r.id AND l.reader_id=?) AS liked,r.reader_id=? AS mine,CASE WHEN x.review_id IS NOT NULL THEN EXISTS(SELECT 1 FROM reader_connections c WHERE c.follower_id=? AND c.followed_id=r.reader_id) ELSE 0 END AS following_by_me FROM reader_public_reviews r LEFT JOIN reader_public_ratings v ON v.reader_id=r.reader_id AND v.book_id=r.book_id LEFT JOIN reader_review_attribution x ON x.review_id=r.id LEFT JOIN reader_profiles p ON p.reader_id=r.reader_id WHERE r.hidden=0"+following+" ORDER BY "+order+" LIMIT ? OFFSET ?").bind(...args).all();
 return {reviews:results.slice(0,limit).map(r=>({id:r.id,bookId:r.book_id,body:r.body,updatedAt:r.updated_at,rating:r.rating==null?null:Number(r.rating),username:r.username||null,likes:Number(r.likes),likedByMe:!!r.liked,mine:!!r.mine,followingByMe:!!r.following_by_me})),hasMore:results.length>limit};
}
async function validCommunityBook(db,id){return typeof id==="string"&&id.length>0&&id.length<=100&&!!await db.prepare("SELECT id FROM reader_catalog_books WHERE id=?").bind(id).first()}


const SHOWCASE_AUTHORS={"jenna-hendricks":"Jenna Hendricks","edward-krauss":"Edward M. Krauss"};
const EDITORIAL_INBOX="hello@halcyonliterary.com";
async function sendReaderMail(env,to,subject,message,replyTo){
 if(!env.RESEND_API_KEY)throw Error("Mail service unavailable");
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:FROM,to:[to],subject,text:message,...(replyTo?{reply_to:replyTo}:{})})});
 if(!response.ok)throw Error("Mail service unavailable");
}
async function editorialRequest(db,env,req,b,kind){
 if(b.honeypot)return json({ok:true});
 const email=emailValue(b.email),name=str(b.name,160),title=str(b.title,230),listing=str(b.listing,600),pitch=str(b.pitch,1800),subject=str(b.subject,250),message=str(b.message,6000);
 if(!validEmail(email)||(kind!=="letter"&&!name)||(kind==="contact"&&!message)||(kind==="blast"&&(!title||b.fee!==true||listing&&!/^https?:\/\//i.test(listing))))return err("Please check the required fields.");
 if(!await attempt(db,req,email,"editorial-"+kind,5,40))return err("Too many requests. Please try again later.",429);
 const campaign="The First Chapter 2027";
 const requestKey=kind==="blast"?title.toLowerCase()+(b.campaign==="upcoming"?"|upcoming":""):kind==="contact"?crypto.randomUUID():"",details=kind==="blast"?{title,listing,pitch,campaign,feeAcknowledged:true}:kind==="plus"?{request:"Picked Plus membership details"}:kind==="contact"?{subject,message}:{request:"Reader newsletter subscription"};
 const id=crypto.randomUUID(),ins=await db.prepare("INSERT OR IGNORE INTO reader_editorial_requests(id,kind,email,name,request_key,details,created_at) VALUES(?,?,?,?,?,?,?)").bind(id,kind,email,name,requestKey,JSON.stringify(details),Date.now()).run();
 if(ins.meta.changes){
   try{
    const subject=kind==="plus"?"Picked Plus membership inquiry":kind==="blast"?(b.campaign==="upcoming"?"The First Chapter 2027 submission":"The First Chapter 2027 registration"):kind==="contact"?"New Picked by Halcyon message":"New reader newsletter signup";
    await sendReaderMail(env,EDITORIAL_INBOX,subject,"Redesign preview request\nName: "+(name||"Not provided")+"\nEmail: "+email+"\n"+Object.entries(details).map(([k,v])=>k+": "+v).join("\n"),email);
    await db.prepare("UPDATE reader_editorial_requests SET notice_sent=1 WHERE id=?").bind(id).run();
   }catch(e){console.error("Editorial request stored; notification not sent",kind);}
 }
 return json({ok:true});
}
async function showcaseNewsletter(db,env,req,b){
 const author=b.author,name=Object.hasOwn(SHOWCASE_AUTHORS,author)?SHOWCASE_AUTHORS[author]:null,now=Date.now(),day=86400000;
 if(!name)return err("Unknown author.",404);
 if(b.op==="confirm"||b.op==="remove"){
   if(!validToken(b.token))return err("Invalid link.");
   const digest=await hash(b.token),remove=b.op==="remove",condition=remove?"confirmed IS NOT NULL":"confirmed IS NULL AND requested>?",args=remove?[author,digest]:[author,digest,now-day];
   const [event,change]=await db.batch([
     db.prepare("INSERT INTO reader_showcase_news_events(author,email,event,recorded) SELECT author,email,?,? FROM reader_showcase_author_news WHERE author=? AND token_hash=? AND "+condition).bind(remove?"unsubscribe":"subscribe",now,...args),
     remove?db.prepare("DELETE FROM reader_showcase_author_news WHERE author=? AND token_hash=?").bind(...args):db.prepare("UPDATE reader_showcase_author_news SET confirmed=? WHERE author=? AND token_hash=? AND "+condition).bind(now,...args)
   ]);
   if(!remove&&!await db.prepare("SELECT 1 FROM reader_showcase_author_news WHERE author=? AND token_hash=? AND confirmed IS NOT NULL").bind(author,digest).first())return err("This link has expired. Please sign up again.");
   return json({ok:true});
 }
 const email=emailValue(b.email);
 if(b.op!=="join"||b.consent!==true||b.website||!validEmail(email))return err("Please confirm your newsletter choice.");
 if(!env.RESEND_API_KEY)return err("Email confirmation is temporarily unavailable.",503);
 if(!await attempt(db,req,email,"showcase-news-"+author,4,25))return err("Please try again later.",429);
 const raw=token(),digest=await hash(raw);
 await db.prepare("DELETE FROM reader_showcase_author_news WHERE confirmed IS NULL AND requested<?").bind(now-day).run();
 const r=await db.prepare("INSERT INTO reader_showcase_author_news(author,email,token_hash,requested,consent) VALUES(?,?,?,?,?) ON CONFLICT(author,email) DO UPDATE SET token_hash=excluded.token_hash,requested=excluded.requested,consent=excluded.consent WHERE confirmed IS NULL AND requested<?").bind(author,email,digest,now,"Share my email with "+name+" for this author's newsletter only. v1",now-600000).run();
 if(r.meta.changes){
   const link=new URL("/",req.url);link.searchParams.set("view","blast");link.searchParams.set("slug",author);
   try{await sendReaderMail(env,email,"Confirm your subscription to "+name+"’s newsletter","Confirm within 24 hours to share your email with "+name+" for book news. Open this link and choose Confirm.\n\n"+link.href+"#confirm="+raw+"\n\nTo withdraw your signup, open "+link.href+"#remove="+raw+"\nIf you already receive the author’s newsletter, use its unsubscribe link too.",EDITORIAL_INBOX)}
   catch(e){await db.prepare("DELETE FROM reader_showcase_author_news WHERE token_hash=? AND confirmed IS NULL").bind(digest).run();return err("We couldn’t send the confirmation. Please try again later.",503)}
 }
 return json({ok:true});
}
async function listClubs(db,viewer,page=0){
 const {results}=await db.prepare("SELECT c.id,c.name,c.description,c.book_id,c.meeting_date,c.created_at,(SELECT COUNT(*) FROM reader_club_members m WHERE m.club_id=c.id) AS members,EXISTS(SELECT 1 FROM reader_club_members m WHERE m.club_id=c.id AND m.reader_id=?) AS joined,c.owner_id=? AS owner FROM reader_clubs c WHERE closed=0 ORDER BY c.updated_at DESC,c.id LIMIT 51 OFFSET ?").bind(viewer,viewer,50*page).all();
 return {clubs:results.slice(0,50).map(c=>({id:c.id,name:c.name,description:c.description,bookId:c.book_id,meetingDate:c.meeting_date,members:Number(c.members),joined:!!c.joined,owner:!!c.owner})),hasMore:results.length>50};
}
export async function onRequest({request:req,env,params}){
 const action=String(params.action||""),db=env.READER_DB,origin=new URL(req.url).origin;
 if(!db)return err("Reader accounts are not configured on this deployment.",503);
 if(req.method!=="GET"&&req.method!=="POST")return err("Method not allowed.",405);
 if(req.method==="POST"){
   if(req.headers.get("Origin")!==origin||!req.headers.get("Content-Type")?.startsWith("application/json"))return err("Request not allowed.",403);
 }
 try{
   // Keep the existing password verifiers valid. Only these four operations
   // use the original signing key on the pinned, same-project deployment.
   if(req.method==="POST" && !env.READER_AUTH_SECRET &&
      ["signup","resend-code","verify-code","password-login"].includes(action)){
     const service="https://4e534093.picked-by-halcyon.pages.dev";
     if(origin===service)return err("Authentication unavailable.",503);
     const payload=await readBody(req);
     const result=await fetch(service+"/api/reader/"+action,{
       method:"POST",redirect:"manual",headers:{"Content-Type":"application/json","Origin":service},
       body:JSON.stringify(payload)
     });
     if(!result.headers.get("content-type")?.includes("application/json"))return err("Authentication unavailable.",503);
     const headers=new Headers({"Content-Type":"application/json","Cache-Control":"no-store"});
     const session=result.headers.get("set-cookie");
     if(session?.startsWith(COOKIE+"="))headers.set("Set-Cookie",session);
     return new Response(result.body,{status:result.status,headers});
   }
   if(action==="clubs"&&req.method==="GET"){
     const a=await auth(req,db),page=Number(new URL(req.url).searchParams.get("page")||0);
     if(!Number.isInteger(page)||page<0||page>10000)return err("Invalid club page.");
     return json({ok:true,...await listClubs(db,a?.id||null,page)});
   }
   if(action==="community"&&req.method==="GET"){
     return json({ok:true,averages:await communityAverages(db)});
   }
   if(action==="reader-activity"&&req.method==="GET"){
     const params=new URL(req.url).searchParams,scope=params.get("scope")||"all",sort=params.get("sort")||"latest",page=Number(params.get("page")||0),limit=Number(params.get("limit")||15);
     if(!["all","following"].includes(scope)||!["latest","liked"].includes(sort)||!Number.isInteger(page)||page<0||page>10000||!Number.isInteger(limit)||limit<1||limit>20)return err("Invalid activity feed request.");
     const a=await auth(req,db);
     if(scope==="following"&&!a)return err("Please sign in to view activity from your followed readers.",401);
     return json({ok:true,...await readerActivity(db,a?.id||null,scope,sort,page,limit)});
   }
   if(action==="community-reviews"&&req.method==="GET"){
     const params=new URL(req.url).searchParams,id=params.get("book"),page=Number(params.get("page")||0);
     if(!await validCommunityBook(db,id))return err("Book not found.",404);
     if(!Number.isInteger(page)||page<0||page>10000)return err("Invalid review page.");
     const a=await auth(req,db);return json({ok:true,...await communityReviews(db,id,page,a?.id||null)});
   }
   if(action==="public-profile"&&req.method==="GET"){
     const username=new URL(req.url).searchParams.get("username")||"",a=await auth(req,db),viewer=a?.id||null;
     const p=await readerByUsername(db,username,viewer);
     if(!readerAccessible(p,viewer))return err("This reader profile is private or unavailable.",404);
     const counts=await connectionCounts(db,p.reader_id),visible=!!p.public_profile;
     const {results}=await db.prepare("SELECT r.book_id,r.body,r.updated_at,v.rating FROM reader_public_reviews r JOIN reader_review_attribution x ON x.review_id=r.id LEFT JOIN reader_public_ratings v ON v.reader_id=r.reader_id AND v.book_id=r.book_id WHERE r.reader_id=? AND r.hidden=0 ORDER BY r.updated_at DESC,r.id DESC LIMIT 5").bind(p.reader_id).all();
     return json({ok:true,reader:{username:p.username,name:visible?p.display_name||"":"",genres:visible?JSON.parse(p.genres):[],bio:visible?p.bio||"":"",interests:visible?JSON.parse(p.interests||"[]"):[],avatar:visible?p.avatar:null,publicProfile:visible,...counts,followingByMe:!!p.following_by_me,followsMe:!!p.follows_me,mine:p.reader_id===viewer,reviews:results.map(r=>({bookId:r.book_id,body:r.body,updatedAt:r.updated_at,rating:r.rating==null?null:Number(r.rating)}))}});
   }
   if(action==="reader-connections"&&req.method==="GET"){
     const a=await auth(req,db);if(!a)return err("Please sign in to your reader account.",401);
     const params=new URL(req.url).searchParams,kind=params.get("kind"),page=Number(params.get("page")||0);
     if(!["followers","following"].includes(kind)||!Number.isInteger(page)||page<0||page>10000)return err("Invalid reader connection page.");
     return json({ok:true,...await readerConnections(db,a.id,kind,page),...await connectionCounts(db,a.id)});
   }
   if(action==="profile-details"&&req.method==="GET"){
     const a=await auth(req,db);if(!a)return err("Please sign in to your reader account.",401);
     return json({ok:true,details:await profileDetails(db,a.id)});
   }
   if(action==="session"&&req.method==="GET"){
     const a=await auth(req,db);
     return json({ok:true,account:a?await profile(db,a):null,state:a?await state(db,a.id):null});
   }
   if(req.method!=="POST")return err("Method not allowed.",405);
   const b=await readBody(req,action==="profile-details"?200000:action==="onboard-books"?64000:10000);
   if(!b||typeof b!=="object"||Array.isArray(b))return err("Invalid request.");
   if(action==="plus-inquiry"||action==="blast-inquiry"||action==="reader-letter"||action==="editorial-contact")return editorialRequest(db,env,req,b,action==="plus-inquiry"?"plus":action==="blast-inquiry"?"blast":action==="editorial-contact"?"contact":"letter");
   if(action==="showcase-author-news")return showcaseNewsletter(db,env,req,b);
   if(action==="signup"){
     if(!env.READER_AUTH_SECRET||!env.RESEND_API_KEY)return err("Registration is temporarily unavailable.",503);
     const email=emailValue(b.email),first=str(b.firstName,60),last=str(b.lastName,60),username=str(b.username,24).toLowerCase();
     const genres=Array.isArray(b.genres)?[...new Set(b.genres)]:[];
     if(!validEmail(email)||!first||!last||!(/^[a-z0-9_]{3,24}$/).test(username)||!validProof(b.passwordProof)||!genres.length||genres.some(v=>!GENRES.includes(v)))return err("Check your name, username, email, password and genres.");
     if(!await attempt(db,req,email,"signup",3,15))return err("Please wait before requesting another verification code.",429);
     const existing=await db.prepare("SELECT p.reader_id FROM reader_profiles p JOIN reader_accounts a ON a.id=p.reader_id WHERE a.email=? OR p.username=?").bind(email,username).first();
     if(existing)return err("These registration details are unavailable. Sign in or choose another username.",409);
     const challenge=token(),challengeHash=await hash(challenge),salt=token(),code=code6(),now=Date.now();
     // The browser applies PBKDF2-SHA256 (600,000 iterations) before HTTPS transmission.
     // A unique server salt and private pepper protect stored verifiers. Neither password nor proof is stored.
     const verifier=await keyed(env.READER_AUTH_SECRET,"pbh-password-v1:"+salt+":"+email+":"+b.passwordProof);
     const codeHash=await keyed(env.READER_AUTH_SECRET,"pbh-otp:"+challenge+":"+code);
     await db.batch([
       db.prepare("DELETE FROM reader_registration WHERE expires_at<? OR email=?").bind(now,email),
       db.prepare("DELETE FROM reader_login_attempts WHERE created_at<?").bind(now-3600000),
       db.prepare("INSERT INTO reader_registration(challenge_hash,email,first_name,last_name,username,password_salt,password_verifier,genres,code_hash,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(challengeHash,email,first,last,username,salt,verifier,JSON.stringify(genres),codeHash,now+15*60000,now)
     ]);
     const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:FROM,to:[email],subject:"Your Picked by Halcyon verification code",text:"Your verification code is "+code+". It expires in 15 minutes. If you did not request an account, ignore this email.",html:'<div style="font-family:Arial,sans-serif;color:#23474a"><h2>Confirm your reader account</h2><p>Your verification code is:</p><p style="font-size:32px;letter-spacing:6px;font-weight:bold">'+code+'</p><p>Enter this code on Picked by Halcyon within 15 minutes. If you did not request an account, ignore this email.</p></div>'})});
     if(!sent.ok){await db.prepare("DELETE FROM reader_registration WHERE challenge_hash=?").bind(challengeHash).run();return err("We couldn't send the code. Please try again later.",503)}
     return json({ok:true,challenge,email,expiresIn:900});
   }
   if(action==="resend-code"){
     if(!env.READER_AUTH_SECRET||!env.RESEND_API_KEY||!validToken(b.challenge))return err("Start registration again.");
     const now=Date.now(),ch=await hash(b.challenge);
     const pending=await db.prepare("SELECT email FROM reader_registration WHERE challenge_hash=? AND expires_at>?").bind(ch,now).first();
     if(!pending)return err("This registration has expired. Change your details to start again.");
     if(!await attempt(db,req,pending.email,"signup",3,15))return err("Please wait before requesting another verification code.",429);
     const code=code6(),digest=await keyed(env.READER_AUTH_SECRET,"pbh-otp:"+b.challenge+":"+code);
     await db.prepare("UPDATE reader_registration SET code_hash=?,attempts=0,expires_at=? WHERE challenge_hash=?").bind(digest,now+15*60000,ch).run();
     const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:FROM,to:[pending.email],subject:"Your new Picked by Halcyon verification code",text:"Your verification code is "+code+". It expires in 15 minutes. If you did not request an account, ignore this email."})});
     if(!sent.ok)return err("We couldn't send the code. Please try again later.",503);
     return json({ok:true});
   }
   if(action==="verify-code"){
     if(!env.READER_AUTH_SECRET||!validToken(b.challenge)||typeof b.code!=="string"||!/^\d{6}$/.test(b.code))return err("Enter the six-digit verification code.");
     const now=Date.now(),ch=await hash(b.challenge);
     const pending=await db.prepare("UPDATE reader_registration SET attempts=attempts+1 WHERE challenge_hash=? AND expires_at>? AND attempts<5 RETURNING *").bind(ch,now).first();
     if(!pending)return err("This code has expired or reached its attempt limit. Start registration again.",400);
     if(!equal(pending.code_hash,await keyed(env.READER_AUTH_SECRET,"pbh-otp:"+b.challenge+":"+b.code)))return err("That code is incorrect. Try again.");
     const consumed=await db.prepare("DELETE FROM reader_registration WHERE challenge_hash=? RETURNING challenge_hash").bind(ch).first();
     if(!consumed)return err("This code has already been used.");
     const existing=await db.prepare("SELECT p.reader_id FROM reader_profiles p JOIN reader_accounts a ON a.id=p.reader_id WHERE a.email=? OR p.username=?").bind(pending.email,pending.username).first();
     if(existing)return err("These registration details are unavailable. Sign in instead.",409);
     const reader=await db.prepare("INSERT INTO reader_accounts(id,email,display_name,created_at) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET email=excluded.email RETURNING id,email,display_name").bind(crypto.randomUUID(),pending.email,pending.first_name+" "+pending.last_name,now).first();
     await db.batch([
       db.prepare("INSERT INTO reader_profiles(reader_id,first_name,last_name,username,password_salt,password_verifier,genres,verified_at) VALUES(?,?,?,?,?,?,?,?)").bind(reader.id,pending.first_name,pending.last_name,pending.username,pending.password_salt,pending.password_verifier,pending.genres,now),
       db.prepare("UPDATE reader_accounts SET display_name=? WHERE id=?").bind(pending.first_name+" "+pending.last_name,reader.id),
       notification(db,reader.id,"Your reader account is verified. Welcome to Picked by Halcyon!")
     ]);
     return sessionResponse(db,{...reader,display_name:pending.first_name+" "+pending.last_name});
   }
   if(action==="password-login"){
     if(!env.READER_AUTH_SECRET)return err("Sign-in is temporarily unavailable.",503);
     const email=emailValue(b.email);if(!validEmail(email)||!validProof(b.passwordProof))return err("Enter your email and password.");
     if(!await attempt(db,req,email,"password",8,40,15*60000))return err("Too many sign-in attempts. Please wait or use an email sign-in link.",429);
     const reader=await db.prepare("SELECT a.id,a.email,a.display_name,p.password_salt,p.password_verifier FROM reader_accounts a JOIN reader_profiles p ON p.reader_id=a.id WHERE a.email=?").bind(email).first();
     const computed=await keyed(env.READER_AUTH_SECRET,"pbh-password-v1:"+(reader?.password_salt||"unavailable")+":"+email+":"+b.passwordProof);
     if(!reader||!equal(reader.password_verifier,computed))return err("Email or password is incorrect.",401);
     return sessionResponse(db,reader);
   }
   if(action==="request-link"){
     const email=emailValue(b.email);
     if(!validEmail(email))return err("Enter a valid email address.");
     if(!env.RESEND_API_KEY)return err("Sign-in email is not configured.",503);
     if(!await db.prepare("SELECT id FROM reader_accounts WHERE email=?").bind(email).first())return json({ok:true,message:"If an account exists for this email, check your inbox for a sign-in link."});
     const now=Date.now(),ip=req.headers.get("CF-Connecting-IP")||"unknown";
     const [eh,ih]=await Promise.all([hash("email:"+email),hash("ip:"+ip)]);
     const res=await db.prepare("INSERT INTO reader_login_attempts(id,email_hash,ip_hash,created_at) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM reader_login_attempts WHERE email_hash=? AND created_at>?)<3 AND (SELECT COUNT(*) FROM reader_login_attempts WHERE ip_hash=? AND created_at>?)<10").bind(crypto.randomUUID(),eh,ih,now,eh,now-3600000,ih,now-3600000).run();
     if(!res.meta.changes)return json({ok:true,message:"If sign-in is available, check your inbox. Please wait before requesting another link."});
     const raw=token(),digest=await hash(raw);
     await db.batch([
       db.prepare("DELETE FROM reader_login_attempts WHERE created_at<?").bind(now-3600000),
       db.prepare("DELETE FROM reader_login_links WHERE expires_at<?").bind(now),
       db.prepare("DELETE FROM reader_sessions WHERE expires_at<?").bind(now),
       db.prepare("INSERT INTO reader_login_links(token_hash,email,created_at,expires_at) VALUES(?,?,?,?)").bind(digest,email,now,now+15*60000)
     ]);
     const link=origin+"/?view=account#verify="+raw;
     const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:FROM,to:[email],subject:"Your Picked by Halcyon sign-in link",text:"Open this one-time link to sign in to your Picked by Halcyon reader account. It expires in 15 minutes.\n\n"+link+"\n\nIf you did not request this, you can ignore this email.",html:'<div style="font-family:Arial,sans-serif;color:#23474a;line-height:1.65"><h2>Your next chapter awaits.</h2><p>Use this secure, one-time link to sign in to your reader account.</p><a style="display:inline-block;background:#23474a;color:white;padding:12px 20px;text-decoration:none" href="'+link+'">Sign in to Picked by Halcyon</a><p>This link expires in 15 minutes. If you did not request it, ignore this email.</p></div>'})});
     if(!response.ok){await db.prepare("DELETE FROM reader_login_links WHERE token_hash=?").bind(digest).run();return err("We couldn't send the sign-in link. Please try again later.",503)}
     return json({ok:true,message:"Check your inbox for your sign-in link. It expires in 15 minutes."});
   }
   if(action==="verify"){
     if(!validToken(b.token))return err("Invalid or expired sign-in link.",400);
     const now=Date.now();
     const link=await db.prepare("DELETE FROM reader_login_links WHERE token_hash=? AND expires_at>? RETURNING email").bind(await hash(b.token),now).first();
     if(!link)return err("This sign-in link has expired or already been used. Request a new one.",400);
     const reader=await db.prepare("SELECT id,email,display_name FROM reader_accounts WHERE email=?").bind(link.email).first();
     if(!reader)return err("Account not found. Please register.",404);
     return sessionResponse(db,reader);
   }
   const a=await auth(req,db);
   if(action==="logout"){
     if(a)await db.prepare("DELETE FROM reader_sessions WHERE token_hash=?").bind(a.session).run();
     return json({ok:true},200,{"Set-Cookie":cookie("")});
   }
   if(!a)return err("Please sign in to your reader account.",401);
   if(action==="club-save"){
     const p=await profile(db,a);if(!p.username)return err("Complete your reader registration before creating a club.",409);
     const name=str(b.name,80),description=str(b.description,1200),bookId=b.bookId||null,meetingDate=b.meetingDate||null;
     if(!name||!description||typeof b.name!=="string"||b.name.trim().length>80||typeof b.description!=="string"||b.description.trim().length>1200||bookId&&!await validCommunityBook(db,bookId)||meetingDate&&(typeof meetingDate!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(meetingDate)||!Number.isFinite(Date.parse(meetingDate))||new Date(meetingDate).toISOString().slice(0,10)!==meetingDate))return err("Enter a valid club name, description, book and meeting date.");
     if(!await attempt(db,req,a.email,"club-save",15,60))return err("Too many club changes. Please try again later.",429);
     if(b.id){
       const change=await db.prepare("UPDATE reader_clubs SET name=?,description=?,book_id=?,meeting_date=?,updated_at=? WHERE id=? AND owner_id=? AND closed=0").bind(name,description,bookId,meetingDate,Date.now(),b.id,a.id).run();
       if(!change.meta.changes)return err("Only the host can edit this club.",403);
     }else{
       const active=await db.prepare("SELECT COUNT(*) AS n FROM reader_clubs WHERE owner_id=? AND closed=0").bind(a.id).first();if(active.n>=10)return err("You can host up to 10 active book clubs.");
       const id=crypto.randomUUID(),now=Date.now();
       await db.batch([db.prepare("INSERT INTO reader_clubs(id,owner_id,name,description,book_id,meeting_date,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)").bind(id,a.id,name,description,bookId,meetingDate,now,now),db.prepare("INSERT INTO reader_club_members(club_id,reader_id,joined_at) VALUES(?,?,?)").bind(id,a.id,now)]);
     }
     return json({ok:true});
   }
   if(action==="club-join"){
     const p=await profile(db,a);if(!p.username)return err("Complete your reader registration before joining a club.",409);
     if(typeof b.id!=="string"||b.id.length>100||typeof b.join!=="boolean")return err("Invalid club request.");
     const club=await db.prepare("SELECT owner_id FROM reader_clubs WHERE id=? AND closed=0").bind(b.id).first();
     if(!club)return err("This club is unavailable.",404);
     if(!b.join&&club.owner_id===a.id)return err("The host must close the club instead of leaving.");
     if(!await attempt(db,req,a.email,"club-join",60,250))return err("Too many club changes. Please try again later.",429);
     if(b.join)await db.prepare("INSERT OR IGNORE INTO reader_club_members(club_id,reader_id,joined_at) SELECT id,?,? FROM reader_clubs WHERE id=? AND closed=0").bind(a.id,Date.now(),b.id).run();
     else await db.prepare("DELETE FROM reader_club_members WHERE club_id=? AND reader_id=?").bind(b.id,a.id).run();
     return json({ok:true});
   }
   if(action==="club-close"){
     if(typeof b.id!=="string"||b.confirm!==true)return err("Confirm closing the club.");
     const change=await db.prepare("UPDATE reader_clubs SET closed=1,updated_at=? WHERE id=? AND owner_id=? AND closed=0").bind(Date.now(),b.id,a.id).run();
     if(!change.meta.changes)return err("Only the host can close this club.",403);
     return json({ok:true});
   }
   if(action==="profile-details"){
     const p=await profile(db,a),name=str(b.name,80),bio=typeof b.bio==="string"?b.bio.trim():null;
     const genres=Array.isArray(b.genres)?[...new Set(b.genres)]:null;
     const interests=Array.isArray(b.interests)&&b.interests.every(i=>typeof i==="string")?[...new Set(b.interests.map(i=>i.trim()).filter(Boolean))]:null;
     if(!name||bio===null||bio.length>800||!interests||interests.length>12||interests.some(i=>i.length>40)||!genres||genres.some(g=>!GENRES.includes(g))||typeof b.publicProfile!=="boolean"||!validAvatar(b.avatar))return err("Check your profile: a name, bio up to 800 characters, and up to 12 interests (40 characters each). Upload a valid JPEG photo.");
     if(b.publicProfile&&!p.username)return err("Complete your reader registration before making your profile public.",409);
     if(!await attempt(db,req,a.email,"profile-details",40,200))return err("Too many profile changes. Please try again later.",429);
     await db.batch([
       db.prepare("UPDATE reader_accounts SET display_name=? WHERE id=?").bind(name,a.id),
       db.prepare("UPDATE reader_profiles SET genres=? WHERE reader_id=?").bind(JSON.stringify(genres),a.id),
       db.prepare("INSERT INTO reader_profile_details(reader_id,bio,interests,avatar,public_profile,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(reader_id) DO UPDATE SET bio=excluded.bio,interests=excluded.interests,avatar=excluded.avatar,public_profile=excluded.public_profile,updated_at=excluded.updated_at").bind(a.id,bio,JSON.stringify(interests),b.avatar,b.publicProfile?1:0,Date.now())
     ]);
     return json({ok:true,account:await profile(db,{...a,display_name:name}),details:await profileDetails(db,a.id)});
   }
   if(action==="reader-follow"){
     if(typeof b.follow!=="boolean")return err("Invalid follow request.");
     const own=await profile(db,a);
     if(!own.username)return err("Complete your reader registration before following readers.",409);
     const p=await readerByUsername(db,b.username,a.id);
     if(!readerAccessible(p,a.id))return err("This reader profile is private or unavailable.",404);
     if(p.reader_id===a.id)return err("You cannot follow yourself.",400);
     if(!await attempt(db,req,a.email,"reader-follow",100,400))return err("Too many follow changes. Please try again later.",429);
     if(b.follow)await db.prepare("INSERT OR IGNORE INTO reader_connections(follower_id,followed_id,created_at) VALUES(?,?,?)").bind(a.id,p.reader_id,Date.now()).run();
     else await db.prepare("DELETE FROM reader_connections WHERE follower_id=? AND followed_id=?").bind(a.id,p.reader_id).run();
     const now=await readerByUsername(db,p.username,a.id);
     return json({ok:true,followingByMe:!!now.following_by_me,...await connectionCounts(db,p.reader_id),accessible:readerAccessible(now,a.id)});
   }
   if(action==="review-like"){
     if(typeof b.id!=="string"||b.id.length>100||typeof b.like!=="boolean")return err("Invalid like request.");
     const review=await db.prepare("SELECT reader_id FROM reader_public_reviews WHERE id=? AND hidden=0").bind(b.id).first();
     if(!review)return err("This review is no longer available.",404);
     if(review.reader_id===a.id)return err("You cannot like your own review.",400);
     if(!await attempt(db,req,a.email,"review-like",180,700))return err("Too many likes. Please try again later.",429);
     if(b.like)await db.prepare("INSERT OR IGNORE INTO reader_review_likes(review_id,reader_id,created_at) SELECT id,?,? FROM reader_public_reviews WHERE id=? AND hidden=0").bind(a.id,Date.now(),b.id).run();
     else await db.prepare("DELETE FROM reader_review_likes WHERE review_id=? AND reader_id=?").bind(b.id,a.id).run();
     const r=await db.prepare("SELECT COUNT(*) AS likes,MAX(reader_id=?) AS liked FROM reader_review_likes WHERE review_id=?").bind(a.id,b.id).first();
     return json({ok:true,likes:Number(r.likes),likedByMe:!!r.liked});
   }
   if(action==="profile"){
     const name=str(b.name,80);await db.prepare("UPDATE reader_accounts SET display_name=? WHERE id=?").bind(name,a.id).run();
     return json({ok:true,account:await profile(db,{...a,display_name:name})});
   }
   if(action==="delete"){
     if(b.confirm!==true)return err("Confirm account deletion.");
     await db.batch([db.prepare("DELETE FROM reader_login_links WHERE email=?").bind(a.email),db.prepare("DELETE FROM reader_registration WHERE email=?").bind(a.email),db.prepare("DELETE FROM reader_accounts WHERE id=?").bind(a.id)]);
     return json({ok:true},200,{"Set-Cookie":cookie("")});
   }
   if(action==="onboard-start"){
     await db.prepare("UPDATE reader_profiles SET stage='books' WHERE reader_id=? AND stage='confirmed'").bind(a.id).run();
     return json({ok:true,account:await profile(db,a),state:await state(db,a.id)});
   }
   if(action==="onboard-books"){
     const p=await profile(db,a);if(p.stage!=="books")return err("Finish the preceding onboarding step first.",409);
     if(!Array.isArray(b.want)||!b.ratings||typeof b.ratings!=="object"||Array.isArray(b.ratings))return err("Refresh the page to use the new bookshelf.");
     const rated=Object.entries(b.ratings);
     const picks=[...b.want.map(id=>[id,null]),...rated];
     if(picks.length<20||picks.length>1000||new Set(picks.map(([id])=>id)).size!==picks.length||
        picks.some(([id])=>typeof id!=="string"||!id||id.length>100))return err("Choose at least 20 different books.");
     if(rated.some(([,v])=>!Number.isInteger(v)||v<1||v>5))return err("Choose between one and five stars.");
     const stored=JSON.stringify(picks);
     const count=await db.prepare("SELECT COUNT(*) AS n FROM reader_catalog_books WHERE id IN (SELECT json_extract(value,'$[0]') FROM json_each(?))").bind(stored).first();
     if(Number(count.n)!==picks.length)return err("One of the selected books was not found.");
     const now=Date.now();
     const statements=[
       db.prepare("INSERT INTO reader_book_state(reader_id,book_id,shelf,rating) SELECT ?,json_extract(value,'$[0]'),CASE WHEN json_extract(value,'$[1]') IS NULL THEN 'want' ELSE 'read' END,json_extract(value,'$[1]') FROM json_each(?) WHERE EXISTS(SELECT 1 FROM reader_profiles WHERE reader_id=? AND stage='books') ON CONFLICT(reader_id,book_id) DO UPDATE SET shelf=excluded.shelf,rating=COALESCE(excluded.rating,reader_book_state.rating)").bind(a.id,stored,a.id)
     ];
     if(rated.length){
       const id=b.review?.id,review=typeof b.review?.body==="string"?b.review.body.trim():"";
       if(!p.username||!rated.some(([key])=>key===id)||!review||review.length>4000)return err("Write a review for one book you rated.");
       if(!await attempt(db,req,a.email,"community-review",15,60))return err("Please try again later.",429);
       const reviewId=crypto.randomUUID();
       statements.push(
        db.prepare("INSERT INTO reader_public_ratings(reader_id,book_id,rating,updated_at) SELECT ?,key,value,? FROM json_each(?) WHERE EXISTS(SELECT 1 FROM reader_profiles WHERE reader_id=? AND stage='books') ON CONFLICT(reader_id,book_id) DO UPDATE SET rating=excluded.rating,updated_at=excluded.updated_at").bind(a.id,now,JSON.stringify(b.ratings),a.id),
        db.prepare("INSERT INTO reader_public_reviews(id,reader_id,book_id,body,published_at,updated_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM reader_profiles WHERE reader_id=? AND stage='books')").bind(reviewId,a.id,id,review,now,now,a.id),
        db.prepare("UPDATE reader_book_state SET review=? WHERE reader_id=? AND book_id=? AND EXISTS(SELECT 1 FROM reader_public_reviews WHERE id=?)").bind(review,a.id,id,reviewId),
        db.prepare("INSERT INTO reader_review_attribution(review_id) SELECT id FROM reader_public_reviews WHERE id=?").bind(reviewId)
       );
     }else if(b.review)return err("Only review a book you rated.");
     statements.push(db.prepare("UPDATE reader_profiles SET stage='goal' WHERE reader_id=? AND stage='books'").bind(a.id));
     await db.batch(statements);
     return json({ok:true,account:await profile(db,a),state:await state(db,a.id)});
   }
   if(action==="goal"){
     const p=await profile(db,a),year=new Date().getUTCFullYear();
     if(!["goal","complete"].includes(p.stage))return err("Choose your 20 books first.",409);
     if(!Number.isInteger(b.goal)||b.goal<1||b.goal>1000||!Number.isInteger(b.year)||![year,year+1].includes(b.year))return err("Enter a reading goal between 1 and 1,000 books for this year or next year.");
     await db.batch([
       db.prepare("UPDATE reader_profiles SET goal=?,goal_year=?,stage='complete' WHERE reader_id=?").bind(b.goal,b.year,a.id),
       notification(db,a.id,"Your "+b.year+" reading goal is set: "+b.goal+" books.")
     ]);
     return json({ok:true,account:await profile(db,a),state:await state(db,a.id)});
   }
   if(action==="notifications-read"){
     await db.prepare("UPDATE reader_notifications SET seen=1 WHERE reader_id=?").bind(a.id).run();
     return json({ok:true,state:await state(db,a.id)});
   }
   if(action==="community-rate"){
     const id=b.id;
     if(!await validCommunityBook(db,id))return err("Book not found.",404);
     if(b.rating!==null&&(!Number.isInteger(b.rating)||b.rating<1||b.rating>5))return err("Choose a rating between one and five stars.");
     if(!await attempt(db,req,a.email,"community-rate",120,500))return err("Too many rating changes. Please try again later.",429);
     const statements=[db.prepare("INSERT OR IGNORE INTO reader_book_state(reader_id,book_id) VALUES(?,?)").bind(a.id,id)];
     if(b.rating===null){
       statements.push(db.prepare("DELETE FROM reader_public_ratings WHERE reader_id=? AND book_id=?").bind(a.id,id));
       statements.push(db.prepare("UPDATE reader_book_state SET rating=NULL WHERE reader_id=? AND book_id=?").bind(a.id,id));
     }else{
       statements.push(db.prepare("INSERT INTO reader_public_ratings(reader_id,book_id,rating,updated_at) VALUES(?,?,?,?) ON CONFLICT(reader_id,book_id) DO UPDATE SET rating=excluded.rating,updated_at=excluded.updated_at").bind(a.id,id,b.rating,Date.now()));
       statements.push(db.prepare("UPDATE reader_book_state SET rating=? WHERE reader_id=? AND book_id=?").bind(b.rating,a.id,id));
     }
     await db.batch(statements);
     return json({ok:true,average:await communityAverage(db,id),state:await state(db,a.id)});
   }
   if(action==="community-review"){
     const id=b.id;
     if(!await validCommunityBook(db,id))return err("Book not found.",404);
     if(typeof b.publish!=="boolean")return err("Choose whether to publish or remove your review.");
     if(b.publish){
       const p=await profile(db,a);if(!p.username)return err("Complete your reader registration before publishing a review.",409);
       const review=typeof b.review==="string"?b.review.trim():"";
       if(!review||review.length>4000)return err("Write a review between 1 and 4,000 characters.");
       if(!await attempt(db,req,a.email,"community-review",15,60))return err("Too many review changes. Please try again later.",429);
       // Hidden reviews are removed by moderation and cannot be automatically republished.
       const current=await db.prepare("SELECT hidden FROM reader_public_reviews WHERE reader_id=? AND book_id=?").bind(a.id,id).first();
       if(current?.hidden)return err("This review is unavailable. Contact the editorial team if you believe this is a mistake.",403);
       const now=Date.now();
       await db.batch([
         db.prepare("INSERT INTO reader_public_reviews(id,reader_id,book_id,body,published_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(reader_id,book_id) DO UPDATE SET body=excluded.body,updated_at=excluded.updated_at WHERE reader_public_reviews.hidden=0").bind(crypto.randomUUID(),a.id,id,review,now,now),
         db.prepare("INSERT OR IGNORE INTO reader_book_state(reader_id,book_id) VALUES(?,?)").bind(a.id,id),
         db.prepare("UPDATE reader_book_state SET review=? WHERE reader_id=? AND book_id=?").bind(review,a.id,id),
         db.prepare("INSERT OR IGNORE INTO reader_review_attribution(review_id) SELECT id FROM reader_public_reviews WHERE reader_id=? AND book_id=? AND hidden=0").bind(a.id,id)
       ]);
     }else{
       // Keep the user's private copy. A moderation-hidden record stays hidden.
       await db.prepare("DELETE FROM reader_public_reviews WHERE reader_id=? AND book_id=? AND hidden=0").bind(a.id,id).run();
     }
     return json({ok:true,state:await state(db,a.id),...await communityReviews(db,id,0,a.id)});
   }
   if(action==="book"){
     const id=str(b.id,100);
     if(!await db.prepare("SELECT id FROM reader_catalog_books WHERE id=?").bind(id).first())return err("Book not found.",404);
     const hasShelf=Object.hasOwn(b,"shelf"),hasRating=Object.hasOwn(b,"rating"),hasReview=Object.hasOwn(b,"review");
     if((hasShelf&&b.shelf!==null&&!["want","reading","read"].includes(b.shelf))||
        (hasRating&&(!Number.isInteger(b.rating)||b.rating<1||b.rating>5))||
        (hasReview&&(typeof b.review!=="string"||b.review.length>4000)))return err("Invalid book update.");
     if(!hasShelf&&!hasRating&&!hasReview)return err("No update provided.");
     const statements=[db.prepare("INSERT OR IGNORE INTO reader_book_state(reader_id,book_id) VALUES(?,?)").bind(a.id,id)];
     if(hasShelf){
       const p=await profile(db,a),year=new Date().getUTCFullYear(),previous=await db.prepare("SELECT shelf FROM reader_book_state WHERE reader_id=? AND book_id=?").bind(a.id,id).first();
       if(p.stage==="complete"&&p.goalYear===year){
         if(b.shelf==="read"&&previous?.shelf!=="read")statements.push(db.prepare("INSERT OR IGNORE INTO reader_goal_reads(reader_id,book_id,year) VALUES(?,?,?)").bind(a.id,id,year));
         else if(b.shelf!=="read")statements.push(db.prepare("DELETE FROM reader_goal_reads WHERE reader_id=? AND book_id=? AND year=?").bind(a.id,id,year));
       }
     }
     if(hasShelf)statements.push(db.prepare("UPDATE reader_book_state SET shelf=? WHERE reader_id=? AND book_id=?").bind(b.shelf,a.id,id));
     if(hasRating)statements.push(db.prepare("UPDATE reader_book_state SET rating=? WHERE reader_id=? AND book_id=?").bind(b.rating,a.id,id));
     if(hasReview)statements.push(db.prepare("UPDATE reader_book_state SET review=? WHERE reader_id=? AND book_id=?").bind(b.review.trim(),a.id,id));
     await db.batch(statements);return json({ok:true,state:await state(db,a.id)});
   }
   if(action==="follow"){
     const id=str(b.id,100);
     if(typeof b.follow!=="boolean"||!await db.prepare("SELECT id FROM reader_catalog_authors WHERE id=?").bind(id).first())return err("Invalid author.");
     if(b.follow)await db.prepare("INSERT OR IGNORE INTO reader_follows(reader_id,author_id) VALUES(?,?)").bind(a.id,id).run();
     else await db.prepare("DELETE FROM reader_follows WHERE reader_id=? AND author_id=?").bind(a.id,id).run();
     return json({ok:true,state:await state(db,a.id)});
   }
   return err("Not found.",404);
 }catch(e){console.error("Reader API failure",action,e?.name||"Error");return err(e.message==="body_too_large"?"Request is too large.":"Reader service is temporarily unavailable.",e.message==="body_too_large"?413:503)}
}
