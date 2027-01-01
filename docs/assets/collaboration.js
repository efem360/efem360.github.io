(()=>{
  'use strict';
  const panel=document.querySelector('.collab-compact');
  if(!panel)return;
  const project=panel.querySelector('#collab-project'), topic=panel.querySelector('#collab-topic');
  const detail=panel.querySelector('#collab-detail'), mail=panel.querySelector('#collab-mail'), github=panel.querySelector('#collab-github');
  if(!project||!topic||!detail||!mail||!github)return;
  // Only the four verified public project repositories; never derive arbitrary URLs.
  const names=Object.freeze({
    'YouTube-Master-Hub':'YouTube Master Hub',
    'Google-Master-Hub':'Google Master Hub',
    'Tampermonkey-Scripts':'Tampermonkey Scripts',
    'Turkish-Speech-Synthesizer':'Turkish Speech Synthesizer'
  });
  const routes=Object.freeze({bug:'/issues',feature:'/issues',code:'/pulls',info:''});
  const address=panel.dataset.contactAddress||'';
  const hasEmail=/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(address);
  const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  function update(){
    const p=project.value,t=topic.value,selected=topic.selectedOptions[0];
    if(!own(names,p)||!own(routes,t)||!selected){
      mail.hidden=true;mail.removeAttribute('href');github.hidden=true;github.removeAttribute('href');return;
    }
    detail.textContent=selected.dataset.detail||'';
    github.href='https://github.com/efem360/'+p+routes[t];
    github.setAttribute('aria-label',names[p]+' · '+selected.textContent+' · GitHub');
    github.hidden=false;
    mail.hidden=!hasEmail;
    if(hasEmail)mail.href='mailto:'+address+'?subject='+encodeURIComponent(names[p]+' / '+selected.textContent.trim());
    else mail.removeAttribute('href');
  }
  project.addEventListener('change',update);
  topic.addEventListener('change',update);
  update();
})();
