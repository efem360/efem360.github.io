/* A local playful portfolio companion. No analytics, model, account, network tools, or private data. */
(async () => {
  'use strict';
  if (document.querySelector('.debugbot-shell')) return;
  let words;
  try {
    const r=await fetch('/assets/debug-bot-locales.json',{credentials:'omit'});
    if (!r.ok) return;
    const all=await r.json();
    words=all[document.documentElement.lang];
    if(!Array.isArray(words)||words.length!==18||words.some(v=>typeof v!=='string'||!v.trim())) return;
  } catch { return; }
  const [openText,closeText,pauseText,resumeText,minimizeText,quizText,tipText,nextText,rightText,wrongText,prompt,tipHello,tipSmall,tipNames,profilesText,discoverText,explainType,explainStrict]=words;
  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
  const button=(cls,text,label)=>{const b=make('button',cls,text);b.type='button';if(label)b.setAttribute('aria-label',label);return b};
  const shell=make('div','debugbot-shell no-travel');shell.hidden=true;shell.dataset.pose='idle';
  const toggle=button('debugbot-toggle',undefined,openText);toggle.setAttribute('aria-controls','debugbot-panel');toggle.setAttribute('aria-expanded','false');toggle.append(make('span','debugbot-sprite'));shell.append(toggle);
  const dock=button('debugbot-dock',undefined,openText);dock.hidden=true;dock.append(make('span','debugbot-sprite'));
  const bubble=make('div','debugbot-bubble');bubble.hidden=true;bubble.setAttribute('aria-hidden','true');
  const panel=make('section','debugbot-panel');panel.id='debugbot-panel';panel.hidden=true;panel.setAttribute('aria-labelledby','debugbot-title');
  const heading=make('div','debugbot-heading');const title=make('h2',undefined,'Debug Bot');title.id='debugbot-title';
  const close=button('debugbot-close','×',closeText);close.title=closeText;heading.append(title);panel.dataset.pose='idle';
  const controls=make('div','debugbot-controls');const pause=button('','Ⅱ',pauseText),minimize=button('','−',minimizeText);minimize.title=minimizeText;controls.append(pause,minimize,close);heading.append(controls);
  const tabs=make('div','debugbot-tabs');const tipTab=button('',tipText),quizTab=button('',quizText),profileTab=button('','↗',profilesText);profileTab.title=profilesText;tabs.append(tipTab,quizTab,profileTab);
  const content=make('div','debugbot-content');panel.append(heading,tabs,content);
  document.body.append(shell,dock,bubble,panel);
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const key='efem360.debugbot.mode';
  let mode='active';try{const m=localStorage.getItem(key);if(['active','paused','minimized'].includes(m))mode=m}catch{}
  let timer=0,bubbleTimer=0,sequenceTimer=0,raf=0,posIndex=0,tipIndex=0,quizIndex=0,profileIndex=0,phase=0,open=false,tab='tip',blocked=false,preloaded=false,hovered=false,lastTravelFrom=null,goalIndex=0,scrollTimer=0,catchupTimer=0,scrolling=false,lastScrollY=window.scrollY,lastKnown=null;
  let pressState=null,holdTimer=0,suppressClick=false;
  function save(){try{localStorage.setItem(key,mode)}catch{}}
  function clear(){clearTimeout(timer);clearTimeout(bubbleTimer);clearTimeout(sequenceTimer);timer=0;bubbleTimer=0;sequenceTimer=0;bubble.hidden=true}
  function pose(p){shell.dataset.pose=p;panel.dataset.pose=p}
  function preloadPoses(){if(preloaded)return;preloaded=true;for(const path of ['/assets/debug-bot-extra.webp','/assets/debug-bot-devices.webp']){const img=new Image();img.src=path}}
  function poseSequence(poses){
    clearTimeout(sequenceTimer);sequenceTimer=0;
    if(media.matches||document.hidden){pose(poses[poses.length-1]);return}
    let i=0;const step=()=>{if(!open||blocked||document.hidden)return;pose(poses[i++]);if(i<poses.length)sequenceTimer=setTimeout(step,720)};step();
  }
  function anyBlocked(){const consent=document.querySelector('#analytics-consent');return (consent&&!consent.hidden)||!!document.querySelector('.language-switch[open],.country-switch[open]')}
  function blockers(avoidText=true){
    const selectors=avoidText?'a[href],button,summary,input,select,textarea,[tabindex="0"],header,h1,h2,h3,p,li,dt,dd':'a[href],button,summary,input,select,textarea,[tabindex="0"],header';
    const out=[];
    for(const e of document.querySelectorAll(selectors)){
      if(shell.contains(e)||panel.contains(e)||dock===e||bubble===e||e.hidden||!e.getClientRects().length)continue;const closed=e.closest('details:not([open])');if(closed&&!e.closest('summary'))continue;if(getComputedStyle(e).visibility!=='visible')continue;
      const r=e.getBoundingClientRect();
      if(r.width&&r.height&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0)out.push(r);
    }
    return out;
  }
  function within(rect){return rect.left>=4&&rect.right<=innerWidth-4&&rect.top>=4&&rect.bottom<=innerHeight-4}
  function rectSafe(rect,obstacles=blockers()){
    return within(rect)&&!obstacles.some(r=>r.left-4<rect.right&&r.right+4>rect.left&&r.top-4<rect.bottom&&r.bottom+4>rect.top);
  }
  const box=(x,y,size)=>({left:x,top:y,right:x+size,bottom:y+size});
  function pathSafe(x0,y0,x1,y1,size,obstacles){
    const steps=Math.max(2,Math.ceil(Math.hypot(x1-x0,y1-y0)/28));
    for(let i=1;i<=steps;i++){const f=i/steps;if(!rectSafe(box(x0+(x1-x0)*f,y0+(y1-y0)*f,size),obstacles))return false}
    return true;
  }
  function freeze(){
    if(shell.hidden)return;
    const r=shell.getBoundingClientRect();shell.classList.add('no-travel');shell.style.transform='translate3d('+r.left+'px,'+r.top+'px,0)';
  }
  function choosePosition(moving=false,catchup=false){
    const minimized=mode==='minimized';
    const size=minimized?42:parseFloat(getComputedStyle(shell).getPropertyValue('--bot-size'))||82;
    const maxX=innerWidth-size-8,maxY=innerHeight-size-8;
    const headerBottom=document.querySelector('header')?.getBoundingClientRect().bottom||0;const minY=Math.min(Math.max(8,Math.ceil(headerBottom)+6),Math.max(8,maxY));
    const candidates=[];
    const add=(x,y)=>{x=Math.round(Math.max(8,Math.min(maxX,x)));y=Math.round(Math.max(minY,Math.min(maxY,y)));if(!candidates.some(p=>p.x===x&&p.y===y))candidates.push({x,y})};
    // Alternate perimeter and central empty regions, including real gaps between visible sections.
    const xy=[[maxX,innerHeight*.28],[maxX,innerHeight*.55],[maxX,maxY],[innerWidth*.72,maxY],[innerWidth*.48,maxY],[innerWidth*.22,maxY],[8,maxY],[8,innerHeight*.6],[8,innerHeight*.33],[8,minY],[innerWidth*.23,minY],[innerWidth*.48,minY],[innerWidth*.72,minY],[maxX,minY],[innerWidth*.62,innerHeight*.48],[innerWidth*.35,innerHeight*.38],[innerWidth*.48,innerHeight*.7]];
    xy.forEach(([x,y])=>add(x,y));
    for(const section of document.querySelectorAll('main>section')){
      const r=section.getBoundingClientRect();
      if(r.top>minY&&r.top<innerHeight){add(r.left,r.top-size-6);add(r.right-size,r.top-size-6)}
      if(r.bottom>minY&&r.bottom<innerHeight){add(r.left,r.bottom+6);add(r.right-size,r.bottom+6)}
    }
    const obstacles=blockers(!minimized);
    const current=shell.getBoundingClientRect();
    const visible=!shell.hidden&&within(current);
    const origin=!shell.hidden?{x:current.left,y:current.top}:lastKnown;
    if(origin)lastKnown={x:origin.x,y:origin.y};
    let chosen=null,travel=false;
    if(moving&&visible&&!minimized){
      const reachable=[];
      for(let i=0;i<candidates.length;i++){
        const p=candidates[(posIndex+i)%candidates.length],dx=Math.abs(p.x-current.left),dy=Math.abs(p.y-current.top),distance=Math.hypot(dx,dy);
        if(distance<60||!rectSafe(box(p.x,p.y,size),obstacles)||!pathSafe(current.left,current.top,p.x,p.y,size,obstacles))continue;
        const reversal=lastTravelFrom&&Math.hypot(p.x-lastTravelFrom.x,p.y-lastTravelFrom.y)<80;
        const score=(dx>80?420:0)+(dy>80?100:0)+Math.min(distance,600)-(reversal?700:0)-i;
        reachable.push({p,score,i});
      }
      reachable.sort((a,b)=>b.score-a.score);
      if(reachable.length){
        // Traverse actual reachable waypoints rather than repeatedly selecting a single rail.
        const goals=[[innerWidth*.48,minY],[8,minY],[8,maxY],[innerWidth*.48,maxY],[maxX,maxY],[maxX,minY],[innerWidth*.62,innerHeight*.48],[innerWidth*.35,innerHeight*.38]];
        let best=null;
        for(let n=0;n<goals.length;n++){
          const [gx,gy]=goals[goalIndex%goals.length],distance=Math.hypot(current.left-gx,current.top-gy);
          const sorted=[...reachable].sort((a,b)=>Math.hypot(a.p.x-gx,a.p.y-gy)-Math.hypot(b.p.x-gx,b.p.y-gy));
          const d=Math.hypot(sorted[0].p.x-gx,sorted[0].p.y-gy);
          if(d+35<distance){best=sorted[0];if(d<95)goalIndex=(goalIndex+1)%goals.length;break}
          goalIndex=(goalIndex+1)%goals.length;
        }
        best=best||reachable[0];chosen=best.p;travel=true;lastTravelFrom={x:current.left,y:current.top};posIndex=(posIndex+best.i+1)%candidates.length
      }
      if(!chosen&&rectSafe(box(current.left,current.top,size),obstacles))chosen={x:current.left,y:current.top};
    }
    if(!chosen){
      if(visible&&!moving&&rectSafe(box(current.left,current.top,size),obstacles))chosen={x:current.left,y:current.top};
      else {
        const safe=candidates.filter(p=>rectSafe(box(p.x,p.y,size),obstacles));
        if(origin) safe.sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));
        chosen=safe[0];
        if(catchup&&chosen&&origin&&!minimized&&!media.matches&&mode==='active'){
          const reachable=safe.filter(p=>pathSafe(origin.x,origin.y,p.x,p.y,size,blockers(false)));
          chosen=reachable[0]||chosen;
          travel=Math.hypot(chosen.x-origin.x,chosen.y-origin.y)>3;
        }
      }
    }
    if(!chosen){shell.hidden=true;dock.hidden=true;return null}
    const target=minimized?dock:shell;
    if(!travel||media.matches||mode!=='active')shell.classList.add('no-travel');else shell.classList.remove('no-travel');
    shell.dataset.rail=String(chosen.x<=12||chosen.x>=maxX-4);
    if(catchup&&travel&&origin){
      shell.hidden=false;dock.hidden=true;
      shell.classList.add('no-travel');shell.style.transform='translate3d('+origin.x+'px,'+origin.y+'px,0)';
      shell.getBoundingClientRect(); // Commit the real starting point before beginning the run.
      const duration=Math.max(400,Math.min(1700,Math.hypot(chosen.x-origin.x,chosen.y-origin.y)*2.1));
      shell.classList.add('catching-up');shell.style.setProperty('--catchup-duration',duration+'ms');
      shell.classList.remove('no-travel');pose(chosen.x>=origin.x?'walk-right':'walk-left');
      clearTimeout(catchupTimer);
      catchupTimer=setTimeout(()=>{shell.classList.remove('catching-up');shell.style.removeProperty('--catchup-duration');if(!open&&!scrolling){pose('idle');schedule()}},duration+60);
    }
    target.style.transform='translate3d('+chosen.x+'px,'+chosen.y+'px,0)';
    shell.hidden=minimized;dock.hidden=!minimized;lastKnown={x:chosen.x,y:chosen.y};
    return {...chosen,travel,direction:chosen.x>=(origin?.x??current.left)?'walk-right':'walk-left'};
  }
  function placeSpeech(el,interactive=false){
    if(shell.hidden)return false;
    let r=shell.getBoundingClientRect();
    const b=el.getBoundingClientRect(),gap=11;
    const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
    const textObstacles=blockers(true),controlObstacles=interactive?blockers(false):textObstacles;
    const possible=(r)=>{
      const yy=clamp(r.top+(r.height-b.height)/2,6,innerHeight-b.height-6);
      const xx=clamp(r.left+(r.width-b.width)/2,6,innerWidth-b.width-6);
      const list=[{x:r.left-b.width-gap,y:yy,side:'left'},{x:r.right+gap,y:yy,side:'right'},{x:xx,y:r.top-b.height-gap,side:'above'},{x:xx,y:r.bottom+gap,side:'below'}];
      // A balloon may be vertically offset while its tail still points at the character.
      for(const y of [clamp(r.top-12,6,innerHeight-b.height-6),clamp(r.bottom-b.height+12,6,innerHeight-b.height-6)]){
        list.push({x:r.left-b.width-gap,y,side:'left'},{x:r.right+gap,y,side:'right'});
      }
      return list.filter(p=>within({left:p.x,top:p.y,right:p.x+b.width,bottom:p.y+b.height}));
    };
    const fits=(p,obstacles)=>rectSafe({left:p.x,top:p.y,right:p.x+b.width,bottom:p.y+b.height},obstacles);
    let p=possible(r).find(p=>fits(p,textObstacles));
    if(!p&&interactive){
      // User-opened dialogue stays adjacent. If it grows around a real control, move the
      // character and balloon together to the nearest safe pair, not across click targets.
      const size=r.width,robotObstacles=blockers(true),maxX=innerWidth-size-8,maxY=innerHeight-size-8;
      const minY=Math.min(Math.max(8,Math.ceil(document.querySelector('header')?.getBoundingClientRect().bottom||0)+6),Math.max(8,maxY));
      const points=[];
      for(const x of [r.left,8,maxX,innerWidth*.2,innerWidth*.48,innerWidth*.72])for(const y of [r.top,minY,innerHeight*.3,innerHeight*.48,innerHeight*.64,maxY]){
        const xx=Math.round(clamp(x,8,maxX)),yy=Math.round(clamp(y,minY,maxY));points.push({x:xx,y:yy,d:Math.hypot(xx-r.left,yy-r.top)});
      }
      points.sort((a,b)=>a.d-b.d);
      // Prefer unobstructed text AND controls; only relax the text constraint when
      // the available viewport has no empty adjacent space. Never relax controls.
      for(const avoid of [textObstacles,controlObstacles]){
        if(p)break;
        for(const point of points){
          if(!rectSafe(box(point.x,point.y,size),robotObstacles))continue;
          const nextRect={left:point.x,top:point.y,right:point.x+size,bottom:point.y+size,width:size,height:size};
          const next=possible(nextRect).find(q=>fits(q,avoid));
          if(next){shell.classList.add('no-travel');shell.style.transform='translate3d('+point.x+'px,'+point.y+'px,0)';r=nextRect;p=next;break}
        }
      }
    }
    if(!p){el.hidden=true;return false}
    el.hidden=false;el.style.left=p.x+'px';el.style.top=p.y+'px';el.dataset.side=p.side;
    el.style.setProperty('--pointer-y',clamp(r.top+r.height/2-p.y-5,8,b.height-18)+'px');
    el.style.setProperty('--pointer-x',clamp(r.left+r.width/2-p.x-5,8,b.width-18)+'px');return true;
  }
  function showBubble(text){
    if(open||blocked||mode!=='active'||media.matches||document.hidden||shell.hidden)return;
    bubble.textContent=text;bubble.hidden=false;
    if(!placeSpeech(bubble))return;
    clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>{bubble.hidden=true},2800);
  }
  const tips=[{text:tipHello,code:'console.log("Hello world!");'},{text:tipSmall,code:'console.assert(2 + 3 === 5);'},{text:tipNames,code:'const totalPrice = 10 + 5;'}];
  const quizzes=[
    {code:'console.log(2 + 3);',answers:['4','5','23'],correct:1,explanation:'2 + 3 = 5'},
    {code:'console.log([10, 20, 30].length);',answers:['2','30','3'],correct:2,explanation:'[10, 20, 30].length = 3'},
    {code:'console.log(typeof "hello");',answers:['"string"','"number"','"boolean"'],correct:0,explanation:explainType},
    {code:'console.log(3 === "3");',answers:['true','false','3'],correct:1,explanation:explainStrict}
  ];
  function render(){
    content.replaceChildren();
    for(const [name,b] of [['tip',tipTab],['quiz',quizTab],['profiles',profileTab]])b.setAttribute('aria-pressed',String(name===tab));
    if(tab==='tip'){
      content.append(make('p',undefined,tips[tipIndex].text),make('code',undefined,tips[tipIndex].code));
      const n=button('debugbot-next',nextText);n.addEventListener('click',()=>{tipIndex=(tipIndex+1)%tips.length;poseSequence(['read','think']);render();content.querySelector('button')?.focus()});content.append(n);
    }else if(tab==='quiz'){
      const q=quizzes[quizIndex];content.append(make('p',undefined,prompt),make('code',undefined,q.code));
      const opts=make('div','debugbot-options'),feedback=make('div','debugbot-feedback');feedback.setAttribute('role','status');
      q.answers.forEach((a,i)=>{const b=button('',a);b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{for(const a of opts.children)a.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');const correct=i===q.correct;feedback.className='debugbot-feedback '+(correct?'correct':'wrong');const explanation=make(quizIndex<2?'bdi':'span',undefined,q.explanation);if(quizIndex<2)explanation.dir='ltr';feedback.replaceChildren(document.createTextNode((correct?rightText:wrongText)+' '),explanation);placeSpeech(panel,true);poseSequence(correct?['celebrate','jump','thumbs-up']:['surprised','tablet-think'])});opts.append(b)});
      const n=button('debugbot-next',nextText);n.addEventListener('click',()=>{quizIndex=(quizIndex+1)%quizzes.length;poseSequence(['question','tablet-think']);render();content.querySelector('button')?.focus()});content.append(opts,feedback,n);
    }else{
      content.append(make('p',undefined,discoverText));
      const profiles=[['GitHub','https://github.com/efem360'],['Google Developer','https://g.dev/efem360'],['Greasy Fork','https://greasyfork.org/tr/users/929592-efem360']];
      const [name,href]=profiles[profileIndex];
      const list=make('div','debugbot-links');
      const a=make('a',undefined,name+' ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.addEventListener('click',event=>event.stopPropagation());
      const n=button('debugbot-next',nextText);n.addEventListener('click',()=>{profileIndex=(profileIndex+1)%profiles.length;poseSequence(['phone','show-phone']);render();content.querySelector('button')?.focus()});list.append(a,n);content.append(list);
    }
    pause.textContent=mode==='paused'?'▶':'Ⅱ';pause.setAttribute('aria-label',mode==='paused'?resumeText:pauseText);pause.title=mode==='paused'?resumeText:pauseText;
    pause.setAttribute('aria-pressed',String(mode==='paused'));
    pause.disabled=media.matches;if(open){panel.hidden=false;placeSpeech(panel,true)}
  }
  function schedule(delay=2600){
    clearTimeout(timer);timer=0;
    if(!pressState&&!open&&!blocked&&!document.hidden&&!hovered&&!scrolling&&!shell.classList.contains('catching-up')&&mode==='active'&&!media.matches)timer=setTimeout(tick,delay);
  }
  function tick(){
    if(pressState||open||blocked||document.hidden||hovered||scrolling||shell.classList.contains('catching-up')||mode!=='active'||media.matches){clear();return}
    const routines=[
      {move:true},{pose:'inspect',text:tipSmall},{pose:'typing',text:tipHello},
      {pose:'repair',text:tipSmall},{move:true},{pose:'tablet',text:tipNames},
      {pose:'phone',text:discoverText},{pose:'whisper',text:discoverText},
      {pose:'show-phone',text:discoverText},{move:true},{pose:'read',text:tipNames},
      {pose:'wave',text:tipHello},{pose:'rest',text:tipSmall},{pose:'think',text:tipNames}];
    const step=routines[phase++%routines.length];
    if(step.move){
      bubble.hidden=true;const p=choosePosition(true);pose(p?.travel?p.direction:'tablet');
      schedule(2600);
    }else{
      pose(step.pose);showBubble(step.text);schedule(3300);
    }
  }
  function closePanel(focus=true){
    if(!open)return;clearTimeout(sequenceTimer);sequenceTimer=0;open=false;panel.hidden=true;toggle.setAttribute('aria-expanded','false');pose('idle');
    if(!blocked&&!document.hidden)choosePosition(false);if(focus&&!shell.hidden)toggle.focus();schedule();
  }
  function showPanel(){
    if(blocked)return;
    if(mode==='minimized'){mode='active';save();choosePosition(false)}
    if(open){closePanel();return}
    freeze();clear();open=true;panel.hidden=false;toggle.setAttribute('aria-expanded','true');poseSequence(['wave','read']);render();close.focus();
  }
  function refresh(){
    blocked=!!anyBlocked();
    if(blocked||document.hidden){finishHold(null,true);clear();clearTimeout(scrollTimer);clearTimeout(catchupTimer);scrolling=false;shell.classList.remove('scroll-follow','catching-up');closePanel(false);shell.hidden=true;dock.hidden=true;return}
    if(!open){preloadPoses();choosePosition(false);pose('idle');schedule()}
  }
  function updatePlacement(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!blocked&&!document.hidden&&!pressState){if(open){if(!shell.hidden)placeSpeech(panel,true)}else if(!scrolling&&!shell.classList.contains('catching-up')){bubble.hidden=true;choosePosition(false)}}})}
  function followScroll(){
    const now=window.scrollY,delta=now-lastScrollY;lastScrollY=now;
    if(!delta||blocked||document.hidden||pressState||open||mode!=='active'||media.matches){updatePlacement();return}
    // Follow the document, not the mouse. Keep the last real X coordinate and let the
    // character enter from the scroll direction if the document carries it out of view.
    const r=shell.hidden?lastKnown:(()=>{const a=shell.getBoundingClientRect();return {x:a.left,y:a.top}})();
    if(!r){updatePlacement();return}
    scrolling=true;hovered=false;clear();clearTimeout(scrollTimer);clearTimeout(catchupTimer);
    shell.classList.remove('catching-up');shell.classList.add('no-travel','scroll-follow');
    const size=parseFloat(getComputedStyle(shell).getPropertyValue('--bot-size'))||76;
    const x=Math.max(8,Math.min(innerWidth-size-8,r.x));
    const y=Math.max(-size-10,Math.min(innerHeight+10,r.y-delta));
    lastKnown={x,y};shell.style.transform='translate3d('+x+'px,'+y+'px,0)';
    // Never restart from a viewport corner during a scroll; keep the actual last position.
    shell.hidden=false;dock.hidden=true;
    scrollTimer=setTimeout(()=>{
      scrolling=false;shell.classList.remove('scroll-follow');
      if(blocked||document.hidden||open)return;
      const result=choosePosition(false,true);
      if(!result?.travel){pose('idle');schedule()}
    },125);
  }
  // A stationary two-second press turns into a drag; ordinary clicks and keyboard
  // activation continue to open the conversation. Pointer capture works for mouse,
  // pen and touch and keeps the grab offset stable rather than snapping to the cursor.
  function placeDragged(state,x,y){
    const r=state.node.getBoundingClientRect();
    const px=Math.round(Math.max(4,Math.min(Math.max(4,innerWidth-r.width-4),x-state.offsetX)));
    const py=Math.round(Math.max(4,Math.min(Math.max(4,innerHeight-r.height-4),y-state.offsetY)));
    state.node.style.transform='translate3d('+px+'px,'+py+'px,0)';
    lastKnown={x:px,y:py};
  }
  function beginHold(e,button,node){
    if(blocked||pressState||e.isPrimary===false||e.button!==0)return;
    suppressClick=false;
    const r=node.getBoundingClientRect();
    if(node===shell)freeze();
    clear();clearTimeout(scrollTimer);clearTimeout(catchupTimer);
    scrolling=false;shell.classList.remove('scroll-follow','catching-up');
    shell.style.removeProperty('--catchup-duration');
    const state={id:e.pointerId,button,node,startX:e.clientX,startY:e.clientY,
      offsetX:e.clientX-r.left,offsetY:e.clientY-r.top,ready:false,cancelled:false};
    pressState=state;node.classList.add('holding');
    try{button.setPointerCapture(e.pointerId)}catch{}
    holdTimer=setTimeout(()=>{
      if(pressState!==state||state.cancelled||blocked||document.hidden)return;
      state.ready=true;node.classList.remove('holding');node.classList.add('dragging');
      if(open){open=false;panel.hidden=true;toggle.setAttribute('aria-expanded','false')}
      pose('idle');bubble.hidden=true;
    },2000);
  }
  function moveHold(e){
    const state=pressState;if(!state||e.pointerId!==state.id)return;
    if(!state.ready){
      if(Math.hypot(e.clientX-state.startX,e.clientY-state.startY)>12){
        state.cancelled=true;clearTimeout(holdTimer);state.node.classList.remove('holding');
      }
      return;
    }
    if(e.cancelable)e.preventDefault();
    placeDragged(state,e.clientX,e.clientY);
  }
  function finishHold(e,cancelled=false){
    const state=pressState;if(!state||(e&&e.pointerId!==state.id))return;
    clearTimeout(holdTimer);holdTimer=0;pressState=null;
    state.node.classList.remove('holding','dragging');
    suppressClick=state.ready||state.cancelled||cancelled;
    if(state.ready&&!cancelled&&e)placeDragged(state,e.clientX,e.clientY);
    try{if(state.button.hasPointerCapture(state.id))state.button.releasePointerCapture(state.id)}catch{}
    if(state.ready){
      hovered=false;pose('idle');
      // Leave the character where the user put it. In active mode, roaming resumes
      // after a short rest; paused/minimized mode remains unchanged.
      if(!blocked&&!document.hidden)schedule(5000);
    }else if(!blocked&&!document.hidden)schedule();
  }
  function handleRobotClick(e){
    // The synthetic pointer click after a hold must never open or close the panel.
    // Keyboard-generated clicks (detail 0, no pointer type) remain accessible.
    if(suppressClick&&(e.detail!==0||e.pointerType)){suppressClick=false;e.preventDefault();e.stopPropagation();return}
    suppressClick=false;showPanel();
  }
  for(const [button,node] of [[toggle,shell],[dock,dock]]){
    button.addEventListener('pointerdown',e=>beginHold(e,button,node));
    button.addEventListener('lostpointercapture',e=>finishHold(e,true));
    button.addEventListener('contextmenu',e=>{if(pressState||suppressClick||e.pointerType==='touch')e.preventDefault()});
    button.addEventListener('dragstart',e=>e.preventDefault());
    button.addEventListener('click',handleRobotClick);
  }
  window.addEventListener('pointermove',moveHold,{passive:false});
  window.addEventListener('pointerup',e=>finishHold(e));
  window.addEventListener('pointercancel',e=>finishHold(e,true));
  window.addEventListener('blur',()=>finishHold(null,true));
  toggle.addEventListener('pointerenter',()=>{if(open||pressState)return;hovered=true;freeze();clear()});toggle.addEventListener('pointerleave',()=>{hovered=false;schedule()});toggle.addEventListener('focus',()=>{if(open||pressState||!toggle.matches(':focus-visible'))return;hovered=true;freeze();clear()});toggle.addEventListener('blur',()=>{hovered=false;schedule()});close.addEventListener('click',()=>closePanel());
  pause.addEventListener('click',()=>{if(media.matches)return;mode=mode==='paused'?'active':'paused';save();clear();pose('idle');render();pause.focus()});
  minimize.addEventListener('click',()=>{mode='minimized';save();clear();closePanel(false);choosePosition(false);if(!dock.hidden)dock.focus()});
  for(const [name,b] of [['tip',tipTab],['quiz',quizTab],['profiles',profileTab]])b.addEventListener('click',()=>{tab=name;poseSequence(name==='quiz'?['question','tablet-think']:name==='profiles'?['phone','whisper','show-phone']:['read','think']);render()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();closePanel()}});
  document.addEventListener('visibilitychange',refresh);
  document.addEventListener('toggle',e=>{if(e.target.matches?.('.language-switch,.country-switch'))refresh()},true);
  const consent=document.querySelector('#analytics-consent');if(consent)new MutationObserver(refresh).observe(consent,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',updatePlacement,{passive:true});window.addEventListener('scroll',followScroll,{passive:true});
  media.addEventListener('change',()=>{clear();if(open)render();else refresh()});
  refresh();
})();


