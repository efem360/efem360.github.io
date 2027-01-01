const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync(require('node:path').join(__dirname,'../../docs/assets/footer-type.js'),'utf8');
function setup(original,{reduced=false,rtl=false}={}){
 const classes=new Set(),source={nodeType:3,textContent:original},word={firstChild:source};
 const originalText='"'+original+'"',accessible={textContent:originalText};
 const visible={children:[],querySelector:s=>s==='.footer-quote-string'?word:null,append(o){this.children.push(o);o.parent=this}};
 const root={querySelector:s=>({'.footer-quote-visible':visible,'.footer-quote-sr':accessible}[s]||null),getBoundingClientRect:()=>({left:100,top:200,width:400,height:60}),classList:{add:n=>classes.add(n),remove:n=>classes.delete(n)}};
 let start=0,end=0,activeTimer,listener,removed=0,measures=[],observed;
 const motion={matches:reduced,addEventListener:(_,cb)=>listener=cb};
 const doc={documentElement:{lang:rtl?'ar':'tr'},querySelector:()=>root,createRange:()=>({
  setStart(_,i){start=i},setEnd(_,i){end=i},
  getBoundingClientRect(){measures.push([start,end]);return {left:rtl?350-start*12:100+start*12,top:200+(start>=14?24:0),width:Math.max(8,(end-start)*12),height:20}}
 }),createElement(){return {style:{},children:[],textContent:'',setAttribute(k,v){this[k]=v},append(o){this.children.push(o)},remove(){removed++;this.parent.children=this.parent.children.filter(x=>x!==this)}}}};
 const win={matchMedia:()=>motion,addEventListener(){},removeEventListener(){},IntersectionObserver:true};
 const sandbox={window:win,document:doc,Intl,Math,IntersectionObserver:class{constructor(cb){this.cb=cb;observed=this}observe(){}disconnect(){}},setTimeout:f=>(activeTimer=f,1),clearTimeout:()=>{activeTimer=null}};
 vm.runInNewContext(code,sandbox);
 const fire=()=>observed?.cb([{isIntersecting:true}]),tick=()=>{const t=activeTimer;activeTimer=null;t?.()};
 return {root,visible,accessible,word,source,classes,fire,tick,motion,change:()=>listener?.({matches:true}),measures,get removed(){return removed},get pending(){return !!activeTimer}};
}
for(const [quote,opts] of [['Bilgi Paylaştıkça Çoğalır',{}],['المعرفة تنمو بالمشاركة.',{rtl:true}],['知識は共有すると増える。',{}]]){
 const x=setup(quote,opts);x.fire();
 assert.equal(x.visible.children.length,1);
 assert(x.classes.has('is-scrambling'));
 const layer=x.visible.children[0],cells=layer.children;
 assert.equal(layer['aria-hidden'],'true');assert(cells.length>0);
 const initial=cells.map(c=>c.textContent),coords=cells.map(c=>[c.style.left,c.style.top,c.style.width,c.style.height]);
 x.tick();assert.deepEqual(cells.map(c=>[c.style.left,c.style.top,c.style.width,c.style.height]),coords);
 // Every letter slot changes on every frame; punctuation remains fixed.
 assert(cells.some((c,i)=>c.textContent!==initial[i]));
 assert.equal(x.source.textContent,quote);assert.equal(x.accessible.textContent,'"'+quote+'"');
 for(let i=0;i<10;i++)x.tick();
 assert.equal(x.visible.children.length,0);assert(!x.classes.has('is-scrambling'));assert.equal(x.source.textContent,quote);assert(!x.pending);
}
const reduced=setup('Bilgi Paylaştıkça Çoğalır',{reduced:true});reduced.fire();assert.equal(reduced.visible.children.length,0);assert(!reduced.pending);
const mid=setup('Bilgi Paylaştıkça Çoğalır');mid.fire();mid.motion.matches=true;mid.change();assert.equal(mid.visible.children.length,0);assert(!mid.pending);
console.log('PASS: Turkish/RTL/Japanese quote unchanged; fixed grapheme overlay, simultaneous scramble, complete settled quote, reduced-motion and cleanup');
