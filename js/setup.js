// Getting a device connected: first-time GitHub setup, the demo, and the
// PIN-locked QR code that sets up the other phones and the tablet.
import { h, clear, toast, askPin, sheet } from './ui.js';
import { GitHubStore, LocalStore } from './store.js';
import { FILES, seedData } from './schema.js';
import { hashPin, lockWithPin, unlockWithPin, checkPin } from './crypto.js';
import { localDay } from './dates.js';
import { drawPet } from './sprites.js';
import qrcode from '../vendor/qrcode.mjs';

const QR_SECONDS = 60;
const LINK_MINUTES = 10; // how long a scanned code stays usable (guess)

const petImg = (stage = 1, mood = 'happy') => h('img', { class: 'px anim-bounce', src: drawPet({ stage, mood }).url, width: 128, height: 120, alt: 'Mochi' });

export function welcome(app, screen, boot) {
  document.getElementById('nav').innerHTML = '';
  document.getElementById('top').innerHTML = '';
  clear(screen).append(
    h('div', { class: 'center' }, petImg(0), h('h2', {}, 'Hello, family!'),
      h('p', {}, 'This device is not set up yet.')),
    h('div', { class: 'stack section' },
      h('div', { class: 'card lilac' }, h('h3', {}, 'Got a QR code?'),
        h('p', { class: 'small' }, "On a phone that's already set up, a grown-up opens Settings → Add a device. Scan the code with this device's camera and it opens here, ready for the family PIN.")),
      h('div', { class: 'card mint' }, h('h3', {}, 'First device in the family'),
        h('p', { class: 'small' }, 'A grown-up connects the private data repo once, with a GitHub key.'),
        h('button', { class: 'btn primary block', onclick: () => connectForm(app, screen, boot) }, 'Set up with GitHub')),
      h('div', { class: 'card butter' }, h('h3', {}, 'Just looking?'),
        h('p', { class: 'small' }, 'Try a demo that saves only in this browser. The demo PIN is 1234.'),
        h('button', { class: 'btn yellow block', onclick: () => { app.ls.set('fc.mode', 'demo'); boot(); } }, 'Try the demo')),
    ));
}

export function connectForm(app, screen, boot) {
  const owner = h('input', { class: 'text', value: 'sunjing-gh', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const repo = h('input', { class: 'text', value: 'Family-challenge-data', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const token = h('input', { class: 'text', type: 'password', placeholder: 'github_pat_…', autocomplete: 'off', spellcheck: 'false' });
  const status = h('p', { class: 'small muted' });
  const go = h('button', { class: 'btn primary block', onclick: async () => {
    const conn = { owner: owner.value.trim(), repo: repo.value.trim(), token: token.value.trim() };
    if (!conn.owner || !conn.repo || !conn.token) { status.textContent = 'Please fill in all three.'; return; }
    go.disabled = true; status.textContent = 'Knocking on GitHub’s door…';
    try {
      const store = new GitHubStore(conn);
      const info = await store.checkRepo();
      if (info.private === false && !confirm('This repo is PUBLIC, so anyone could read the family data. Use it anyway?')) { go.disabled = false; status.textContent = 'Make the data repo private, then try again.'; return; }
      app.ls.set('fc.conn', JSON.stringify(conn));
      app.ls.set('fc.mode', null);
      boot();
    } catch (e) {
      go.disabled = false; status.textContent = e.message;
    }
  } }, 'Connect');
  clear(screen).append(
    h('h2', {}, 'Connect the data repo'),
    h('ol', { class: 'steps small' },
      h('li', {}, 'On GitHub, create a ', h('b', {}, 'private'), ' repo, for example ', h('code', {}, 'Family-challenge-data'), '. It can be empty.'),
      h('li', {}, 'Make a fine-grained key: ', h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'GitHub → new fine-grained token'), '. Choose ', h('b', {}, 'Only select repositories'), ' → the data repo, and under Repository permissions set ', h('b', {}, 'Contents: Read and write'), '. Set it to expire in a year.'),
      h('li', {}, 'Paste it below. It stays in this browser and is only ever sent to GitHub.')),
    h('label', { class: 'field' }, 'GitHub owner', owner),
    h('label', { class: 'field' }, 'Data repo name', repo),
    h('label', { class: 'field' }, 'Fine-grained key', token),
    h('div', { class: 'section' }, go), status,
    h('button', { class: 'btn ghost block section', onclick: () => welcome(app, screen, boot) }, 'Back'));
}

// Empty data repo: choose the family PIN and write the starter files.
export function startFresh(app, screen, boot) {
  document.getElementById('nav').innerHTML = '';
  clear(screen).append(
    h('div', { class: 'center' }, petImg(0), h('h2', {}, 'A brand-new egg!'),
      h('p', {}, 'The data repo is empty. Let’s write the starter files: the four of you, the three habits, and the example quests to vote on.')),
    h('button', { class: 'btn primary block section', onclick: async () => {
      const pin = await newPin();
      if (!pin) return;
      const seed = seedData(localDay());
      const { hash, salt } = await hashPin(pin);
      seed.settings = seed.settings.map(r => r.key === 'pin_hash' ? { ...r, value: hash } : r.key === 'pin_salt' ? { ...r, value: salt } : r);
      try {
        for (const name of Object.keys(FILES)) {
          await app.store.change(name, rows => rows.length ? rows : seed[name], `Start Family Challenge: ${FILES[name].path}`);
        }
        toast('All set up!');
        boot();
      } catch (e) { toast(e.message, true); }
    } }, 'Choose a family PIN and start'));
}

export function choosePin(app, screen, boot) {
  clear(screen).append(h('h2', {}, 'Choose a family PIN'),
    h('p', {}, 'Grown-ups use it to change Oops, run settings and set up new devices.'),
    h('button', { class: 'btn primary block', onclick: async () => {
      const pin = await newPin();
      if (!pin) return;
      const { hash, salt } = await hashPin(pin);
      app.rebuild();
      if (await app.setSettings({ pin_hash: hash, pin_salt: salt }, 'Set the family PIN')) boot();
    } }, 'Choose PIN'));
}

async function newPin() {
  const a = await askPin('New family PIN', 'Pick 4 digits the kids don’t know');
  if (!a) return null;
  const b = await askPin('Same PIN again', 'Just to be sure');
  if (!b) return null;
  if (a !== b) { toast('Those two did not match. Try again.', true); return null; }
  return a;
}

// A grown-up's phone shows a QR code that holds the key, locked with the PIN.
export async function addDevice(app) {
  if (app.store.kind !== 'github') { toast('The demo lives in one browser, so there is nothing to share.'); return; }
  const pin = await askPin('Add a device', 'Enter the family PIN to make the code', p => checkPin(p, app.st.settings));
  if (!pin) return;
  const { owner, repo, token } = app.store;
  const blob = await lockWithPin({ o: owner, r: repo, t: token, x: Date.now() + LINK_MINUTES * 60000 }, pin);
  const url = `${location.origin}${location.pathname}#setup=${blob}`;
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  sheet('Scan me on the new device', (body, close) => {
    const count = h('b', {}, String(QR_SECONDS));
    const box = h('div', { class: 'qr', html: qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }) });
    body.append(
      h('div', { class: 'center' }, box,
        h('p', {}, 'Open the camera on the new phone or tablet and point it here. It will ask for the family PIN.'),
        h('p', { class: 'small muted' }, 'This code disappears in ', count, ' seconds. Without the PIN it is useless.'),
        h('button', { class: 'btn ghost', onclick: async () => {
          try { await navigator.clipboard.writeText(url); toast('Link copied. It still needs the PIN.'); } catch { toast('Could not copy here', true); }
        } }, 'Copy set-up link instead')));
    let left = QR_SECONDS;
    const t = setInterval(() => {
      left--; count.textContent = String(left);
      if (left <= 0 || !document.body.contains(box)) { clearInterval(t); close(); }
    }, 1000);
  });
}

// The new device opened the link from the QR code.
export function fromQR(app, screen, blob, boot) {
  document.getElementById('nav').innerHTML = '';
  const status = h('p', { class: 'center small muted' });
  const unlock = async () => {
    let got = null;
    const pin = await askPin('Family PIN', 'Ask a grown-up to type it', async p => {
      try { got = await unlockWithPin(blob, p); return true; } catch { return false; }
    });
    if (!pin || !got) return;
    if (got.x && Date.now() > got.x) { status.textContent = 'This code is too old. Ask for a fresh one.'; return; }
    app.ls.set('fc.conn', JSON.stringify({ owner: got.o, repo: got.r, token: got.t }));
    app.ls.set('fc.mode', null);
    app.ss.set('fc.grownUntil', null);
    toast('Mochi says hello! 👋');
    boot();
  };
  clear(screen).append(h('div', { class: 'center' }, petImg(1, 'happy'), h('h2', {}, 'Joining the family'),
    h('p', {}, 'A grown-up types the family PIN to finish setting up this device.'),
    h('button', { class: 'btn primary', onclick: unlock }, 'Enter PIN'), status));
  unlock();
}

export function leaveDemo(app) {
  if (!confirm('Leave the demo? Its practice data stays in this browser until you clear it.')) return;
  app.ls.set('fc.mode', null);
  location.reload();
}

export function signOut(app) {
  if (!confirm('Remove the family key from this device? You can set it up again with a QR code.')) return;
  app.ls.set('fc.conn', null);
  app.ls.set('fc.mode', null);
  app.ls.set('fc.me', null);
  if (app.store instanceof LocalStore) app.store.clear();
  location.reload();
}
