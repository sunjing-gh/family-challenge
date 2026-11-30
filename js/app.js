// Family Challenge: start-up, shared state and the actions that save data.
import { buildState } from './model.js';
import { localDay, localMoment } from './dates.js';
import { FILES, seedData, BUDDY_SWITCH } from './schema.js';
import { GitHubStore, LocalStore } from './store.js';
import { checkPin, hashPin } from './crypto.js';
import { h, clear, toast, askPin, put } from './ui.js';
import { drawPet } from './sprites.js';
import { play, isMuted, setMuted } from './sound.js';
import { musicOn, setMusic } from './music.js';
import * as views from './views.js';
import * as setup from './setup.js';

const GROWN_MINUTES = 10;

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* ignore */ } },
};
const ss = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* ignore */ } },
};

export const app = {
  store: null,
  data: null,
  st: null,
  view: 'home',
  me: ls.get('fc.me') || '',
  petMsg: '',
  petAnim: '',
  ls, ss,

  today() { return localDay(); },
  now() { return localMoment(); },

  rebuild() { this.st = buildState(this.data, this.today(), this.now()); },
  member(id) { return this.st?.members.find(m => m.id === id); },
  name(id) { return this.member(id)?.name || id || 'someone'; },
  person(id) { return this.st?.people.find(p => p.id === id); },
  habit(id) { return this.st?.rules.find(r => r.id === id); },

  setMe(id) { this.me = id; ls.set('fc.me', id); },

  isGrown() { return +(ss.get('fc.grownUntil') || 0) > Date.now(); },
  async requireGrown(reason = 'Grown-ups only') {
    if (this.isGrown()) return true;
    if (!this.st.settings.pin_hash) {
      toast('No family PIN is set yet. Set one in Settings.', true);
      return false;
    }
    const pin = await askPin(reason, 'Enter the family PIN', p => checkPin(p, this.st.settings));
    if (!pin) return false;
    ss.set('fc.grownUntil', String(Date.now() + GROWN_MINUTES * 60000));
    this.renderTop();
    return true;
  },
  lockGrown() { ss.set('fc.grownUntil', null); this.render(); },

  say(msg, anim = '') { this.petMsg = msg; this.petAnim = anim; },

  // Every save goes through here: shows Mochi thinking, re-reads the file,
  // applies the change, writes, and redraws.
  async save(file, fn, message) {
    const badge = h('div', { class: 'saving' }, h('img', { class: 'px anim-think', src: drawPet({ stage: Math.max(1, this.st?.pet.stage || 1), mood: 'ok' }).url, width: 28, height: 26, alt: '' }), 'Saving…');
    document.body.append(badge);
    try {
      const rows = await this.store.change(file, fn, message);
      this.data[file] = rows;
      this.lastSig = JSON.stringify(this.data);
      this.rebuild();
      return true;
    } catch (e) {
      toast(e.message || 'Could not save', true);
      return false;
    } finally {
      badge.remove();
    }
  },

  newId(prefix = 'e') {
    const r = crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
    return `${prefix}${Date.now().toString(36)}${r.slice(0, 4)}`;
  },

  async addEvent(fields, message) {
    const row = {
      id: this.newId(), date: this.now(), person: '', type: '', habit: '', note: '',
      logged_by: this.me, replaces_id: '', logged_at: new Date().toISOString(), buddy: '', ...fields,
    };
    const ok = await this.save('events', rows => rows.some(r => r.id === row.id) ? rows : [...rows, row], message);
    return ok ? row : null;
  },

  async setSettings(obj, message = 'Update settings') {
    return this.save('settings', rows => {
      const out = rows.filter(r => !(r.key in obj));
      for (const [key, value] of Object.entries(obj)) out.push({ key, value: String(value ?? '') });
      return out;
    }, message);
  },

  async updateRow(file, id, patch, message, idKey = 'id') {
    return this.save(file, rows => rows.map(r => r[idKey] === id ? { ...r, ...patch } : r), message);
  },

  async reload(quiet = true) {
    try {
      const { data, missing } = await this.store.loadAll();
      this.data = data;
      this.syncedAt = Date.now();
      this.rebuild();
      // Don't redraw under someone's fingers if nothing changed.
      const sig = JSON.stringify(data);
      if (sig !== this.lastSig || !quiet) { this.lastSig = sig; this.render(); }
      return missing;
    } catch (e) {
      if (!quiet) toast(e.message, true);
      throw e;
    }
  },

  go(view) {
    this.view = view;
    play('boop');
    this.render();
    window.scrollTo(0, 0);
  },

  renderTop() {
    const top = clear(document.getElementById('top'));
    if (!this.st) return;
    const me = this.member(this.me);
    const s = this.st.season;
    top.append(h('div', { class: 'topbar' },
      h('div', { class: 'brand' }, 'FAMILY CHALLENGE'),
      h('button', { class: 'chip small', title: 'Who is playing on this device?', onclick: () => views.whoAmI(this, true) }, me ? `I'm ${me.name}` : 'Who are you?'),
      h('button', { class: 'chip small' + (this.isGrown() ? ' on' : ''), title: this.isGrown() ? 'Grown-up mode is on. Tap to lock.' : 'Grown-up mode', onclick: async () => { if (this.isGrown()) this.lockGrown(); else if (await this.requireGrown()) { toast(`Grown-up mode on for ${GROWN_MINUTES} minutes`); this.render(); } } }, this.isGrown() ? '🔓' : '🔒'),
      h('button', { class: 'chip small', 'aria-label': isMuted() ? 'Sound off' : 'Sound on', onclick: () => { setMuted(!isMuted()); this.renderTop(); } }, isMuted() ? '🔇' : '🔊'),
      h('button', { class: 'chip small' + (musicOn() ? ' on' : ' dim'), 'aria-label': musicOn() ? 'Music on. Tap to stop.' : 'Music off. Tap to play.', title: 'Background music', onclick: () => { setMusic(!musicOn()); this.renderTop(); } }, '🎵'),
    ));
    if (this.store?.kind === 'demo') top.append(h('div', { class: 'banner pink small' }, 'Demo mode: saved in this browser only. ', h('a', { href: '#', onclick: e => { e.preventDefault(); setup.leaveDemo(this); } }, 'Set up for real')));
    if (s?.trial) top.append(h('div', { class: 'banner small' }, `Trial week until ${views.pretty(s.end)}: we just notice Oops. Quests and rewards start after.`));
    const exp = this.st.settings.key_expires || this.store?.keyExpires;
    if (exp) {
      const days = Math.round((new Date(exp) - new Date(this.today())) / 86400000);
      if (days <= 7) top.append(h('div', { class: 'banner pink small' }, days < 0 ? 'The family key has expired. A grown-up needs to make a new one (Settings).' : `The family key expires in ${days} day${days === 1 ? '' : 's'}. A grown-up can make a new one in GitHub settings.`));
    }
  },

  renderNav() {
    const nav = clear(document.getElementById('nav'));
    if (!this.st) return;
    const items = [['home', '🏠', 'Home'], ['quests', '🧹', 'Quests'], ['rules', '📋', 'Rules'], ['trail', '📜', 'Trail'], ['settings', '⚙️', 'Settings']];
    nav.append(h('div', { class: 'nav-inner' }, items.map(([v, icon, label]) =>
      h('button', { class: this.view === v || (v === 'trail' && ['stats', 'summary'].includes(this.view)) ? 'on' : '', onclick: () => this.go(v), 'aria-current': this.view === v ? 'page' : null },
        h('span', { style: { fontSize: '20px' } }, icon), label))));
  },

  render() {
    if (!this.st) return;
    this.renderTop();
    this.renderNav();
    const screen = clear(document.getElementById('screen'));
    const fn = views[this.view] || views.home;
    fn(this, screen);
  },
};

// ------------------------------------------------------------------ start

async function boot() {
  const screen = document.getElementById('screen');
  const hash = location.hash || '';
  if (hash.startsWith('#setup=')) {
    const blob = decodeURIComponent(hash.slice(7));
    history.replaceState(null, '', location.pathname + location.search);
    return setup.fromQR(app, screen, blob, boot);
  }
  const conn = JSON.parse(ls.get('fc.conn') || 'null');
  const demo = ls.get('fc.mode') === 'demo';
  if (!conn && !demo) return setup.welcome(app, screen, boot);
  app.store = conn ? new GitHubStore(conn) : new LocalStore();
  try {
    if (conn) await app.store.checkRepo();
    const { data, missing } = await app.store.loadAll();
    app.data = data;
    app.syncedAt = Date.now();
    app.lastSig = JSON.stringify(data);
    if (missing.length === Object.keys(FILES).length || (missing.includes('settings') && missing.includes('members'))) {
      if (demo) { await seedDemo(); return boot(); }
      return setup.startFresh(app, screen, boot);
    }
    if (missing.length) await fillMissing(missing);
    app.rebuild();
    await switchBuddies();
    if (!app.st.settings.pin_hash) return setup.choosePin(app, screen, boot);
    if (!app.me || !app.member(app.me)) views.whoAmI(app, false);
    app.render();
    startRefresh();
  } catch (e) {
    put(clear(screen), 
      h('h2', {}, 'Mochi is having trouble'),
      h('p', {}, e.message || String(e)),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: () => boot() }, 'Try again'),
        h('button', { class: 'btn ghost', onclick: () => { if (confirm('Forget the saved key on this device?')) { ls.set('fc.conn', null); boot(); } } }, 'Set up again')));
  }
}

async function fillMissing(missing) {
  const seed = seedData(localDay());
  for (const name of missing) {
    app.data[name] = await app.store.change(name, () => seed[name], `Create ${FILES[name].path}`);
  }
}

// One time only: give the family the buddies they picked (dog, cow, chick,
// turtle). Settings in the file say it has run, so later changes stick.
async function switchBuddies() {
  const { key, to } = BUDDY_SWITCH;
  if ((app.data.settings || []).some(r => r.key === key)) return;
  try {
    if (await app.save('members', rows => rows.map(m => to[m.id] ? { ...m, buddy: to[m.id][0], buddy_name: to[m.id][1] } : m), 'New buddies: dog, cow, chick and turtle')) {
      await app.setSettings({ [key]: '1' }, 'Buddy switch done');
    }
  } catch { /* try again next time */ }
}

async function seedDemo() {
  const seed = seedData(localDay());
  const { hash, salt } = await hashPin('1234');
  seed.settings = seed.settings.map(r => r.key === 'pin_hash' ? { ...r, value: hash } : r.key === 'pin_salt' ? { ...r, value: salt } : r);
  for (const name of Object.keys(FILES)) await app.store.change(name, () => seed[name]);
}

let refreshTimer;
function startRefresh() {
  clearInterval(refreshTimer);
  // Pick up what others logged: every 2 minutes, and when the app comes back.
  // Unchanged files answer "304 Not Modified", which GitHub doesn't count
  // against the key's hourly limit, so checking every 30 seconds is cheap.
  refreshTimer = setInterval(() => { if (document.visibilityState === 'visible' && !document.querySelector('.sheet')) app.reload().catch(() => {}); }, 30000);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && app.st && !document.querySelector('.sheet')) app.reload().catch(() => {});
});

export { boot, seedDemo };
boot();
