// Account page: profile details, usage meter, stats and recent activity.
import { getFb, firebaseConfigured } from './fb.js';

const P = window.WORTHLY_PROFILE || {};
const T = P.t || {};
const $ = (id) => document.getElementById(id);
const fill = (s, m) => String(s || '').replace(/\{(\w+)\}/g, (x, k) => (m[k] != null ? m[k] : x));
const TYPES = ['invoice', 'proposal', 'quote', 'cv', 'letter', 'contract'];
const FIELDS = ['jobTitle', 'phone', 'country', 'website', 'linkedin', 'bio'];
const dayKey = () => { const d = new Date(); return String(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate()); };
const fmtDate = (d) => { try { return new Intl.DateTimeFormat(P.locale, { dateStyle: 'medium', timeStyle: 'short' }).format(d); } catch { return ''; } };
const fmtDay = (d) => { try { return new Intl.DateTimeFormat(P.locale, { dateStyle: 'long' }).format(d); } catch { return ''; } };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const need = $('acc-login'), body = $('acc-body'), status = $('acc-status');
const say = (msg, kind) => { status.textContent = msg || ''; status.dataset.kind = kind || ''; };

async function start() {
  let fb = null;
  try { fb = await getFb(); } catch (e) { console.warn(e); }
  if (!fb) { need.hidden = false; return; }
  fb.A.onAuthStateChanged(fb.auth, (u) => {
    if (!u) { body.hidden = true; need.hidden = false; return; }
    if (!u.emailVerified) { location.href = P.authUrl; return; }
    need.hidden = true; body.hidden = false;
    load(fb, u);
  });
}

async function load(fb, user) {
  const { F, db } = fb;
  $('acc-name').textContent = user.displayName || user.email;
  $('acc-email').textContent = user.email || '';
  $('acc-avatar').textContent = (user.displayName || user.email || '?').charAt(0).toUpperCase();
  $('f-email').value = user.email || '';
  if (user.metadata && user.metadata.creationTime) $('acc-since').textContent = T.memberSince + ' ' + fmtDay(new Date(user.metadata.creationTime));

  // profile doc
  let prof = {};
  try { const s = await F.getDoc(F.doc(db, 'users', user.uid)); if (s.exists()) prof = s.data(); } catch (e) { console.warn(e); }
  $('f-name').value = prof.displayName || user.displayName || '';
  FIELDS.forEach((k) => { $('f-' + k).value = prof[k] || ''; });


  // public page
  const PB = P.pub || {};
  let mySlug = prof.publicSlug || '';
  const pst = (m, k) => { $('pub-status').textContent = m || ''; $('pub-status').dataset.kind = k || ''; };
  $('p-slug').value = mySlug;
  const viewLink = $('p-view');
  const setView = () => { if (mySlug) { viewLink.href = P.uBase + '?s=' + mySlug; viewLink.hidden = false; } };
  setView();
  if (mySlug) {
    try { const ps = await F.getDoc(F.doc(db, 'publicProfiles', mySlug)); if (ps.exists()) { const d = ps.data(); $('p-headline').value = d.headline || ''; $('p-rate').value = d.rate || ''; $('p-contact').value = d.contact || ''; $('p-services').value = d.services || ''; } } catch (e) { console.warn(e); }
  }
  $('public-form').onsubmit = async (ev) => {
    ev.preventDefault(); pst('');
    const slug = $('p-slug').value.trim().toLowerCase();
    if (!/^[a-z0-9-]{3,30}$/.test(slug)) return pst(PB.invalid, 'error');
    const data = { uid: user.uid, name: $('f-name').value.trim() || user.displayName || '', jobTitle: $('f-jobTitle').value.trim(), headline: $('p-headline').value.trim(), services: $('p-services').value.trim(), rate: $('p-rate').value.trim(), contact: $('p-contact').value.trim() };
    try {
      const ref = F.doc(db, 'publicProfiles', slug);
      const ex = await F.getDoc(ref);
      if (ex.exists() && ex.data().uid !== user.uid) return pst(PB.taken, 'error');
      await F.setDoc(ref, data);
      if (mySlug && mySlug !== slug) { try { await F.deleteDoc(F.doc(db, 'publicProfiles', mySlug)); } catch (e) {} }
      await F.updateDoc(F.doc(db, 'users', user.uid), { publicSlug: slug });
      mySlug = slug; setView(); pst(PB.saved, 'success');
    } catch (e) { console.warn(e); pst(PB.taken, 'error'); }
  };

  // today's usage
  let used = 0;
  try { const s = await F.getDoc(F.doc(db, 'users', user.uid, 'usage', dayKey())); if (s.exists()) used = s.data().count || 0; } catch (e) { console.warn(e); }
  const limit = P.limit;
  $('acc-usage').textContent = fill(T.usage, { used, limit });
  $('acc-meter').style.width = Math.min(100, (used / limit) * 100) + '%';
  $('acc-meter-wrap').setAttribute('aria-valuenow', String(used));
  $('acc-meter-wrap').setAttribute('aria-valuemax', String(limit));
  $('acc-meter').dataset.full = used >= limit ? '1' : '';

  // Pro plan (granted from the admin panel)
  try {
    const ps = await F.getDoc(F.doc(db, 'premium', user.uid)); const pd = ps.exists() ? ps.data() : null;
    const un = pd && pd.until && pd.until.toDate ? pd.until.toDate() : null;
    if (pd && (!un || un > new Date())) {
      const lg = document.documentElement.lang, L = { en: ['Pro plan', 'No daily limit. Active until', 'No daily limit. Lifetime access.'], ar: ['خطة Pro', 'بدون حد يومي. فعّالة حتى', 'بدون حد يومي. اشتراك مدى الحياة.'], fr: ['Offre Pro', 'Sans limite quotidienne. Valable jusqu’au', 'Sans limite quotidienne. Accès à vie.'] }[lg] || ['Pro plan', 'No daily limit. Active until', 'No daily limit. Lifetime access.'];
      const h = document.querySelector('.plan-row h2'); if (h) h.textContent = L[0];
      const up = document.querySelector('.plan-row .link-more'); if (up) up.hidden = true;
      $('acc-usage').textContent = un ? L[1] + ' ' + un.toLocaleDateString(P.locale || undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : L[2];
      $('acc-meter-wrap').hidden = true;
    }
  } catch (e) { console.warn(e); }

  // open a saved document again
  const RL = { en: ['Open again', 'Not saved'], ar: ['فتح وتحميل تاني', 'مش محفوظ'], fr: ['Rouvrir', 'Non enregistré'] }[document.documentElement.lang] || ['Open again', 'Not saved'];
  async function reopen(id, b) {
    let w = null; try { w = window.open('', '_blank'); } catch (e) { w = null; }
    try {
      const s = await F.getDoc(F.doc(db, 'users', user.uid, 'documents', id));
      if (!s.exists()) { if (w) w.close(); b.textContent = RL[1]; b.disabled = true; return; }
      const WA = window.WorthlyAccount; if (WA && WA.premiumReady) await WA.premiumReady;
      window.WorthlyDoc.reprint(s.data(), w);
    } catch (e) { if (w) w.close(); console.warn(e); }
  }

  // stats + activity
  const col = F.collection(db, 'users', user.uid, 'activity');
  try {
    const counts = await Promise.all(TYPES.map((t) => F.getCountFromServer(F.query(col, F.where('type', '==', t))).then((r) => r.data().count)));
    const total = counts.reduce((a, b) => a + b, 0);
    $('acc-total').textContent = String(total);
    const box = $('acc-types'); box.textContent = '';
    TYPES.forEach((t, i) => { const d = el('div', 'kpi'); d.appendChild(el('b', 'num', String(counts[i]))); d.appendChild(el('span', '', T.types[t])); box.appendChild(d); });
  } catch (e) { console.warn(e); $('acc-total').textContent = '—'; }
  try {
    const snap = await F.getDocs(F.query(col, F.orderBy('createdAt', 'desc'), F.limit(50)));
    const ul = $('acc-activity'); ul.textContent = '';
    if (snap.empty) ul.appendChild(el('li', 'muted', T.noActivity));
    snap.forEach((d) => {
      const x = d.data(), li = el('li');
      li.appendChild(el('span', 'tag', T.types[x.type] || x.type));
      li.appendChild(el('span', 'a-title', x.title || '—'));
      li.appendChild(el('time', 'muted', x.createdAt && x.createdAt.toDate ? fmtDate(x.createdAt.toDate()) : ''));
      const ob = el('button', 'copy secondary a-open', RL[0]); ob.type = 'button'; ob.onclick = () => reopen(d.id, ob); li.appendChild(ob);
      ul.appendChild(li);
    });
  } catch (e) { console.warn(e); $('acc-activity').textContent = ''; }

  $('profile-form').onsubmit = async (ev) => {
    ev.preventDefault(); say('');
    const name = $('f-name').value.trim();
    const patch = { displayName: name };
    FIELDS.forEach((k) => { patch[k] = $('f-' + k).value.trim(); });
    try {
      if (name !== (user.displayName || '')) await fb.A.updateProfile(user, { displayName: name });
      await F.updateDoc(F.doc(db, 'users', user.uid), patch);
      $('acc-name').textContent = name || user.email;
      $('acc-avatar').textContent = (name || user.email).charAt(0).toUpperCase();
      if (window.WorthlyAccount) { window.WorthlyAccount.profile = null; window.WorthlyAccount.refreshNav(); }
      say(T.saved, 'success');
    } catch (e) { console.warn(e); say(T.saveFailed, 'error'); }
  };
  $('acc-signout').onclick = async () => { await fb.A.signOut(fb.auth); location.href = P.home; };
}
start();
