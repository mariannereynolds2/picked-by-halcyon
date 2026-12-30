const FOOT_EN="<li><a href=\"/book-blast-2026\">Featured Book Blast authors</a></li><li><a href=\"/book-blast\">Book Blast previews</a></li><li><a href=\"/book-blast-signup\">Paid Book Blast</a></li><li><a href=\"/submit\">Author inquiries</a></li><li><a href=\"/fr/\">En français</a></li><li><a href=\"/share\">Featured author kit</a></li><li><a href=\"/author-media-kit-checklist\">Author media kit checklist</a></li><li><a href=\"/standards\">Editorial standards</a></li>";
const FOOT_FR="<li><a href=\"/book-blast-2026\">Auteurs du Book Blast</a></li><li><a href=\"/book-blast\">Aperçus du Book Blast</a></li><li><a href=\"/book-blast-signup\">Book Blast payant</a></li><li><a href=\"/submit\">English version</a></li><li><a href=\"/share\">Ressources auteurs</a></li><li><a href=\"/author-media-kit-checklist\" hreflang=\"en\">Dossier de presse auteur (EN)</a></li><li><a href=\"/standards\">Critères éditoriaux</a></li>";
const LINKS=[["/picks","Books","Livres",""],["/genres","Genres","Genres",""],["/book-club-discussion-questions","Book Club","Club (EN)",""],["/authors","Authors","Auteurs",""],["/book-blast-2026","Past Book Blasts","Book Blasts précédents",""],["/about","About","À propos",""],["/#picked-plus","Picked Plus +","Picked Plus +","plus-nav"],["/book-blast-signup","Book Blast ↗","Book Blast ↗","reader-nav-cta"]];
function publicPath(path){return path.replace(/\.html$/,"").replace(/\/$/,"")||"/";}
function readerFooter(path,fr){
  const current=publicPath(path);
  const home=current==="/"||current==="/index";
  const links=[["/picks","Current picks"],["/picks#archive","Past picks"],["/genres","All shelves"],["/book-club-discussion-questions",fr?"Book club discussion questions (EN)":"Book club discussion questions"],["/how-to-choose-a-book-club-book",fr?"Choosing a book club book (EN)":"How to choose a book club book"],["/book-club-reading-planner",fr?"Reading planner (EN)":"Book club reading planner"],["/authors","Authors"]];
  if(home)links.push(["#picked-plus","Picked Plus membership"],["#reader-newsletter","Free newsletter"]);
  return links.map(([href,label])=>'<li><a href="'+href+'"'+(fr&&href.startsWith("/book-club")||fr&&href.startsWith("/how-to-choose")?' hreflang="en"':'')+(!href.includes("#")&&publicPath(href)===current?' aria-current="page"':'')+'>'+label+'</a></li>').join("");
}
function navigation(path,fr){
  const current=publicPath(path);
  return LINKS.map(([href,en,french,cls])=>'<a href="'+href+'"'+(cls?' class="'+cls+'"':'')+(fr&&href==="/book-club-discussion-questions"?' hreflang="en"':'')+(publicPath(href)===current?' aria-current="page"':'')+'>'+(fr?french:en)+'</a>').join("");
}
const SITE_FRAME = `
/* Shared Halcyon reading-room frame; applied to public pages, not admin or mail previews. */
body:not(.compact-home){--paper:#f8f6f0;--paper-2:#edeae1;--card:#fffdf9;--line:#ded8ce;--line-2:#e5e0d7;--kf:#73364b;--kf-deep:#4e2738;--ink:#282625;--ink-2:#544e4a;--ink-3:#6f6862;--wrap:1000px;background:var(--paper)}
body:not(.compact-home) .site-header{position:relative;top:auto;background:#fcfaf6;border-top:3px solid #73364b;border-bottom:0;box-shadow:none;backdrop-filter:none}
body:not(.compact-home) .site-header .wrap{width:min(940px,calc(100% - 32px));max-width:none;height:52px;padding:0 15px;background:#fffdf9;border:1px solid #e2ded5;border-top:0;box-shadow:0 3px 13px #3d343310;gap:16px}
body:not(.compact-home) .site-header .logo{white-space:nowrap;flex-shrink:0;gap:8px}
body:not(.compact-home) .site-header .logo-word{font-size:1.28rem;font-weight:500}
body:not(.compact-home) .site-header .brand-symbol{width:34px;height:34px}
body:not(.compact-home) .site-nav a{font-size:.74rem;font-weight:750;color:var(--ink);white-space:nowrap;text-decoration:none}
body:not(.compact-home) .site-nav a:hover{background:transparent;color:var(--kf);text-decoration:underline;text-underline-offset:4px}
body:not(.compact-home) .site-nav .plus-nav{background:#73364b;color:#fff;padding:7px 9px;border-radius:3px;box-shadow:none}
body:not(.compact-home) .site-nav .reader-nav-cta{border:1px solid #73364b;color:#73364b;padding:7px 9px;border-radius:3px;box-shadow:none}
body:not(.compact-home) .site-nav .plus-nav:hover,body:not(.compact-home) .site-nav .reader-nav-cta:hover{background:#4e2738;color:white;text-decoration:none}
body:not(.compact-home) .page-head{padding:31px 0 23px;background:linear-gradient(112deg,#fcfaf6,#e5ebe2);border-bottom:1px solid #d8e0d5}
body:not(.compact-home) .page-head h1{font-size:clamp(2rem,3.2vw,2.55rem);max-width:25ch;line-height:1.12;color:#472c35;letter-spacing:-.025em}
body:not(.compact-home) .page-head .lede{margin-top:9px;font-size:1.05rem;max-width:62ch}
body:not(.compact-home) .band{padding:clamp(24px,4vw,42px) 0}
body:not(.compact-home) .band-tight{padding:clamp(20px,3vw,32px) 0}
body:not(.compact-home) .section-head{margin-bottom:19px;gap:12px}
body:not(.compact-home) .section-head h2{font-size:clamp(1.55rem,2.5vw,2rem);letter-spacing:-.02em;color:#435f51}
body:not(.compact-home) .band-deep .section-head h2{color:#fff}
body:not(.compact-home) .section-head p{font-size:.95rem}
body:not(.compact-home) .pick{grid-template-columns:110px minmax(0,1fr);gap:15px;padding:16px;border-radius:4px}
body:not(.compact-home) .pick h3{font-size:1.34rem}
body:not(.compact-home) .cover-card .cover{border-radius:3px;padding:5px}
body:not(.compact-home) .author-card{border-radius:4px;padding:12px}
body:not(.compact-home) .book-hero{padding:26px 0 30px;background:#fffdf9}
body:not(.compact-home) .book-hero .wrap{grid-template-columns:minmax(160px,230px) minmax(0,1fr);gap:32px}
body:not(.compact-home) .book-hero h1{font-size:clamp(2rem,3.4vw,2.7rem);line-height:1.12}
body:not(.compact-home) .feature{padding-block:36px}
body:not(.compact-home) .edition section.winter{padding:31px 0}
body:not(.compact-home) .edition h1{font-size:clamp(2rem,3.6vw,2.75rem);margin:10px 0}
body:not(.compact-home) .edition .story{padding-block:28px}
body:not(.compact-home) .edition .collection .story{border-radius:4px}
body:not(.compact-home) .spotlight .imprint{padding:19px 5%}
body:not(.compact-home) .spotlight .feature-intro{padding-top:26px}
body:not(.compact-home) .spotlight .feature-intro h2{font-size:clamp(1.85rem,3.4vw,2.5rem)}

body:not(.compact-home) .edition .winter p:not(.kicker){color:#f5e9dc}
body:not(.compact-home) .blast .intro{padding:26px 0 0}
body:not(.compact-home) .blast .intro h1{font-size:clamp(2.1rem,3.5vw,2.8rem);line-height:1.12;margin:9px 0 10px}
body:not(.compact-home) .blast .intro p{margin-bottom:17px}
body:not(.compact-home) .blast .registration{margin:22px auto 40px;border-radius:5px}
body:not(.compact-home) .registration .package,body:not(.compact-home) .registration .entry{padding:clamp(19px,3vw,30px)}
body:not(.compact-home) .registration .package h2{font-size:2.4rem}
body:not(.compact-home) .registration .entry h2{font-size:1.85rem}
body:not(.compact-home) .blast .showcase,body:not(.compact-home) .blast .mailer{border-radius:5px}

body:not(.compact-home) .site-footer{background:#3d3433;color:#e9e1da;padding:30px 0 22px;font-size:.8rem}
body:not(.compact-home) .site-footer .wrap{max-width:980px}
body:not(.compact-home) .site-footer .top{gap:25px;padding-bottom:24px}
body:not(.compact-home) .site-footer .logo-word span{color:#efcdae}
body:not(.compact-home) .site-footer .bottom{font-size:.73rem}
@media(min-width:961px){
 body:not(.compact-home) .site-header .nav-toggle{display:none}
 body:not(.compact-home) .site-nav{display:flex;position:static;flex-direction:row;align-items:center;border:0;padding:0;gap:10px;background:transparent;overflow:visible}
 body:not(.compact-home) .site-nav a{padding:0}
 body:not(.compact-home) .site-nav .plus-nav,body:not(.compact-home) .site-nav .reader-nav-cta{padding:7px 9px}
}
@media(max-width:960px){
 body:not(.compact-home) .site-header .wrap{width:100%;box-shadow:none;border:0;padding:0 20px}
 body:not(.compact-home) .site-header .nav-toggle{display:inline-flex}
 body:not(.compact-home) .site-nav{top:52px;gap:0;background:#fffdf9;z-index:41}
 body:not(.compact-home) .site-nav.is-open{display:flex;max-height:calc(100dvh - 52px)}
 body:not(.compact-home) .site-nav a{font-size:.9rem;padding:12px 0}
 body:not(.compact-home) .site-nav .plus-nav,body:not(.compact-home) .site-nav .reader-nav-cta{padding:9px 12px;text-align:center;margin-top:8px}
}
@media(max-width:700px){
 body:not(.compact-home) .site-header .wrap{padding:0 14px}
 body:not(.compact-home) .site-header .logo-word{font-size:1.18rem}
 body:not(.compact-home) .site-header .brand-symbol{width:30px;height:30px}
 body:not(.compact-home) .book-hero .wrap{grid-template-columns:1fr;gap:20px}
 body:not(.compact-home) .book-hero .cover{max-width:190px}
 body:not(.compact-home) .pick{grid-template-columns:85px minmax(0,1fr);gap:12px;padding:12px}
}
`;
export async function onRequest({request,env,next,waitUntil}){
  const url=new URL(request.url),path=url.pathname;
  if(path.replace(/\/$/,"")==="/api/pbh/submit-book" && request.method!=="GET" && request.method!=="HEAD"){
    return new Response(JSON.stringify({ok:false,error:"Free book submissions are closed. Please visit our author inquiries page."}),{status:410,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
  }
  const response=await next();
  if(request.method!=="GET"||path.startsWith("/api/")||path.startsWith("/admin")||path.startsWith("/cdn-cgi/")||path.startsWith("/images/")||path.startsWith("/fonts/")||path.includes(".."))return response;
  const ct=response.headers.get("Content-Type")||"";
  if(!ct.includes("text/html"))return response;
  const fr=path==="/fr"||path.startsWith("/fr/");
  const ua=(request.headers.get("user-agent")||"").toLowerCase();
  let bookScript=false;
  try{
    if(response.status===200&&env.PBH_DB){
      const clean=publicPath(path);
      if(/^\/books\/[a-z0-9-]+$/i.test(clean)){
        const record=await env.PBH_DB.prepare("SELECT status FROM pbh_books WHERE feature IN (?,?) LIMIT 1").bind(clean,clean+".html").first();
        if(record?.status==="draft")return new Response("This book page is not currently published.",{status:404,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
        bookScript=true;
      }
      if((!/\.[^/]+$/.test(path)||path.endsWith(".html"))&&!/bot|crawl|spider|headless|preview|monitor|facebookexternalhit|whatsapp|googleother/.test(ua)){
        waitUntil(env.PBH_DB.prepare("INSERT INTO pbh_visits(date,path,views) VALUES(date('now'),?,1) ON CONFLICT(date,path) DO UPDATE SET views=views+1").bind(clean.slice(0,160)).run().catch(e=>console.error("Analytics write failed",e)));
      }
    }
  }catch(e){console.error("Analytics middleware",e)}
  const rewriter=new HTMLRewriter()
    .on("a.logo > svg",{element(e){e.replace('<img class="brand-symbol" src="/picked-halcyon-mark.png" width="38" height="38" alt="" aria-hidden="true">',{html:true})}})
    .on('link[rel="icon"]',{element(e){e.setAttribute("href","/picked-halcyon-mark.png");e.setAttribute("type","image/png");e.setAttribute("sizes","256x256")}})
    .on("nav.site-nav",{element(e){e.setInnerContent(navigation(path,fr),{html:true})}})
    .on("footer.site-footer .top > div:nth-child(2) > ul",{element(e){e.setInnerContent(readerFooter(path,fr),{html:true})}})
    .on("footer.site-footer .top > div:nth-child(4) > ul",{element(e){e.setInnerContent(fr?FOOT_FR:FOOT_EN,{html:true})}})
    .on("footer.site-footer .bottom > span:first-child",{element(e){e.setInnerContent("© 2026 Halcyon Literary House.")}})
    .on('meta[name="theme-color"]',{element(e){e.setAttribute("content","#4B2031")}})
    .on('link[rel="stylesheet"]',{element(e){const href=e.getAttribute("href")||"";if(/^\/(styles|spotlights|blast)\.css(?:\?|$)/.test(href))e.setAttribute("href",href.split("?")[0]+"?v=20261228-brand")}});
  if(path!=="/" && path!=="/index.html" && path!=="/index")rewriter.on("head",{element(e){e.append('<style id="picked-site-frame">'+SITE_FRAME+'</style>',{html:true})}});
  if(bookScript)rewriter.on("body",{element(e){e.append('<script src="/pbh-live.js?v=4" defer></script>',{html:true})}});
  const transformed=rewriter.transform(response);
  if(response.status===200 && !/private|no-store/i.test(response.headers.get('Cache-Control')||'')){
    const fresh=new Response(transformed.body,transformed);
    fresh.headers.set('Cache-Control','no-cache, must-revalidate');
    return fresh;
  }
  return transformed;
}
