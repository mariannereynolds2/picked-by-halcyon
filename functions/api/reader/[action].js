/* Passwordless reader accounts for the isolated redesign preview.
   No production PBH_DB reads/writes; all private data is scoped to a verified session. */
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
async function readBody(req){let body=await req.text();if(body.length>10000)throw Error("body_too_large");try{return JSON.parse(body)}catch{return {}}}
async function auth(req,db){
 const raw=getToken(req);if(!validToken(raw))return null;
 const session=await hash(raw);
 const account=await db.prepare("SELECT a.id,a.email,a.display_name FROM reader_sessions s JOIN reader_accounts a ON a.id=s.reader_id WHERE s.token_hash=? AND s.expires_at>?").bind(session,Date.now()).first();
 return account?{...account,session}:null;
}
async function state(db,id){
 const [books,authors]=await db.batch([
   db.prepare("SELECT book_id,shelf,rating,review FROM reader_book_state WHERE reader_id=?").bind(id),
   db.prepare("SELECT author_id FROM reader_follows WHERE reader_id=?").bind(id)
 ]);
 const saved={},ratings={},reviews={},following={};
 for(const row of books.results){if(row.shelf)saved[row.book_id]=row.shelf;if(row.rating)ratings[row.book_id]=row.rating;if(row.review)reviews[row.book_id]=row.review}
 for(const row of authors.results)following[row.author_id]=true;
 return {saved,ratings,reviews,following};
}
const profile=a=>({email:a.email,name:a.display_name||""});
export async function onRequest({request:req,env,params}){
 const action=String(params.action||""),db=env.READER_DB,origin=new URL(req.url).origin;
 if(!db)return err("Reader accounts are not configured on this deployment.",503);
 if(req.method!=="GET"&&req.method!=="POST")return err("Method not allowed.",405);
 if(req.method==="POST"){
   if(req.headers.get("Origin")!==origin||!req.headers.get("Content-Type")?.startsWith("application/json"))return err("Request not allowed.",403);
 }
 try{
   if(action==="session"&&req.method==="GET"){
     const a=await auth(req,db);
     return json({ok:true,account:a?profile(a):null,state:a?await state(db,a.id):null});
   }
   if(req.method!=="POST")return err("Method not allowed.",405);
   const b=await readBody(req);
   if(!b||typeof b!=="object"||Array.isArray(b))return err("Invalid request.");
   if(action==="request-link"){
     const email=emailValue(b.email);
     if(!validEmail(email))return err("Enter a valid email address.");
     if(!env.RESEND_API_KEY)return err("Sign-in email is not configured.",503);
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
     const link=origin+"/redesign/?view=account#verify="+raw;
     const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:FROM,to:[email],subject:"Your Picked by Halcyon sign-in link",text:"Open this one-time link to sign in to your Picked by Halcyon reader account. It expires in 15 minutes.\n\n"+link+"\n\nIf you did not request this, you can ignore this email.",html:'<div style="font-family:Arial,sans-serif;color:#23474a;line-height:1.65"><h2>Your next chapter awaits.</h2><p>Use this secure, one-time link to sign in to your reader account.</p><a style="display:inline-block;background:#23474a;color:white;padding:12px 20px;text-decoration:none" href="'+link+'">Sign in to Picked by Halcyon</a><p>This link expires in 15 minutes. If you did not request it, ignore this email.</p></div>'})});
     if(!response.ok){await db.prepare("DELETE FROM reader_login_links WHERE token_hash=?").bind(digest).run();return err("We couldn't send the sign-in link. Please try again later.",503)}
     return json({ok:true,message:"Check your inbox for your sign-in link. It expires in 15 minutes."});
   }
   if(action==="verify"){
     if(!validToken(b.token))return err("Invalid or expired sign-in link.",400);
     const now=Date.now();
     const link=await db.prepare("DELETE FROM reader_login_links WHERE token_hash=? AND expires_at>? RETURNING email").bind(await hash(b.token),now).first();
     if(!link)return err("This sign-in link has expired or already been used. Request a new one.",400);
     const reader=await db.prepare("INSERT INTO reader_accounts(id,email,created_at) VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET email=excluded.email RETURNING id,email,display_name").bind(crypto.randomUUID(),link.email,now).first();
     const raw=token();await db.prepare("INSERT INTO reader_sessions(token_hash,reader_id,expires_at) VALUES(?,?,?)").bind(await hash(raw),reader.id,now+TTL).run();
     return json({ok:true,account:profile(reader),state:await state(db,reader.id)},200,{"Set-Cookie":cookie(raw)});
   }
   const a=await auth(req,db);
   if(action==="logout"){
     if(a)await db.prepare("DELETE FROM reader_sessions WHERE token_hash=?").bind(a.session).run();
     return json({ok:true},200,{"Set-Cookie":cookie("")});
   }
   if(!a)return err("Please sign in to your reader account.",401);
   if(action==="profile"){
     const name=str(b.name,80);await db.prepare("UPDATE reader_accounts SET display_name=? WHERE id=?").bind(name,a.id).run();
     return json({ok:true,account:{email:a.email,name}});
   }
   if(action==="delete"){
     if(b.confirm!==true)return err("Confirm account deletion.");
     await db.batch([db.prepare("DELETE FROM reader_login_links WHERE email=?").bind(a.email),db.prepare("DELETE FROM reader_accounts WHERE id=?").bind(a.id)]);
     return json({ok:true},200,{"Set-Cookie":cookie("")});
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
