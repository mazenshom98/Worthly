import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getFirestore, doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signOut, onAuthStateChanged,
  reload, updateProfile, GoogleAuthProvider, GithubAuthProvider,
  FacebookAuthProvider, signInWithPopup, sendSignInLinkToEmail,
  isSignInWithEmailLink, signInWithEmailLink
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

const T = window.WORTHLY_AUTH_TEXT || {};
const $ = (id) => document.getElementById(id);
const status = $('auth-status');
const config = window.WORTHLY_FIREBASE_CONFIG || {};
const configured = config.apiKey && !String(config.apiKey).startsWith('YOUR_') && config.projectId && !String(config.projectId).startsWith('YOUR_');
const show = (message, kind='info') => { status.textContent = message; status.dataset.kind = kind; };
const authFormView = $('auth-form-view'), verifyView = $('auth-verify-view'), userView = $('auth-user-view');
let mode = 'signup', auth, db, currentUser = null;
const ADMIN_EMAIL = 'pmworthly@gmail.com';
async function syncUserProfile(user) {
  if (!db || !user) return;
  const provider = (user.providerData || []).map(p => p.providerId).join(', ') || 'password';
  await setDoc(doc(db, 'users', user.uid), { uid:user.uid, email:user.email || '', displayName:user.displayName || '', photoURL:user.photoURL || '', provider, emailVerified:!!user.emailVerified, createdAt:serverTimestamp(), lastLoginAt:serverTimestamp() }, { merge:true });
}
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
  $('auth-user-state').textContent = user.emailVerified ? T.signed : T.verifyText;
  show(T.signed, 'success');
  const adminLink = $('auth-admin-link'); if (adminLink) adminLink.hidden = (user.email || '').toLowerCase() !== ADMIN_EMAIL;
}
if (!configured) {
  show(T.setup, 'error');
} else {
  const app = initializeApp(config); auth = getAuth(app); db = getFirestore(app); auth.languageCode = document.documentElement.lang || 'en';
  onAuthStateChanged(auth, user => {
    currentUser = user;
    if (user) syncUserProfile(user).catch(() => {});
    if (!user) { authFormView.hidden = false; verifyView.hidden = true; userView.hidden = true; return; }
    if (!user.emailVerified) showVerification(user); else showSignedIn(user);
  });
  // Complete passwordless email-link sign-in after the user returns from their inbox.
  if (isSignInWithEmailLink(auth, location.href)) {
    let email = localStorage.getItem('worthly:emailForSignIn');
    if (!email) email = window.prompt(T.email);
    if (email) signInWithEmailLink(auth, email, location.href).then(() => localStorage.removeItem('worthly:emailForSignIn')).catch(e => show(e.message, 'error'));
  }
}
document.querySelectorAll('.auth-tab').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
$('auth-switch').addEventListener('click', () => setMode(mode === 'signup' ? 'login' : 'signup'));
$('auth-email-form').addEventListener('submit', async e => {
  e.preventDefault(); if (!auth) return show(T.setup, 'error');
  const email = $('auth-email').value.trim(), password = $('auth-password').value;
  try {
    if (mode === 'signup') {
      if (password !== $('auth-confirm').value) throw new Error('Passwords do not match.');
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const name = $('auth-name').value.trim(); if (name) await updateProfile(cred.user, { displayName: name });
      await sendEmailVerification(cred.user); showVerification(cred.user);
    } else {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await reload(cred.user);
      if (!cred.user.emailVerified) { await sendEmailVerification(cred.user); showVerification(cred.user); }
      else showSignedIn(cred.user);
    }
  } catch (err) { show(err.message || 'Authentication failed.', 'error'); }
});
$('auth-forgot').addEventListener('click', async () => {
  if (!auth) return show(T.setup, 'error');
  const email = $('auth-email').value.trim(); if (!email) return show('Enter your email address first.', 'error');
  try { await sendPasswordResetEmail(auth, email); show(T.passwordReset, 'success'); } catch(e) { show(e.message, 'error'); }
});
$('auth-magic').addEventListener('click', async () => {
  if (!auth) return show(T.setup, 'error');
  const email = $('auth-email').value.trim(); if (!email) return show('Enter your email address first.', 'error');
  try { await sendSignInLinkToEmail(auth, email, { url: location.origin + location.pathname, handleCodeInApp: true }); localStorage.setItem('worthly:emailForSignIn', email); show(T.sent, 'success'); } catch(e) { show(e.message, 'error'); }
});
$('auth-reload').addEventListener('click', async () => { if (!currentUser) return; await reload(currentUser); if (currentUser.emailVerified) showSignedIn(currentUser); else show(T.verifyText, 'error'); });
$('auth-resend').addEventListener('click', async () => { try { await sendEmailVerification(currentUser); show(T.sent, 'success'); } catch(e) { show(e.message, 'error'); } });
$('auth-signout').addEventListener('click', async () => { if (auth) await signOut(auth); });
document.querySelectorAll('[data-provider]').forEach(button => button.addEventListener('click', async () => {
  if (!auth) return show(T.setup, 'error');
  const id = button.dataset.provider;
  let provider;
  if (id === 'google') provider = new GoogleAuthProvider();
  if (id === 'github') provider = new GithubAuthProvider();
  if (id === 'facebook') provider = new FacebookAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    await reload(result.user);
    if (!result.user.emailVerified) { await sendEmailVerification(result.user); showVerification(result.user); }
    else showSignedIn(result.user);
  } catch(e) { show(e.message || 'Provider sign-in failed.', 'error'); }
}));
