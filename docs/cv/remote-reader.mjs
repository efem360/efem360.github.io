import {safePerson,safeLang,loadCatalog,loadOpeningPage,loadPage,routeFor,shareURL,DEFAULT_PERSON} from "./catalog-client.mjs?v=loading4";
const $=id=>document.getElementById(id),generic=document.body.dataset.route==="generic",params=new URLSearchParams(location.search);
const requestedPerson=generic?(params.has("person")?safePerson(params.get("person")):DEFAULT_PERSON):DEFAULT_PERSON;
const requestedLang=generic?(params.has("lang")?safeLang(params.get("lang")):"tr"):safeLang(document.body.dataset.lang)||"tr";
const lang=requestedLang==="tr"?"tr":"en";document.documentElement.lang=lang;
const messages=lang==="tr"?{pending:"Güvenli belge bağlantısı henüz yapılandırılmadı.",load:"Belge yükleniyor…",fail:"Belge şu anda görüntülenemiyor.",page:"Bu sayfa şu anda görüntülenemiyor.",person:"Kişi",language:"Dil",choose:"Etkin bir özgeçmiş seçin."}:{pending:"The protected document source has not been configured yet.",load:"Loading the document…",fail:"The document is currently unavailable.",page:"This page could not be rendered.",person:"Person",language:"Language",choose:"Select an active résumé."};
const base=new URL(".",import.meta.url);
const showState=(message,loading=false)=>{$("source-message").textContent=message;$("source-state").dataset.state=loading?"loading":"message";$("source-state").hidden=false;document.querySelector(".reader").hidden=true;};
function script(path){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=new URL(path,base).href;s.onload=resolve;s.onerror=reject;document.head.append(s)})}
function labelUI(){if(!generic)return;const labels=lang==="tr"?{prev:"Önceki sayfa",next:"Sonraki sayfa",minus:"Uzaklaştır",plus:"Yakınlaştır",view:"Yüksek çözünürlüklü okuma",full:"Tam ekran",qr:"QR kodu","turn-left":"Önceki sayfaya dön","turn-right":"Sayfayı çevir"}:{prev:"Previous page",next:"Next page",minus:"Zoom out",plus:"Zoom in",view:"High-resolution reading",full:"Full screen",qr:"QR code","turn-left":"Turn back","turn-right":"Turn page"};for(const [id,v] of Object.entries(labels)){const el=$(id);if(el){el.setAttribute("aria-label",v);el.title=v}}document.body.dataset.pageLabel=lang==="tr"?"Sayfa":"Page";document.body.dataset.read=labels.view;document.body.dataset.flip=lang==="tr"?"Kitap görünümü":"Book view";$("jump").setAttribute("aria-label",document.body.dataset.pageLabel);}
function selectors(rows,current,target){target.replaceChildren();const people=new Map();for(const r of rows)if(!people.has(r.personId))people.set(r.personId,r.displayName);const mk=(label,options,value,change)=>{const el=document.createElement("select");el.className="catalog-select";el.setAttribute("aria-label",label);for(const [v,t] of options){const o=document.createElement("option");o.value=v;o.textContent=t;el.append(o)}el.value=value;el.onchange=()=>change(el.value);return el};const person=current?.personId||requestedPerson||[...people][0]?.[0];
 if(people.size>1||!current){target.append(mk(messages.person,[...people],people.has(person)?person:[...people][0]?.[0],p=>{const found=rows.find(x=>x.personId===p&&x.language===requestedLang)||rows.find(x=>x.personId===p);if(found)location.href=routeFor(found.personId,found.language,false)}))}
 const same=rows.filter(x=>x.personId===person);if(same.length){const opts=same.map(x=>[x.language,x.language.toUpperCase()]);target.append(mk(messages.language,opts,current?.language||requestedLang,l=>{location.href=routeFor(person,l,!generic)}));}
}
function note(){let n=$("render-message");if(!n){n=document.createElement("p");n.id="render-message";n.setAttribute("role","status");n.className="render-message";document.querySelector(".stage").append(n)}n.textContent=messages.page;setTimeout(()=>n.remove(),4000);}
function makeProvider(base,id,numPages,openingIndex,openingPage){
 const cached=new Map([[openingIndex,URL.createObjectURL(openingPage)]]),pending=new Map();let queue=Promise.resolve();
 async function render(i){return URL.createObjectURL(await loadPage(base,id,i+1))}
 function ensure(i){
  if(!Number.isInteger(i)||i<0||i>=numPages)return Promise.reject(Error("Invalid page"));
  if(cached.has(i))return Promise.resolve(cached.get(i));
  if(pending.has(i))return pending.get(i);
  const job=queue.then(()=>render(i)).then(url=>{cached.set(i,url);return url}).catch(e=>{note();throw e}).finally(()=>pending.delete(i));
  pending.set(i,job);queue=job.catch(()=>{});return job;
 }
 function prune(keep){
  const set=new Set(keep);for(const [i,url] of cached){if(!set.has(i)){for(const el of document.querySelectorAll(".paper img[data-page]"))if(Number(el.dataset.page)===i+1&&el.getAttribute("src")===url)el.removeAttribute("src");URL.revokeObjectURL(url);cached.delete(i)}}
 }
 addEventListener("pagehide",()=>{for(const url of cached.values())URL.revokeObjectURL(url);cached.clear()},{once:true});
 return {ensure,prune};
}
(async()=>{
 showState(messages.load,true);
 try{
  const config=await fetch(new URL("sources.json",base),{cache:"no-store",credentials:"omit"});if(!config.ok)throw Error("Config unavailable");
  const catalog=await loadCatalog(await config.json());labelUI();const row=catalog.cvs.find(x=>x.personId===requestedPerson&&x.language===requestedLang);
  if(!row){showState(catalog.cvs.length?messages.choose:messages.pending);if(catalog.cvs.length){const box=document.createElement("div");box.className="source-selectors";$("source-state").append(box);selectors(catalog.cvs,null,box)}return}
  const nav=document.querySelector(".reader-links nav");selectors(catalog.cvs,row,nav);document.title=row.title+" | "+row.displayName;document.querySelector("h1").textContent=row.title;window.cvShareURL=page=>shareURL(row.personId,row.language,page,!generic);
  const deep=location.hash.match(/^#page=([1-9][0-9]*)$/),requestedPage=deep?Number(deep[1]):1;
  const [opening]=await Promise.all([loadOpeningPage(catalog.base,row.id,requestedPage),script("vendor/page-flip.2.0.7.min.js"),script("vendor/qrcode.js")]);
  const {pages:numPages,width,height}=opening.manifest,wanted=opening.index;
  const provider=makeProvider(catalog.base,row.id,numPages,wanted,opening.page);window.cvPageProvider=provider;
  const book=$("book"),label=document.body.dataset.pageLabel,title=document.querySelector("h1").textContent;
  for(let i=1;i<=numPages;i++){const box=document.createElement("div");box.className="paper";const image=document.createElement("img");image.dataset.page=String(i);image.width=width;image.height=height;image.alt=title+" – "+label+" "+i;image.draggable=false;box.append(image);book.append(box);}
  // Only the opening page is primed; remaining pages still load on demand.
  book.children[wanted].querySelector("img").src=await provider.ensure(wanted);
  $("source-state").hidden=true;document.querySelector(".reader").hidden=false;
  await script("reader.js?v=remote1");
 }catch(err){showState(messages.fail);console.warn("CV source unavailable",err?.name||"Error",Number(err?.status)||0,err?.reason||"");}
})();

