/* Local appearance preference. No network access or visitor tracking. */
(() => {
  'use strict';
  const key = 'efem360-theme', modes = ['dark','system','light'];
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const valid = value => modes.includes(value);
  let mode = 'dark', toggle;
  try { const saved = localStorage.getItem(key); if (valid(saved)) mode = saved; } catch {}
  function apply() {
    root.dataset.themeMode = mode;
    root.dataset.theme = mode === 'system' ? (media.matches ? 'dark' : 'light') : mode;
    if (!toggle) return;
    const next = modes[(modes.indexOf(mode) + 1) % modes.length];
    const currentLabel = toggle.dataset[mode], nextLabel = toggle.dataset[next];
    toggle.setAttribute('aria-label', toggle.dataset.label + ': ' + currentLabel + ' → ' + nextLabel);
    toggle.title = toggle.dataset.label + ': ' + currentLabel + ' → ' + nextLabel;
    toggle.dataset.mode = mode;
  }
  apply(); // synchronous in <head>, before first paint
  function systemChanged() { if (mode === 'system') apply(); }
  if (media.addEventListener) media.addEventListener('change', systemChanged);
  else if (media.addListener) media.addListener(systemChanged);
  window.addEventListener('storage', e => {
    if (e.key !== key && e.key !== null) return;
    mode = valid(e.newValue) ? e.newValue : 'dark'; apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('.theme-mode');
    if (toggle) {
      apply(); toggle.hidden = false;
      toggle.addEventListener('click', () => {
        mode = modes[(modes.indexOf(mode) + 1) % modes.length];
        try { localStorage.setItem(key, mode); } catch {}
        apply();
      });
    }
    // Pointer effect is visual only: no listeners on touch/coarse or reduced motion.
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cards = [...document.querySelectorAll('.hero-art,.project-card,.profile-link,.store,.expertise-card,.store-stat')];
    const state = new Map();
    function reset(card) {
      const data = state.get(card);
      if (data?.frame) cancelAnimationFrame(data.frame);
      state.delete(card); card.removeAttribute('data-spot-active');
    }
    function update(e) {
      if (!fine.matches || reduced.matches || e.pointerType === 'touch') return;
      const card = e.currentTarget, rect = card.getBoundingClientRect();
      let item = state.get(card);
      if (!item) {
        item = { x: e.clientX - rect.left, y: e.clientY - rect.top, tx:0, ty:0, frame:0 };
        state.set(card,item);
      }
      item.tx=e.clientX-rect.left; item.ty=e.clientY-rect.top;
      if (item.frame) return;
      const draw=()=>{
        item.frame=0;
        if (!fine.matches || reduced.matches || !state.has(card)) { reset(card); return; }
        const dx=item.tx-item.x,dy=item.ty-item.y;
        item.x+=dx*.46; item.y+=dy*.46;
        card.style.setProperty('--spot-x',item.tx+'px');
        card.style.setProperty('--spot-y',item.ty+'px');
        card.style.setProperty('--spot-tail-x',item.x.toFixed(2)+'px');
        card.style.setProperty('--spot-tail-y',item.y.toFixed(2)+'px');
        card.setAttribute('data-spot-active','');
        if (Math.abs(dx)+Math.abs(dy)>.8) item.frame=requestAnimationFrame(draw);
      };
      item.frame=requestAnimationFrame(draw);
    }
    cards.forEach(card => {
      card.classList.add('theme-spotlight');
      card.addEventListener('pointermove',update,{passive:true});
      card.addEventListener('pointerleave',()=>reset(card),{passive:true});
      card.addEventListener('pointercancel',()=>reset(card),{passive:true});
    });
    const preferenceChanged=()=>{ if (!fine.matches || reduced.matches) cards.forEach(reset); };
    fine.addEventListener?.('change', preferenceChanged);
    reduced.addEventListener?.('change', preferenceChanged);
    window.addEventListener('blur',()=>cards.forEach(reset));
  }, {once:true});
})();
