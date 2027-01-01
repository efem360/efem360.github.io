/* No-network regression tests for dynamic collaboration routes and UI. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../docs/assets/collaboration.js'),'utf8');
const core=vm.runInNewContext(source.slice(source.indexOf('const OWNER='),source.indexOf('const panel='))+';({validateSnapshot,routeFor})');
const now=Date.now(),stamp=new Date(Math.floor(now/1000)*1000).toISOString().replace('.000Z','Z');
const repo=(name,overrides={})=>({name,full_name:'efem360/'+name,html_url:'https://github.com/efem360/'+name,visibility:'public',has_issues:true,archived:false,disabled:false,can_pull_requests:true,...overrides});
const snap=(repositories,extra={})=>({schema_version:1,owner:'efem360',checked_at:stamp,verified:true,repositories,...extra});
const ready=core.validateSnapshot(snap([repo('New-Public-Project'),repo('ExtensionTranslations',{has_issues:false})]),now);
assert.equal(ready.repos[0].name,'New-Public-Project');
assert.equal(core.routeFor(ready.repos[0],'bug').href,'https://github.com/efem360/New-Public-Project/issues');
assert.equal(core.routeFor(ready.repos[0],'code').href,'https://github.com/efem360/New-Public-Project/pulls');
assert.equal(core.routeFor(ready.repos[1],'feature').reason,'issues-off');
assert.equal(core.routeFor(ready.repos[1],'info').href,'https://github.com/efem360/ExtensionTranslations');
for(const flag of ['archived','disabled']){
 const item=core.validateSnapshot(snap([repo('ReadOnly',{[flag]:true,can_pull_requests:false})]),now).repos[0];
 assert.equal(core.routeFor(item,'bug').href,undefined);
 assert.equal(core.routeFor(item,'code').href,undefined);
 assert.equal(Boolean(core.routeFor(item,'info').href),flag==='archived');
}
assert.equal(core.routeFor(core.validateSnapshot(snap([repo('NoPR',{can_pull_requests:false})]),now).repos[0],'code').reason,'pulls-off');
for(const invalid of [
 snap([repo('efem360.github.io')]),snap([repo('efem360')]),snap([repo('../evil')]),snap([repo('Private',{visibility:'private'})]),
 snap([repo('Wrong',{full_name:'someone/Wrong'})]),snap([repo('Wrong',{html_url:'https://evil.example'})]),snap([repo('Unknown',{has_issues:null})]),
 snap([repo('Duplicate'),repo('duplicate')]),snap([repo('Archived',{archived:true})]),snap([repo('Wrong')],{owner:'other'}),
 snap([repo('Old')],{checked_at:new Date(now-31*3600000).toISOString().replace(/\.\d{3}Z$/,'Z')}),
 snap([repo('Future')],{checked_at:new Date(now+10*60*1000).toISOString().replace(/\.\d{3}Z$/,'Z')}),
 snap([repo('Wrong')],{verified:false})
])assert.throws(()=>core.validateSnapshot(invalid,now));

function node(){
 return {children:[],handlers:{},attrs:{},dataset:{},hidden:false,disabled:false,textContent:'',value:'',
 addEventListener(k,v){this.handlers[k]=v},setAttribute(k,v){this.attrs[k]=v},
 removeAttribute(k){delete this.attrs[k];if(k==='href')delete this.href},replaceChildren(){this.children=[];this.value=''},
 append(option){this.children.push(option);if(this.children.length===1)this.value=option.value},fire(k){this.handlers[k]?.()}}
}
async function fixture(data,status=200,lang='tr'){
 const project=node(),topic=node(),detail=node(),mail=node(),github=node(),panel=node();
 project.value='YouTube-Master-Hub';topic.value='bug';topic.selectedOptions=[{textContent:'Hata bildir',dataset:{detail:'Hatayı açıkla.'}}];
 github.href='https://unverified.example/';mail.href='mailto:wrong@example.com';
 panel.querySelector=id=>({'#collab-project':project,'#collab-topic':topic,'#collab-detail':detail,'#collab-mail':mail,'#collab-github':github}[id]);
 let fetches=[];
 const doc={documentElement:{lang},querySelector:()=>panel,createElement:()=>node()};
 vm.runInNewContext(source,{document:doc,location:{origin:'https://efem360.github.io'},URL,AbortController,setTimeout(){return 1},clearTimeout(){},
 fetch:async(url,opts)=>{fetches.push([url,opts]);return {status,ok:status===200,url:'https://efem360.github.io/assets/public-projects.json',headers:{get:()=> 'application/json'},text:async()=>JSON.stringify(data)}}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(fetches.length,1);assert.equal(fetches[0][0],'/assets/public-projects.json');assert.equal(fetches[0][1].credentials,'omit');
 return {project,topic,detail,mail,github};
}
(async()=>{
 const live=await fixture(snap([repo('ExtensionTranslations',{has_issues:false}),repo('YouTube-Master-Hub'),repo('New-Public-Project')]));
 assert.equal(live.project.children.length,3);
 assert.equal(live.project.value,'YouTube-Master-Hub');
 assert.equal(live.github.href,'https://github.com/efem360/YouTube-Master-Hub/issues');
 live.project.value='ExtensionTranslations';live.project.fire('change');
 assert(live.github.hidden&&!live.github.href);assert(live.detail.textContent.includes('kapalı'));
 assert(live.mail.href.startsWith('mailto:efem360@gmail.com?subject=')&&decodeURIComponent(live.mail.href).includes('ExtensionTranslations'));
 live.topic.value='code';live.topic.selectedOptions=[{textContent:'Kod katkısı yap',dataset:{detail:'Pull request aç.'}}];live.topic.fire('change');
 assert.equal(live.github.href,'https://github.com/efem360/ExtensionTranslations/pulls');
 live.project.value='New-Public-Project';live.project.fire('change');assert.equal(live.github.href,'https://github.com/efem360/New-Public-Project/pulls');
 const missing=await fixture({},404);assert.equal(missing.project.children.length,4);assert(missing.github.hidden&&!missing.github.href);assert.equal(missing.mail.href,'mailto:efem360@gmail.com');
 const malformed=await fixture(snap([repo('Wrong',{html_url:'https://evil.example'})]));assert(malformed.project.disabled&&malformed.github.hidden);assert.equal(malformed.mail.href,'mailto:efem360@gmail.com');
 const failed=await fixture(snap([],{verified:false}));assert(failed.project.disabled&&failed.github.hidden);assert.equal(failed.mail.href,'mailto:efem360@gmail.com');
 const noPR=await fixture(snap([repo('NoPR',{can_pull_requests:false})]));noPR.topic.value='code';noPR.topic.selectedOptions=[{textContent:'Kod katkısı yap',dataset:{detail:'Pull request aç.'}}];noPR.topic.fire('change');
 assert(noPR.github.hidden&&!noPR.detail.textContent.includes('Pull request aç.'));
 const locales=fs.readdirSync(path.join(__dirname,'../../docs'),{withFileTypes:true}).filter(x=>x.isDirectory()&&x.name!=='cv').map(x=>path.join(__dirname,'../../docs',x.name,'index.html')).filter(p=>fs.existsSync(p)).concat(path.join(__dirname,'../../docs/index.html'));
 const langs=new Set(locales.map(p=>fs.readFileSync(p,'utf8').match(/<html\s+[^>]*lang="([^"]+)"/i)?.[1]?.toLowerCase()));
 assert.equal(langs.size,60);
 for(const lang of langs){const u=await fixture(snap([],{verified:false}),200,lang);assert.equal(u.mail.href,'mailto:efem360@gmail.com');assert(u.github.hidden&&u.detail.textContent.trim().length>0)}
 console.log('PASS: dynamic new repo, conditional issues/PR/info, archived/disabled, malicious/expired index, seed only for 404, exact mail, 60 localized fallbacks');
})().catch(error=>{console.error(error);process.exitCode=1});
