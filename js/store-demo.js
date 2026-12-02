// מצב הדגמה: אותו ממשק כמו Firebase, אבל הנתונים נשמרים רק בדפדפן הזה.
// שתי לשוניות באותו דפדפן (מורה ותלמיד) מסתנכרנות ביניהן, כדי שאפשר לבדוק את הזרימה המלאה.
import { DEFAULT_CONTENT, randomClassCode, randomPin } from './store.js';

const KEY = 'teamplus-demo-v4';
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
  // כיתת ההדגמה נמצאת באמצע הפרויקט (שלב 4), כדי שאפשר לראות את כל המסע
  const G = { g1: ['גשר', ['s1', 's2', 's3', 's4']], g2: ['מגדלור', ['s5', 's6', 's7', 's8']], g3: ['כוכב צפון', ['s9', 's10', 's11', 's12']], g4: ['שורשים', ['s13', 's14', 's15', 's16']] };
  const ROLE = ['organize', 'creative', 'research', 'writing'], ORDER = ['research', 'writing', 'organize', 'creative'];
  const groups = {}, groupOf = {}, profiles = {};
  Object.entries(G).forEach(([gid, [name, ids]], gi) => {
    groups[gid] = { name, color: gi, members: {} };
    ids.forEach((sid, k) => {
      const main = gi === 0 ? ROLE[k] : ORDER[k];
      groups[gid].members[sid] = main; groupOf[sid] = gid;
      const scores = { research: 45, writing: 45, organize: 45, creative: 45 };
      scores[main] = 78 + ((k * 7 + gi * 3) % 15); scores[ORDER[(ORDER.indexOf(main) + 1) % 4]] = 60 + k * 3;
      profiles[sid] = { scores, sup: k % 2 ? 'none' : main, at: now - 20 * 864e5 };
    });
  });
  profiles.s1 = { scores: { organize: 84, research: 72, creative: 58, writing: 41 }, sup: 'organize', at: now - 20 * 864e5 };
  const T = (id, t, owner, str, col, extra = {}) => ({ t, owner, str, col, at: now - 5 * 864e5, ...extra });
  const tasks = { g1: {
    k1: T('k1', 'לאסוף 3 דוגמאות לערים ירוקות בעולם', 's3', 'research', 'todo'),
    k2: T('k2', 'לחלק משימות לשבוע 4', 's1', 'organize', 'todo'),
    k3: T('k3', 'לבנות תבנית לשקפים', null, 'creative', 'todo'),
    k4: T('k4', 'לכתוב פתיח למצגת', 's4', 'writing', 'doing'),
    k5: T('k5', 'לעצב שקף שער', 's2', 'creative', 'review'),
    k6: T('k6', 'סקר בכיתה על תחבורה', 's4', 'research', 'done', { fb: { from: 's2', text: 'השאלות ברורות' }, doneAt: now - 2 * 864e5 }),
    k7: T('k7', 'לנסח את שאלת החקר', 's4', 'writing', 'done', { fb: { from: 's1', text: 'קצר וממוקד' }, doneAt: now - 3 * 864e5 }),
    k8: T('k8', 'טבלת נתונים מהסקר', 's4', 'organize', 'done', { fb: { from: 's3', text: 'בדקתי את הסכומים' }, doneAt: now - 1 * 864e5 }),
  } };
  const decisions = { g1: { d1: { q: 'איך נקרא לעיר שלנו?', by: 's1', at: now - 4 * 864e5,
    ideas: { s1: 'עיר החוזקות', s2: 'ירוקה', s3: 'עיר הגשרים', s4: 'נוף חדש' }, votes: { s1: 's3', s2: 's3', s3: 's3', s4: 's2' }, chosen: 's3' } } };
  const results = {}; ['s1', 's2', 's3', 's4', 's5', 's6', 's9', 's10', 's13'].forEach((sid, i) => { results[sid] = { w1: { score: 55 + (i * 9) % 40, at: now - 6 * 864e5 } }; });
  return { classes: { K7M2: { meta: { name: 'ו׳2', createdAt: now, mode: 'regular', stage: 4, project: { name: 'עיר של מחר', week: 3, weeks: 5,
      desc: 'מתכננים עיר שבה נעים לחיות בעוד 30 שנה: איך זזים בה, איפה משחקים ואיך שומרים על הסביבה. בסוף מציגים את העיר לכיתה.',
      items: ['שאלת חקר אחת לצוות', 'סקר בכיתה ותוצאות בטבלה', 'מפה של העיר', 'מצגת של 5 שקפים', 'הצגה לכיתה של 5 דקות'] } },
    teachers: { [TEACHER.uid]: true }, students, pins, pinIndex, content: DEFAULT_CONTENT, inbox, outbox,
    groups, groupOf, profiles, tasks, decisions, results, deliver: { g1: { 0: true, 1: true } }, notes: { s1: 'השבוע ראיתי שלפני שחילקת משימות שאלת את כל הצוות מה דעתם. בשבוע הבא כדאי לתת לאיתי להוביל את פגישת הפתיחה.' } } } };
}

// ---- עזרים לגישה לפי נתיב, כמו ב־Firebase ----
const parts = p => p.split('/').filter(Boolean);
function getAt(root, p) { let o = root; for (const k of parts(p)) { if (o == null) return null; o = o[k]; } return o ?? null; }
function setAt(root, p, v) {
  const ks = parts(p); let o = root;
  for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') { if (v === null) return; o[ks[i]] = {}; } o = o[ks[i]]; }
  if (v === null) delete o[ks.at(-1)]; else o[ks.at(-1)] = v;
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

    // ---- גישה כללית לפי נתיב (אותו ממשק כמו ב־Firebase) ----
    async get(path) { return clone(getAt(db, path)); },
    watch(path, cb) { let last; return watch(() => { const v = JSON.stringify(getAt(db, path)); if (v !== last) { last = v; cb(JSON.parse(v)); } }); },
    async update(map) { Object.entries(map).forEach(([p, v]) => setAt(db, p, v === undefined ? null : clone(v))); changed(); },
    key() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
    ts() { return Date.now(); },
  };
}
