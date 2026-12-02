// הלוגיקה המשותפת של צוות+: חוזקות, מדד צוות, שיבוץ, משחק, התראות ותגים.
// בלי גישה לנתונים ובלי ממשק – רק חישובים, כדי שהתלמיד והמורה יחשבו אותו דבר.

export const STR = {
  research: { name: 'חקר', color: '#2563EB', soft: '#DBEAFE', ink: '#1E40AF', role: 'חוקר', team: 'לשאול את השאלה הנכונה ולבדוק לפני שמחליטים', icon: 'search' },
  creative: { name: 'יצירתיות', color: '#DB2777', soft: '#FCE7F3', ink: '#9D174D', role: 'מעצב-פרזנטור', team: 'להביא רעיון שאף אחד לא חשב עליו', icon: 'bulb' },
  writing: { name: 'כתיבה', color: '#7C3AED', soft: '#EDE9FE', ink: '#5B21B6', role: 'עורך', team: 'להפוך רעיונות למילים שכולם מבינים', icon: 'pen' },
  organize: { name: 'ארגון', color: '#059669', soft: '#D1FAE5', ink: '#065F46', role: 'מנהל משימות', team: 'לדאוג שכולם יודעים מה עושים ומתי', icon: 'board' },
  systems: { name: 'חשיבה מערכתית', color: '#0891B2', soft: '#CFFAFE', ink: '#155E75', gifted: true, role: 'אינטגרטור', team: 'לראות איך כל החלקים מתחברים', icon: 'nodes' },
  logic: { name: 'בקרה לוגית', color: '#4F46E5', soft: '#E0E7FF', ink: '#3730A3', gifted: true, role: 'בקר איכות', team: 'לתפוס טעות לפני שהיא נכנסת לעבודה', icon: 'check2' },
  lead: { name: 'הובלה רעיונית', color: '#C2410C', soft: '#FFEDD5', ink: '#9A3412', gifted: true, role: 'שומר מיקוד וזמן', team: 'לחבר בין רעיונות של אחרים לכיוון אחד', icon: 'flag' },
};
export const CORE = ['research', 'writing', 'organize', 'creative'];
export const GIFT = ['systems', 'logic', 'lead'];
export const GROUP_COLORS = ['#2563EB', '#DB2777', '#7C3AED', '#059669', '#EA580C', '#0891B2', '#4F46E5', '#C2410C'];

export const STAGES = [
  { n: 1, key: 'diagnosis', title: 'גילוי חוזקות', short: 'אבחון', desc: 'אתגרים קצרים שמגלים במה את/ה הכי חזק/ה' },
  { n: 2, key: 'group', title: 'הצוות שלי', short: 'שיבוץ', desc: 'מגלים עם מי עובדים ומה התפקיד שלך' },
  { n: 3, key: 'game', title: 'חימום בזוגות', short: 'חימום', desc: 'משחק שאי אפשר לנצח בו לבד' },
  { n: 4, key: 'project', title: 'עובדים על הפרויקט', short: 'פרויקט', desc: 'לוח משימות, החלטות ומשוב' },
  { n: 5, key: 'reflect', title: 'מה עשינו ביחד', short: 'שיקוף', desc: 'מדד הצוות, תגים ותודות' },
  { n: 6, key: 'challenge', title: 'האתגר הבא שלי', short: 'אתגר', desc: 'מסתכלים אחורה ובוחרים אתגר לפרויקט הבא' },
];

export const sortedStrengths = p => Object.entries(p?.scores || {}).sort((a, b) => b[1] - a[1]).map(([k]) => k);
export const primaryOf = p => sortedStrengths(p).filter(k => CORE.includes(k))[0] || null;
export const secondaryOf = p => sortedStrengths(p).filter(k => CORE.includes(k))[1] || null;
export const isLeader = p => (p?.scores?.lead ?? 0) >= 70;
export const levelOf = s => s < 30 ? 'ניצוץ' : s < 55 ? 'חיבור' : s < 80 ? 'סנכרון' : 'מעגל סגור';
export const weekAgo = () => Date.now() - 7 * 864e5;
export const membersOf = g => Object.keys(g?.members || {});

// ---------------- מדד הצוות ----------------
// ממוצע של הרכיבים שכבר נמדדו (לפי האפיון). "היכרות" נמדד במשחק שעוד לא נבנה, ולכן לא נכלל.
export function teamScore({ group, tasks = {}, decisions = {}, results = {}, inbox = {} }) {
  const ids = membersOf(group), parts = [];
  const res = ids.flatMap(id => Object.values(results[id] || {}).map(r => r.score)).filter(x => typeof x === 'number');
  if (res.length) parts.push(['תקשורת', Math.round(res.reduce((a, x) => a + x, 0) / res.length)]);
  const decs = Object.values(decisions).filter(d => d.chosen);
  if (decs.length) parts.push(['חשיבה משותפת', Math.round(100 * decs.reduce((a, d) => a + Math.min(1, Object.keys(d.ideas || {}).length / ids.length), 0) / decs.length)]);
  const thanks = ids.flatMap(id => Object.values(inbox[id] || {})).filter(x => ids.includes(x.from) && x.at > weekAgo()).length;
  if (thanks) parts.push(['הערכה', Math.min(100, thanks * 20)]);
  const done = Object.values(tasks).filter(t => t.col === 'done' && t.owner);
  if (done.length >= 2) {
    const max = Math.max(...ids.map(id => done.filter(t => t.owner === id).length)) / done.length;
    parts.push(['איזון תרומה', Math.max(0, Math.round(100 - (max - 1 / ids.length) * 160))]);
  }
  const score = parts.length ? Math.round(parts.reduce((a, p) => a + p[1], 0) / parts.length) : 0;
  return { score, level: levelOf(score), parts };
}
export function balanceInfo(group, tasks = {}) {
  const ids = membersOf(group), done = Object.values(tasks).filter(t => t.col === 'done' && t.owner);
  const per = Object.fromEntries(ids.map(id => [id, done.filter(t => t.owner === id).length]));
  const top = ids.reduce((a, id) => (per[id] > (per[a] ?? -1) ? id : a), ids[0]);
  return { done: done.length, per, top, topShare: done.length ? per[top] / done.length : 0, contributed: ids.filter(id => per[id] > 0).length, fb: done.filter(t => t.fb).length };
}

// ---------------- מי עבד עם מי ----------------
export function collaborationEdges({ groups = {}, history = {}, game }) {
  const W = {};
  const add = ids => { for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const k = [ids[i], ids[j]].sort().join('|'); W[k] = (W[k] || 0) + 1; } };
  Object.values(groups).forEach(g => add(membersOf(g)));
  Object.values(history).forEach(h => Object.values(h || {}).forEach(g => add(Object.keys(g || {}))));
  Object.values(game?.pairs || {}).forEach(p => add(Object.keys(p.m || {})));
  return W;
}
export const pastWeight = (W, a, b) => W[[a, b].sort().join('|')] || 0;

// ---------------- שיבוץ הטרוגני ----------------
function rng(seed) { let s = seed % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export function proposeGroups({ ids, profiles = {}, W = {}, challenges = {}, k, mode = 'regular', seed = 7, locked = [] }) {
  const rand = rng(seed), P = id => primaryOf(profiles[id]), S2 = id => secondaryOf(profiles[id]);
  const isolated = id => !Object.keys(W).some(key => key.split('|').includes(id));
  function stats(g) {
    const prim = new Set(g.map(P).filter(Boolean)), any = new Set(g.flatMap(id => [P(id), S2(id)]).filter(Boolean));
    let newPairs = 0, repeat = 0, total = 0;
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { total++; const w = pastWeight(W, g[i], g[j]); if (w) repeat += w; else newPairs++; }
    return { covered: CORE.filter(c => prim.has(c)), backup: CORE.filter(c => !prim.has(c) && any.has(c)), missing: CORE.filter(c => !any.has(c)),
      newPairs, total, repeat, leads: g.filter(id => isLeader(profiles[id])) };
  }
  function score(groups) {
    let sc = 0;
    groups.forEach(g => {
      const st = stats(g);
      sc += st.covered.length * 10 + st.backup.length * 4 - st.missing.length * 12 + st.newPairs * 2 - st.repeat * 3;
      if (mode === 'gifted' && st.leads.length > 1) sc -= 15 * (st.leads.length - 1);
      g.forEach(id => { if (isolated(id) && g.length > 1) sc += 3; if (challenges[id]?.partner || challenges[id]?.kind === 'partner') sc += 2 * g.filter(m => m !== id && !pastWeight(W, id, m)).length; });
    });
    return sc;
  }
  const fixed = new Set(locked.flat()), free = ids.filter(id => !fixed.has(id)), slots = k - locked.length;
  if (slots <= 0) return { groups: locked, stats };
  const sizes = Array.from({ length: slots }, (_, i) => Math.floor(free.length / slots) + (i < free.length % slots ? 1 : 0));
  let best = null, bestSc = -1e9;
  for (let it = 0; it < 200; it++) {
    const a = [...free]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    const gs = []; let p = 0; sizes.forEach(n => { gs.push(a.slice(p, p + n)); p += n; });
    let sc = score([...locked, ...gs]);
    for (let t = 0; t < 100; t++) {
      const x = Math.floor(rand() * gs.length), y = Math.floor(rand() * gs.length); if (x === y || !gs[x].length || !gs[y].length) continue;
      const i = Math.floor(rand() * gs[x].length), j = Math.floor(rand() * gs[y].length);
      [gs[x][i], gs[y][j]] = [gs[y][j], gs[x][i]];
      const ns = score([...locked, ...gs]); if (ns >= sc) sc = ns; else [gs[x][i], gs[y][j]] = [gs[y][j], gs[x][i]];
    }
    if (sc > bestSc) { bestSc = sc; best = gs; }
  }
  return { groups: [...locked, ...best], stats };
}
// תפקיד לכל חבר/ה: קודם מי שבחר/ה אתגר "תפקיד חדש", אחר כך לפי חוזקה ראשית, ואז משנית
export function assignRoles(ids, profiles = {}, challenges = {}) {
  const taken = {}, out = {};
  // קודם הבחירה של התלמיד/ה לפרויקט הבא (להמשיך עם החוזקה, או לאתגר בחוזקה אחרת)
  ids.forEach(id => { const want = challenges[id]?.role; if (want && STR[want] && !taken[want]) { taken[want] = id; out[id] = want; } });
  ids.forEach(id => { const p = primaryOf(profiles[id]); if (!out[id] && p && !taken[p]) { taken[p] = id; out[id] = p; } });
  ids.forEach(id => { const s = secondaryOf(profiles[id]); if (!out[id] && s && !taken[s]) { taken[s] = id; out[id] = s; } });
  ids.forEach(id => { if (!out[id]) { const free = CORE.find(c => !taken[c]); out[id] = free || primaryOf(profiles[id]) || 'research'; if (free) taken[free] = id; } });
  return out;
}

// ---------------- משחק החימום: המתאר העיוור ----------------
export const SHAPES = { circle: 'עיגול', square: 'ריבוע', triangle: 'משולש', star: 'כוכב' };
export const COLORS = { blue: ['כחול', '#2563EB'], pink: ['ורוד', '#DB2777'], yellow: ['צהוב', '#F59E0B'], green: ['ירוק', '#059669'] };
export const GAME_LEVELS = {
  regular: { name: 'רגיל', n: 5, shapes: 5, seconds: 150, msgLimit: null },
  gifted: { name: 'מחוננים', n: 6, shapes: 8, seconds: 180, msgLimit: 12 },
};
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function blindTarget(seedStr, level) {
  const L = GAME_LEVELS[level] || GAME_LEVELS.regular, rand = rng(hash(seedStr) || 11), cells = {}, S = Object.keys(SHAPES), C = Object.keys(COLORS);
  while (Object.keys(cells).length < L.shapes) { const i = Math.floor(rand() * L.n * L.n); if (!cells[i]) cells[i] = `${S[Math.floor(rand() * 4)]}:${C[Math.floor(rand() * 4)]}`; }
  return cells;
}
export function boardScore(target, built = {}) {
  const keys = new Set([...Object.keys(target), ...Object.keys(built)]); let hit = 0;
  keys.forEach(k => { if (target[k] && target[k] === built[k]) hit++; });
  return keys.size ? Math.round(100 * hit / keys.size) : 0;
}
// זוגות מתוך הקבוצות (חבר/ה שנשאר/ה לבד מצטרף/ת לזוג ויוצר/ת שלישייה)
export function pairUp(groups, studentIds) {
  const pairs = [], left = [];
  const used = new Set();
  Object.values(groups).forEach(g => {
    const ids = membersOf(g).filter(id => studentIds.includes(id));
    for (let i = 0; i + 1 < ids.length; i += 2) { pairs.push([ids[i], ids[i + 1]]); used.add(ids[i]); used.add(ids[i + 1]); }
    if (ids.length % 2) left.push(ids.at(-1));
  });
  studentIds.forEach(id => { if (!used.has(id) && !left.includes(id)) left.push(id); });
  for (let i = 0; i + 1 < left.length; i += 2) pairs.push([left[i], left[i + 1]]);
  if (left.length % 2) { if (pairs.length) pairs[pairs.length - 1].push(left.at(-1)); else pairs.push([left.at(-1)]); }
  return pairs;
}

// ---------------- התראות למורה (כל התראה עם צעד מומלץ) ----------------
export function teacherAlerts({ students = {}, groups = {}, tasks = {}, W = {}, mode = 'regular' }) {
  const out = [], name = id => students[id]?.name || '?';
  Object.entries(groups).forEach(([gid, g]) => {
    const ids = membersOf(g).filter(id => students[id]), ts = Object.values(tasks[gid] || {}), b = balanceInfo(g, tasks[gid]);
    if (b.done >= 3 && b.topShare > 0.7) out.push({ sev: 'high', type: 'השתלטות שקטה', gid, who: b.top,
      what: `${name(b.top)}: ${Math.round(b.topShare * 100)}% מהמשימות שהושלמו בצוות ${g.name}.`,
      rec: `להפעיל רוטציה: לתת ל${name(b.top)} תפקיד בקרת איכות, ולחלק את המשימות הבאות בין השאר.` });
    if (ts.length >= 3) ids.forEach(id => { if (!ts.some(t => t.owner === id || t.fb?.from === id)) out.push({ sev: 'med', type: 'טרמפיסט', gid, who: id,
      what: `${name(id)}: אין פעילות בלוח של צוות ${g.name}.`, rec: `לתת ל${name(id)} משימה קטנה וברורה בתחום החוזקה שלו/ה, עם תאריך קרוב.` }); });
    if (mode === 'gifted' && b.done >= 3 && b.fb < b.done) out.push({ sev: 'med', type: 'עבודה במקביל', gid,
      what: `בצוות ${g.name} הושלמו משימות בלי משוב הדדי.`, rec: 'לבקש מכל חבר/ה לתת משוב על משימה אחת של מישהו אחר לפני סוף השיעור.' });
  });
  Object.keys(students).forEach(id => { if (!Object.keys(W).some(k => k.split('|').includes(id)) && Object.keys(groups).length) out.push({ sev: 'high', type: 'כוכב מחוץ למפה', who: id,
    what: `${name(id)}: עוד לא עבד/ה עם אף אחד.`, rec: `לשבץ את ${name(id)} בקבוצה או בזוג בחימום הבא.` }); });
  return out;
}

// ---------------- תגים (רק על שיתוף פעולה) ----------------
export function badgesFor(sid, { group, tasks = {}, inbox = {}, outbox = {}, W = {}, chatQuestions = 0 }) {
  const mates = membersOf(group).filter(id => id !== sid);
  const fbGiven = Object.values(tasks).filter(t => t.fb?.from === sid).length;
  const thankedMates = new Set(Object.values(outbox).filter(x => x.at > weekAgo() && mates.includes(x.to)).map(x => x.to)).size;
  const partners = Object.keys(W).filter(k => k.split('|').includes(sid)).length;
  return [
    { id: 'bridge', name: 'גשר', desc: 'עבדת עם שותף/ה חדש/ה', have: Math.min(partners, 1), need: 1, color: '#2563EB' },
    { id: 'fb', name: 'משוב שעוזר', desc: 'נתת 3 משובים בלוח', have: Math.min(fbGiven, 3), need: 3, color: '#059669' },
    { id: 'thanks', name: 'מוקיר/ה', desc: 'הודית לכל חברי הצוות בשבוע אחד', have: thankedMates, need: Math.max(1, mates.length), color: '#DB2777' },
    { id: 'listen', name: 'מקשיב/ה', desc: 'שאלת שאלות במשחק החימום', have: Math.min(chatQuestions, 2), need: 2, color: '#7C3AED' },
  ];
}
