// Where the CSV files live.
//  - GitHubStore: the private data repo, through the GitHub contents API.
//  - LocalStore: a demo that keeps the files in this browser only.
// Both offer the same two calls: loadAll() and change(name, fn, message).

import { parseCSV, toCSV } from './csv.js';
import { FILES } from './schema.js';

const API = 'https://api.github.com';

function utf8ToB64(text) {
  const bytes = new TextEncoder().encode(text);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function b64ToUtf8(b64) {
  const s = atob(String(b64).replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)));
}

export class StoreError extends Error {
  constructor(message, kind, status) { super(message); this.kind = kind; this.status = status; }
}

export class GitHubStore {
  constructor({ owner, repo, token, branch }) {
    this.owner = owner; this.repo = repo; this.token = token; this.branch = branch || '';
    this.sha = {};
    this.etag = {};   // last ETag per file, so unchanged files cost no rate limit
    this.cached = {}; // last parsed result per file
    this.keyExpires = '';
    this.kind = 'github';
  }

  async api(path, opts = {}) {
    let res;
    try {
      res = await fetch(API + path, {
        ...opts,
        cache: 'no-store',
        headers: {
          ...(opts.headers || {}),
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${this.token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        },
      });
    } catch {
      throw new StoreError("Can't reach GitHub. Check the internet and try again.", 'offline');
    }
    const exp = res.headers.get('github-authentication-token-expiration');
    if (exp) this.keyExpires = exp.slice(0, 10);
    if (res.status === 401) throw new StoreError('The family key was not accepted. It may have expired.', 'auth', 401);
    if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') throw new StoreError('GitHub says we are going too fast. Try again in a few minutes.', 'rate', 403);
    return res;
  }

  async checkRepo() {
    const res = await this.api(`/repos/${this.owner}/${this.repo}`);
    if (res.status === 404) throw new StoreError("Couldn't find that data repo, or the key can't see it.", 'notfound', 404);
    if (!res.ok) throw new StoreError(`GitHub said ${res.status}.`, 'http', res.status);
    const info = await res.json();
    if (!this.branch) this.branch = info.default_branch || 'main';
    return info;
  }

  async read(name) {
    const { path, header } = FILES[name];
    const q = this.branch ? `?ref=${encodeURIComponent(this.branch)}` : '';
    const etag = this.etag[name];
    const res = await this.api(`/repos/${this.owner}/${this.repo}/contents/${path}${q}`, etag && this.cached[name] ? { headers: { 'If-None-Match': etag } } : {});
    if (res.status === 304 && this.cached[name]) {
      const c = this.cached[name];
      return { header: c.header, rows: c.rows.map(r => ({ ...r })) };
    }
    if (res.status === 404) { this.sha[name] = null; delete this.cached[name]; delete this.etag[name]; return { header, rows: [], missing: true }; }
    if (!res.ok) throw new StoreError(`Couldn't read ${path} (GitHub said ${res.status}).`, 'http', res.status);
    const json = await res.json();
    let text;
    if (json.encoding === 'base64' && json.content) text = b64ToUtf8(json.content);
    else {
      // Files over 1 MB come back without content; fetch the blob instead.
      const blob = await this.api(`/repos/${this.owner}/${this.repo}/git/blobs/${json.sha}`);
      text = b64ToUtf8((await blob.json()).content || '');
    }
    this.sha[name] = json.sha;
    const parsed = parseCSV(text);
    const out = { header: mergeHeader(header, parsed.header), rows: parsed.rows };
    const tag = res.headers.get('etag');
    if (tag) { this.etag[name] = tag; this.cached[name] = { header: out.header, rows: out.rows.map(r => ({ ...r })) }; }
    return out;
  }

  async write(name, header, rows, message) {
    const { path } = FILES[name];
    const body = { message, content: utf8ToB64(toCSV(header, rows)) };
    if (this.sha[name]) body.sha = this.sha[name];
    if (this.branch) body.branch = this.branch;
    const res = await this.api(`/repos/${this.owner}/${this.repo}/contents/${path}`, { method: 'PUT', body: JSON.stringify(body) });
    if (res.status === 409 || res.status === 422) return false; // someone else saved first
    if (res.status === 403 || res.status === 404) throw new StoreError("This key can read but not save. It needs Contents: Read and write.", 'perm', res.status);
    if (!res.ok) throw new StoreError(`Couldn't save ${path} (GitHub said ${res.status}).`, 'http', res.status);
    const json = await res.json();
    this.sha[name] = json.content && json.content.sha;
    return true;
  }

  async loadAll() {
    const out = {};
    const missing = [];
    await Promise.all(Object.keys(FILES).map(async n => {
      const r = await this.read(n);
      out[n] = r.rows;
      if (r.missing) missing.push(n);
    }));
    return { data: out, missing };
  }

  // Re-reads the file, applies fn to the fresh rows and saves. If someone
  // else saved in between, GitHub refuses and we simply go round again.
  async change(name, fn, message) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const { header, rows } = await this.read(name);
      const next = fn(rows.map(r => ({ ...r })));
      if (await this.write(name, header, next, message)) return next;
      await new Promise(r => setTimeout(r, 300 + Math.random() * 700));
    }
    throw new StoreError('Someone else kept saving at the same moment. Please try again.', 'conflict');
  }
}

function mergeHeader(base, found) {
  const h = [...base];
  for (const x of found || []) if (x && !h.includes(x)) h.push(x);
  return h;
}

export class LocalStore {
  constructor(prefix = 'fc.demo.') { this.prefix = prefix; this.kind = 'demo'; }
  read(name) {
    const { header } = FILES[name];
    let text = null;
    try { text = localStorage.getItem(this.prefix + name); } catch { /* storage blocked */ }
    if (text == null) return { header, rows: [], missing: true };
    const p = parseCSV(text);
    return { header: mergeHeader(header, p.header), rows: p.rows };
  }
  async checkRepo() { return {}; }
  async loadAll() {
    const out = {}, missing = [];
    for (const n of Object.keys(FILES)) {
      const r = this.read(n);
      out[n] = r.rows;
      if (r.missing) missing.push(n);
    }
    return { data: out, missing };
  }
  async change(name, fn) {
    const { header, rows } = this.read(name);
    const next = fn(rows.map(r => ({ ...r })));
    try { localStorage.setItem(this.prefix + name, toCSV(header, next)); } catch {
      throw new StoreError("This browser won't let the demo save.", 'storage');
    }
    await new Promise(r => setTimeout(r, 150));
    return next;
  }
  clear() { for (const n of Object.keys(FILES)) try { localStorage.removeItem(this.prefix + n); } catch { /* ignore */ } }
}
