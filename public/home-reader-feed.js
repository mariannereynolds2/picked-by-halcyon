/* Group catalog cards by their existing genres, keeping the CMS's live refresh. */
(() => {
 "use strict";
 const roots=[...document.querySelectorAll("[data-recent-rail],[data-reader-extra]")];
 if(!roots.length)return;
 const key=url=>{try{return new URL(url,location.origin).pathname.replace(/\.html$/,"").replace(/\/$/,"")}catch{return String(url||"")}};
 const saved=new Map();
 roots.forEach(root=>root.querySelectorAll(".cover-card").forEach(card=>{
  const p=card.querySelector(".archive-hook");
  saved.set(key(card.getAttribute("href")),{hook:p?.textContent||"",genres:card.dataset.genres||""});
 }));
 const excerpt=book=>{
  const hook=String(book?.hook||"").trim();if(hook)return hook;
  const d=String(book?.description||"").trim().split(/\n\s*\n/)[0];
  if(!d)return "";
  return d.length>255?d.slice(0,255).replace(/\s+\S*$/,"")+"…":d;
 };
 const regroup=()=>{
  const catalog=new Map();
  (window.PBH_ARCHIVE||[]).forEach(book=>{if(book.feature)catalog.set(key(book.feature),book);if(book.amazon)catalog.set(key(book.amazon),book)});
  roots.forEach(root=>{
   const cards=[...root.querySelectorAll(".cover-card")];
   if(!cards.length)return;
   const groups=new Map();
   cards.forEach(card=>{
    const id=key(card.getAttribute("href")),book=catalog.get(id),fallback=saved.get(id);
    const genreText=card.dataset.genres||(book?.genres||[]).join("|")||fallback?.genres||"";
    const genre=genreText.split("|").filter(Boolean)[0]||"Other books";
    if(!card.querySelector(".archive-hook")){
      const hook=excerpt(book)||fallback?.hook;
      if(hook){const p=document.createElement("p");p.className="archive-hook";p.textContent=hook;const by=card.querySelector(".by");if(by)by.after(p);else card.append(p)}
    }
    const h=card.querySelector("h3");if(h){const replacement=document.createElement("h4");replacement.textContent=h.textContent;h.replaceWith(replacement)}
    if(!card.querySelector(".where")){const p=document.createElement("p");p.className="where read";p.textContent="Read our feature";card.append(p)}
    if(!groups.has(genre))groups.set(genre,[]);groups.get(genre).push(card);
   });
   const fragment=document.createDocumentFragment();
   groups.forEach((rows,genre)=>{const section=document.createElement("section");section.className="reader-genre-group";const h=document.createElement("h3");h.textContent=genre;section.append(h,...rows);fragment.append(section)});
   root.replaceChildren(fragment);
  });
 };
 window.addEventListener("pbh:catalog",regroup);
 if(window.PBH_ARCHIVE)regroup();
})();

/* Reveal the membership inquiry when a reader follows its direct link. */
(() => {
 const panel=document.querySelector("details#plus-request");
 if(!panel)return;
 const reveal=()=>{if(location.hash==="#plus-request")panel.open=true};
 document.addEventListener("click",event=>{if(event.target.closest('a[href="#plus-request"]'))panel.open=true});
 window.addEventListener("hashchange",reveal);
 reveal();
})();
