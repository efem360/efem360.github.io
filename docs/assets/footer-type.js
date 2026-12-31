(() => {
  'use strict';
  const root = document.querySelector('.footer-typing');
  if (!root) return;
  const accessible = root.querySelector('.footer-quote-sr');
  const visible = root.querySelector('.footer-quote-visible');
  if (!accessible || !visible) return;
  const [opening, word, closing] = visible.children;
  if (!opening || !word || !closing) return;
  const quote = accessible.textContent;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let observer, timer, started = false;
  const render = text => {
    const hasOpening = text.startsWith('"');
    const hasClosing = text.length > 1 && text === quote;
    opening.textContent = hasOpening ? '"' : '';
    word.textContent = text.slice(hasOpening ? 1 : 0, hasClosing ? -1 : undefined);
    closing.textContent = hasClosing ? '"' : '';
  };
  const finish = () => {
    clearTimeout(timer);
    if (observer) observer.disconnect();
    render(quote);
    root.classList.remove('is-typing');
    started = true;
  };
  const start = () => {
    if (started) return;
    if (motion.matches) { finish(); return; }
    started = true;
    if (observer) observer.disconnect();
    let letters;
    try { letters = Array.from(new Intl.Segmenter(document.documentElement.lang || undefined, {granularity:'grapheme'}).segment(quote), item => item.segment); }
    catch { letters = Array.from(quote); }
    const candidates = letters.map((letter,index)=>({letter,index})).filter(item=>/\p{L}/u.test(item.letter));
    const typo = candidates[Math.floor(candidates.length*.43)];
    const wrong = typo && candidates.find(item=>item.letter!==typo.letter);
    let index=0,corrected=false,pass=0;
    root.classList.add('is-typing');
    render('');
    const erase = () => {
      if (motion.matches) { finish(); return; }
      index--;
      render(letters.slice(0,index).join(''));
      if(index>0)timer=setTimeout(erase,46);
      else { pass=1;timer=setTimeout(next,280); }
    };
    const next = () => {
      if (motion.matches) { finish(); return; }
      if(index>=letters.length){
        timer=setTimeout(pass===0?erase:finish,pass===0?1900:650);
        return;
      }
      if(!corrected&&wrong&&index===typo.index){
        render(letters.slice(0,index).join('')+wrong.letter);
        timer=setTimeout(()=>{
          render(letters.slice(0,index).join(''));
          corrected=true;
          timer=setTimeout(next,220);
        },390);
        return;
      }
      index++;
      render(letters.slice(0,index).join(''));
      timer=setTimeout(next,65+((index*17)%45));
    };
    timer=setTimeout(next,150);
  };
  if(motion.matches){finish();return;}
  if(motion.addEventListener)motion.addEventListener('change',event=>{if(event.matches)finish();});
  if('IntersectionObserver' in window){
    observer=new IntersectionObserver(items=>{if(items.some(item=>item.isIntersecting))start();},{threshold:.2});
    observer.observe(root);
  }else start();
})();
