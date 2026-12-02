import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { ref, get, update, set, remove } from 'firebase/database';

const env = await initializeTestEnvironment({ projectId: 'demo-teamplus',
  database: { host: '127.0.0.1', port: 9000, rules: readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8') } });
const google = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'google.com' } }).database();
const anonDb = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).database();
const T = google('teacherA'), T2 = google('teacherB'), A = anonDb('anonYoni'), B = anonDb('anonNoa'), X = anonDb('anonEvil');
const C = 'K7M2', now = { '.sv': 'timestamp' };
let pass = 0, fail = 0;
async function t(name, p) { try { await p; pass++; console.log('  ok  ', name); } catch (e) { fail++; console.log('  FAIL', name, '-', e.message.split('\n')[0]); } }

console.log('יצירת כיתה');
await t('מורה עם Google יוצר/ת כיתה', assertSucceeds(update(ref(T), {
  [`classes/${C}/meta`]: { name: 'ו׳2', createdAt: now, mode: 'regular' }, [`classes/${C}/teachers/teacherA`]: true,
  [`classes/${C}/content`]: { welcome: 'שלום', tags: ['הקשבה'] }, [`teacherIndex/teacherA/${C}`]: true })));
await t('משתמש אנונימי לא יכול ליצור כיתה', assertFails(update(ref(X), {
  [`classes/ZZZZ/meta`]: { name: 'x' }, [`classes/ZZZZ/teachers/anonEvil`]: true })));
await t('מורה אחר לא יכול להשתלט על כיתה קיימת', assertFails(set(ref(T2, `classes/${C}/teachers/teacherB`), true)));
await t('מורה אחר לא יכול לדרוס meta', assertFails(set(ref(T2, `classes/${C}/meta`), { name: 'גנוב' })));

console.log('הוספת תלמידים');
await t('המורה מוסיף/ה תלמידים', assertSucceeds(update(ref(T), {
  [`classes/${C}/students/s1`]: { name: 'יוני' }, [`classes/${C}/pins/s1`]: '1234', [`classes/${C}/pinIndex/1234`]: 's1',
  [`classes/${C}/students/s2`]: { name: 'נועה' }, [`classes/${C}/pins/s2`]: '5678', [`classes/${C}/pinIndex/5678`]: 's2' })));
await t('אנונימי לא יכול להוסיף תלמיד', assertFails(set(ref(X, `classes/${C}/students/s9`), { name: 'מזויף' })));

console.log('כניסת תלמיד');
await t('אנונימי קורא שם כיתה', assertSucceeds(get(ref(X, `classes/${C}/meta`))));
await t('אנונימי בלי כניסה לא קורא את רשימת התלמידים', assertFails(get(ref(X, `classes/${C}/students`))));
await t('אף תלמיד לא קורא את הקודים האישיים', assertFails(get(ref(X, `classes/${C}/pins`))));
await t('אי אפשר לקבל את כל רשימת הקודים', assertFails(get(ref(X, `classes/${C}/pinIndex`))));
await t('קוד נכון מחזיר את מזהה התלמיד', assertSucceeds(get(ref(A, `classes/${C}/pinIndex/1234`))));
await t('כניסה עם קוד וזהות תואמים', assertSucceeds(set(ref(A, `classes/${C}/sessions/anonYoni`), { sid: 's1', pin: '1234', at: now })));
await t('התחזות: קוד של יוני עם זהות של נועה', assertFails(set(ref(X, `classes/${C}/sessions/anonEvil`), { sid: 's2', pin: '1234' })));
await t('אי אפשר לכתוב כניסה בשם משתמש אחר', assertFails(set(ref(X, `classes/${C}/sessions/anonYoni`), { sid: 's1', pin: '1234' })));
await t('נועה נכנסת', assertSucceeds(set(ref(B, `classes/${C}/sessions/anonNoa`), { sid: 's2', pin: '5678', at: now })));

console.log('קריאה של תלמיד');
await t('תלמיד קורא שמות בני הכיתה', assertSucceeds(get(ref(A, `classes/${C}/students`))));
await t('תלמיד קורא תוכן', assertSucceeds(get(ref(A, `classes/${C}/content`))));
await t('תלמיד לא קורא קודים', assertFails(get(ref(A, `classes/${C}/pins`))));
await t('תלמיד לא קורא את כל הכיתה', assertFails(get(ref(A, `classes/${C}`))));
await t('תלמיד לא קורא כניסות של אחרים', assertFails(get(ref(A, `classes/${C}/sessions/anonNoa`))));

console.log('תודות');
const th = (id, from, to, extra = {}) => ({ id, from, to, tag: 'הקשבה', text: 'תודה', at: now, ...extra });
await t('יוני שולח/ת תודה לנועה', assertSucceeds(update(ref(A), { [`classes/${C}/inbox/s2/t1`]: th('t1', 's1', 's2'), [`classes/${C}/outbox/s1/t1`]: th('t1', 's1', 's2') })));
await t('נועה קוראת את התודות שלה', assertSucceeds(get(ref(B, `classes/${C}/inbox/s2`))));
await t('יוני לא קורא/ת תודות של נועה', assertFails(get(ref(A, `classes/${C}/inbox/s2`))));
await t('יוני קורא/ת את התודות ששלח/ה', assertSucceeds(get(ref(A, `classes/${C}/outbox/s1`))));
await t('התחזות: יוני שולח/ת בשם נועה', assertFails(update(ref(A), { [`classes/${C}/inbox/s1/t2`]: th('t2', 's2', 's1'), [`classes/${C}/outbox/s2/t2`]: th('t2', 's2', 's1') })));
await t('אי אפשר לשלוח תודה לעצמך', assertFails(update(ref(A), { [`classes/${C}/inbox/s1/t3`]: th('t3', 's1', 's1'), [`classes/${C}/outbox/s1/t3`]: th('t3', 's1', 's1') })));
await t('אי אפשר לערוך תודה קיימת', assertFails(set(ref(A, `classes/${C}/inbox/s2/t1`), th('t1', 's1', 's2', { text: 'שונה' }))));
await t('אי אפשר למחוק תודה', assertFails(remove(ref(A, `classes/${C}/inbox/s2/t1`))));
await t('טקסט ארוך מדי נדחה', assertFails(update(ref(A), { [`classes/${C}/inbox/s2/t4`]: th('t4', 's1', 's2', { text: 'א'.repeat(141) }), [`classes/${C}/outbox/s1/t4`]: th('t4', 's1', 's2', { text: 'א'.repeat(141) }) })));
await t('outbox בלי inbox תואם נדחה', assertFails(set(ref(A, `classes/${C}/outbox/s1/t5`), th('t5', 's1', 's2'))));
await t('תלמיד לא משנה תוכן', assertFails(set(ref(A, `classes/${C}/content/welcome`), 'נפרצתם')));

console.log('מורה');
await t('המורה קורא/ת הכול', assertSucceeds(get(ref(T, `classes/${C}`))));
await t('מורה אחר לא קורא את הכיתה', assertFails(get(ref(T2, `classes/${C}/students`))));
await t('המורה משנה תוכן', assertSucceeds(set(ref(T, `classes/${C}/content/welcome`), 'שבוע טוב')));
await t('המורה רואה רק את הכיתות שלו', assertFails(get(ref(T2, `teacherIndex/teacherA`))));

console.log('ביטול גישה');
await t('המורה מאפס/ת את הקוד של יוני', assertSucceeds(update(ref(T), { [`classes/${C}/pins/s1`]: '4321', [`classes/${C}/pinIndex/4321`]: 's1', [`classes/${C}/pinIndex/1234`]: null })));
await t('אחרי איפוס: יוני כבר לא קורא/ת', assertFails(get(ref(A, `classes/${C}/students`))));
await t('אחרי איפוס: יוני כבר לא שולח/ת תודות', assertFails(update(ref(A), { [`classes/${C}/inbox/s2/t6`]: th('t6', 's1', 's2'), [`classes/${C}/outbox/s1/t6`]: th('t6', 's1', 's2') })));
await t('יוני נכנס/ת שוב עם הקוד החדש', assertSucceeds(set(ref(A, `classes/${C}/sessions/anonYoni`), { sid: 's1', pin: '4321', at: now })));
await t('המורה מסיר/ה את נועה', assertSucceeds(update(ref(T), { [`classes/${C}/students/s2`]: null, [`classes/${C}/pins/s2`]: null, [`classes/${C}/pinIndex/5678`]: null })));
await t('אחרי הסרה: נועה כבר לא קוראת', assertFails(get(ref(B, `classes/${C}/inbox/s2`))));
await t('אי אפשר לשלוח תודה לתלמיד/ה שהוסר/ה', assertFails(update(ref(A), { [`classes/${C}/inbox/s2/t7`]: th('t7', 's1', 's2'), [`classes/${C}/outbox/s1/t7`]: th('t7', 's1', 's2') })));
await t('שדה לא מוכר נדחה', assertFails(set(ref(T, `classes/${C}/junk`), 1)));

console.log(`\n${pass} עברו, ${fail} נכשלו`);
await env.cleanup(); process.exit(fail ? 1 : 0);
