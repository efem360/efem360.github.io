(() => {
  'use strict';
  const root = document.querySelector('.footer-typing');
  if (!root) return;
  const visible = root.querySelector('.footer-quote-visible');
  const word = visible?.querySelector('.footer-quote-string');
  const accessible = root.querySelector('.footer-quote-sr');
  if (!accessible || !visible || !word || !word.firstChild || word.firstChild.nodeType !== 3) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const glyphs = '01{}[]<>/+-=*#%:;|ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let observer, timer, overlay, started = false;
  const finish = () => {
    clearTimeout(timer);
    observer?.disconnect();
    overlay?.remove();
    root.classList.remove('is-scrambling');
    window.removeEventListener('resize', finish);
    started = true;
  };
  const start = () => {
    if (started) return;
    if (motion.matches) { finish(); return; }
    started = true;
    observer?.disconnect();
    const source = word.firstChild;
    const original = source.textContent;
    let segments;
    try {
      segments = Array.from(new Intl.Segmenter(document.documentElement.lang || undefined, {granularity:'grapheme'}).segment(original));
    } catch {
      let i = 0;
      segments = Array.from(original, segment => {
        const item = {segment, index:i}; i += segment.length; return item;
      });
    }
    const origin = root.getBoundingClientRect();
    if (!origin.width || !origin.height) return;
    overlay = document.createElement('span');
    overlay.className = 'footer-scramble-layer';
    overlay.setAttribute('aria-hidden','true');
    const cells = [], range = document.createRange();
    for (const {segment,index} of segments) {
      if (/^\s+$/u.test(segment)) continue;
      const changing = /[\p{L}\p{N}]/u.test(segment);
      range.setStart(source,index);
      range.setEnd(source,index+segment.length);
      const rect = range.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      // Real grapheme rectangles keep the same positions in every script,
      // including wrapped or RTL text. The original text never changes size.
      const cell = document.createElement('span');
      cell.className = 'footer-scramble-glyph';
      cell.style.left = (rect.left-origin.left)+'px';
      cell.style.top = (rect.top-origin.top)+'px';
      cell.style.width = rect.width+'px';
      cell.style.height = rect.height+'px';
      cell.style.lineHeight = rect.height+'px';
      cell.textContent = segment;
      overlay.append(cell);
      if (changing) cells.push(cell);
    }
    if (!cells.length) return;
    visible.append(overlay);
    window.addEventListener('resize', finish, {once:true});
    root.classList.add('is-scrambling');
    let frame = 0;
    const scramble = () => {
      if (motion.matches || frame >= 8) { finish(); return; }
      // Every animated slot changes on the same frame; there is no sweep,
      // typewriter prefix, moving caret, or partial final text.
      for (const cell of cells) {
        const old = cell.textContent;
        let next = glyphs[Math.floor(Math.random()*glyphs.length)];
        if (next === old) next = glyphs[(glyphs.indexOf(next)+1)%glyphs.length];
        cell.textContent = next;
      }
      frame++;
      timer = setTimeout(scramble,85);
    };
    scramble();
  };
  if (motion.matches) { finish(); return; }
  if (motion.addEventListener) motion.addEventListener('change', event => { if (event.matches) finish(); });
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(items => { if (items.some(item=>item.isIntersecting)) start(); }, {threshold:.2});
    observer.observe(root);
  } else start();
})();
