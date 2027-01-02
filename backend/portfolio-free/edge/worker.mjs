// Read-only anonymous distribution of explicitly published WebP derivatives.
// No Drive credentials, PDF source, or write route exists on this Worker.
const ORIGIN='https://efem360.github.io', ACTIVE='edge:active:v1', MAX_AGE=20*60*1000;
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
  if(!['catalog','institutions','open','manifest','page','preview','bundle'].includes(op))return fail(404);
  const records=checkedSnapshot(await env.PORTFOLIO_KV.get(ACTIVE,{type:'json',cacheTtl:30}),now);
  if(op==='catalog')return json({ok:true,...catalogue(records,q.get('documentCategories')==='1')});
  if(op==='institutions'){const seen=new Set(),institutions=[];for(const x of records){const {row}=x;if(row.kind==='document'&&row.icon?.src&&row.institution&&!seen.has(row.icon.code)){seen.add(row.icon.code);institutions.push({institution:row.institution,icon:row.icon})}}return json({ok:true,schemaVersion:1,institutions})}
  const r=op==='open'?records.find(x=>x.row.kind==='cv'&&x.row.personId===q.get('personId')&&x.row.language===q.get('lang')):records.find(x=>x.row.id===q.get('id'));
  if(!r){if(op==='open')return json({ok:true,mode:'not-found',catalog:catalogue(records,false,true)});return fail(404)}
  if(!r.available)return fail();
  const {row,manifest,revision}=r;
  if(op==='preview'&&row.kind!=='document')return fail(404);
  if(op==='manifest')return json({ok:true,...manifest});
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
 const q=new URL(request.url),allowed=['catalog','institutions','open','manifest','page','preview','bundle'];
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
export default {fetch:handle};
