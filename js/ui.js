// Small DOM helpers: element builder, sheets, toasts, PIN pad, confetti.
import { play } from './sound.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

let toastTimer;
export function toast(msg, isErr = false) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = h('div', { class: 'toast' + (isErr ? ' err' : ''), role: 'status' }, msg);
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), isErr ? 5000 : 2600);
}

// Opens a bottom sheet. build(body, close) fills it. Returns close().
export function sheet(title, build, { onClose } = {}) {
  const layer = document.getElementById('layer');
  const body = h('div');
  const back = h('div', { class: 'sheet-back' });
  const close = () => { back.remove(); onClose && onClose(); };
  const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'sheet-head' }, h('h3', {}, title), h('button', { class: 'x', 'aria-label': 'Close', onclick: () => { play('boop'); close(); } }, '×')),
    body);
  back.append(panel);
  back.addEventListener('click', e => { if (e.target === back) close(); });
  layer.append(back);
  build(body, close);
  return close;
}

// A 4-digit PIN pad. Resolves with the PIN string or null if closed.
export function askPin(title = 'Grown-up PIN', hint = '', check = null) {
  return new Promise(resolve => {
    let pin = '', done = false;
    const close = sheet(title, (body, closeSheet) => {
      const dots = h('div', { class: 'pin-dots' }, [0, 1, 2, 3].map(() => h('span')));
      const msg = h('p', { class: 'center muted small' }, hint);
      const paint = () => [...dots.children].forEach((d, i) => d.classList.toggle('f', i < pin.length));
      const press = async k => {
        play('tick');
        if (k === '⌫') pin = pin.slice(0, -1);
        else if (pin.length < 4) pin += k;
        paint();
        if (pin.length === 4) {
          if (check) {
            msg.textContent = 'Checking…';
            const ok = await check(pin);
            if (!ok) {
              dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
              msg.textContent = 'Not quite. Try again.'; pin = ''; paint(); return;
            }
          }
          done = true; closeSheet(); resolve(pin);
        }
      };
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
      body.append(dots, msg, h('div', { class: 'pin-pad' }, keys.map(k => k ? h('button', { class: 'btn', onclick: () => press(k) }, k) : h('span'))));
    }, { onClose: () => { if (!done) resolve(null); } });
    void close;
  });
}

export function confetti() {
  play('confetti');
  const colors = ['#a8e6cf', '#ffc9a8', '#cdb4f6', '#ffe79a', '#ff8fab', '#9fd3ff'];
  const box = h('div', { class: 'confetti' });
  for (let i = 0; i < 60; i++) {
    box.append(h('i', { style: { left: Math.random() * 100 + 'vw', background: colors[i % colors.length], animationDelay: Math.random() * 0.6 + 's', animationDuration: 1.4 + Math.random() + 's' } }));
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3000);
}

// Like el.append, but skips null/false and flattens arrays, so optional
// pieces can be written inline as `cond ? h(...) : null`.
export function put(el, ...kids) {
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid);
  return el;
}
