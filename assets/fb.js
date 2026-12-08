// Lazy Firebase loader shared by every Worthly script. Returns null when Firebase is not configured.
// Import it as './fb.js' (no query string) so all modules share one Firebase instance.
let ready;
export function firebaseConfigured() {
  const c = window.WORTHLY_FIREBASE_CONFIG || {};
  return !!(c.apiKey && !String(c.apiKey).startsWith('YOUR_') && c.projectId && !String(c.projectId).startsWith('YOUR_'));
}
export function getFb() {
  if (ready) return ready;
  ready = (async () => {
    if (!firebaseConfigured()) return null;
    const B = 'https://www.gstatic.com/firebasejs/10.14.1/';
    const [appM, authM, fsM] = await Promise.all([
      import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js'),
    ]);
    const app = appM.initializeApp(window.WORTHLY_FIREBASE_CONFIG);
    const auth = authM.getAuth(app);
    auth.languageCode = document.documentElement.lang || 'en';
    return { app, auth, db: fsM.getFirestore(app), A: authM, F: fsM };
  })();
  return ready;
}
