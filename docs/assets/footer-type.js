(() => {
  'use strict';
  const root = document.querySelector('.footer-typing');
  if (!root) return;
  const accessible = root.querySelector('.footer-quote-sr');
  const visible = root.querySelector('.footer-quote-visible');
  if (!accessible || !visible) return;
  const quote = accessible.textContent;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let observer, timer, started = false;
  const finish = () => {
    clearTimeout(timer);
    if (observer) observer.disconnect();
    visible.textContent = quote;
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
    const candidates = letters.map((letter, index) => ({letter,index})).filter(item => /\p{L}/u.test(item.letter));
    const typo = candidates[Math.floor(candidates.length * .43)];
    const wrong = typo && candidates.find(item => item.letter !== typo.letter && item.index !== typo.index);
    let index = 0, corrected = false;
    root.classList.add('is-typing');
    visible.textContent = '';
    const next = () => {
      if (motion.matches) { finish(); return; }
      if (index >= letters.length) { timer = setTimeout(finish, 850); return; }
      if (!corrected && wrong && index === typo.index) {
        visible.textContent = letters.slice(0,index).join('') + wrong.letter;
        timer = setTimeout(() => {
          visible.textContent = letters.slice(0,index).join('');
          corrected = true;
          timer = setTimeout(next, 230);
        }, 430);
        return;
      }
      index++;
      visible.textContent = letters.slice(0,index).join('');
      timer = setTimeout(next, 65 + ((index * 17) % 45));
    };
    timer = setTimeout(next, 150);
  };
  if (motion.matches) { finish(); return; }
  if (motion.addEventListener) motion.addEventListener('change', event => { if(event.matches) finish(); });
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(items => { if (items.some(item => item.isIntersecting)) start(); }, {threshold: .2});
    observer.observe(root);
  } else start();
})();
