"use strict";
// Registration and onboarding retain Picked's own editorial styling and private reader data.
let signupChallenge=null;
try{signupChallenge=JSON.parse(sessionStorage.getItem("pbh-signup-challenge")||"null")}catch{}
function saveChallenge(value){signupChallenge=value;try{if(value)sessionStorage.setItem("pbh-signup-challenge",JSON.stringify(value));else sessionStorage.removeItem("pbh-signup-challenge")}catch{}}
async function derivePassword(email,password){
 const bytes=new TextEncoder(), key=await crypto.subtle.importKey("raw",bytes.encode(password),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:bytes.encode("picked-by-halcyon:reader:v1:"+email.trim().toLowerCase()),iterations:600000},key,256);
 return Array.from(new Uint8Array(bits),v=>v.toString(16).padStart(2,"0")).join("");
}
function setupSteps(active){
 return '<ol class="setup-steps" aria-label="Registration progress">'+["Your account","Verify email","Your books","Reading goal"].map((label,i)=>'<li class="'+(i===active?"current":i<active?"done":"")+'" '+(i===active?'aria-current="step"':'')+'><span>'+(i<active?"✓":i+1)+'</span><b>'+esc(label)+'</b></li>').join("")+'</ol>';
}
function formStatus(message){const el=$("#setup-status");if(el)el.textContent=message||""}
function setupLayout(step,content,extra=""){
 root.innerHTML='<div class="wrap setup-wrap">'+setupSteps(step)+'<div class="setup-panel '+extra+'">'+content+'</div></div>';
}
function submitBusy(form,fn){form.onsubmit=async e=>{e.preventDefault();let submit=form.querySelector('button[type="submit"]');submit.disabled=true;formStatus("");try{await fn()}catch(e){formStatus(e.message||"Something went wrong. Please try again.")}finally{submit.disabled=false}}}
function accountReady(){return !!account&&account.stage==="complete"}
function goAfterSignIn(){const reader=q.get("reader");location.href=account&&["confirmed","books","goal"].includes(account.stage)?url("onboarding"):account?.username&&/^[a-z0-9_]{3,24}$/.test(reader||"")?url("reader",{username:reader}):q.get("return")==="community"?url("community"):q.get("return")==="club"?url("club"):url("account")}
function signup(){
 if(account&&account.stage!=="legacy"){location.replace(accountReady()?url("account"):url("onboarding"));return}
 if(signupChallenge?.challenge){
  setupLayout(1,'<div class="setup-heading"><h1>Check your inbox</h1><p>Enter the six-digit code sent to <strong>'+esc(signupChallenge.email)+'</strong>.</p></div><form id="code-form" class="setup-form"><label for="signup-code">Verification code</label><input id="signup-code" class="otp-input" name="code" type="text" pattern="[0-9]{6}" minlength="6" maxlength="6" inputmode="numeric" autocomplete="one-time-code" required placeholder="000000"><button type="submit" class="button">Verify email</button></form><p id="setup-status" class="setup-status" role="status" aria-live="polite"></p><div class="setup-links"><button type="button" id="resend-code" class="text-button">Resend code</button><button type="button" id="restart-signup" class="text-button">Change details</button></div><small class="setup-note">Codes expire after 15 minutes. Check your spam folder if the email does not arrive.</small>');
  submitBusy($("#code-form"),async()=>{applySession(await readerAPI("verify-code",{challenge:signupChallenge.challenge,code:$("#signup-code").value}));saveChallenge(null);location.href=url("onboarding")});
  $("#resend-code").onclick=async()=>{const btn=$("#resend-code");btn.disabled=true;try{await readerAPI("resend-code",{challenge:signupChallenge.challenge});formStatus("A new code has been sent.")}catch(e){formStatus(e.message)}finally{btn.disabled=false}};
  $("#restart-signup").onclick=()=>{saveChallenge(null);signup()};return;
 }
 setupLayout(0,'<div class="setup-heading"><h1>Start your next chapter.</h1><p>Create your free reader account.</p></div><form class="setup-form" id="signup-form"><div class="setup-fields"><div><label for="first-name">First name</label><input id="first-name" name="firstName" autocomplete="given-name" maxlength="60" required></div><div><label for="last-name">Last name</label><input id="last-name" name="lastName" autocomplete="family-name" maxlength="60" required></div></div><label for="username">Username</label><input id="username" name="username" autocomplete="username" pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24" required placeholder="your_username"><small>3–24 letters, numbers or underscores.</small><label for="signup-email">Email address</label><input type="email" id="signup-email" name="email" autocomplete="email" maxlength="254" value="'+esc(account?.email||"")+'" required><fieldset class="genre-field"><legend>What do you love to read?</legend><p>Choose your favourite genres.</p><div class="genre-pills">'+F.concat(N).map(g=>'<label><input type="checkbox" name="genres" value="'+esc(g)+'"><span>'+esc(g)+'</span></label>').join("")+'</div></fieldset><label for="signup-password">Password</label><input id="signup-password" name="password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required placeholder="At least 12 characters"><label for="confirm-password">Confirm password</label><input id="confirm-password" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><button type="submit" class="button" '+(!serviceReady?'disabled':'')+'>Create account</button><p id="setup-status" class="setup-status" role="status" aria-live="polite">'+(!serviceReady?"The reader service could not be reached. Please refresh.":"")+'</p><small>Your account and reading history are private. Ratings contribute anonymously to the community score; reviews are public only when you publish them. <a href="/privacy">Privacy policy</a></small></form><p class="setup-links">Already registered? <a href="'+url("account")+'">Sign in</a></p>');
 submitBusy($("#signup-form"),async()=>{const email=$("#signup-email").value.trim().toLowerCase(),pw=$("#signup-password").value,genres=[...document.querySelectorAll('input[name="genres"]:checked')].map(el=>el.value);if(!genres.length)throw Error("Choose at least one genre.");if(pw!==$("#confirm-password").value)throw Error("Passwords do not match.");if(pw.length<12)throw Error("Use at least 12 characters.");const proof=await derivePassword(email,pw);const d=await readerAPI("signup",{email,firstName:$("#first-name").value,lastName:$("#last-name").value,username:$("#username").value,genres,passwordProof:proof});saveChallenge({challenge:d.challenge,email:d.email});signup()});
}
function signInForm(){
 root.innerHTML='<div class="wrap account-area"><div class="account-card"><h1>Welcome back.</h1><p>Sign in to your Picked by Halcyon reader account.</p><form id="signin-form"><label for="reader-email">Email address</label><input type="email" id="reader-email" name="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"><label for="reader-password">Password</label><input type="password" id="reader-password" name="password" autocomplete="current-password" maxlength="128" placeholder="Your password" required><button type="submit" class="button" '+(!serviceReady?"disabled":"")+'>Sign in</button></form><p id="account-status" role="status">'+(!serviceReady?"The reader service could not be reached. Please refresh.":"")+'</p><details class="email-signin"><summary>Sign in with an email link instead</summary><p>Use an email link if you have forgotten your password or created an earlier passwordless account.</p><form id="email-link-form"><label for="recovery-email">Email address</label><input id="recovery-email" type="email" autocomplete="email" required maxlength="254"><button type="submit" class="button outline">Send sign-in link</button></form></details><p>New to Picked by Halcyon?</p><a class="button outline" href="'+url("signup")+'">Create your free account</a></div><aside class="account-benefits"><h2>Your next chapter awaits.</h2><ul><li>Discover books in your favourite genres</li><li>Build and sync your private reading shelves</li><li>Set a reading goal for the year</li><li>Get reading account notifications</li></ul></aside></div>';
 $("#signin-form").onsubmit=async e=>{e.preventDefault();let btn=e.target.querySelector("button");btn.disabled=true;try{const email=$("#reader-email").value.trim().toLowerCase();applySession(await readerAPI("password-login",{email,passwordProof:await derivePassword(email,$("#reader-password").value)}));goAfterSignIn()}catch(e){$("#account-status").textContent=e.message}finally{btn.disabled=false}};
 $("#email-link-form").onsubmit=async e=>{e.preventDefault();const btn=e.target.querySelector("button");btn.disabled=true;try{const d=await readerAPI("request-link",{email:$("#recovery-email").value});$("#account-status").textContent=d.message}catch(e){$("#account-status").textContent=e.message}finally{btn.disabled=false}};
}
function onboarding(){
 if(!account){location.replace(url("signup"));return}
 if(account.stage==="legacy"){location.replace(url("signup"));return}
 if(account.stage==="complete"){location.replace("./");return}
 if(account.stage==="confirmed"){
  setupLayout(1,'<div class="setup-confirm"><span class="confirmed-check" aria-hidden="true">✓</span><h1>You are in, '+esc(account.firstName)+'!</h1><p>Your email is verified and your reader account has been created.</p><form id="confirm-step"><button type="submit" class="button">Next</button></form><p id="setup-status" class="setup-status" role="status"></p></div>');
  submitBusy($("#confirm-step"),async()=>{applySession(await readerAPI("onboard-start",{}));header();onboarding()});return;
 }
 if(account.stage==="books"){
  const picks=new Map(), filter={text:"",genre:""};
  let draft="",reviewId="",busy=false;
  const rated=()=>data.books.filter(b=>picks.get(b.id)>0);
  async function save(){
   if(busy)return;
   busy=true;
   const panel=$(".setup-panel");panel.inert=true;
   try{
    const ratings=Object.fromEntries([...picks].filter(([,score])=>score>0));
    const want=[...picks].filter(([,score])=>!score).map(([id])=>id);
    const payload={ratings,want};
    if(rated().length)payload.review={id:reviewId,body:draft.trim()};
    applySession(await readerAPI("onboard-books",payload));
    header();onboarding();window.scrollTo(0,0);
   }catch(error){formStatus(error.message)}finally{busy=false;panel.inert=false}
  }
  function reviewStep(){
   const books=rated();
   if(!books.some(b=>b.id===reviewId)){reviewId=books[0].id;draft=""}
   setupLayout(2,`<div class="setup-heading"><h1>Write your first review</h1><p>Choose a book you rated. What stayed with you? Tell other readers what worked for you or what fell short.</p></div>
    <form class="setup-form" id="first-review">
     <label for="review-book">Book you’ve read</label>
     <select id="review-book">${books.map(b=>'<option value="'+esc(b.id)+'" '+(b.id===reviewId?'selected':'')+'>'+esc(b.title)+' by '+esc(b.author)+' ('+picks.get(b.id)+'/5)</option>').join("")}</select>
     <label for="first-text">Your review</label>
     <textarea id="first-text" rows="5" required maxlength="4000" placeholder="Share your honest opinion"></textarea>
     <p>Your review and star rating will appear publicly with @${esc(account.username)}. Your other ratings contribute to community scores.</p>
     <p id="setup-status" class="setup-status" role="alert"></p>
     <button type="submit" class="button">Publish review and continue</button>
     <button type="button" id="edit-picks" class="button outline">Back to books</button>
    </form>`);
   const field=$("#first-text");field.value=draft;
   const drafts=new Map();
   $("#review-book").onchange=e=>{drafts.set(reviewId,field.value);reviewId=e.target.value;field.value=drafts.get(reviewId)||""};
   $("#edit-picks").onclick=()=>{draft=field.value;choose();window.scrollTo(0,0)};
   submitBusy($("#first-review"),async()=>{draft=field.value;if(!draft.trim())return formStatus("Write a review before publishing.");await save()});
   window.scrollTo(0,0);
  }
  function choose(){
   setupLayout(2,'<div class="setup-heading"><h1>Build your bookshelf</h1><p>Choose at least 20 different books. Rate books you’ve read, or add books you’d like to read. Each book counts once.</p><p>Ratings count toward community scores. If you rate a book, you’ll write one public review next. Haven’t read any yet? Choose 20 Want to Read books to go straight to your goal.</p></div><div class="reading-select-tools"><input id="reading-search" type="search" placeholder="Search by title or author" aria-label="Search books" value="'+esc(filter.text)+'"><select id="reading-genre" aria-label="Filter by genre"><option value="">All genres</option>'+F.concat(N).map(g=>'<option '+(filter.genre===g?"selected":"")+'>'+esc(g)+'</option>').join("")+'</select></div><div class="select-progress"><strong id="read-count" aria-live="polite"></strong><progress id="read-progress" max="20" value="0" aria-label="Books selected"></progress></div><div id="reading-grid" class="reading-select-grid"></div><p id="read-results" class="setup-note"></p><div class="setup-bottom"><p id="setup-status" class="setup-status" role="status"></p><button class="button" id="reading-next" type="button" disabled>Continue</button></div>',"setup-wide");
   const grid=$("#reading-grid");
   function update(){
    const n=picks.size,count=rated().length;
    $("#read-count").textContent=(n<20?n+" of 20":n+" selected")+" · "+count+" rated · "+(n-count)+" to read";
    $("#read-progress").value=Math.min(n,20);
    $("#reading-next").disabled=n<20;
    $("#reading-next").textContent=count?"Next: write a review":"Save and set goal";
   }
   function paint(card){
    const score=picks.get(card.dataset.book);
    card.classList.toggle("selected",score!==undefined);
    card.querySelectorAll("[data-score]").forEach(btn=>{
     const value=Number(btn.dataset.score);
     btn.setAttribute("aria-pressed",String(value===score));
     btn.classList.toggle("filled",value>0&&value<=score);
     if(!value)btn.textContent=score===0?"✓ Want to Read":"Want to Read";
    });
   }
   function draw(){
    const t=filter.text.trim().toLowerCase(),g=filter.genre;
    const books=data.books.filter(b=>(!t||(b.title+" "+b.author).toLowerCase().includes(t))&&(!g||b.genres.includes(g)));
    if(!g&&!t)books.sort((a,b)=>Number(b.genres.some(x=>account.genres.includes(x)))-Number(a.genres.some(x=>account.genres.includes(x))));
    grid.innerHTML=books.map(b=>`<article class="read-choice" data-book="${esc(b.id)}">
     <span class="choice-cover">${cover(b)}</span><span class="choice-title">${esc(b.title)}</span><span class="choice-author">${esc(b.author)}</span>
     <div class="pick-stars" role="group" aria-label="Rate ${esc(b.title)}">${[1,2,3,4,5].map(i=>`<button type="button" data-score="${i}" aria-label="${i} out of 5 stars">★</button>`).join("")}</div>
     <button type="button" class="pick-want" data-score="0" aria-label="Want to Read: ${esc(b.title)}">Want to Read</button>
    </article>`).join("");
    grid.querySelectorAll(".read-choice").forEach(paint);
    $("#read-results").textContent=books.length?books.length+" books shown":"No matches. Try another title, author or genre.";update();
   }
   $("#reading-search").oninput=e=>{filter.text=e.target.value;draw()};
   $("#reading-genre").onchange=e=>{filter.genre=e.target.value;draw()};
   grid.onclick=e=>{
    const btn=e.target.closest("[data-score]");if(!btn||busy)return;
    const card=btn.closest(".read-choice"),id=card.dataset.book,score=Number(btn.dataset.score);
    if(picks.get(id)===score)picks.delete(id);else picks.set(id,score);
    paint(card);update();
   };
   $("#reading-next").onclick=()=>{if(picks.size>=20&&!busy)rated().length?reviewStep():save()};
   draw();
  }
  choose();return;
 }
 if(account.stage==="goal")goalForm(true);
}
function goalForm(onboard=false){
 const year=new Date().getFullYear(),suggested=new Date().getMonth()===11?year+1:year;
 const html='<div class="setup-heading"><h1>Set your reading goal.</h1><p>Choose how many books you want to finish. Only books you finish during your goal count toward it.</p></div><form id="goal-form" class="setup-form"><label for="goal-year">Reading year</label><select id="goal-year">'+[year,year+1].map(y=>'<option value="'+y+'" '+((account.goalYear||suggested)===y?"selected":"")+'>'+y+'</option>').join("")+'</select><label for="goal-number">Books to finish</label><div class="goal-options">'+[12,25,50,100].map(n=>'<button type="button" class="goal-preset" data-goal="'+n+'">'+n+'</button>').join("")+'</div><input id="goal-number" type="number" min="1" max="1000" required value="'+(account.goal||12)+'"><button type="submit" class="button">'+(onboard?"Finish and start discovering":"Save reading goal")+'</button><p id="setup-status" class="setup-status" role="status"></p></form>';
 if(onboard)setupLayout(3,html);else root.innerHTML='<div class="wrap setup-wrap"><div class="setup-panel">'+html+'</div></div>';
 document.querySelectorAll(".goal-preset").forEach(b=>b.onclick=()=>{$("#goal-number").value=b.dataset.goal;document.querySelectorAll(".goal-preset").forEach(t=>t.classList.toggle("selected",t===b))});
 submitBusy($("#goal-form"),async()=>{applySession(await readerAPI("goal",{goal:Number($("#goal-number").value),year:Number($("#goal-year").value)}));location.href=onboard?"./":url("library")});
}
function notificationsPage(){
 if(!account){location.replace(url("account"));return}
 const notes=local.notifications||[];
 root.innerHTML='<div class="wrap section notification-page"><div class="section-head"><h1>Notifications</h1>'+(notes.some(n=>!n.seen)?'<button class="text-button" id="mark-seen">Mark all as read</button>':"")+'</div>'+(notes.length?'<div class="notification-list">'+notes.map(n=>'<article class="notification-item '+(!n.seen?"unread":"")+'"><span class="notification-dot"></span><div><p>'+esc(n.message)+'</p><small>'+esc(new Date(n.created_at).toLocaleDateString(undefined,{dateStyle:"medium"}))+'</small></div></article>').join("")+'</div>':'<p>No notifications yet.</p>')+'</div>';
 if($("#mark-seen"))$("#mark-seen").onclick=async()=>{try{local=(await readerAPI("notifications-read",{})).state;header();notificationsPage()}catch(e){notify(e.message)}};
}
function goalSummary(){
 if(!accountReady()||!account.goal)return "";
 const n=Number(local.goalRead||0);
 return '<section class="goal-summary"><div><h2>Your '+esc(account.goalYear)+' reading goal</h2><p><strong>'+n+'</strong> of '+esc(account.goal)+' books finished</p><progress value="'+Math.min(n,account.goal)+'" max="'+account.goal+'" aria-label="Reading goal progress"></progress></div><a href="'+url("goal")+'" class="button outline">Edit goal</a></section>';
}
