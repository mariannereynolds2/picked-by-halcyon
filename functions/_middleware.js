const FOOT_EN="<li><a href=\"/book-blast-2026\">Featured Book Blast authors</a></li><li><a href=\"/book-blast\">Book Blast previews</a></li><li><a href=\"/book-blast-signup\">Paid Book Blast</a></li><li><a href=\"/submit.html\">Author inquiries</a></li><li><a href=\"/fr/\">En français</a></li><li><a href=\"/share.html\">Featured author kit</a></li><li><a href=\"/standards.html\">Editorial standards</a></li>";
const FOOT_FR="<li><a href=\"/book-blast-2026\">Auteurs du Book Blast</a></li><li><a href=\"/book-blast\">Aperçus du Book Blast</a></li><li><a href=\"/book-blast-signup\">Book Blast payant</a></li><li><a href=\"/submit.html\">English version</a></li><li><a href=\"/share.html\">Ressources auteurs</a></li><li><a href=\"/standards.html\">Critères éditoriaux</a></li>";
const LINKS=[["/picks.html","Picks","Sélections"],["/genres.html","Shelves","Rayons"],["/authors.html","Authors","Auteurs"],["/about.html","About","À propos"],["/book-blast-2026","Book Blast","Book Blast"]];
function publicPath(path){return path.replace(/\.html$/,"").replace(/\/$/,"")||"/";}
function navigation(path,fr){
  const current=publicPath(path);
  const links=LINKS.map(([href,en,french])=>'<a href="'+href+'"'+(publicPath(href)===current?' aria-current="page"':'')+'>'+(fr?french:en)+'</a>').join("");
  const href=fr?"/fr/":"/submit.html";
  return links+'<a class="nav-authors" href="'+href+'"'+(publicPath(href)===current?' aria-current="page"':'')+'>'+(fr?"Pour les auteurs":"For authors")+'</a>';
}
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
    if(response.status===200&&env.PBH_DB&&/\/$|\.html$/.test(path)&&!/bot|crawl|spider|headless|preview|monitor|facebookexternalhit|whatsapp|googleother/.test(ua)){
      waitUntil(env.PBH_DB.prepare("INSERT INTO pbh_visits(date,path,views) VALUES(date('now'),?,1) ON CONFLICT(date,path) DO UPDATE SET views=views+1").bind(path.slice(0,160)).run().catch(e=>console.error("Analytics write failed",e)));
      if(path.startsWith("/books/")&&path.endsWith(".html")){
        const record=await env.PBH_DB.prepare("SELECT status FROM pbh_books WHERE feature=? LIMIT 1").bind(path).first();
        if(record?.status==="draft")return new Response("This book page is not currently published.",{status:404,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
        bookScript=true;
      }
    }
  }catch(e){console.error("Analytics middleware",e)}
  const rewriter=new HTMLRewriter()
    .on("a.logo > svg",{element(e){e.replace('<img class="brand-symbol" src="/picked-halcyon-mark.png" width="38" height="38" alt="" aria-hidden="true">',{html:true})}})
    .on('link[rel="icon"]',{element(e){e.setAttribute("href","/picked-halcyon-mark.png");e.setAttribute("type","image/png");e.setAttribute("sizes","256x256")}})
    .on("nav.site-nav",{element(e){e.setInnerContent(navigation(path,fr),{html:true})}})
    .on("footer.site-footer .top > div:nth-child(4) > ul",{element(e){e.setInnerContent(fr?FOOT_FR:FOOT_EN,{html:true})}})
    .on("footer.site-footer .bottom > span:first-child",{element(e){e.setInnerContent("© 2026 Halcyon Literary House.")}})
    .on('meta[name="theme-color"]',{element(e){e.setAttribute("content","#4B2031")}})
    .on('link[rel="stylesheet"]',{element(e){const href=e.getAttribute("href")||"";if(/^\/(styles|spotlights|blast)\.css(?:\?|$)/.test(href))e.setAttribute("href",href.split("?")[0]+"?v=20261228-brand")}});
  if(bookScript)rewriter.on("body",{element(e){e.append('<script src="/pbh-live.js?v=4" defer></script>',{html:true})}});
  return rewriter.transform(response);
}
