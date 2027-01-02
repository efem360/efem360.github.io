'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('docs/cv/reader.js','utf8');
const recovery=src.slice(src.indexOf('let recoveryTimer=null;'),src.indexOf('function navigate(action)'));
function fixture({state='flipping',finish=false,fail=false,page=3}={}){
 const timers=new Map(),events=[];let id=0;
 const owner={state,getState(){return this.state},getCurrentPageIndex(){return page},getRender(){return{finishAnimation:()=>{events.push('finish');if(finish)this.state='read'}}}};
 const g={flip:owner,reading:false,navigation:{timeout:99},layoutPending:true,toolbarIntent:false,queued:{delta:1},soundPlayed:true,index:0,pageCount:7,
 setTimeout(fn,ms){timers.set(++id,{fn,ms});return id},clearTimeout(i){timers.delete(i)},preload(){events.push('preload')},update(){events.push('update')},setup(force){events.push(['setup',force]);if(force){if(fail)throw Error('fixture');g.flip={...owner,state:'read'}}g.layoutPending=false},setReading(on){g.reading=on;events.push(['reading',on])},setToolbarHidden(on){g.toolbarIntent=null;events.push(['toolbar',on])},navigate(a){events.push(['nav',a.delta])},dir(d){events.push(['dir',d])},go(n){events.push(['go',n])}};
 vm.createContext(g);vm.runInContext(recovery,g);const fire=()=>{const [k,t]=timers.entries().next().value;timers.delete(k);t.fn()};return{g,timers,events,owner,fire}
}
test('blocked animator rebuilds once and drains toolbar and latest transition',()=>{const f=fixture();f.g.armRecovery();f.g.armRecovery();assert.equal(f.timers.size,1);f.fire();assert.equal(f.g.navigation,null);assert.equal(f.g.index,3);assert.deepEqual(f.events,['finish',['setup',true],['toolbar',false],['nav',1]]);assert.equal(f.g.queued,null)});
test('renderer finish callback allows ordinary graceful path',()=>{const f=fixture({finish:true});f.g.armRecovery();f.fire();assert.deepEqual(f.events,['finish','preload','update',['setup',undefined],['toolbar',false],['nav',1]]);assert.equal(f.g.navigation,null)});
test('old timer cannot touch replacement renderer',()=>{const f=fixture();f.g.armRecovery();f.g.flip={state:'read'};f.fire();assert.deepEqual(f.events,[])});
test('read event clears pending watchdog instead of replacing renderer',()=>{const f=fixture({state:'read'});f.g.armRecovery();f.g.finishNavigation();assert.equal(f.timers.size,0);assert.deepEqual(f.events,['preload','update',['setup',undefined],['toolbar',false],['nav',1]])});
test('failed rebuild continues through accessible reading view',()=>{const f=fixture({fail:true});f.g.armRecovery();f.fire();assert.equal(f.g.reading,true);assert.deepEqual(f.events,['finish',['setup',true],['reading',true],['toolbar',false],['dir',1]])});
test('no work means no forced renderer change',()=>{const f=fixture();Object.assign(f.g,{navigation:null,layoutPending:false,toolbarIntent:null,queued:null});f.g.armRecovery();f.fire();assert.deepEqual(f.events,[])});
