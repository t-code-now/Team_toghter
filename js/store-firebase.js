// שכבת הנתונים האמיתית: Firebase Authentication + Realtime Database.
// ההרשאות נאכפות בשרת לפי database.rules.json.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, signInAnonymously, onAuthStateChanged, signOut as fbSignOut, connectAuthEmulator }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getDatabase, ref, get, update, onValue, push, remove, serverTimestamp, connectDatabaseEmulator }
  from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import { DEFAULT_CONTENT, randomClassCode, randomPin } from './store.js';

export function createFirebaseStore(config, emulator = false) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getDatabase(app);
  if (emulator) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000); }
  const r = p => ref(db, p);
  const val = async p => (await get(r(p))).val();
  const authReady = new Promise(res => { const u = onAuthStateChanged(auth, () => { u(); res(); }); });
  async function anon() { await authReady; if (!auth.currentUser) await signInAnonymously(auth); return auth.currentUser.uid; }
  const sKey = 'teamplus-student';

  return {
    mode: 'firebase',
    // ---- מורה ----
    onTeacher(cb) {
      return onAuthStateChanged(auth, u => cb(u && !u.isAnonymous ? { uid: u.uid, name: u.displayName || u.email } : null));
    },
    async teacherSignIn() {
      // באמולטור: כניסת Google מדומה (האמולטור מקבל טוקן לא חתום)
      const res = emulator
        ? await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: 'emu-teacher', email: 'teacher@example.com', email_verified: true, name: 'מורה בדיקה' })))
        : await signInWithPopup(auth, new GoogleAuthProvider());
      return { uid: res.user.uid, name: res.user.displayName || res.user.email };
    },
    async signOut() { await fbSignOut(auth); },
    async listMyClasses() {
      const uid = auth.currentUser.uid, idx = (await val(`teacherIndex/${uid}`)) || {};
      const out = [];
      for (const code of Object.keys(idx)) { const m = await val(`classes/${code}/meta`); if (m) out.push({ code, name: m.name }); }
      return out;
    },
    async createClass(name) {
      const uid = auth.currentUser.uid;
      for (let tries = 0; tries < 10; tries++) {
        const code = randomClassCode();
        if (await val(`classes/${code}/meta`)) continue; // הקוד תפוס
        await update(r('/'), {
          [`classes/${code}/meta`]: { name, createdAt: serverTimestamp(), mode: 'regular' },
          [`classes/${code}/teachers/${uid}`]: true,
          [`classes/${code}/content`]: DEFAULT_CONTENT,
          [`teacherIndex/${uid}/${code}`]: true,
        });
        return code;
      }
      throw new Error('לא נמצא קוד פנוי, נסו שוב');
    },
    watchClassTeacher(code, cb) {
      return onValue(r(`classes/${code}`), s => {
        const c = s.val(); cb(c ? { meta: c.meta, students: c.students || {}, pins: c.pins || {}, content: c.content || DEFAULT_CONTENT, inbox: c.inbox || {} } : null);
      }, () => cb(null));
    },
    async addStudents(code, names) {
      const taken = new Set(Object.values((await val(`classes/${code}/pins`)) || {}));
      const upd = {};
      names.forEach(name => {
        const sid = push(r(`classes/${code}/students`)).key, pin = randomPin(taken); taken.add(pin);
        upd[`classes/${code}/students/${sid}`] = { name, createdAt: serverTimestamp() };
        upd[`classes/${code}/pins/${sid}`] = pin;
        upd[`classes/${code}/pinIndex/${pin}`] = sid;
      });
      await update(r('/'), upd);
    },
    async removeStudent(code, sid) {
      const pin = await val(`classes/${code}/pins/${sid}`);
      await update(r('/'), { [`classes/${code}/students/${sid}`]: null, [`classes/${code}/pins/${sid}`]: null, ...(pin ? { [`classes/${code}/pinIndex/${pin}`]: null } : {}) });
    },
    async resetPin(code, sid) {
      const pins = (await val(`classes/${code}/pins`)) || {}, old = pins[sid], pin = randomPin(new Set(Object.values(pins)));
      await update(r('/'), { [`classes/${code}/pins/${sid}`]: pin, [`classes/${code}/pinIndex/${pin}`]: sid, ...(old ? { [`classes/${code}/pinIndex/${old}`]: null } : {}) });
      return pin;
    },
    async saveContent(code, content) { await update(r(`classes/${code}`), { content }); },

    // ---- תלמיד ----
    async getClassMeta(code) { await anon(); return val(`classes/${code}/meta`); },
    async studentJoin(code, pin) {
      const uid = await anon();
      const sid = await val(`classes/${code}/pinIndex/${pin}`);
      if (!sid) return null;
      await update(r(`classes/${code}/sessions/${uid}`), { sid, pin, at: serverTimestamp() });
      const name = (await val(`classes/${code}/students/${sid}/name`)) || '';
      try { sessionStorage.setItem(sKey, JSON.stringify({ code })); } catch { /* ignore */ }
      return { sid, name };
    },
    async restoreStudent() {
      let saved; try { saved = JSON.parse(sessionStorage.getItem(sKey)); } catch { saved = null; }
      if (!saved) return null;
      const uid = await anon();
      try { const s = await val(`classes/${saved.code}/sessions/${uid}`); return s ? { code: saved.code, sid: s.sid } : null; } catch { return null; }
    },
    async studentLeave() {
      const uid = auth.currentUser?.uid; let saved; try { saved = JSON.parse(sessionStorage.getItem(sKey)); sessionStorage.removeItem(sKey); } catch { /* ignore */ }
      if (uid && saved) await remove(r(`classes/${saved.code}/sessions/${uid}`)).catch(() => {});
      await fbSignOut(auth);
    },
    watchStudent(code, sid, cb) {
      const parts = {}, keys = ['meta', 'students', 'content', 'inbox', 'outbox'];
      const emit = () => { if (keys.every(k => k in parts)) cb(parts.students?.[sid] ? { ...parts, content: parts.content || DEFAULT_CONTENT } : null); };
      const paths = { meta: `classes/${code}/meta`, students: `classes/${code}/students`, content: `classes/${code}/content`,
                      inbox: `classes/${code}/inbox/${sid}`, outbox: `classes/${code}/outbox/${sid}` };
      const unsubs = keys.map(k => onValue(r(paths[k]), s => { parts[k] = s.val() || (k === 'meta' ? null : {}); emit(); }, () => cb(null)));
      // אם המורה איפס/ה את הקוד או הסיר/ה את התלמיד, הכניסה כבר לא תקפה: יוצאים מיד
      let stopped = false, unPin = () => {};
      val(`classes/${code}/sessions/${auth.currentUser.uid}/pin`).then(pin => {
        if (stopped) return;
        if (!pin) return cb(null);
        unPin = onValue(r(`classes/${code}/pinIndex/${pin}`), s => { if (s.val() !== sid) cb(null); }, () => cb(null));
      }).catch(() => cb(null));
      return () => { stopped = true; unPin(); unsubs.forEach(u => u()); };
    },
    // ---- גישה כללית לפי נתיב ----
    async get(path) { return val(path); },
    watch(path, cb) { return onValue(r(path), s => cb(s.val()), err => { console.warn('watch', path, err.message); cb(null); }); },
    async update(map) { await update(r('/'), map); },
    key() { return push(r('ids')).key; },
    ts() { return serverTimestamp(); },
    async sendThanks(code, from, to, tag, text) {
      const id = push(r(`classes/${code}/inbox/${to}`)).key, x = { id, from, to, tag, text: text || '', at: serverTimestamp() };
      await update(r('/'), { [`classes/${code}/inbox/${to}/${id}`]: x, [`classes/${code}/outbox/${from}/${id}`]: x });
    },
  };
}
