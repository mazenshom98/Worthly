// Sign-in page. Uses the shared Firebase instance (fb.js). After sign-in the user lands on their profile.
import { getFb, firebaseConfigured } from './fb.js';

const T = window.WORTHLY_AUTH_TEXT || {};
const $ = (id) => document.getElementById(id);
const status = $('auth-status');
const show = (message, kind = 'info') => { status.textContent = message; status.dataset.kind = kind; };
const authFormView = $('auth-form-view'), verifyView = $('auth-verify-view'), userView = $('auth-user-view');
const lang = document.documentElement.lang || 'en';
let mode = 'signup', currentUser = null;

// Only same-site paths are accepted as a return address.
const nextParam = new URLSearchParams(location.search).get('next');
const nextUrl = nextParam && /^\/(?!\/)/.test(nextParam) ? nextParam : `/${lang}/account/`;
const goNext = () => { location.replace(nextUrl); };

function setMode(next) {
  mode = next;
  document.querySelectorAll('.auth-tab').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  $('auth-name-wrap').hidden = mode !== 'signup';
  $('auth-confirm-wrap').hidden = mode !== 'signup';
  $('auth-password').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
  $('auth-submit').textContent = mode === 'signup' ? T.create : T.enter;
  $('auth-switch').textContent = mode === 'signup' ? T.switchLogin : T.switchSignup;
  show('');
}
function showVerification(user) {
  authFormView.hidden = true; userView.hidden = true; verifyView.hidden = false;
  show(T.verifyText);
  currentUser = user;
}
function showSignedIn(user) {
  authFormView.hidden = true; verifyView.hidden = true; userView.hidden = false;
  $('auth-user-email').textContent = user.displayName || user.email || 'Worthly account';
  $('auth-user-state').textContent = T.signed;
  show(T.signed, 'success');
  goNext();
}

const fb = await getFb();
if (!fb) {
  show(T.setup, 'error');
} else {
  const { auth, A } = fb;
  onReady(auth, A);
}

function onReady(auth, A) {
  A.onAuthStateChanged(auth, user => {
    currentUser = user;
    if (!user) { authFormView.hidden = false; verifyView.hidden = true; userView.hidden = true; return; }
    if (!user.emailVerified) showVerification(user); else showSignedIn(user);
  });
  // Complete passwordless email-link sign-in after the user returns from their inbox.
  if (A.isSignInWithEmailLink(auth, location.href)) {
    let email = localStorage.getItem('worthly:emailForSignIn');
    if (!email) email = window.prompt(T.email);
    if (email) A.signInWithEmailLink(auth, email, location.href).then(() => localStorage.removeItem('worthly:emailForSignIn')).catch(e => show(e.message, 'error'));
  }

  document.querySelectorAll('.auth-tab').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('auth-switch').addEventListener('click', () => setMode(mode === 'signup' ? 'login' : 'signup'));
  $('auth-email-form').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('auth-email').value.trim(), password = $('auth-password').value;
    try {
      if (mode === 'signup') {
        if (password !== $('auth-confirm').value) throw new Error('Passwords do not match.');
        const cred = await A.createUserWithEmailAndPassword(auth, email, password);
        const name = $('auth-name').value.trim(); if (name) await A.updateProfile(cred.user, { displayName: name });
        await A.sendEmailVerification(cred.user); showVerification(cred.user);
      } else {
        const cred = await A.signInWithEmailAndPassword(auth, email, password);
        await A.reload(cred.user);
        if (!cred.user.emailVerified) { await A.sendEmailVerification(cred.user); showVerification(cred.user); }
        else showSignedIn(cred.user);
      }
    } catch (err) { show(err.message || 'Authentication failed.', 'error'); }
  });
  $('auth-forgot').addEventListener('click', async () => {
    const email = $('auth-email').value.trim(); if (!email) return show('Enter your email address first.', 'error');
    try { await A.sendPasswordResetEmail(auth, email); show(T.passwordReset, 'success'); } catch (e) { show(e.message, 'error'); }
  });
  $('auth-magic').addEventListener('click', async () => {
    const email = $('auth-email').value.trim(); if (!email) return show('Enter your email address first.', 'error');
    try { await A.sendSignInLinkToEmail(auth, email, { url: location.origin + location.pathname + (nextParam ? '?next=' + encodeURIComponent(nextUrl) : ''), handleCodeInApp: true }); localStorage.setItem('worthly:emailForSignIn', email); show(T.sent, 'success'); } catch (e) { show(e.message, 'error'); }
  });
  $('auth-reload').addEventListener('click', async () => { if (!currentUser) return; await A.reload(currentUser); if (currentUser.emailVerified) showSignedIn(currentUser); else show(T.verifyText, 'error'); });
  $('auth-resend').addEventListener('click', async () => { try { await A.sendEmailVerification(currentUser); show(T.sent, 'success'); } catch (e) { show(e.message, 'error'); } });
  $('auth-signout').addEventListener('click', async () => { await A.signOut(auth); });
  document.querySelectorAll('[data-provider]').forEach(button => button.addEventListener('click', async () => {
    const id = button.dataset.provider;
    const provider = id === 'google' ? new A.GoogleAuthProvider() : id === 'github' ? new A.GithubAuthProvider() : new A.FacebookAuthProvider();
    try {
      const result = await A.signInWithPopup(auth, provider);
      await A.reload(result.user);
      if (!result.user.emailVerified) { await A.sendEmailVerification(result.user); showVerification(result.user); }
      else showSignedIn(result.user);
    } catch (e) { show(e.message || 'Provider sign-in failed.', 'error'); }
  }));
}
