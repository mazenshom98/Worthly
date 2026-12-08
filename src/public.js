// Public freelancer page: /{lang}/u/?s=name  (reads publicProfiles/{name} from Firestore)
import { getFb } from './fb.js';
const $ = (id) => document.getElementById(id);
const slug = (new URLSearchParams(location.search).get('s') || location.hash.slice(1) || '').toLowerCase();
const missing = () => { $('pub-card').hidden = true; $('pub-missing').hidden = false; };
(async () => {
  if (!/^[a-z0-9-]{3,30}$/.test(slug)) return missing();
  let fb = null; try { fb = await getFb(); } catch (e) {}
  if (!fb) return missing();
  try {
    const s = await fb.F.getDoc(fb.F.doc(fb.db, 'publicProfiles', slug));
    if (!s.exists()) return missing();
    const d = s.data();
    $('pub-name').textContent = d.name || slug; $('pub-av').textContent = (d.name || slug).charAt(0).toUpperCase();
    $('pub-job').textContent = d.jobTitle || ''; $('pub-head').textContent = d.headline || '';
    const ul = $('pub-services'); ul.textContent = '';
    String(d.services || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).forEach((x) => { const li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
    $('pub-rate').textContent = d.rate || '';
    const c = String(d.contact || '').trim(), a = $('pub-contact');
    if (/^https?:\/\//i.test(c)) a.href = c; else if (/@/.test(c)) a.href = 'mailto:' + c; else a.hidden = true;
    document.title = (d.name || slug) + ' – Worthly';
    $('pub-card').hidden = false;
  } catch (e) { missing(); }
})();
