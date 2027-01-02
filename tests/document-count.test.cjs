const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('docs/assets/badges.js','utf8');
const mark=source.slice(source.indexOf('function badgeMark('),source.indexOf('const verifiedGithubDates='));
const group=source.slice(source.indexOf('function groupDocuments('),source.indexOf('function groupSeen('));
const activate=source.slice(source.indexOf('function activate('),source.indexOf('function syncOrbitSeen('));
function fixture(language='tr',mobile=false){
 const actions=[];function make(tag,cls='',txt=''){const classes=new Set(cls.split(' '));return {tag,cls,txt,children:[],dataset:{},events:{},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},setAttribute(k,v){this[k]=v},append(...nodes){this.children.push(...nodes)},addEventListener(k,fn){this.events[k]=fn}}}
 const ctx=vm.createContext({make,documentIcons:{certificate:'/certificate.svg',other:'/other.svg'},documentSeen:new Set(),groupSeen:()=>false,platforms:{documents:language==='tr'?'Belgeler':'Documents',google:'Google Developer',github:'GitHub'},mouse:{matches:!mobile},open:(b,r,sticky)=>actions.push({type:'open',id:r.id,sticky}),toggleOrbit:(b,r)=>actions.push({type:'group',count:r.groupDocs.length}),deferClose:()=>{},close:()=>{},opened:null});vm.runInContext(mark+'\n'+group+'\n'+activate+'\nglobalThis.makeBadge=activate;globalThis.group=groupDocuments;',ctx);
 return {ctx,actions};
}
function docs(n){return Array.from({length:n},(_,i)=>({id:(i+1).toString(16).padStart(32,'0'),title:`Fixture ${i+1}`,icon:{code:'1',src:'/assets/badges/institutions/1.webp'},institution:'Fixture Institute'}));}
function badge(f,n){const records=docs(n);return f.ctx.makeBadge({platform:'documents',id:records[0]?.id,title:'Fixture',category:'certificate',image:'/assets/badges/institutions/1.webp',institution:true,groupDocs:records,institutionName:'Fixture Institute'});}
const marks=b=>b.children.filter(c=>c.cls==='verified-badge-mark').map(c=>c.txt);
for(const lang of ['tr','en'])for(const mobile of [false,true]){
 test(`${lang} ${mobile?'mobile':'desktop'} single institution document has no x1 and opens directly`,()=>{const f=fixture(lang,mobile),b=badge(f,1);assert.deepEqual(marks(b),[]);assert.equal(b.classList.contains('document-group-trigger'),false);b.events.click();assert.deepEqual(f.actions,[{type:'open',id:'1'.padStart(32,'0'),sticky:true}]);});
 test(`${lang} ${mobile?'mobile':'desktop'} 2/3 document groups keep count and ring; zero groups absent`,()=>{for(const n of [2,3]){const f=fixture(lang,mobile),b=badge(f,n);assert.deepEqual(marks(b),[`x${n}`]);assert.equal(b.classList.contains('document-group-trigger'),true);b.events.click();assert.deepEqual(f.actions,[{type:'group',count:n}]);}assert.equal(fixture(lang,mobile).ctx.group([]).length,0);});
}
test('Google and GitHub preserve their verified badge counters',()=>{const f=fixture();assert.deepEqual(marks(f.ctx.makeBadge({platform:'google',title:'Gemini Agent Ready',counter:1,image:'/g.png'})),['1']);assert.deepEqual(marks(f.ctx.makeBadge({platform:'github',title:'Pull Shark',tier:'x2',image:'/gh.png'})),['x2']);});
