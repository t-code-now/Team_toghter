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


console.log('שלבי המסע (כיתה נפרדת)');
const Q = 'Q9Q9', A2 = anonDb('a1'), B2 = anonDb('a2'), C2 = anonDb('a3');
await t('המורה יוצר/ת כיתה שנייה עם 3 תלמידים, צוות וזוג', assertSucceeds((async () => {
  await update(ref(T), { [`classes/${Q}/meta`]: { name: 'ז׳1', stage: 4, mode: 'regular' }, [`classes/${Q}/teachers/teacherA`]: true, [`classes/${Q}/content`]: { welcome: '', tags: ['הקשבה'] } });
  await update(ref(T), { [`classes/${Q}/students/s1`]: { name: 'א' }, [`classes/${Q}/students/s2`]: { name: 'ב' }, [`classes/${Q}/students/s3`]: { name: 'ג' },
    [`classes/${Q}/pins/s1`]: '1111', [`classes/${Q}/pins/s2`]: '2222', [`classes/${Q}/pins/s3`]: '3333',
    [`classes/${Q}/pinIndex/1111`]: 's1', [`classes/${Q}/pinIndex/2222`]: 's2', [`classes/${Q}/pinIndex/3333`]: 's3',
    [`classes/${Q}/groups/g1`]: { name: 'גשר', members: { s1: 'research', s2: 'writing' } }, [`classes/${Q}/groups/g2`]: { name: 'גל', members: { s3: 'organize' } },
    [`classes/${Q}/groupOf/s1`]: 'g1', [`classes/${Q}/groupOf/s2`]: 'g1', [`classes/${Q}/groupOf/s3`]: 'g2',
    [`classes/${Q}/game`]: { id: 'w1', level: 'regular', active: true, pairs: { p0: { m: { s1: 0, s2: 1 } } } },
    [`classes/${Q}/notes/s1`]: 'כל הכבוד' });
  await set(ref(A2, `classes/${Q}/sessions/a1`), { sid: 's1', pin: '1111' });
  await set(ref(B2, `classes/${Q}/sessions/a2`), { sid: 's2', pin: '2222' });
  await set(ref(C2, `classes/${Q}/sessions/a3`), { sid: 's3', pin: '3333' });
})()));
await t('תלמיד/ה לא משנה את שלב הכיתה', assertFails(set(ref(A2, `classes/${Q}/meta/stage`), 6)));
await t('תלמיד/ה שומר/ת פרופיל חוזקות של עצמו/ה', assertSucceeds(update(ref(A2), { [`classes/${Q}/profiles/s1/scores/research`]: 80, [`classes/${Q}/profiles/s1/at`]: now })));
await t('ציון לא חוקי בפרופיל נדחה', assertFails(set(ref(A2, `classes/${Q}/profiles/s1/scores/research`), 500)));
await t('אי אפשר לכתוב פרופיל של מישהו אחר', assertFails(set(ref(A2, `classes/${Q}/profiles/s2/scores/research`), 10)));
await t('אי אפשר לקרוא פרופיל של מישהו אחר', assertFails(get(ref(B2, `classes/${Q}/profiles/s1`))));
await t('המורה קורא/ת את כל הפרופילים', assertSucceeds(get(ref(T, `classes/${Q}/profiles`))));
await t('תלמיד/ה קורא/ת את הצוותים', assertSucceeds(get(ref(A2, `classes/${Q}/groups`))));
await t('תלמיד/ה לא משנה צוותים', assertFails(set(ref(A2, `classes/${Q}/groupOf/s3`), 'g1')));
await t('חבר/ת צוות מוסיף/ה משימה', assertSucceeds(set(ref(A2, `classes/${Q}/tasks/g1/k1`), { t: 'לחקור', owner: 's1', str: 'research', col: 'review', at: now })));
await t('מי שלא בצוות לא קורא את הלוח', assertFails(get(ref(C2, `classes/${Q}/tasks/g1`))));
await t('מי שלא בצוות לא כותב בלוח', assertFails(set(ref(C2, `classes/${Q}/tasks/g1/k2`), { t: 'x', col: 'todo' })));
await t('אי אפשר לסמן "בוצע" למשימה שלך עם משוב מעצמך', assertFails(update(ref(A2, `classes/${Q}/tasks/g1/k1`), { col: 'done', fb: { from: 's1', text: 'מעולה' } })));
await t('חבר/ה אחר/ת נותן/ת משוב ומסמן/ת "בוצע"', assertSucceeds(update(ref(B2, `classes/${Q}/tasks/g1/k1`), { col: 'done', fb: { from: 's2', text: 'ברור' }, doneAt: now })));
await t('חניון רעיונות: כותבים בשם עצמך', assertSucceeds(set(ref(A2, `classes/${Q}/parking/g1/n1`), { from: 's1', text: 'דגם', at: now })));
await t('חניון רעיונות: לא בשם מישהו אחר', assertFails(set(ref(A2, `classes/${Q}/parking/g1/n2`), { from: 's2', text: 'דגם', at: now })));
await t('החלטה בצוות', assertSucceeds(set(ref(B2, `classes/${Q}/decisions/g1/d1`), { q: 'שם?', by: 's2', ideas: { s2: 'גשר' } })));
await t('בן/בת הזוג כותב/ת בצ\'אט המשחק', assertSucceeds(set(ref(A2, `classes/${Q}/play/p0/chat/0/m1`), { from: 's1', text: 'כוכב', at: now })));
await t('מי שלא בזוג לא קורא את המשחק', assertFails(get(ref(C2, `classes/${Q}/play/p0`))));
await t('מי שלא בזוג לא כותב במשחק', assertFails(set(ref(C2, `classes/${Q}/play/p0/built/0/3`), 'star:blue')));
await t('תוצאה במשחק נשמרת לעצמך', assertSucceeds(set(ref(A2, `classes/${Q}/results/s1/w1`), { score: 70, at: now })));
await t('אי אפשר לשמור תוצאה למישהו אחר', assertFails(set(ref(A2, `classes/${Q}/results/s2/w1`), { score: 100 })));
await t('חבר/ת צוות רואה את התוצאות (למדד הצוות)', assertSucceeds(get(ref(B2, `classes/${Q}/results/s1`))));
await t('מי שלא בצוות לא רואה את התוצאות', assertFails(get(ref(C2, `classes/${Q}/results/s1`))));
await t('חבר/ת צוות רואה תודות של חבר/ת הצוות (קיר ההוקרה)', assertSucceeds(get(ref(B2, `classes/${Q}/inbox/s1`))));
await t('מי שלא בצוות לא רואה את התודות', assertFails(get(ref(C2, `classes/${Q}/inbox/s1`))));
await t('תלמיד/ה בוחר/ת אתגר', assertSucceeds(set(ref(A2, `classes/${Q}/challenge/s1`), { kind: 'role', title: 'להיות החוקר', role: 'research', at: now })));
await t('אי אפשר לקרוא אתגר של אחרים', assertFails(get(ref(B2, `classes/${Q}/challenge/s1`))));
await t('תלמיד/ה קורא/ת את ההערה מהמורה', assertSucceeds(get(ref(A2, `classes/${Q}/notes/s1`))));
await t('תלמיד/ה לא כותב/ת הערה לעצמו/ה', assertFails(set(ref(A2, `classes/${Q}/notes/s1`), 'מצוין')));
await t('תלמיד/ה לא קורא/ת היסטוריית צוותים', assertFails(get(ref(A2, `classes/${Q}/history`))));
await t('חבר/ת צוות מסמן/ת תוצר כהושלם', assertSucceeds(set(ref(A2, `classes/${Q}/deliver/g1/0`), true)));
await t('חבר/ת צוות רואה את סימוני התוצרים', assertSucceeds(get(ref(B2, `classes/${Q}/deliver/g1`))));
await t('מי שלא בצוות לא מסמן תוצר', assertFails(set(ref(C2, `classes/${Q}/deliver/g1/1`), true)));
await t('מי שלא בצוות לא רואה את הסימונים', assertFails(get(ref(C2, `classes/${Q}/deliver/g1`))));
await t('תלמיד/ה בוחר/ת חוזקה לפרויקט הבא', assertSucceeds(set(ref(A2, `classes/${Q}/challenge/s1`), { kind: 'role', role: 'writing', from: 'research', title: 'לאתגר את עצמי', partner: true, at: now })));
await t('המורה מעדכן/ת ניסיון בתפקיד בפרופיל', assertSucceeds(set(ref(T, `classes/${Q}/profiles/s1/xp/research`), 1)));
await t('תלמיד/ה לא משנה לעצמו/ה ניסיון בתפקיד', assertFails(set(ref(A2, `classes/${Q}/profiles/s1/xp/research`), 50)));
await t('תלמיד/ה עדיין מעדכן/ת ציון באבחון כשיש ניסיון', assertSucceeds(set(ref(A2, `classes/${Q}/profiles/s1/scores/writing`), 70)));
await t('המורה שומר/ת פרויקט בארכיון', assertSucceeds(set(ref(T, `classes/${Q}/archive/p1`), { project: { name: 'א' }, at: 1 })));
await t('תלמיד/ה לא קורא/ת את הארכיון', assertFails(get(ref(A2, `classes/${Q}/archive`))));
await t('ערך לא חוקי בסימון נדחה', assertFails(set(ref(A2, `classes/${Q}/deliver/g1/2`), 'כן')));
await t('חבר/ת צוות מוחק/ת משימה של הצוות', assertSucceeds(set(ref(A2, `classes/${Q}/tasks/g1/k9`), { t: 'זמני', owner: 's1', str: 'research', col: 'todo' }).then(() => remove(ref(A2, `classes/${Q}/tasks/g1/k9`)))));

console.log(`\n${pass} עברו, ${fail} נכשלו`);
await env.cleanup(); process.exit(fail ? 1 : 0);
