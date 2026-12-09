// Loaded on every page. Shows the signed-in user's name in the header, and enforces the daily export limit.
import { getFb, firebaseConfigured } from './fb.js';

const W = window.WORTHLY || {};
const T = W.i18n || {};
const LIMIT = W.limit || 10, GUEST_LIMIT = W.guestLimit || 3;
const HINT = 'worthly:u';
const safe = (fn, d = null) => { try { return fn(); } catch { return d; } };
const dayKey = () => { const d = new Date(); return String(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()); };
const fill = (s, m) => String(s || '').replace(/\{(\w+)\}/g, (x, k) => (m[k] != null ? m[k] : x));

const A = window.WorthlyAccount = { LIMIT, GUEST_LIMIT, current: null, profile: null, premium: null, premiumReady: Promise.resolve() };

/* ---------- header user chip ---------- */
const authLink = document.querySelector('.nav-auth');
let menu = null;
function firstName(u) {
  const n = (u.n || u.displayName || '').trim();
  return n ? n.split(/\s+/)[0] : String(u.e || u.email || 'Worthly').split('@')[0];
}
function renderNav(u) {
  if (!authLink) return;
  if (menu) { menu.remove(); menu = null; }
  authLink.hidden = !!u;
  if (!u) return;
  const name = firstName(u);
  menu = document.createElement('div');
  menu.className = 'user-menu';
  menu.innerHTML = '<button type="button" class="user-chip" aria-haspopup="menu" aria-expanded="false"><span class="avatar"></span><span class="uname"></span><svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="user-pop" role="menu" hidden><a role="menuitem" class="up-profile"></a><button type="button" role="menuitem" class="up-out"></button></div>';
  if (A.premium) { const b = document.createElement('span'); b.className = 'pro-badge'; b.textContent = 'PRO'; menu.querySelector('.uname').after(b); }
  menu.querySelector('.avatar').textContent = name.charAt(0).toUpperCase();
  menu.querySelector('.uname').textContent = name;
  const prof = menu.querySelector('.up-profile'); prof.textContent = (T.nav && T.nav.profile) || 'My profile'; prof.href = (W.base || '/en/') + 'account/';
  menu.querySelector('.up-out').textContent = (T.nav && T.nav.signout) || 'Sign out';
  const chip = menu.querySelector('.user-chip'), pop = menu.querySelector('.user-pop');
  const close = () => { pop.hidden = true; chip.setAttribute('aria-expanded', 'false'); };
  chip.addEventListener('click', (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; chip.setAttribute('aria-expanded', String(!pop.hidden)); });
  document.addEventListener('click', (e) => { if (!menu || !menu.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  menu.querySelector('.up-out').addEventListener('click', async () => { const fb = await getFb(); if (fb) await fb.A.signOut(fb.auth); location.href = W.base || '/'; });
  authLink.after(menu);
}
A.refreshNav = () => { if (A.current) renderNav({ n: A.current.displayName, e: A.current.email }); };

// Instant render from the cached hint, so the header never flashes "Log in" for a signed-in user.
const hint = safe(() => JSON.parse(localStorage.getItem(HINT) || 'null'));
if (hint) renderNav(hint);

/* ---------- auth state ---------- */
let authReady;
async function syncProfile(user, fb) {
  const key = 'worthly:synced:' + user.uid;
  if (safe(() => sessionStorage.getItem(key))) return;
  const { F, db } = fb;
  const ref = F.doc(db, 'users', user.uid);
  const snap = await F.getDoc(ref);
  const provider = (user.providerData || []).map((p) => p.providerId).join(', ') || 'password';
  if (!snap.exists()) {
    await F.setDoc(ref, { uid: user.uid, email: user.email || '', displayName: user.displayName || '', photoURL: user.photoURL || '', provider, emailVerified: !!user.emailVerified, createdAt: F.serverTimestamp(), lastLoginAt: F.serverTimestamp() });
  } else {
    const d = snap.data();
    const patch = { emailVerified: !!user.emailVerified, provider, lastLoginAt: F.serverTimestamp() };
    if (!d.displayName && user.displayName) patch.displayName = user.displayName;
    if (!d.photoURL && user.photoURL) patch.photoURL = user.photoURL;
    await F.updateDoc(ref, patch);
  }
  safe(() => sessionStorage.setItem(key, '1'));
}
async function loadPremium(user, fb) {
  try {
    const s = await fb.F.getDoc(fb.F.doc(fb.db, 'premium', user.uid));
    const d = s.exists() ? s.data() : null;
    const until = d && d.until && d.until.toMillis ? d.until.toMillis() : null;
    A.premium = d && (until === null || until > Date.now()) ? { until } : null;
  } catch { A.premium = null; }
  A.refreshNav();
  document.dispatchEvent(new CustomEvent('worthly:premium'));
}
export function ensureAuth() {
  if (authReady) return authReady;
  authReady = getFb().then((fb) => new Promise((resolve) => {
    if (!fb) { renderNav(null); return resolve(null); }
    let first = true;
    fb.A.onAuthStateChanged(fb.auth, (u) => {
      const ok = u && u.emailVerified ? u : null;
      A.current = ok;
      if (ok) {
        safe(() => localStorage.setItem(HINT, JSON.stringify({ n: ok.displayName || '', e: ok.email || '' })));
        renderNav({ n: ok.displayName, e: ok.email });
        syncProfile(ok, fb).catch(() => {});
        A.premiumReady = loadPremium(ok, fb);
      } else {
        A.premium = null;
        safe(() => localStorage.removeItem(HINT));
        renderNav(null);
      }
      document.dispatchEvent(new CustomEvent('worthly:user', { detail: { user: ok } }));
      if (first) { first = false; resolve(ok); }
    });
  })).catch(() => null);
  return authReady;
}
A.ensureAuth = ensureAuth;

// Visitors with no cached hint don't pay for the Firebase download until they export or open an account page.
if (hint || /\/(auth|account)\/$/.test(location.pathname)) ensureAuth();

/* ---------- profile (for pre-filling tools) ---------- */
A.getProfile = async () => {
  if (A.profile) return A.profile;
  const user = await ensureAuth(); if (!user) return null;
  const fb = await getFb();
  try {
    const s = await fb.F.getDoc(fb.F.doc(fb.db, 'users', user.uid));
    A.profile = s.exists() ? s.data() : {};
  } catch { A.profile = {}; }
  A.profile.displayName = A.profile.displayName || user.displayName || '';
  A.profile.email = A.profile.email || user.email || '';
  return A.profile;
};
A.displayName = () => (A.current && A.current.displayName) || (hint && hint.n) || '';

/* ---------- daily quota ---------- */
function localCount(bucket, limit) {
  const k = 'worthly:quota:' + bucket, d = dayKey();
  const s = safe(() => JSON.parse(localStorage.getItem(k) || 'null')) || {};
  const used = s.d === d ? s.c : 0;
  return {
    used, limit,
    bump() { safe(() => localStorage.setItem(k, JSON.stringify({ d, c: used + 1 }))); },
  };
}
function result(ok, used, limit, guest) { return { ok, used, limit, remaining: Math.max(0, limit - used), guest: !!guest }; }

A.consume = async function (kind, title) {
  const user = await ensureAuth();
  if (!user) {
    const g = localCount('guest', GUEST_LIMIT);
    if (g.used >= g.limit) return result(false, g.used, g.limit, true);
    g.bump();
    return result(true, g.used + 1, g.limit, true);
  }
  try {
    const fb = await getFb(); const { F, db } = fb; const key = dayKey();
    await A.premiumReady;
    if (A.premium) {   // Pro: no daily limit, activity is still logged
      const pRef = F.doc(F.collection(db, 'users', user.uid, 'activity'));
      F.setDoc(pRef, { type: kind, title: String(title || '').slice(0, 120), lang: W.lang || 'en', createdAt: F.serverTimestamp() }).catch(() => {});
      return { ok: true, used: 0, limit: 0, remaining: 0, guest: false, pro: true, actId: pRef.id };
    }
    const usageRef = F.doc(db, 'users', user.uid, 'usage', key);
    const actRef = F.doc(F.collection(db, 'users', user.uid, 'activity'));
    const out = await F.runTransaction(db, async (tx) => {
      const s = await tx.get(usageRef);
      const c = s.exists() ? (s.data().count || 0) : 0;
      if (c >= LIMIT) return { ok: false, used: c };
      tx.set(usageRef, { count: c + 1, day: Number(key) });
      tx.set(actRef, { type: kind, title: String(title || '').slice(0, 120), lang: W.lang || 'en', createdAt: F.serverTimestamp() });
      return { ok: true, used: c + 1 };
    });
    return Object.assign(result(out.ok, out.used, LIMIT, false), { actId: actRef.id });
  } catch (e) {
    // Firestore unreachable or rules not published yet: fall back to a local counter so exports still work.
    console.warn('Worthly: quota check fell back to local counter', e && e.code);
    const l = localCount('u:' + user.uid, LIMIT);
    if (l.used >= l.limit) return result(false, l.used, l.limit, false);
    l.bump();
    return result(true, l.used + 1, l.limit, false);
  }
};

// Keeps a copy of the exported document so it can be opened again from the profile page.
A.saveDoc = async function (id, o) {
  try {
    const user = A.current; if (!user || !id || !o || String(o.html || '').length > 300000 || String(o.css || '').length > 20000) return;
    const { F, db } = await getFb();
    await F.setDoc(F.doc(db, 'users', user.uid, 'documents', id), { kind: o.kind, title: String(o.title || '').slice(0, 120), html: String(o.html || ''), css: String(o.css || ''), lang: o.lang || W.lang || 'en', dir: o.dir || W.dir || 'ltr', createdAt: F.serverTimestamp() });
  } catch (e) { console.warn('Worthly: could not save a copy', e && e.code); }
};

A.usage = async function () {
  const user = await ensureAuth();
  if (!user) { const g = localCount('guest', GUEST_LIMIT); return result(true, g.used, g.limit, true); }
  try {
    const fb = await getFb();
    const s = await fb.F.getDoc(fb.F.doc(fb.db, 'users', user.uid, 'usage', dayKey()));
    return result(true, s.exists() ? (s.data().count || 0) : 0, LIMIT, false);
  } catch { const l = localCount('u:' + user.uid, LIMIT); return result(true, l.used, l.limit, false); }
};
