// Read-only anonymous distribution of explicitly published WebP derivatives.
// No Drive credentials, PDF source, or write route exists on this Worker.
const ORIGIN='https://efem360.github.io', ACTIVE='edge:active:v1', VERIFIED='edge:verified:v1', MAX_AGE=60*60*1000;
const validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
const safeText=(x,n)=>typeof x==='string'&&x.length>0&&x.length<=n&&!/https?:\/\//i.test(x);
const geom=m=>m&&Number.isInteger(m.pages)&&m.pages>0&&m.pages<=1000&&Number.isInteger(m.width)&&m.width>0&&Number.isInteger(m.height)&&m.height>0&&m.width*m.height<=12500000;
const headers={'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, OPTIONS','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, noarchive, noimageindex'};
function json(body,status=200){return new Response(JSON.stringify(body),{status,headers})}
function fail(status=503){return json({ok:false,error:'unavailable'},status)}
function logo(x){if(!x||typeof x.code!=='string'||!(/^(?:[1-9][0-9]{0,5}|other-[123])$/).test(x.code))return null;if(/^other-[123]$/.test(x.code)&&x.src===undefined)return {code:x.code};if(typeof x.src!=='string'||x.src.length>23000)return null;return x.src==='/assets/badges/institutions/'+x.code+'.webp'||/^data:image\/(?:png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(x.src)?{code:x.code,src:x.src}:null}
function checkedSnapshot(s,now=Date.now()){
 if(!s||s.schemaVersion!==1||!Number.isSafeInteger(s.createdAt)||!Number.isSafeInteger(s.expiresAt)||s.createdAt>now+60000||s.expiresAt<=now||s.expiresAt-s.createdAt>MAX_AGE||!Array.isArray(s.records)||s.records.length>1000)throw Error('stale');
 const seen=new Set(),routes=new Set(),records=[];
 for(const x of s.records){
  if(!x||!validId(x.id)||!validId(x.revision)||seen.has(x.id)||!geom(x.manifest)||!safeText(x.title,160)||!['cv','document'].includes(x.kind))throw Error('invalid');
  seen.add(x.id);const row={id:x.id,kind:x.kind,title:x.title,description:safeText(x.description,1000)?x.description:''};
  if(x.kind==='cv'){
   if(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(x.personId)||!/^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(x.language)||!safeText(x.displayName,90))throw Error('route');
   const key=x.personId+'|'+x.language;if(routes.has(key))throw Error('duplicate');routes.add(key);
   Object.assign(row,{personId:x.personId,language:x.language,displayName:x.displayName});
  }else{
   row.category=['technical','participation','certificate','honor','other'].includes(x.category)?x.category:'other';
   const i=logo(x.icon);if(i){row.icon=i;if(safeText(x.institution,120))row.institution=x.institution}
  }
  records.push({row,revision:x.revision,manifest:{pages:x.manifest.pages,width:x.manifest.width,height:x.manifest.height},available:x.available!==false,bundled:x.bundled===true&&x.manifest.pages<=16});
 }
 return records;
}
// A receipt never changes the raster publisher's pointer. It proves only the
// exact current public catalogue, with the same one-hour expiry and 48h stage limit.
const STAGE_AGE=48*60*60*1000;
function canonicalPublication(x){if(Array.isArray(x))return '['+x.map(canonicalPublication).join(',')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonicalPublication(x[k])).join(',')+'}';return JSON.stringify(x)}
// Store repeated logo payloads once in the digest input; full bytes still
// participate, so a logo change cannot accidentally renew an old catalogue.
function compactPublication(records){const logos=[],seen=new Map();const source=[...records].sort((a,b)=>a.id.localeCompare(b.id)).map(r=>{const {available,bundled,uploadedAt,...row}=r;if(typeof row.icon?.src==='string'){const src=row.icon.src;if(!seen.has(src)){seen.set(src,logos.length);logos.push(src)}row.icon={...row.icon,srcIndex:seen.get(src)};delete row.icon.src}return row});return {source,logos}}
export async function publicationDigest(records){const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalPublication(compactPublication(records))));return Array.from(new Uint8Array(raw),x=>x.toString(16).padStart(2,'0')).join('')}
async function pointerDigest(s){return /^[a-f0-9]{64}$/.test(s.sourceDigest||'')?s.sourceDigest:publicationDigest(s.records)}
function safeStage(s,now){return s.records.every(r=>r.available===false||(Number.isSafeInteger(r.uploadedAt)&&r.uploadedAt<=now&&now-r.uploadedAt<STAGE_AGE))}
function samePointer(s,r){return r&&r.schemaVersion===1&&r.pointerCreatedAt===s.createdAt&&r.pointerExpiresAt===s.expiresAt}
async function effectiveSnapshot(s,receipt,now){
 if(!s)throw Error('missing');
 if(samePointer(s,receipt)&&Number.isSafeInteger(receipt.verifiedAt)&&receipt.verifiedAt>=s.createdAt&&receipt.verifiedAt<=now&&now-receipt.verifiedAt<MAX_AGE){
  checkedSnapshot(s,s.createdAt); // original pointer still structurally valid
  const digest=await pointerDigest(s);
  if(receipt.digest===digest){
   if(receipt.state==='denied')throw Error('withdrawn or changed');
   if(receipt.state==='verified'&&safeStage(s,now))return checkedSnapshot({...s,createdAt:receipt.verifiedAt,expiresAt:receipt.verifiedAt+MAX_AGE},now);
  }
 }
 return checkedSnapshot(s,now);
}
export async function refreshFreshness(env,fetcher=fetch,now=Date.now()){
 const kv=env.PORTFOLIO_KV,origin=env.PORTFOLIO_PROTECTED_ORIGIN;
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(origin||''))return false;
 const s=await kv.get(ACTIVE,{type:'json',cacheTtl:30});if(!s)return false;
 try{checkedSnapshot(s,s.createdAt)}catch{return false}
 const digest=await pointerDigest(s);
 const target=new URL(origin);target.searchParams.set('op','publicationRevision');target.searchParams.set('check',String(now));
 let proof;try{const r=await fetcher(target,{redirect:'follow',cache:'no-store'});const final=new URL(r.url);if(!r.ok||final.protocol!=='https:'||!['script.google.com','script.googleusercontent.com'].includes(final.hostname)||!/^application\/json(?:;|$)/i.test(r.headers.get('content-type')||''))return false;const body=await r.text();if(body.length>256)return false;proof=JSON.parse(body);if(!proof||proof.ok!==true||proof.schemaVersion!==1||Object.keys(proof).sort().join(',')!=='digest,ok,schemaVersion'||!/^[a-f0-9]{64}$/.test(proof.digest))return false}catch{return false}
 const current=await kv.get(ACTIVE,{type:'json',cacheTtl:30});if(!current||current.createdAt!==s.createdAt||current.expiresAt!==s.expiresAt||await pointerDigest(current)!==digest)return false;
 const verifiedAt=now; // conservative start of authoritative request, not an extension after slow response
 const state=proof.digest===digest&&safeStage(s,Date.now())&&Date.now()-verifiedAt<MAX_AGE?'verified':'denied';
 await kv.put(VERIFIED,JSON.stringify({schemaVersion:1,pointerCreatedAt:s.createdAt,pointerExpiresAt:s.expiresAt,digest,state,verifiedAt}),{expirationTtl:3600});
 return state==='verified';
}
function catalogue(records,withCategories=true,cvOnly=false){return {schemaVersion:3,cvs:records.filter(x=>x.row.kind==='cv').map(x=>x.row),certificates:cvOnly?[]:records.filter(x=>x.row.kind==='document').map(x=>{const {id,kind,title,description}=x.row;return withCategories?x.row:{id,kind,title,description}})}}
const dataKey=(r,part)=>'edge:r:'+r.row.id+':'+r.revision+':'+part;
// Concatenate a small JSON prefix/suffix with an already validated, prepared
// JSON fragment stream from KV. No re-encoding of multi-MB rasters on requests.
async function streamPart(kv,key,prefix,suffix){
 const body=await kv.get(key,{type:'stream',cacheTtl:30});if(!body)return fail();
 const reader=body.getReader(),encoder=new TextEncoder();let phase=0;
 const stream=new ReadableStream({async pull(c){try{
  if(phase===0){phase=1;c.enqueue(encoder.encode(prefix));return}
  if(phase===1){const result=await reader.read();if(!result.done){c.enqueue(result.value);return}phase=2}
  if(phase===2){phase=3;c.enqueue(encoder.encode(suffix));c.close()}
 }catch(e){c.error(e)}},cancel(reason){return reader.cancel(reason)}});
 return new Response(stream,{headers});
}
export async function serve(request,env,now=Date.now()){
 const u=new URL(request.url);if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='GET')return fail(405);
 if(u.pathname==='/health'){const x=await env.PORTFOLIO_KV.get('health:synthetic');return x?new Response(x,{headers}):fail()}
 if(u.pathname!=='/api')return fail(404);
 try{
  const q=u.searchParams,op=q.get('op')||'catalog';
  if(!['catalog','institutions','open','cover','manifest','page','preview','bundle'].includes(op))return fail(404);
  const snapshot=await env.PORTFOLIO_KV.get([ACTIVE,VERIFIED],{type:'json',cacheTtl:30});
  const records=await effectiveSnapshot(snapshot.get(ACTIVE),snapshot.get(VERIFIED),now);
  if(op==='catalog')return json({ok:true,...catalogue(records,q.get('documentCategories')==='1')});
  if(op==='institutions'){const seen=new Set(),institutions=[];for(const x of records){const {row}=x;if(row.kind==='document'&&row.icon?.src&&row.institution&&!seen.has(row.icon.code)){seen.add(row.icon.code);institutions.push({institution:row.institution,icon:row.icon})}}return json({ok:true,schemaVersion:1,institutions})}
  if(op==='cover'&&(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(q.get('personId')||'')||!/^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/.test(q.get('lang')||'')||!/^[1-9][0-9]{0,3}$/.test(q.get('n')||'')||Number(q.get('n'))>1000))return fail(404);
  const r=(op==='open'||op==='cover')?records.find(x=>x.row.kind==='cv'&&x.row.personId===q.get('personId')&&x.row.language===q.get('lang')):records.find(x=>x.row.id===q.get('id'));
  if(!r){if(op==='open')return json({ok:true,mode:'not-found',catalog:catalogue(records,false,true)});return fail(404)}
  if(!r.available)return fail();
  const {row,manifest,revision}=r;
  if(op==='preview'&&row.kind!=='document')return fail(404);
  if(op==='manifest')return json({ok:true,...manifest});
  if(op==='cover'){const n=Math.min(Number(q.get('n')),manifest.pages);const common={ok:true,mode:'cover',id:row.id,revision,title:row.title,manifest,n,mime:'image/webp'};return streamPart(env.PORTFOLIO_KV,dataKey(r,'p'+n),JSON.stringify(common).slice(0,-1)+',"data":','}');}
  if(op==='open'||op==='bundle'){
   const common=op==='open'?{ok:true,id:row.id,catalog:catalogue(records,false,true),manifest,...(q.get('cache')==='1'?{revision}:{})}:{ok:true,manifest};
   if(op==='open'&&q.get('cache')==='1'&&q.get('known')===revision)return json({...common,mode:'cached'});
   if(!r.bundled)return json({...common,mode:'individual'});
   return streamPart(env.PORTFOLIO_KV,dataKey(r,'bundle'),JSON.stringify({...common,mode:'bundle'}).slice(0,-1)+',"pages":','}');
  }
  const n=op==='preview'?1:Number(q.get('n'));if(!Number.isInteger(n)||n<1||n>manifest.pages)return fail(404);
  if(op==='preview'&&q.get('cache')==='1'&&q.get('known')===revision)return json({ok:true,mode:'cached',revision,manifest});
  const common={ok:true,mime:'image/webp',...(op==='preview'?{manifest,...(q.get('cache')==='1'?{revision}:{})}:{})};
  return streamPart(env.PORTFOLIO_KV,dataKey(r,'p'+n),JSON.stringify(common).slice(0,-1)+',"data":','}');
 }catch{return fail()}
}
async function handle(request,env){
 let response=await serve(request,env,Date.now());
 // The only fallback is the already-existing public raster-only Apps Script.
 // Never proxy an arbitrary URL, source operation, method, or credential.
 if(response.status!==503||request.method!=='GET')return response;
 const q=new URL(request.url),allowed=['catalog','institutions','open','cover','manifest','page','preview','bundle'];
 if(q.pathname!=='/api'||!allowed.includes(q.searchParams.get('op')||'catalog')||
    !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(env.PORTFOLIO_PROTECTED_ORIGIN||''))return response;
 try{
  const target=new URL(env.PORTFOLIO_PROTECTED_ORIGIN);
  for(const key of ['op','documentCategories','personId','lang','id','n','cache','known'])if(q.searchParams.has(key))target.searchParams.set(key,q.searchParams.get(key));
  const upstream=await fetch(target,{redirect:'follow'});
  const final=new URL(upstream.url);if(!upstream.ok||final.protocol!=='https:'||!['script.google.com','script.googleusercontent.com'].includes(final.hostname)||!/^application\/json(?:;|$)/i.test(upstream.headers.get('content-type')||''))return response;
  return new Response(upstream.body,{headers});
 }catch{return response}
}
export default {fetch:handle,scheduled(_event,env,ctx){ctx.waitUntil(refreshFreshness(env))}};
