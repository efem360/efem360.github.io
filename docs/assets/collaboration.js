(()=>{
  'use strict';
  const OWNER='efem360', ADDRESS='efem360@gmail.com', SNAPSHOT='/assets/public-projects.json';
  const MAX_AGE=30*60*60*1000, FUTURE_SKEW=5*60*1000, MAX_REPOS=500;
  const EXCLUDED=new Set(['efem360.github.io','efem360']);
  // These previously verified names are a contact-only seed if the index file
  // has not been published yet. They never authorize a GitHub link on their own.
  const seed=Object.freeze({
    'YouTube-Master-Hub':'YouTube Master Hub',
    'Google-Master-Hub':'Google Master Hub',
    'Tampermonkey-Scripts':'Tampermonkey Scripts',
    'Turkish-Speech-Synthesizer':'Turkish Speech Synthesizer'
  });
  const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  const validName=name=>typeof name==='string'&&/^[A-Za-z0-9_.-]{1,100}$/.test(name)&&name!=='.'&&name!=='..'&&!EXCLUDED.has(name.toLowerCase());
  const onlyKeys=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(key=>keys.includes(key));
  function validateSnapshot(value,now=Date.now()){
    if(!onlyKeys(value,['schema_version','owner','checked_at','verified','repositories'])||value.schema_version!==1||value.owner!==OWNER||value.verified!==true||
       typeof value.checked_at!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value.checked_at)||
       !Array.isArray(value.repositories)||value.repositories.length>MAX_REPOS)throw Error('Unverified project index');
    const stamp=Date.parse(value.checked_at);
    if(!Number.isFinite(stamp)||new Date(stamp).toISOString().replace('.000Z','Z')!==value.checked_at||now-stamp>MAX_AGE||stamp-now>FUTURE_SKEW)throw Error('Expired project index');
    const repos=[],seen=new Set();
    for(const repo of value.repositories){
      if(!onlyKeys(repo,['name','full_name','html_url','visibility','has_issues','archived','disabled','can_pull_requests'])||
         !validName(repo.name)||repo.full_name!==OWNER+'/'+repo.name||repo.html_url!=='https://github.com/'+OWNER+'/'+repo.name||
         repo.visibility!=='public'||['has_issues','archived','disabled','can_pull_requests'].some(flag=>typeof repo[flag]!=='boolean')||
         ((repo.archived||repo.disabled)&&repo.can_pull_requests))throw Error('Unverified repository');
      const key=repo.name.toLowerCase();if(seen.has(key))throw Error('Duplicate repository');seen.add(key);
      repos.push({name:repo.name,label:own(seed,repo.name)?seed[repo.name]:repo.name,has_issues:repo.has_issues,
        archived:repo.archived,disabled:repo.disabled,can_pull_requests:repo.can_pull_requests});
    }
    return {repos,expires:stamp+MAX_AGE};
  }
  function routeFor(repo,topic){
    if(!repo||!validName(repo.name))return {reason:'unverified'};
    if(repo.disabled)return {reason:'disabled'};
    const root='https://github.com/'+OWNER+'/'+repo.name;
    if(topic==='info')return {href:root,reason:repo.archived?'archived-info':'open'};
    if(repo.archived)return {reason:'archived'};
    if(topic==='bug'||topic==='feature')return repo.has_issues?{href:root+'/issues',reason:'open'}:{reason:'issues-off'};
    if(topic==='code')return repo.can_pull_requests?{href:root+'/pulls',reason:'open'}:{reason:'pulls-off'};
    return {reason:'unverified'};
  }
  const panel=document.querySelector('.collab-compact');
  if(!panel)return;
  const project=panel.querySelector('#collab-project'),topic=panel.querySelector('#collab-topic');
  const detail=panel.querySelector('#collab-detail'),mail=panel.querySelector('#collab-mail'),github=panel.querySelector('#collab-github');
  if(!project||!topic||!detail||!mail||!github)return;
  const lang=(document.documentElement.lang||'en').toLowerCase();
  const contact={
    en:'Please contact by email.',tr:'E-posta ile iletişime geçin.',az:'E-poçtla əlaqə saxlayın.',am:'በኢሜይል ያነጋግሩ።',ar:'يرجى التواصل عبر البريد الإلكتروني.',bg:'Свържете се по имейл.',bn:'ইমেইলে যোগাযোগ করুন।',cs:'Kontaktujte e-mailem.',da:'Kontakt venligst via e-mail.',de:'Bitte per E-Mail kontaktieren.',el:'Επικοινωνήστε μέσω email.',es:'Contacta por correo electrónico.',et:'Võta ühendust e-posti teel.',fa:'لطفاً از طریق ایمیل تماس بگیرید.',fi:'Ota yhteyttä sähköpostitse.',fil:'Makipag-ugnayan sa pamamagitan ng email.',fr:'Contactez-moi par e-mail.',gu:'કૃપા કરીને ઇમેઇલ દ્વારા સંપર્ક કરો.',he:'אפשר לפנות בדוא״ל.',hi:'कृपया ईमेल से संपर्क करें।',hr:'Kontaktirajte e-poštom.',hu:'Kérjük, e-mailben lépjen kapcsolatba.',hy:'Կապվեք էլեկտրոնային փոստով։',id:'Silakan hubungi melalui email.',it:'Contatta via email.',ja:'メールでお問い合わせください。',ka:'დაგვიკავშირდით ელფოსტით.',kk:'Электрондық пошта арқылы хабарласыңыз.',km:'សូមទាក់ទងតាមអ៊ីមែល។',ko:'이메일로 문의해 주세요.',lo:'ກະລຸນາຕິດຕໍ່ທາງອີເມວ.',lt:'Susisiekite el. paštu.',lv:'Sazinieties pa e-pastu.',mn:'Имэйлээр холбогдоно уу.',mr:'कृपया ईमेलद्वारे संपर्क साधा.',ms:'Sila hubungi melalui e-mel.',my:'အီးမေးလ်ဖြင့် ဆက်သွယ်ပါ။',nb:'Ta kontakt via e-post.',ne:'कृपया इमेलमार्फत सम्पर्क गर्नुहोस्।',nl:'Neem contact op via e-mail.',pa:'ਕਿਰਪਾ ਕਰਕੇ ਈਮੇਲ ਰਾਹੀਂ ਸੰਪਰਕ ਕਰੋ।',pl:'Skontaktuj się przez e-mail.',"pt-br":'Entre em contato por e-mail.',ro:'Contactați prin e-mail.',ru:'Свяжитесь по электронной почте.',si:'විද්‍යුත් තැපෑලෙන් සම්බන්ධ වන්න.',sk:'Kontaktujte e-mailom.',sl:'Stopite v stik po e-pošti.',sq:'Kontaktoni me email.',sr:'Контактирајте имејлом.',sv:'Kontakta via e-post.',sw:'Wasiliana kupitia barua pepe.',ta:'மின்னஞ்சல் மூலம் தொடர்பு கொள்ளவும்.',te:'దయచేసి ఇమెయిల్ ద్వారా సంప్రదించండి.',th:'โปรดติดต่อทางอีเมล',uk:'Зв’яжіться електронною поштою.',ur:'براہ کرم ای میل سے رابطہ کریں۔',uz:'Elektron pochta orqali bog‘laning.',vi:'Vui lòng liên hệ qua email.',zh:'请通过电子邮件联系。'};
  const reasons={
    tr:{unverified:'Güncel proje bilgisi doğrulanmadı.',disabled:'Bu depo şu anda erişilebilir katkıya açık değil.',archived:'Bu proje arşivlenmiş; değişiklik önerileri GitHub üzerinden alınmıyor.','issues-off':'Bu projede GitHub hata ve özellik bildirimi kapalı.','pulls-off':'Bu projede pull request ile katkı yolu doğrulanmadı.','archived-info':'Arşivlenmiş proje.'},
    en:{unverified:'Current project information could not be verified.',disabled:'This repository is not currently available for contributions.',archived:'This project is archived; GitHub change requests are unavailable.','issues-off':'GitHub issue reporting is disabled for this project.','pulls-off':'A pull-request contribution path has not been verified for this project.','archived-info':'Archived project.'}
  };
  const fallback=contact[lang]||contact.en;
  const reasonText=reason=>((reasons[lang]||{})[reason]||'');
  let records=new Map(),expires=0,state='loading',timer,preferred=project.value||'YouTube-Master-Hub';
  function hideGitHub(){github.hidden=true;github.removeAttribute('href');github.removeAttribute('aria-label')}
  function install(items){
    project.replaceChildren();
    for(const repo of items){const option=document.createElement('option');option.value=repo.name;option.textContent=repo.label;project.append(option)}
    if(!items.length){const option=document.createElement('option');option.value='';option.textContent='—';project.append(option)}
    project.disabled=!items.length;
    if(items.some(repo=>repo.name===preferred))project.value=preferred;
    else if(items.length)project.value=(items.find(repo=>!repo.archived&&!repo.disabled&&repo.has_issues)||items[0]).name;
  }
  function update(){
    hideGitHub();
    mail.hidden=false;mail.href='mailto:'+ADDRESS;
    const topicOption=topic.selectedOptions[0],repo=records.get(project.value);
    if(state!=='verified'||Date.now()>expires||!repo||!topicOption){
      detail.textContent=[state==='verified'&&!records.size?(lang==='tr'?'Şu anda uygun herkese açık proje yok.':lang==='en'?'No public project is currently available.':''):reasonText('unverified'),fallback].filter(Boolean).join(' ');return;
    }
    preferred=repo.name;
    const t=topic.value,route=routeFor(repo,t),topicText=topicOption.textContent.trim().replace(/[\r\n]+/g,' ');
    mail.href='mailto:'+ADDRESS+'?subject='+encodeURIComponent(repo.label+' / '+topicText);
    if(route.href){
      github.href=route.href;github.setAttribute('aria-label',repo.label+' · '+topicText+' · GitHub');github.hidden=false;
      detail.textContent=[repo.label,reasonText(route.reason),topicOption.dataset.detail||''].filter(Boolean).join(' · ');
    }else{
      // Keep bug reproduction/feature/question guidance useful for email too;
      // never tell the user to submit a pull request when that route is closed.
      detail.textContent=[repo.label,reasonText(route.reason),t==='code'?'':topicOption.dataset.detail||'',fallback].filter(Boolean).join(' · ');
    }
  }
  function unavailable(missing=false){
    records=new Map();expires=0;state=missing?'seed':'unverified';
    install(missing?Object.entries(seed).map(([name,label])=>({name,label})):[]);
    update();
  }
  async function load(){
    clearTimeout(timer);state='loading';project.disabled=true;update();
    const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await fetch(SNAPSHOT,{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
      if(response.status===404){unavailable(true);return}
      if(!response.ok||!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||'')||
         (response.url&&new URL(response.url).origin!==location.origin))throw Error('Unavailable index');
      const raw=await response.text();if(raw.length>1024*1024)throw Error('Index too large');
      const verified=validateSnapshot(JSON.parse(raw));
      records=new Map(verified.repos.map(repo=>[repo.name,repo]));expires=verified.expires;state='verified';
      install(verified.repos);update();
      // Long-open pages must not keep old repository links past the freshness bound.
      timer=setTimeout(load,Math.max(0,expires-Date.now()+1));
    }catch(_){unavailable(false)}
    finally{clearTimeout(deadline)}
  }
  project.addEventListener('change',()=>{preferred=project.value||'YouTube-Master-Hub';update()});
  topic.addEventListener('change',update);
  load();
})();
