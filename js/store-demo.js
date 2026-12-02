// מצב הדגמה: אותו ממשק כמו Firebase, אבל הנתונים נשמרים רק בדפדפן הזה.
// שתי לשוניות באותו דפדפן (מורה ותלמיד) מסתנכרנות ביניהן, כדי שאפשר לבדוק את הזרימה המלאה.
import { DEFAULT_CONTENT, randomClassCode, randomPin } from './store.js';

const KEY = 'teamplus-demo-v1';
const TEACHER = { uid: 'demo-teacher', name: 'המורה (הדגמה)' };
const NAMES = ['יוני', 'נועה', 'איתי', 'מאיה', 'שירה', 'עומר', 'תמר', 'דניאל', 'אריאל', 'ליה', 'רועי', 'הדר', 'אלון', 'יעל', 'נדב', 'רוני'];

function seed() {
  const now = Date.now(), students = {}, pins = {}, pinIndex = {};
  const fixed = ['1234', '2345', '3456', '4567'];
  const taken = new Set(fixed);
  NAMES.forEach((name, i) => {
    const sid = 's' + (i + 1), pin = fixed[i] || randomPin(taken);
    taken.add(pin); students[sid] = { name, createdAt: now - 30 * 864e5 }; pins[sid] = pin; pinIndex[pin] = sid;
  });
  const t = (id, from, to, tag, text, daysAgo) => ({ id, from, to, tag, text, at: now - daysAgo * 864e5 });
  const list = [t('t1', 's2', 's1', DEFAULT_CONTENT.tags[0], 'רעיון המפה היה שלך, בלעדיו לא היינו מסתדרים', 1),
                t('t2', 's3', 's1', DEFAULT_CONTENT.tags[1], 'סידרת לנו את הלוח', 2),
                t('t3', 's1', 's2', DEFAULT_CONTENT.tags[1], 'עזרת לי לסדר את השקפים', 2),
                t('t4', 's4', 's2', DEFAULT_CONTENT.tags[0], '', 3)];
  const inbox = {}, outbox = {};
  list.forEach(x => { (inbox[x.to] ||= {})[x.id] = x; (outbox[x.from] ||= {})[x.id] = x; });
  return { classes: { K7M2: { meta: { name: 'ו׳2', createdAt: now, mode: 'regular' }, teachers: { [TEACHER.uid]: true },
    students, pins, pinIndex, content: DEFAULT_CONTENT, inbox, outbox } } };
}

export function createDemoStore() {
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db) { db = seed(); persist(); }
  const subs = new Set();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* מצב פרטי: נשאר בזיכרון בלבד */ } }
  function changed() { persist(); subs.forEach(f => f()); }
  addEventListener('storage', e => { if (e.key === KEY && e.newValue) { db = JSON.parse(e.newValue); subs.forEach(f => f()); } });
  const watch = fn => { subs.add(fn); fn(); return () => subs.delete(fn); };
  const C = code => db.classes[code];
  const clone = o => JSON.parse(JSON.stringify(o ?? null));
  let teacher = null; try { teacher = sessionStorage.getItem('demo-teacher') ? TEACHER : null; } catch { /* ignore */ }

  return {
    mode: 'demo',
    // ---- מורה ----
    onTeacher(cb) { cb(teacher); return () => {}; },
    async teacherSignIn() { teacher = TEACHER; try { sessionStorage.setItem('demo-teacher', '1'); } catch { /* ignore */ } return teacher; },
    async signOut() { teacher = null; try { sessionStorage.removeItem('demo-teacher'); } catch { /* ignore */ } },
    async listMyClasses() { return Object.entries(db.classes).filter(([, c]) => c.teachers?.[TEACHER.uid]).map(([code, c]) => ({ code, name: c.meta.name })); },
    async createClass(name) {
      let code; do { code = randomClassCode(); } while (db.classes[code]);
      db.classes[code] = { meta: { name, createdAt: Date.now(), mode: 'regular' }, teachers: { [TEACHER.uid]: true },
        students: {}, pins: {}, pinIndex: {}, content: clone(DEFAULT_CONTENT), inbox: {}, outbox: {} };
      changed(); return code;
    },
    watchClassTeacher(code, cb) {
      return watch(() => { const c = C(code); cb(c ? clone({ meta: c.meta, students: c.students, pins: c.pins, content: c.content, inbox: c.inbox }) : null); });
    },
    async addStudents(code, names) {
      const c = C(code), taken = new Set(Object.values(c.pins));
      names.forEach(name => { const sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), pin = randomPin(taken);
        taken.add(pin); c.students[sid] = { name, createdAt: Date.now() }; c.pins[sid] = pin; c.pinIndex[pin] = sid; });
      changed();
    },
    async removeStudent(code, sid) {
      const c = C(code); delete c.pinIndex[c.pins[sid]]; delete c.pins[sid]; delete c.students[sid]; changed();
    },
    async resetPin(code, sid) {
      const c = C(code), pin = randomPin(new Set(Object.values(c.pins)));
      delete c.pinIndex[c.pins[sid]]; c.pins[sid] = pin; c.pinIndex[pin] = sid; changed(); return pin;
    },
    async saveContent(code, content) { C(code).content = clone(content); changed(); },

    // ---- תלמיד ----
    async getClassMeta(code) { return clone(C(code)?.meta); },
    async studentJoin(code, pin) {
      const sid = C(code)?.pinIndex[pin]; if (!sid) return null;
      try { sessionStorage.setItem('demo-student', JSON.stringify({ code, sid, pin })); } catch { /* ignore */ }
      return { sid, name: C(code).students[sid].name };
    },
    async restoreStudent() {
      try { const s = JSON.parse(sessionStorage.getItem('demo-student')); return s && C(s.code)?.students[s.sid] ? s : null; } catch { return null; }
    },
    async studentLeave() { try { sessionStorage.removeItem('demo-student'); } catch { /* ignore */ } },
    watchStudent(code, sid, cb) {
      let pin; try { pin = JSON.parse(sessionStorage.getItem('demo-student'))?.pin; } catch { /* ignore */ }
      return watch(() => { const c = C(code); if (!c?.students[sid] || (pin && c.pinIndex[pin] !== sid)) return cb(null);
        cb(clone({ meta: c.meta, students: c.students, content: c.content, inbox: c.inbox[sid] || {}, outbox: c.outbox[sid] || {} })); });
    },
    async sendThanks(code, from, to, tag, text) {
      const c = C(code), id = 't' + Date.now().toString(36), x = { id, from, to, tag, text, at: Date.now() };
      (c.inbox[to] ||= {})[id] = x; (c.outbox[from] ||= {})[id] = x; changed();
    },
    async resetDemo() { db = seed(); changed(); },
  };
}
