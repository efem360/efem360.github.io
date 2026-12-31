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
  const close=button('debugbot-close','×',closeText);const avatar=make('span','debugbot-sprite debugbot-panel-avatar');avatar.setAttribute('aria-hidden','true');heading.append(avatar,title,close);panel.dataset.pose='idle';
  const controls=make('div','debugbot-controls');const pause=button('',pauseText),minimize=button('',minimizeText);controls.append(pause,minimize);
  const tabs=make('div','debugbot-tabs');const tipTab=button('',tipText),quizTab=button('',quizText),profileTab=button('',profilesText);tabs.append(tipTab,quizTab,profileTab);
  const content=make('div','debugbot-content');panel.append(heading,controls,tabs,content);
  document.body.append(shell,dock,bubble,panel);
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const key='efem360.debugbot.mode';
  let mode='active';try{const m=localStorage.getItem(key);if(['active','paused','minimized'].includes(m))mode=m}catch{}
  let timer=0,bubbleTimer=0,sequenceTimer=0,raf=0,posIndex=0,tipIndex=0,quizIndex=0,phase=0,open=false,tab='tip',blocked=false,preloaded=false;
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
  function rectSafe(rect){
    if(rect.left<4||rect.right>innerWidth-4||rect.top<4||rect.bottom>innerHeight-4)return false;
    for(const e of document.querySelectorAll('a[href],button,summary,input,select,textarea,[tabindex="0"]')){
      if(shell.contains(e)||panel.contains(e)||dock===e||e.hidden||!e.getClientRects().length)continue;
      const r=e.getBoundingClientRect();
      if(r.width&&r.height&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0&&r.left-5<rect.right&&r.right+5>rect.left&&r.top-5<rect.bottom&&r.bottom+5>rect.top)return false;
    }
    return true;
  }
  function choosePosition(moving=false){
    const minimized=mode==='minimized';
    const size=minimized?46:parseFloat(getComputedStyle(shell).getPropertyValue('--bot-size'))||72;
    const wrap=document.querySelector('.hero.wrap')||document.querySelector('main .wrap')||document.querySelector('.wrap');
    const wr=wrap?.getBoundingClientRect();
    const rightRail=wr?innerWidth-wr.right:0;
    const leftRail=wr?wr.left:0;
    const side=rightRail>=size+19?'right':leftRail>=size+19?'left':'dock';
    const maxY=Math.max(88,innerHeight-size-24);
    const yList=[Math.round(innerHeight*.30),Math.round(innerHeight*.58),Math.round(innerHeight*.73),Math.round(innerHeight*.43)].map(y=>Math.max(88,Math.min(maxY,y)));
    const candidates=[];
    if(side!=='dock'&&innerHeight>360){
      const x=side==='right'?innerWidth-size-9:9;
      for(let i=0;i<yList.length;i++)candidates.push({x,y:yList[(moving?posIndex+i:i)%yList.length],rail:true});
    }
    for(const y of [innerHeight-size-14,innerHeight-size-82,innerHeight-size-150,Math.max(84,innerHeight-size-218)]){
      for(const x of [innerWidth-size-10,10])candidates.push({x,y,rail:false});
    }
    const safe=candidates.find(p=>rectSafe({left:p.x,top:p.y,right:p.x+size,bottom:p.y+size}));
    if(!safe){shell.hidden=true;dock.hidden=true;return null}
    const target=minimized?dock:shell;
    const prev=shell.dataset.rail==='true';
    if(!moving||!safe.rail||!prev||media.matches||mode!=='active')shell.classList.add('no-travel');else shell.classList.remove('no-travel');
    shell.dataset.rail=String(safe.rail);
    target.style.transform='translate3d('+safe.x+'px,'+safe.y+'px,0)';
    shell.hidden=minimized;dock.hidden=!minimized;
    return safe;
  }
  function showBubble(text){
    if(open||blocked||mode!=='active'||media.matches||document.hidden||shell.hidden)return;
    bubble.textContent=text;bubble.hidden=false;
    const r=shell.getBoundingClientRect(),b=bubble.getBoundingClientRect();
    const x=Math.max(5,Math.min(innerWidth-b.width-5,r.right-b.width));
    const y=r.top-b.height-8;
    if(!rectSafe({left:x,top:y,right:x+b.width,bottom:y+b.height})){bubble.hidden=true;return}
    bubble.style.left=x+'px';bubble.style.top=y+'px';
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
      content.append(make('h3',undefined,tipText),make('p',undefined,tips[tipIndex].text),make('code',undefined,tips[tipIndex].code));
      const n=button('debugbot-next',nextText);n.addEventListener('click',()=>{tipIndex=(tipIndex+1)%tips.length;poseSequence(['read','think']);render();content.querySelector('button')?.focus()});content.append(n);
    }else if(tab==='quiz'){
      const q=quizzes[quizIndex];const qHeading=make('h3',undefined,quizText+' · ');const count=make('bdi',undefined,(quizIndex+1)+' / '+quizzes.length);count.dir='ltr';qHeading.append(count);content.append(qHeading,make('p',undefined,prompt),make('code',undefined,q.code));
      const opts=make('div','debugbot-options'),feedback=make('div','debugbot-feedback');feedback.setAttribute('role','status');
      q.answers.forEach((a,i)=>{const b=button('',a);b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{for(const a of opts.children)a.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');const correct=i===q.correct;feedback.className='debugbot-feedback '+(correct?'correct':'wrong');const explanation=make(quizIndex<2?'bdi':'span',undefined,q.explanation);if(quizIndex<2)explanation.dir='ltr';feedback.replaceChildren(document.createTextNode((correct?rightText:wrongText)+' '),explanation);poseSequence(correct?['celebrate','jump','thumbs-up']:['surprised','tablet-think'])});opts.append(b)});
      const n=button('debugbot-next',nextText);n.addEventListener('click',()=>{quizIndex=(quizIndex+1)%quizzes.length;poseSequence(['question','tablet-think']);render();content.querySelector('button')?.focus()});content.append(opts,feedback,n);
    }else{
      content.append(make('h3',undefined,profilesText),make('p',undefined,discoverText));
      const list=make('div','debugbot-links');
      // Exact verified public destinations already linked in the portfolio.
      for(const [name,href] of [['GitHub','https://github.com/efem360'],['Google Developer','https://g.dev/efem360'],['Greasy Fork','https://greasyfork.org/tr/users/929592-efem360']]){
        const a=make('a',undefined,name+' ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.addEventListener('click',event=>event.stopPropagation());list.append(a)
      }content.append(list);
    }
    pause.textContent=mode==='paused'?resumeText:pauseText;
    pause.setAttribute('aria-pressed',String(mode==='paused'));
    pause.disabled=media.matches;
  }
  function schedule(delay=2600){
    clearTimeout(timer);timer=0;
    if(!open&&!blocked&&!document.hidden&&mode==='active'&&!media.matches)timer=setTimeout(tick,delay);
  }
  function tick(){
    if(open||blocked||document.hidden||mode!=='active'||media.matches){clear();return}
    const routines=[
      {move:true},{pose:'inspect',text:tipSmall},{pose:'typing',text:tipHello},
      {pose:'repair',text:tipSmall},{move:true},{pose:'tablet',text:tipNames},
      {pose:'phone',text:discoverText},{pose:'whisper',text:discoverText},
      {pose:'show-phone',text:discoverText},{move:true},{pose:'read',text:tipNames},
      {pose:'wave',text:tipHello},{pose:'rest',text:tipSmall},{pose:'think',text:tipNames}];
    const step=routines[phase++%routines.length];
    if(step.move){
      bubble.hidden=true;posIndex++;const p=choosePosition(true);pose(p?.rail?(posIndex%2?'walk-right':'walk-left'):'tablet');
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
    clear();open=true;panel.hidden=false;shell.hidden=true;toggle.setAttribute('aria-expanded','true');poseSequence(['wave','read']);render();close.focus();
  }
  function refresh(){
    blocked=!!anyBlocked();
    if(blocked||document.hidden){clear();closePanel(false);shell.hidden=true;dock.hidden=true;return}
    if(!open){preloadPoses();choosePosition(false);pose('idle');schedule()}
  }
  function updatePlacement(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!blocked&&!document.hidden&&!open){bubble.hidden=true;choosePosition(false)}})}
  toggle.addEventListener('click',showPanel);dock.addEventListener('click',showPanel);close.addEventListener('click',()=>closePanel());
  pause.addEventListener('click',()=>{if(media.matches)return;mode=mode==='paused'?'active':'paused';save();clear();pose('idle');render();pause.focus()});
  minimize.addEventListener('click',()=>{mode='minimized';save();clear();closePanel(false);choosePosition(false);if(!dock.hidden)dock.focus()});
  for(const [name,b] of [['tip',tipTab],['quiz',quizTab],['profiles',profileTab]])b.addEventListener('click',()=>{tab=name;poseSequence(name==='quiz'?['question','tablet-think']:name==='profiles'?['phone','whisper','show-phone']:['read','think']);render()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();closePanel()}});
  document.addEventListener('visibilitychange',refresh);
  document.addEventListener('toggle',e=>{if(e.target.matches?.('.language-switch,.country-switch'))refresh()},true);
  const consent=document.querySelector('#analytics-consent');if(consent)new MutationObserver(refresh).observe(consent,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',updatePlacement,{passive:true});window.addEventListener('scroll',updatePlacement,{passive:true});
  media.addEventListener('change',()=>{clear();if(open)render();else refresh()});
  refresh();
})();
