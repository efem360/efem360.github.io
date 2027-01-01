import {safePerson,safeLang,loadCatalog,mediaURL,routeFor,shareURL,DEFAULT_PERSON} from "./catalog-client.mjs";
import {openPdf} from "./pdf-core.mjs?v=media3";
const $=id=>document.getElementById(id),generic=document.body.dataset.route==="generic",params=new URLSearchParams(location.search);
const requestedPerson=generic?(params.has("person")?safePerson(params.get("person")):DEFAULT_PERSON):DEFAULT_PERSON;
const requestedLang=generic?(params.has("lang")?safeLang(params.get("lang")):"tr"):safeLang(document.body.dataset.lang)||"tr";
const lang=requestedLang==="tr"?"tr":"en";document.documentElement.lang=lang;
const messages=lang==="tr"?{pending:"PDF bağlantısı henüz yapılandırılmadı.",load:"Belge yükleniyor…",fail:"PDF açılamadı. Onaylı doğrudan PDF veya erişilebilir medya bağlantısı gerekiyor.",page:"Bu sayfa şu anda görüntülenemiyor.",person:"Kişi",language:"Dil",choose:"Etkin bir özgeçmiş seçin."}:{pending:"The PDF source has not been configured yet.",load:"Loading the document…",fail:"Unable to open the PDF. An approved direct PDF or accessible media URL is required.",page:"This page could not be rendered.",person:"Person",language:"Language",choose:"Select an active résumé."};
const base=new URL(".",import.meta.url);
const showState=message=>{$("source-message").textContent=message;$("source-state").hidden=false;document.querySelector(".reader").hidden=true;};
function script(path){return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=new URL(path,base).href;s.onload=resolve;s.onerror=reject;document.head.append(s)})}
function labelUI(){if(!generic)return;const labels=lang==="tr"?{prev:"Önceki sayfa",next:"Sonraki sayfa",minus:"Uzaklaştır",plus:"Yakınlaştır",view:"Yüksek çözünürlüklü okuma",full:"Tam ekran",qr:"QR kodu","turn-left":"Önceki sayfaya dön","turn-right":"Sayfayı çevir"}:{prev:"Previous page",next:"Next page",minus:"Zoom out",plus:"Zoom in",view:"High-resolution reading",full:"Full screen",qr:"QR code","turn-left":"Turn back","turn-right":"Turn page"};for(const [id,v] of Object.entries(labels)){const el=$(id);if(el){el.setAttribute("aria-label",v);el.title=v}}document.body.dataset.pageLabel=lang==="tr"?"Sayfa":"Page";document.body.dataset.read=labels.view;document.body.dataset.flip=lang==="tr"?"Kitap görünümü":"Book view";$("jump").setAttribute("aria-label",document.body.dataset.pageLabel);}
function selectors(rows,current,target){target.replaceChildren();const people=new Map();for(const r of rows)if(!people.has(r.personId))people.set(r.personId,r.displayName);const mk=(label,options,value,change)=>{const el=document.createElement("select");el.className="catalog-select";el.setAttribute("aria-label",label);for(const [v,t] of options){const o=document.createElement("option");o.value=v;o.textContent=t;el.append(o)}el.value=value;el.onchange=()=>change(el.value);return el};const person=current?.personId||requestedPerson||[...people][0]?.[0];
 if(people.size>1||!current){target.append(mk(messages.person,[...people],people.has(person)?person:[...people][0]?.[0],p=>{const found=rows.find(x=>x.personId===p&&x.language===requestedLang)||rows.find(x=>x.personId===p);if(found)location.href=routeFor(found.personId,found.language,false)}))}
 const same=rows.filter(x=>x.personId===person);if(same.length){const opts=same.map(x=>[x.language,x.language.toUpperCase()]);target.append(mk(messages.language,opts,current?.language||requestedLang,l=>{location.href=routeFor(person,l,!generic)}));}
}
function note(){let n=$("render-message");if(!n){n=document.createElement("p");n.id="render-message";n.setAttribute("role","status");n.className="render-message";document.querySelector(".stage").append(n)}n.textContent=messages.page;setTimeout(()=>n.remove(),4000);}
function makeProvider(pdf,width,height){
 const cached=new Map(),pending=new Map();let queue=Promise.resolve();
 async function render(i){
  const page=await pdf.getPage(i+1);const unit=page.getViewport({scale:1}),scale=Math.min(300/72,width/unit.width,height/unit.height),vp=page.getViewport({scale});
  const canvas=document.createElement("canvas");canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
  const context=canvas.getContext("2d",{alpha:false});if(!context)throw Error("Canvas unavailable");
  context.fillStyle="#fff";context.fillRect(0,0,canvas.width,canvas.height);await page.render({canvas,canvasContext:context,viewport:vp,background:"#fff"}).promise;
  let flat=canvas;
  if(canvas.width!==width||canvas.height!==height){flat=document.createElement("canvas");flat.width=width;flat.height=height;const c=flat.getContext("2d",{alpha:false});c.fillStyle="#fff";c.fillRect(0,0,width,height);c.drawImage(canvas,Math.floor((width-canvas.width)/2),Math.floor((height-canvas.height)/2));}
  const blob=await new Promise((resolve,reject)=>flat.toBlob(b=>b?resolve(b):reject(Error("Render unavailable")),"image/webp",.96));
  canvas.width=0;canvas.height=0;if(flat!==canvas){flat.width=0;flat.height=0}page.cleanup();return URL.createObjectURL(blob)
 }
 function ensure(i){
  if(!Number.isInteger(i)||i<0||i>=pdf.numPages)return Promise.reject(Error("Invalid page"));
  if(cached.has(i))return Promise.resolve(cached.get(i));
  if(pending.has(i))return pending.get(i);
  const job=queue.then(()=>render(i)).then(url=>{cached.set(i,url);return url}).catch(e=>{note();throw e}).finally(()=>pending.delete(i));
  pending.set(i,job);queue=job.catch(()=>{});return job;
 }
 function prune(keep){
  const set=new Set(keep);for(const [i,url] of cached){if(!set.has(i)){for(const el of document.querySelectorAll(".paper img[data-page]"))if(Number(el.dataset.page)===i+1&&el.getAttribute("src")===url)el.removeAttribute("src");URL.revokeObjectURL(url);cached.delete(i)}}
 }
 addEventListener("pagehide",()=>{for(const url of cached.values())URL.revokeObjectURL(url);cached.clear();pdf.loadingTask.destroy().catch(()=>{})},{once:true});
 return {ensure,prune};
}
(async()=>{
 try{
  const config=await fetch(new URL("sources.json",base),{cache:"no-store",credentials:"omit"});if(!config.ok)throw Error("Config unavailable");
  const catalog=await loadCatalog(await config.json());labelUI();const row=catalog.cvs.find(x=>x.personId===requestedPerson&&x.language===requestedLang);
  if(!row){showState(catalog.cvs.length?messages.choose:messages.pending);if(catalog.cvs.length){const box=document.createElement("div");box.className="source-selectors";$("source-state").append(box);selectors(catalog.cvs,null,box)}return}
  const value=mediaURL(row.url,catalog.key);if(!value){showState(messages.pending);return}
  const nav=document.querySelector(".reader-links nav");selectors(catalog.cvs,row,nav);document.title=row.title+" | "+row.displayName;document.querySelector("h1").textContent=row.title;window.cvShareURL=page=>shareURL(row.personId,row.language,page,!generic);
  showState(messages.load);
  const pdf=await openPdf(value);if(!Number.isInteger(pdf.numPages)||pdf.numPages<1||pdf.numPages>1000)throw Error("Unsupported page count");
  const page=await pdf.getPage(1),unit=page.getViewport({scale:1}),s=Math.min(300/72,Math.sqrt(12000000/(unit.width*unit.height))),width=Math.max(1,Math.ceil(unit.width*s)),height=Math.max(1,Math.ceil(unit.height*s));page.cleanup();
  const provider=makeProvider(pdf,width,height);window.cvPageProvider=provider;
  const book=$("book"),label=document.body.dataset.pageLabel,title=document.querySelector("h1").textContent;
  for(let i=1;i<=pdf.numPages;i++){const box=document.createElement("div");box.className="paper";const image=document.createElement("img");image.dataset.page=String(i);image.width=width;image.height=height;image.alt=title+" – "+label+" "+i;image.draggable=false;box.append(image);book.append(box);}
  const deep=location.hash.match(/^#page=([1-9][0-9]*)$/),wanted=deep?Math.max(0,Math.min(pdf.numPages-1,Number(deep[1])-1)):0;
  // First visible document page only; remaining pages are rendered when needed.
  book.children[wanted].querySelector("img").src=await provider.ensure(wanted);
  await script("vendor/page-flip.2.0.7.min.js");await script("vendor/qrcode.js");
  $("source-state").hidden=true;document.querySelector(".reader").hidden=false;
  await script("reader.js?v=remote1");
 }catch(err){showState(messages.fail);console.warn("CV source unavailable",err?.name||"Error",Number(err?.status)||0,err?.reason||"");}
})();
