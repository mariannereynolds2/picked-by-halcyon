import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {onRequest} from "../../functions/api/reader/[action].js";
const sql=new DatabaseSync(":memory:");
sql.exec(readFileSync(new URL("../reader-preview-schema.sql",import.meta.url),"utf8"));
sql.exec(readFileSync(new URL("../reader-preview-seed.sql",import.meta.url),"utf8"));
const prepare=(query,args=[])=>{
 const st=sql.prepare(query);
 return {bind:(...v)=>prepare(query,v),first:async()=>st.get(...args)||null,run:async()=>({meta:{changes:Number(st.run(...args).changes)}}),all:async()=>({results:st.all(...args)})};
};
const db={prepare,batch:async stmts=>{const responses=[];for(const st of stmts){try{responses.push(await st.all())}catch{responses.push(await st.run())}}return responses}};
const origin="https://preview.example.test";
const env={READER_DB:db,RESEND_API_KEY:"synthetic-test-key"};
let lastEmail;
globalThis.fetch=async(_url,options)=>{lastEmail=JSON.parse(options.body);return new Response("{}",{status:200})};
async function req(action,body,session="",from=origin){
 const headers={};
 if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=from}
 if(session)headers.Cookie=session;
 return onRequest({request:new Request(origin+"/api/reader/"+action,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env,params:{action}});
}
const body=async r=>r.json();
assert.equal((await body(await req("session"))).account,null);
assert.equal((await req("request-link",{email:"reader@example.invalid"},"","https://untrusted.example")).status,403);
assert.equal((await req("request-link",{email:"invalid"})).status,400);
assert.equal((await req("request-link",{email:"reader@example.invalid"})).status,200);
const token=lastEmail.text.match(/#verify=([a-f0-9]{64})/)[1];
const verify=await req("verify",{token});
assert.equal(verify.status,200);
const cookie=verify.headers.get("set-cookie").split(";")[0];
assert.match(verify.headers.get("set-cookie"),/HttpOnly; Secure; SameSite=Strict/);
assert.equal((await body(verify)).account.email,"reader@example.invalid");
assert.equal((await req("verify",{token})).status,400);
const book=sql.prepare("SELECT id FROM reader_catalog_books LIMIT 1").get().id,author=sql.prepare("SELECT id FROM reader_catalog_authors LIMIT 1").get().id;
assert.equal((await req("book",{id:book,shelf:"want"})).status,401);
assert.equal((await req("book",{id:"fake",shelf:"want"},cookie)).status,404);
assert.equal((await req("book",{id:book,shelf:"reading",rating:4,review:"A private note."},cookie)).status,200);
assert.equal((await req("follow",{id:author,follow:true},cookie)).status,200);
assert.equal((await req("profile",{name:"Preview reader"},cookie)).status,200);
const state=await body(await req("session",undefined,cookie));
assert.equal(state.state.saved[book],"reading");assert.equal(state.state.ratings[book],4);assert.equal(state.state.reviews[book],"A private note.");assert.equal(state.state.following[author],true);assert.equal(state.account.name,"Preview reader");
assert.equal((await req("logout",{},cookie)).status,200);assert.equal((await body(await req("session",undefined,cookie))).account,null);
// A new device receives a new link and sees the same private state.
await req("request-link",{email:"reader@example.invalid"});
const login2=await req("verify",{token:lastEmail.text.match(/#verify=([a-f0-9]{64})/)[1]});
const cookie2=login2.headers.get("set-cookie").split(";")[0];
assert.equal((await body(login2)).state.saved[book],"reading");
assert.equal((await req("delete",{confirm:true},cookie2)).status,200);
assert.equal((await body(await req("session",undefined,cookie2))).account,null);
assert.equal(sql.prepare("SELECT count(*) AS n FROM reader_accounts").get().n,0);
console.log("Reader account tests passed: private email-link sign-in, one-time token, CSRF rejection, account isolation, catalog validation, synced shelves/follows/ratings/reviews, logout, second-device login, deletion.");
