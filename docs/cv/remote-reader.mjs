import {safePerson,safeLang,loadCatalog,loadOpenDocument,loadOpeningPage,routeFor,shareURL,DEFAULT_PERSON} from "./catalog-client.mjs?v=perf2";
import {loadDocumentSession} from "./session-pages.mjs?v=perf2";
const $=id=>document.getElementById(id),generic=document.body.dataset.route==="generic",params=new URLSearchParams(location.search);
const requestedPerson=generic?(params.has("person")?safePerson(params.get("person")):DEFAULT_PERSON):DEFAULT_PERSON;
const requestedLang=generic?(params.has("lang")?safeLang(params.get("lang")):"tr"):safeLang(document.body.dataset.lang)||"tr";
const lang=requestedLang==="tr"?"tr":"en";document.documentElement.lang=lang;
const messages=lang==="tr"?{pending:"Güvenli belge bağlantısı henüz yapılandırılmadı.",load:"Özgeçmiş hazırlanıyor…",fail:"Belge şu anda görüntülenemiyor.",page:"Bu sayfa şu anda görüntülenemiyor.",person:"Kişi",language:"Dil",choose:"Etkin bir özgeçmiş seçin."}:{pending:"The protected document source has not been configured yet.",load:"Preparing résumé…",fail:"The document is currently unavailable.",page:"This page could not be rendered.",person:"Person",language:"Language",choose:"Select an active résumé."};
const base=new URL(".",import.meta.url);
const coverText=lang==="tr"?"Diğer sayfalar hazırlanıyor…":"Preparing the remaining pages…";
// An optional delayed hedge uses only the same authorized raster page API.
// The full opening remains authoritative; this visual has no page controls.
let coverActive=true,coverTimer=null,coverURL=null,coverNode=null,coverIdentity=null,openingIdentity=null;
function clearCover(){coverActive=false;if(coverTimer!==null){clearTimeout(coverTimer);coverTimer=null}coverNode?.remove();coverNode=null;if(coverURL){URL.revokeObjectURL(coverURL);coverURL=null}}
function startCover(config,requestedPage){
 if(config?.documentOpenEnabled!==true||!requestedPerson||!requestedLang)return;
 coverTimer=setTimeout(async()=>{
  coverTimer=null;if(!coverActive)return;
  let url=null;
  try{
   const catalogue=await loadCatalog(config);if(!coverActive)return;
   const row=catalogue.cvs.find(x=>x.personId===requestedPerson&&x.language===requestedLang);if(!row||openingIdentity&&openingIdentity!==row.id)return;
   const {manifest,page,index}=await loadOpeningPage(catalogue.base,row.id,requestedPage);if(!coverActive)return;
   const image=new Image();image.width=manifest.width;image.height=manifest.height;
   image.alt=row.title+" – "+(lang==="tr"?"Sayfa":"Page")+" "+(index+1);image.className="cv-progressive-cover-image";image.draggable=false;
   url=URL.createObjectURL(page);image.src=url;await image.decode();
   if(!coverActive||openingIdentity&&openingIdentity!==row.id||image.naturalWidth!==manifest.width||image.naturalHeight!==manifest.height)return;
   const panel=document.createElement("div"),status=document.createElement("p");panel.className="cv-progressive-cover";status.setAttribute("role","status");status.textContent=coverText;
   panel.append(image,status);coverNode=panel;coverURL=url;url=null;coverIdentity=row.id;
   const source=$("source-state");source.dataset.state="cover";source.append(panel);
  }catch{}finally{if(url)URL.revokeObjectURL(url)}
 },600);
}
addEventListener("pagehide",clearCover,{once:true});
const showState=(message,loading=false)=>{$("source-message").textContent=message;$("source-state").dataset.state=loading?"loading":"message";$("source-state").hidden=false;document.querySelector(".reader").hidden=true;};
function script(path){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=new URL(path,base).href;s.onload=resolve;s.onerror=reject;document.head.append(s)})}
function labelUI(){if(!generic)return;const labels=lang==="tr"?{prev:"Önceki sayfa",next:"Sonraki sayfa",minus:"Uzaklaştır",plus:"Yakınlaştır",view:"Yüksek çözünürlüklü okuma",full:"Tam ekran",qr:"QR kodu","turn-left":"Önceki sayfaya dön","turn-right":"Sayfayı çevir"}:{prev:"Previous page",next:"Next page",minus:"Zoom out",plus:"Zoom in",view:"High-resolution reading",full:"Full screen",qr:"QR code","turn-left":"Turn back","turn-right":"Turn page"};for(const [id,v] of Object.entries(labels)){const el=$(id);if(el){el.setAttribute("aria-label",v);el.title=v}}document.body.dataset.pageLabel=lang==="tr"?"Sayfa":"Page";document.body.dataset.read=labels.view;document.body.dataset.flip=lang==="tr"?"Kitap görünümü":"Book view";$("jump").setAttribute("aria-label",document.body.dataset.pageLabel);}
function selectors(rows,current,target){target.replaceChildren();const people=new Map();for(const r of rows)if(!people.has(r.personId))people.set(r.personId,r.displayName);const mk=(label,options,value,change)=>{const el=document.createElement("select");el.className="catalog-select";el.setAttribute("aria-label",label);for(const [v,t] of options){const o=document.createElement("option");o.value=v;o.textContent=t;el.append(o)}el.value=value;el.onchange=()=>change(el.value);return el};const person=current?.personId||requestedPerson||[...people][0]?.[0];
 if(people.size>1||!current){target.append(mk(messages.person,[...people],people.has(person)?person:[...people][0]?.[0],p=>{const found=rows.find(x=>x.personId===p&&x.language===requestedLang)||rows.find(x=>x.personId===p);if(found)location.href=routeFor(found.personId,found.language,false)}))}
 const flags={tr:{file:"tr.svg",label:"Türkçe"},en:{file:"gb.svg",label:"English"}};
 const same=rows.filter(x=>x.personId===person),currentLang=current?.language||requestedLang;
 if(!same.length)return;
 const labelFor=l=>flags[l]?.label||l.toUpperCase();
 const addFlag=(el,l,withText=false)=>{const flag=flags[l];if(flag){const img=document.createElement("img");img.src="/assets/flags/"+flag.file;img.alt="";img.width=21;img.height=15;el.append(img)}if(withText||!flag){const text=document.createElement("span");text.textContent=labelFor(l);el.append(text)}};
 const menu=document.createElement("details"),summary=document.createElement("summary"),choices=document.createElement("div");menu.className="cv-language-menu";summary.className="cv-language cv-language-toggle";summary.setAttribute("aria-label",messages.language+": "+labelFor(currentLang));summary.title=labelFor(currentLang);addFlag(summary,currentLang);const arrow=document.createElement("span");arrow.className="cv-language-chevron";arrow.setAttribute("aria-hidden","true");summary.append(arrow);choices.className="cv-language-options";
 for(const row of same){const a=document.createElement("a");a.className="cv-language-option";a.href=routeFor(person,row.language,!generic);a.dataset.cvRoute=a.getAttribute("href");a.setAttribute("aria-label",labelFor(row.language));if(row.language===currentLang)a.setAttribute("aria-current","page");addFlag(a,row.language,true);choices.append(a)}
 const place=()=>{if(!menu.open)return;const page=Number(document.querySelector("#jump")?.value?.split("-")[1])||1;for(const a of choices.querySelectorAll("a[data-cv-route]"))a.href=a.dataset.cvRoute+"#page="+page;const r=summary.getBoundingClientRect(),w=choices.offsetWidth||145;choices.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left))+"px";choices.style.bottom=Math.max(6,innerHeight-r.top+7)+"px"};
 menu.addEventListener("toggle",place);target.closest(".controls")?.addEventListener("transitionend",e=>{if(e.propertyName==="bottom")place()});window.addEventListener("resize",()=>{menu.open=false});document.addEventListener("pointerdown",e=>{if(!menu.contains(e.target))menu.open=false});menu.addEventListener("keydown",e=>{if(e.key==="Escape"){menu.open=false;summary.focus()}});menu.append(summary,choices);target.append(menu);
}
(async()=>{
 showState(messages.load,true);
 let provider;
 const assetResults=Promise.allSettled([script("vendor/page-flip.2.0.7.min.js"),script("vendor/qrcode.js")]);
 try{
  const config=await fetch(new URL("sources.json",base),{cache:"no-store",credentials:"omit"});if(!config.ok)throw Error("Config unavailable");
  const configData=await config.json();
  const deep=location.hash.match(/^#page=([1-9][0-9]*)$/),requestedPage=deep?Number(deep[1]):1;
  startCover(configData,requestedPage);
  const opened=requestedPerson&&requestedLang?await loadOpenDocument(configData,requestedPerson,requestedLang):null;
  if(opened?.packed&&!coverNode)clearCover();
  const catalog=opened?.catalog||await loadCatalog(configData);labelUI();
  const row=opened?opened.row:catalog.cvs.find(x=>x.personId===requestedPerson&&x.language===requestedLang);
  if(!row){clearCover();showState(catalog.cvs.length?messages.choose:messages.pending);if(catalog.cvs.length){const box=document.createElement("div");box.className="source-selectors";$("source-state").append(box);selectors(catalog.cvs,null,box)}return}
  const nav=document.querySelector(".reader-links nav");selectors(catalog.cvs,row,nav);document.title=row.title+" | "+row.displayName;document.querySelector("h1").textContent=row.title;window.cvShareURL=page=>shareURL(row.personId,row.language,page,!generic);
  openingIdentity=row.id;if(coverIdentity&&coverIdentity!==row.id){clearCover();showState(messages.load,true)}
  // Fetch every validated page before exposing the book. All blob URLs are in
  // session memory, not persistent browser storage or public Drive links.
  const [sessionResult]=await Promise.allSettled([loadDocumentSession(catalog.base,row.id,requestedPage,{preparedBundle:opened?.packed||null,bundleEnabled:opened?.mode!=="individual"&&configData.documentBundleEnabled===true})]);
  const assets=await assetResults;
  if(sessionResult.status!=="fulfilled")throw sessionResult.reason;
  provider=sessionResult.value;
  const failedAsset=assets.find(result=>result.status==="rejected");if(failedAsset)throw failedAsset.reason;
  const {pages:numPages,width,height}=provider.manifest,wanted=provider.index;
  window.cvPageProvider=provider;
  addEventListener("pagehide",()=>provider.close(),{once:true});
  addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
  const book=$("book"),label=document.body.dataset.pageLabel,title=document.querySelector("h1").textContent;
  for(let i=1;i<=numPages;i++){const box=document.createElement("div");box.className="paper";const image=document.createElement("img");image.dataset.page=String(i);image.width=width;image.height=height;image.alt=title+" – "+label+" "+i;image.draggable=false;image.src=await provider.ensure(i-1);box.append(image);book.append(box);}
  // Decode the opening view; later flips use the already fetched full raster set.
  const first=book.children[wanted].querySelector("img");if(first.decode)await first.decode();
  clearCover();$("source-state").hidden=true;document.querySelector(".reader").hidden=false;
  await script("reader.js?v=109c20e69f8f1a3a");
 }catch(err){clearCover();provider?.close();showState(messages.fail);console.warn("CV source unavailable",err?.name||"Error",Number(err?.status)||0,err?.reason||"");}
})();

