// בוחר את שכבת הנתונים: Firebase אם הוגדר, אחרת מצב הדגמה.
// ?demo בכתובת מפעיל תמיד מצב הדגמה, בלי לגעת בנתוני הכיתה (לפי האפיון).
import { firebaseConfig } from './config.js';

// ?emulator עובד רק במחשב המפתח (localhost), לבדיקות מול Firebase Emulator
const params = new URLSearchParams(location.search);
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
export const useEmulator = isLocal && params.has('emulator');
const EMULATOR_CONFIG = { apiKey: 'demo-key', projectId: 'demo-teamplus', databaseURL: 'http://127.0.0.1:9000?ns=demo-teamplus' };
export const isDemo = !useEmulator && (params.has('demo') || !firebaseConfig);

let storePromise;
export function getStore() {
  storePromise ??= isDemo
    ? import('./store-demo.js').then(m => m.createDemoStore())
    : import('./store-firebase.js').then(m => m.createFirebaseStore(useEmulator ? EMULATOR_CONFIG : firebaseConfig, useEmulator));
  return storePromise;
}

// קוד כיתה: 4 תווים בלי תווים שקל לבלבל (O/0, I/1, L)
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const randomClassCode = () => Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
export const randomPin = taken => { let p; do { p = String(Math.floor(Math.random() * 10000)).padStart(4, '0'); } while (taken.has(p)); return p; };

export const DEFAULT_CONTENT = {
  welcome: 'ברוכים הבאים לצוות+! כאן נלמד לעבוד יחד, ולגלות מה כל אחד מביא לצוות.',
  tags: ['רעיון שלא חשבתי עליו', 'עזרה כשנתקעתי', 'משוב שעזר לי', 'הקשבה'],
};
