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
  // Independent, versioned public project facts; a missing locale never falls back to another language.
  let factWords=null;
  void(async()=>{try{const r=await fetch('/assets/debug-bot-facts.json?v=6ee04ff7bab8e1ac',{credentials:'omit'});if(r.ok){const all=await r.json(),a=all[document.documentElement.lang];if(Array.isArray(a)&&a.length===27&&a.every(v=>typeof v==='string'&&v.trim())&&new Set(a.slice(1)).size===26)factWords=a}}catch{}})();
  const factProjects=[['gmh','Google Master Hub','https://github.com/efem360/Google-Master-Hub'],['ytmh','YouTube Master Hub','https://github.com/efem360/YouTube-Master-Hub'],['scripts','Tampermonkey Scripts','https://github.com/efem360/Tampermonkey-Scripts'],['speech','Turkish Speech Synthesizer','https://github.com/efem360/Turkish-Speech-Synthesizer'],['instagram','Instagram Panel',null]];
  function projectForFact(i){return factProjects[i<6?0:i<14?1:i<19?2:i<25?3:4]}
  function makeFactDeck(count,last=-1,random=Math.random){
    const deck=Array.from({length:count},(_,i)=>i);for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
    if(deck.length>1&&deck[0]===last)[deck[0],deck[1]]=[deck[1],deck[0]];return deck;
  }
  let factDeck=[],lastFact=-1;
  function nextFact(){if(!factWords)return null;if(!factDeck.length)factDeck=makeFactDeck(26,lastFact);const index=factDeck[0];const [project,label,url]=projectForFact(index);return {index,project,label,url,lead:factWords[0],text:factWords[index+1]}}

  const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
  const button=(cls,text,label)=>{const b=make('button',cls,text);b.type='button';if(label)b.setAttribute('aria-label',label);return b};
  const shell=make('div','debugbot-shell no-travel');shell.hidden=true;shell.dataset.pose='idle';
  const toggle=button('debugbot-toggle',undefined,openText);toggle.setAttribute('aria-controls','debugbot-panel');toggle.setAttribute('aria-expanded','false');toggle.append(make('span','debugbot-sprite'));shell.append(toggle);
  const dock=button('debugbot-dock',undefined,openText);dock.hidden=true;dock.append(make('span','debugbot-sprite'));
  const bubble=make('div','debugbot-bubble');bubble.hidden=true;bubble.setAttribute('role','group');bubble.setAttribute('aria-live','off');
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
  let pressState=null,holdTimer=0,suppressClick=false,speechUntil=0,walkTimer=0,borrow=null,returningItem=null,borrowTimer=0,returnTimer=0,fleeTimer=0,lastBorrow=Date.now(),lastTip=0,speechPaused=false,speechPointer=false,speechFocus=false,speechRemaining=0;
  function save(){try{localStorage.setItem(key,mode)}catch{}}
  function stopWalk(){clearTimeout(walkTimer);walkTimer=0;shell.classList.remove('walking','running','flying');shell.style.removeProperty('--walk-duration');shell.style.removeProperty('--flight-duration')}
  function clear(keepCarry=false){if(keepCarry){clearTimeout(borrowTimer);borrowTimer=0}else cancelBorrow();clearTimeout(fleeTimer);fleeTimer=0;clearTimeout(timer);clearTimeout(bubbleTimer);clearTimeout(sequenceTimer);stopWalk();timer=0;bubbleTimer=0;sequenceTimer=0;dismissSpeech()}
  // Keep each autonomous journey on one ground line and match the foot cycle to distance.
  const walkDuration=(fromX,toX,speed=105,fromY=0,toY=0)=>Math.max(360,Math.round(Math.hypot(toX-fromX,toY-fromY)*1000/speed));
  function beginWalk(from,to,speed=105,arrival='idle'){
    stopWalk();const duration=walkDuration(from.x,to.x,speed,from.y,to.y);
    shell.classList.add('no-travel');shell.style.transform='translate3d('+from.x+'px,'+from.y+'px,0)';shell.getBoundingClientRect();
    shell.style.setProperty('--walk-duration',duration+'ms');shell.classList.add('walking');if(speed>105)shell.classList.add('running');shell.classList.remove('no-travel');
    const dx=to.x-from.x,dy=to.y-from.y;const horizontal=Math.abs(dx)>=8?(dx>=0?'right':'left'):(shell.dataset.facing||'right');
    shell.dataset.facing=horizontal;shell.dataset.travelDirection=[Math.abs(dy)>=8?(dy>0?'down':'up'):'',Math.abs(dx)>=8?horizontal:''].filter(Boolean).join('-')||horizontal;pose(horizontal==='right'?'walk-right':'walk-left');
    walkTimer=setTimeout(()=>{stopWalk();if(!open&&!scrolling&&!pressState)pose(arrival)},duration+40);
    return duration;
  }
  function beginFlight(from,to){
    stopWalk();const duration=Math.max(480,Math.min(950,Math.round(Math.hypot(to.x-from.x,to.y-from.y)*1.25)));
    shell.classList.add('no-travel');shell.style.transform='translate3d('+from.x+'px,'+from.y+'px,0)';shell.getBoundingClientRect();
    shell.style.setProperty('--flight-duration',duration+'ms');shell.classList.add('flying');shell.classList.remove('no-travel');pose('jump');
    walkTimer=setTimeout(()=>{stopWalk();if(!open&&!scrolling&&!pressState)pose('idle')},duration+40);
    return duration;
  }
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
      if(shell.contains(e)||panel.contains(e)||dock===e||bubble.contains(e)||e.hidden||!e.getClientRects().length)continue;const closed=e.closest('details:not([open])');if(closed&&!e.closest('summary'))continue;if(getComputedStyle(e).visibility!=='visible')continue;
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
  function pathSafe(x0,y0,x1,y1,size,obstacles,allowExit=false){
    const steps=Math.max(2,Math.ceil(Math.hypot(x1-x0,y1-y0)/28));
    let clear=rectSafe(box(x0,y0,size),obstacles)||!allowExit;
    for(let i=1;i<=steps;i++){
      const f=i/steps,safe=rectSafe(box(x0+(x1-x0)*f,y0+(y1-y0)*f,size),obstacles);
      if(safe)clear=true;else if(clear)return false;
    }
    return clear;
  }
  function freeze(){
    if(shell.hidden)return;
    const r=shell.getBoundingClientRect();stopWalk();shell.classList.add('no-travel');shell.style.transform='translate3d('+r.left+'px,'+r.top+'px,0)';
  }
  const recentWaypoints=[];
  function choosePosition(moving=false,catchup=false,fast=false){
    const minimized=mode==='minimized';
    const size=minimized?42:parseFloat(getComputedStyle(shell).getPropertyValue('--bot-size'))||82;
    const maxX=innerWidth-size-8,maxY=innerHeight-size-8;
    const headerBottom=document.querySelector('header')?.getBoundingClientRect().bottom||0;const minY=Math.min(Math.max(8,Math.ceil(headerBottom)+6),Math.max(8,maxY));
    const candidates=[];
    const add=(x,y,semantic=false)=>{x=Math.round(Math.max(8,Math.min(maxX,x)));y=Math.round(Math.max(minY,Math.min(maxY,y)));const existing=candidates.find(p=>p.x===x&&p.y===y);if(existing){if(semantic)existing.semantic=true}else candidates.push({x,y,semantic})};
    // Alternate perimeter and central empty regions, including real gaps between visible sections.
    const xy=[[maxX,innerHeight*.28],[maxX,innerHeight*.55],[maxX,maxY],[innerWidth*.72,maxY],[innerWidth*.48,maxY],[innerWidth*.22,maxY],[8,maxY],[8,innerHeight*.6],[8,innerHeight*.33],[8,minY],[innerWidth*.23,minY],[innerWidth*.48,minY],[innerWidth*.72,minY],[maxX,minY],[innerWidth*.62,innerHeight*.48],[innerWidth*.35,innerHeight*.38],[innerWidth*.48,innerHeight*.7]];
    xy.forEach(([x,y])=>add(x,y));
    // A viewport-wide lattice supplies intermediate waypoints on dense/mobile pages.
    const stride=Math.max(44,Math.round(size*.8));
    for(let y=minY;y<=maxY;y+=stride)for(let x=8;x<=maxX;x+=stride)add(x,y);
    for(const section of document.querySelectorAll('main>section')){
      const r=section.getBoundingClientRect();
      if(r.top>minY&&r.top<innerHeight){add(r.left,r.top-size-6);add(r.right-size,r.top-size-6)}
      if(r.bottom>minY&&r.bottom<innerHeight){add(r.left,r.bottom+6);add(r.right-size,r.bottom+6)}
    }
    // Meaningful waypoints just beside visible headings, inert labels and controls.
    // Read geometry only: never copy arbitrary text, click, or cover a target.
    if(moving&&!minimized)for(const element of document.querySelectorAll('main h2,main h3,.hero-art .floating,.skill-number[aria-hidden="true"],main a[href],main button')){
      if(element.hidden||!element.getClientRects().length||getComputedStyle(element).visibility!=='visible')continue;
      const r=element.getBoundingClientRect();if(r.width<10||r.height<10||r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth)continue;
      const cy=r.top+(r.height-size)/2,cx=r.left+(r.width-size)/2;
      add(r.left-size-10,cy,true);add(r.right+10,cy,true);add(cx,r.bottom+10,true);add(cx,r.top-size-10,true);
    }
    const obstacles=blockers(!minimized);
    const current=shell.getBoundingClientRect();
    const visible=!shell.hidden&&within(current);
    const origin=!shell.hidden?{x:current.left,y:current.top}:lastKnown;
    if(origin)lastKnown={x:origin.x,y:origin.y};
    let chosen=null,travel=false,flight=false;
    if(moving&&visible&&!minimized){
      const controls=blockers(false),from={x:current.left,y:current.top};
      const span=Math.hypot(maxX-8,maxY-minY),preferred=Math.max(75,Math.min(310,span*.25)),minDist=Math.max(26,Math.min(72,span*.12));
      const maxDistance=Math.max(100,Math.min(450,span*.58));
      // Add short, safe intermediate steps as well as semantic destinations. No airborne motion.
      for(const d of [size*.9,size*1.8])for(const dx of [-d,0,d])for(const dy of [-d,0,d])if(dx||dy)add(from.x+dx,from.y+dy);
      const turn=goalIndex++%4,preferVertical=turn!==3;
      const scores=[];
      for(const p of candidates){
        const dx=p.x-from.x,dy=p.y-from.y,d=Math.hypot(dx,dy);if(d<minDist||d>maxDistance)continue;
        const area=box(p.x,p.y,size);if(!rectSafe(area,controls))continue;
        const recent=recentWaypoints.reduce((n,q,i)=>n+(Math.hypot(p.x-q.x,p.y-q.y)<size*1.6?(i+1)*22:0),0);
        const directionPenalty=preferVertical&&Math.abs(dy)<size*.8?size*1.4:0;
        scores.push({p,score:Math.abs(d-preferred)*.55+recent+directionPenalty-(p.semantic?size*.8:0),d});
      }
      scores.sort((a,b)=>a.score-b.score||a.d-b.d||a.p.y-b.p.y||a.p.x-b.p.x);
      const viable=[];for(const candidate of scores){const p=candidate.p;if(!pathSafe(from.x,from.y,p.x,p.y,size,controls,true))continue;const clearPath=rectSafe(box(p.x,p.y,size),obstacles)&&pathSafe(from.x,from.y,p.x,p.y,size,obstacles,true);viable.push({...candidate,score:candidate.score+(clearPath?0:size*.45)});if(viable.length>=12)break}
      viable.sort((a,b)=>a.score-b.score||a.d-b.d);const best=viable[0];
      if(best){chosen={x:best.p.x,y:best.p.y,semantic:best.p.semantic};travel=true;lastTravelFrom=from;recentWaypoints.push(from,chosen);if(recentWaypoints.length>8)recentWaypoints.splice(0,recentWaypoints.length-8)}
      else chosen=from;
    }
    if(!chosen){
      if(visible&&!moving&&(!catchup||rectSafe(box(current.left,current.top,size),blockers(false))))chosen={x:current.left,y:current.top};
      else {
        const settleObstacles=catchup&&!minimized?blockers(false):obstacles;
        if(catchup&&origin&&within(box(origin.x,origin.y,size))){for(let x=8;x<=maxX;x+=Math.max(18,Math.round(size*.4)))add(x,origin.y);add(maxX,origin.y)}
        const safe=candidates.filter(p=>rectSafe(box(p.x,p.y,size),settleObstacles));
        if(origin) safe.sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));
        else safe.sort((a,b)=>b.y-a.y||Math.abs(a.x-innerWidth*.5)-Math.abs(b.x-innerWidth*.5));
        chosen=safe[0];
        if(catchup&&chosen&&origin&&!minimized&&!media.matches&&mode==='active'&&origin.y+size>0&&origin.y<innerHeight){
          const reachable=safe.filter(p=>pathSafe(origin.x,origin.y,p.x,p.y,size,settleObstacles,true));
          if(reachable.length){chosen={x:reachable[0].x,y:reachable[0].y};travel=Math.hypot(chosen.x-origin.x,chosen.y-origin.y)>3}else chosen=rectSafe(box(origin.x,origin.y,size),settleObstacles)?origin:null;
        }else if(catchup&&chosen&&origin&&!minimized&&!media.matches&&mode==='active'&&(origin.y+size<=0||origin.y>=innerHeight)){
          // Only a character genuinely left off-screen by scrolling may fly back.
          flight=true;travel=true;
        }
      }
    }
    if(!chosen){shell.hidden=true;dock.hidden=true;return null}
    const target=minimized?dock:shell;
    let duration=0;
    if(!travel||media.matches||mode!=='active'||!origin){stopWalk();shell.classList.add('no-travel');travel=false}
    shell.dataset.rail=String(chosen.x<=12||chosen.x>=maxX-4);
    if(travel&&origin){
      shell.hidden=false;dock.hidden=true;
      if(catchup)shell.classList.add('catching-up');
      duration=flight?beginFlight(origin,chosen):beginWalk(origin,chosen,fast?260:105,chosen.semantic&&!fast&&!catchup&&!shell.classList.contains('carrying')?'inspect':'idle');
      if(catchup){clearTimeout(catchupTimer);catchupTimer=setTimeout(()=>{shell.classList.remove('catching-up');if(!open&&!scrolling){pose('idle');resumeRoaming()}},duration+60)}
    }
    target.style.transform='translate3d('+chosen.x+'px,'+chosen.y+'px,0)';
    shell.hidden=minimized;dock.hidden=!minimized;lastKnown={x:chosen.x,y:chosen.y};
    return {...chosen,travel,flight,duration,direction:chosen.x>=(origin?.x??current.left)?'walk-right':'walk-left'};
  }
  // Mouth coordinates observed in the original 192×192 sprite cells, not the body centre.
  const facePoints={idle:[94,89],inspect:[89,93],typing:[89,101],repair:[98,93],tablet:[107,97],phone:[60,89],whisper:[94,96],'show-phone':[121,71],read:[86,96],wave:[93,85],rest:[84,78],think:[96,84]};
  function faceAnchor(rect,poseName){const p=facePoints[poseName]||facePoints.idle;return {x:rect.left+rect.width*p[0]/192,y:rect.top+rect.height*p[1]/192}}
  function placeSpeech(el,interactive=false){
    if(shell.hidden)return false;
    let r=shell.getBoundingClientRect();
    const b=el.getBoundingClientRect(),gap=interactive?11:6;
    const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
    const textObstacles=blockers(true),controlObstacles=interactive?blockers(false):textObstacles;
    const possible=(r)=>{
      const face=faceAnchor(r,shell.dataset.pose),yy=clamp(interactive?r.top+(r.height-b.height)/2:face.y-b.height*.64,6,innerHeight-b.height-6);
      const xx=clamp(interactive?r.left+(r.width-b.width)/2:face.x-b.width/2,6,innerWidth-b.width-6);
      const list=[{x:r.left-b.width-gap,y:yy,side:'left'},{x:r.right+gap,y:yy,side:'right'},{x:xx,y:r.top-b.height-gap,side:'above'},{x:xx,y:r.bottom+gap,side:'below'}];
      // A balloon may be vertically offset while its tail still points at the character.
      for(const y of [clamp(r.top-12,6,innerHeight-b.height-6),clamp(r.bottom-b.height+12,6,innerHeight-b.height-6)]){
        list.push({x:r.left-b.width-gap,y,side:'left'},{x:r.right+gap,y,side:'right'});
      }
      return list.filter(p=>{
        if(!within({left:p.x,top:p.y,right:p.x+b.width,bottom:p.y+b.height}))return false;
        if(interactive)return true;
        // A below-body arrow visually points at feet. Skip it instead of faking speech.
        if(p.side==='below')return false;
        // Align the tail with the sprite face and keep a real adjacent overlap.
        const vertical=p.side==='left'||p.side==='right';
        const overlap=vertical?Math.min(p.y+b.height,r.bottom)-Math.max(p.y,r.top):Math.min(p.x+b.width,r.right)-Math.max(p.x,r.left);
        const coordinate=vertical?face.y-p.y:face.x-p.x,extent=vertical?b.height:b.width;
        return overlap>=Math.min(12,extent)&&coordinate>=8&&coordinate<=extent-8;
      });
    };
    const fits=(p,obstacles)=>rectSafe({left:p.x,top:p.y,right:p.x+b.width,bottom:p.y+b.height},obstacles);
    let p=possible(r).find(p=>fits(p,textObstacles));
    if(!p&&!interactive)p=possible(r).find(p=>fits(p,blockers(false)));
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
    const anchor=interactive?{x:r.left+r.width/2,y:r.top+r.height/2}:faceAnchor(r,shell.dataset.pose),half=interactive?5:4;
    el.style.setProperty('--pointer-y',clamp(anchor.y-p.y-half,interactive?8:4,b.height-(interactive?18:12))+'px');
    el.style.setProperty('--pointer-x',clamp(anchor.x-p.x-half,interactive?8:4,b.width-(interactive?18:12))+'px');return true;
  }
  function readingDuration(text){
    const chars=Array.from(text.trim()).length;
    const words=text.trim().split(/\s+/u).filter(Boolean).length;
    return Math.max(10000,Math.min(22000,3300+Math.max(chars*115,words*620)));
  }
  function dismissSpeech(){
    const wasFocused=bubble.contains(document.activeElement);clearTimeout(bubbleTimer);bubbleTimer=0;speechUntil=0;speechPaused=false;speechPointer=false;speechFocus=false;speechRemaining=0;bubble.hidden=true;
    if(wasFocused&&!document.hidden&&!blocked&&!shell.hidden)toggle.focus({preventScroll:true});
  }
  function armSpeech(ms){clearTimeout(bubbleTimer);speechUntil=Date.now()+ms;bubbleTimer=setTimeout(()=>{dismissSpeech();schedule(350)},ms)}
  function pauseSpeech(){
    if(bubble.hidden||speechPaused)return;speechPaused=true;speechRemaining=Math.max(1000,speechUntil-Date.now());speechUntil=Infinity;clearTimeout(bubbleTimer);bubbleTimer=0;clearTimeout(timer);timer=0;
  }
  function resumeSpeech(){if(!speechPaused||speechPointer||speechFocus||bubble.hidden)return;speechPaused=false;armSpeech(speechRemaining);speechRemaining=0;schedule()}
  bubble.addEventListener('focusin',()=>{speechFocus=true;pauseSpeech()});
  bubble.addEventListener('focusout',e=>{if(!bubble.contains(e.relatedTarget)){speechFocus=false;resumeSpeech()}});
  function projectFactLabel(fact){
    if(!fact.url)return make('span','debugbot-fact-project',fact.label);
    const a=make('a','debugbot-fact-project',fact.label);a.href=fact.url;a.target='_blank';a.rel='noopener noreferrer';
    a.addEventListener('pointerenter',()=>{speechPointer=true;pauseSpeech()});a.addEventListener('pointerleave',()=>{speechPointer=false;resumeSpeech()});a.addEventListener('click',e=>e.stopPropagation());return a;
  }
  function showBubble(fact){
    if(!fact||open||blocked||mode!=='active'||media.matches||document.hidden||shell.hidden)return 0;
    freeze();
    bubble.replaceChildren(make('span','debugbot-fact-lead',fact.lead),projectFactLabel(fact),make('span','debugbot-fact-text',fact.text));bubble.dataset.project=fact.project;bubble.dataset.fact=String(fact.index);bubble.hidden=false;
    if(!placeSpeech(bubble))return 0;
    factDeck.shift();lastFact=fact.index;
    const duration=readingDuration([fact.lead,fact.label,fact.text].join(' '));
    armSpeech(duration);
    return duration;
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
  // Borrow only a decorative, explicitly allowlisted local token. Never clone or
  // move the source node, copy form values, navigate, or intercept its events.
  const borrowLabels=new Set(['AUTOMATION','AI','NODE.JS','REACT','JAVASCRIPT','OPEN SOURCE','SPEECH APPS']);
  function decorativeLabel(node){
    if(!node.closest('[aria-hidden="true"]')||node.closest('a,button,summary,input,select,textarea,[tabindex],[contenteditable]'))return '';
    const text=node.textContent.trim();
    if(node.matches('.skill-number[aria-hidden="true"]'))return /^0[1-8]$/.test(text)?text:'';
    return node.matches('.hero-art .floating > span:last-child')&&borrowLabels.has(text)?text:'';
  }
  function revealBorrowed(item){item?.node?.classList.remove('debugbot-source-hidden');item?.clone?.remove()}
  function cancelBorrow(){
    clearTimeout(borrowTimer);borrowTimer=0;clearTimeout(returnTimer);returnTimer=0;
    if(borrow||returningItem)lastBorrow=Date.now();revealBorrowed(borrow);borrow=null;revealBorrowed(returningItem);returningItem=null;
    shell.classList.remove('carrying');
  }
  function fleeBurst(legs=2){
    clearTimeout(fleeTimer);fleeTimer=0;
    if(!legs||open||blocked||document.hidden||media.matches||scrolling||pressState){schedule(1300);return}
    const p=choosePosition(true,false,true);
    if(!p?.travel){pose('surprised');schedule(1200);return}
    fleeTimer=setTimeout(()=>fleeBurst(legs-1),p.duration+180);
  }
  function returnBorrow(flee=false){
    if(!borrow)return false;
    const item=borrow;const clone=item.clone;const from=clone?.getBoundingClientRect();const to=item.node.isConnected?item.node.getBoundingClientRect():null;
    clearTimeout(borrowTimer);borrowTimer=0;borrow=null;shell.classList.remove('carrying');lastBorrow=Date.now();
    revealBorrowed(returningItem);returningItem=null;clearTimeout(returnTimer);
    if(clone&&from&&to&&!media.matches&&!document.hidden&&!blocked&&to.bottom>0&&to.top<innerHeight){
      returningItem=item;document.body.append(clone);clone.classList.add('returning');clone.style.left=from.left+'px';clone.style.top=from.top+'px';clone.getBoundingClientRect();
      clone.style.transform='translate3d('+(to.left-from.left)+'px,'+(to.top-from.top)+'px,0)';
      returnTimer=setTimeout(()=>{revealBorrowed(item);if(returningItem===item)returningItem=null;returnTimer=0},500);
    }else revealBorrowed(item);
    if(flee&&!open&&!blocked&&!document.hidden&&!media.matches){freeze();fleeBurst(2)}else schedule(900);
    return true;
  }
  function patrolBorrow(){
    clearTimeout(borrowTimer);borrowTimer=0;
    if(!borrow?.clone)return;
    if(!borrow.node.isConnected||blocked||document.hidden||media.matches||mode!=='active'||shell.hidden){cancelBorrow();schedule();return}
    if(scrolling||pressState||hovered||shell.classList.contains('catching-up'))return;
    const p=choosePosition(true,false,borrow.fast===true);borrow.fast=false;
    if(!p?.travel)pose('tablet');
    // Carry remains until direct interaction or a safety cleanup, not a time limit.
    borrowTimer=setTimeout(patrolBorrow,p?.travel?p.duration+550:1800);
  }
  function resumeRoaming(delay=750){if(borrow?.clone)patrolBorrow();else schedule(delay)}
  function tryBorrow(){
    if(borrow||Date.now()-lastBorrow<45000||open||blocked||scrolling||pressState||media.matches||document.hidden||shell.hidden)return false;
    const r=shell.getBoundingClientRect(),size=r.width,controls=blockers(false);let best=null;
    for(const node of document.querySelectorAll('.hero-art .floating > span:last-child,.skill-number[aria-hidden="true"]')){
      const label=decorativeLabel(node);if(!label||!node.getClientRects().length||getComputedStyle(node).visibility!=='visible')continue;
      const source=node.matches('.hero-art .floating > span:last-child')?node.closest('.floating'):node;if(!source||source.querySelector('a,button,summary,input,select,textarea,[tabindex],[contenteditable]'))continue;const n=source.getBoundingClientRect();if(!within(n))continue;
      const cy=n.top+(n.height-size)/2,cx=n.left+(n.width-size)/2;
      for(const p of [{x:n.left-size-10,y:cy},{x:n.right+10,y:cy},{x:cx,y:n.top-size-10},{x:cx,y:n.bottom+10}]){
        const distance=Math.hypot(p.x-r.left,p.y-r.top);if(distance<10||distance>Math.min(360,Math.hypot(innerWidth,innerHeight)*.4)||!rectSafe(box(p.x,p.y,size),controls)||!pathSafe(r.left,r.top,p.x,p.y,size,controls,true))continue;
        if(!best||distance<best.distance)best={node:source,label,p,distance};
      }
    }
    if(!best)return false;
    lastBorrow=Date.now();borrow={node:best.node,label:best.label,clone:null,fast:true};
    const duration=beginWalk({x:r.left,y:r.top},best.p);shell.style.transform='translate3d('+best.p.x+'px,'+best.p.y+'px,0)';
    borrowTimer=setTimeout(()=>{
      if(!borrow||!borrow.node.isConnected||blocked||document.hidden||scrolling||media.matches){cancelBorrow();schedule();return}
      pose('inspect');borrowTimer=setTimeout(()=>{
        if(!borrow||!borrow.node.isConnected||blocked||document.hidden||scrolling||media.matches){cancelBorrow();schedule();return}
        const clone=make('span','debugbot-borrowed',borrow.label);clone.setAttribute('aria-hidden','true');clone.addEventListener('click',e=>{e.stopPropagation();returnBorrow(true)});
        // The little prop appears at its source and lifts into the robot's grasp.
        const n=borrow.node.getBoundingClientRect(),parent=shell.getBoundingClientRect();clone.style.setProperty('--lift-x',(n.left-parent.left)+'px');clone.style.setProperty('--lift-y',(n.top-parent.top)+'px');
        shell.append(clone);borrow.clone=clone;borrow.node.classList.add('debugbot-source-hidden');shell.classList.add('carrying');pose('surprised');
        borrowTimer=setTimeout(patrolBorrow,450);
      },850);
    },duration+70);
    return true;
  }
  function schedule(delay=750){
    clearTimeout(timer);timer=0;
    if(!speechPaused&&!borrow&&!pressState&&!open&&!blocked&&!document.hidden&&!hovered&&!scrolling&&!shell.classList.contains('catching-up')&&mode==='active'&&!media.matches){
      const remaining=bubble.hidden?0:Math.max(0,speechUntil-Date.now())+350;
      timer=setTimeout(tick,Math.max(delay,remaining));
    }
  }
  function tick(){
    if(pressState||open||blocked||document.hidden||hovered||scrolling||shell.classList.contains('catching-up')||mode!=='active'||media.matches){clear();return}
    if(speechPaused)return;
    if(!bubble.hidden&&Date.now()<speechUntil){schedule();return}
    if(tryBorrow())return;
    const routines=[
      {move:true},{pose:'inspect',text:tipSmall},{pose:'typing',text:tipHello},
      {pose:'repair',text:tipSmall},{move:true},{pose:'tablet',text:tipNames},
      {pose:'phone',text:discoverText},{pose:'whisper',text:discoverText},
      {pose:'show-phone',text:discoverText},{move:true},{pose:'read',text:tipNames},
      {pose:'wave',text:tipHello},{pose:'rest',text:tipSmall},{pose:'think',text:tipNames}];
    const step=phase++%3===1?routines.filter(item=>!item.move)[Math.floor(Math.random()*(routines.length-3))]:{move:true};
    if(step.move){
      bubble.hidden=true;const p=choosePosition(true);if(!p?.travel)pose('tablet');
      schedule(p?.travel?p.duration+(p.semantic?950:180):1800);
    }else{
      pose(step.pose);const duration=Date.now()-lastTip>=20000?showBubble(nextFact()):0;if(duration)lastTip=Date.now();schedule(duration?duration+350:1800);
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
  function updatePlacement(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!blocked&&!document.hidden&&!pressState){if(open){if(!shell.hidden)placeSpeech(panel,true)}else if(!scrolling&&!shell.classList.contains('catching-up')){if(!bubble.hidden&&Date.now()<speechUntil){if(placeSpeech(bubble))return;dismissSpeech()}bubble.hidden=true;choosePosition(false)}}})}
  function followScroll(){
    const now=window.scrollY,delta=now-lastScrollY;lastScrollY=now;
    if(!delta||blocked||document.hidden||pressState||open||mode!=='active'||media.matches){updatePlacement();return}
    // Follow the document, not the mouse. Keep the last real X coordinate and let the
    // character enter from the scroll direction if the document carries it out of view.
    const r=shell.hidden?lastKnown:(()=>{const a=shell.getBoundingClientRect();return {x:a.left,y:a.top}})();
    if(!r){updatePlacement();return}
    scrolling=true;hovered=false;clear(!!borrow?.clone);clearTimeout(scrollTimer);clearTimeout(catchupTimer);
    shell.classList.remove('catching-up');shell.classList.add('no-travel','scroll-follow');
    const size=parseFloat(getComputedStyle(shell).getPropertyValue('--bot-size'))||76;
    const x=Math.max(8,Math.min(innerWidth-size-8,r.x));
    const y=Math.max(-size-10,Math.min(innerHeight+10,r.y-delta));
    lastKnown={x,y};shell.style.transform='translate3d('+x+'px,'+y+'px,0)';
    // Never restart from a viewport corner during a scroll; keep the actual last position.
    shell.hidden=false;dock.hidden=true;
    scrollTimer=setTimeout(()=>{
      scrolling=false;shell.classList.remove('scroll-follow');
      if(blocked||document.hidden||open)return;phase=0;
      const result=choosePosition(false,true);
      if(!result?.travel){pose('idle');resumeRoaming()}
    },125);
  }
  // A normal mouse drag activates after a few pixels; a stationary two-second
  // hold is also supported (including touch), without turning a click into a drag.
  function placeDragged(state,x,y){
    const r=state.node.getBoundingClientRect();
    const px=Math.round(Math.max(4,Math.min(Math.max(4,innerWidth-r.width-4),x-state.offsetX)));
    const py=Math.round(Math.max(4,Math.min(Math.max(4,innerHeight-r.height-4),y-state.offsetY)));
    state.node.style.transform='translate3d('+px+'px,'+py+'px,0)';
    lastKnown={x:px,y:py};
  }
  function activateDrag(state){
    if(pressState!==state||state.cancelled||blocked||document.hidden)return false;
    clearTimeout(holdTimer);holdTimer=0;
    state.ready=true;state.node.classList.remove('holding');state.node.classList.add('dragging');
    if(open){open=false;panel.hidden=true;toggle.setAttribute('aria-expanded','false')}
    pose('idle');bubble.hidden=true;
    return true;
  }
  function beginHold(e,button,node){
    if(blocked||pressState||e.isPrimary===false||e.button!==0)return;
    suppressClick=false;
    if(borrow?.clone){e.preventDefault();suppressClick=true;returnBorrow(true);return}
    const r=node.getBoundingClientRect();
    if(node===shell)freeze();
    clear();clearTimeout(scrollTimer);clearTimeout(catchupTimer);
    scrolling=false;shell.classList.remove('scroll-follow','catching-up');
    const state={id:e.pointerId,button,node,startX:e.clientX,startY:e.clientY,
      offsetX:e.clientX-r.left,offsetY:e.clientY-r.top,pointerType:e.pointerType,ready:false,cancelled:false};
    pressState=state;node.classList.add('holding');
    try{button.setPointerCapture(e.pointerId)}catch{}
    holdTimer=setTimeout(()=>activateDrag(state),2000);
  }
  function moveHold(e){
    const state=pressState;if(!state||e.pointerId!==state.id)return;
    if(!state.ready){
      const distance=Math.hypot(e.clientX-state.startX,e.clientY-state.startY);
      if(state.pointerType!=='touch'&&distance>=5){if(!activateDrag(state))return}
      else return;
    }
    if(e.cancelable)e.preventDefault();
    placeDragged(state,e.clientX,e.clientY);
  }
  function finishHold(e,cancelled=false){
    const state=pressState;if(!state||(e&&e.pointerId!==state.id))return;
    if(!cancelled&&e&&!state.ready&&state.pointerType!=='touch'&&Math.hypot(e.clientX-state.startX,e.clientY-state.startY)>=5)activateDrag(state);
    clearTimeout(holdTimer);holdTimer=0;pressState=null;
    state.node.classList.remove('holding','dragging');
    suppressClick=state.ready||state.cancelled||cancelled;
    if(state.ready&&!cancelled&&e)placeDragged(state,e.clientX,e.clientY);
    try{if(state.button.hasPointerCapture(state.id))state.button.releasePointerCapture(state.id)}catch{}
    if(state.ready){
      hovered=false;pose('idle');
      // Resume autonomous movement; paused/minimized mode remains unchanged.
      phase=0;if(!blocked&&!document.hidden)schedule(1800);
    }else if(!blocked&&!document.hidden)schedule();
  }
  function handleRobotClick(e){
    // The synthetic pointer click after a hold must never open or close the panel.
    // Keyboard-generated clicks (detail 0, no pointer type) remain accessible.
    if(suppressClick&&(e.detail!==0||e.pointerType)){suppressClick=false;e.preventDefault();e.stopPropagation();return}
    suppressClick=false;if(borrow?.clone){returnBorrow(true);return}showPanel();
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
  // Pointer hover never freezes autonomous roaming. Keyboard focus still pauses it.
  toggle.addEventListener('focus',()=>{if(open||pressState||!toggle.matches(':focus-visible'))return;hovered=true;freeze();clear(!!borrow?.clone)});toggle.addEventListener('blur',()=>{hovered=false;resumeRoaming()});close.addEventListener('click',()=>closePanel());
  pause.addEventListener('click',()=>{if(media.matches)return;mode=mode==='paused'?'active':'paused';save();clear();pose('idle');render();pause.focus()});
  minimize.addEventListener('click',()=>{mode='minimized';save();clear();closePanel(false);choosePosition(false);if(!dock.hidden)dock.focus()});
  for(const [name,b] of [['tip',tipTab],['quiz',quizTab],['profiles',profileTab]])b.addEventListener('click',()=>{tab=name;poseSequence(name==='quiz'?['question','tablet-think']:name==='profiles'?['phone','whisper','show-phone']:['read','think']);render()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&borrow){e.preventDefault();returnBorrow(false)}else if(e.key==='Escape'&&open){e.preventDefault();closePanel()}});
  document.addEventListener('visibilitychange',refresh);window.addEventListener('pagehide',()=>clear());
  document.addEventListener('toggle',e=>{if(e.target.matches?.('.language-switch,.country-switch'))refresh()},true);
  const consent=document.querySelector('#analytics-consent');if(consent)new MutationObserver(refresh).observe(consent,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',updatePlacement,{passive:true});window.addEventListener('scroll',followScroll,{passive:true});
  media.addEventListener('change',()=>{clear();if(open)render();else refresh()});
  refresh();
})();


