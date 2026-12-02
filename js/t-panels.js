// לוחות המורה: המסע, חוזקות, צוותים ושיבוץ, משחק, ומעקב (מדד, התראות, מפת כוכבים, איזון)
import { $, esc, avatar, icon } from './ui.js';
import { STR, CORE, GIFT, STAGES, GROUP_COLORS, GAME_LEVELS, membersOf, sortedStrengths, primaryOf, isLeader, teamScore, balanceInfo,
  collaborationEdges, pastWeight, proposeGroups, assignRoles, pairUp, teacherAlerts, weekAgo } from './model.js';

const ids = d => Object.keys(d.students || {}).sort((a, b) => d.students[a].name.localeCompare(d.students[b].name, 'he'));
const nm = (d, id) => esc(d.students?.[id]?.name || '?');
const strChip = k => STR[k] ? `<span class="str-chip" style="background:${STR[k].soft};color:${STR[k].ink}"><span class="d" style="background:${STR[k].color}">${icon(STR[k].icon)}</span>${STR[k].name}</span>` : '';
const edgesOf = d => collaborationEdges({ groups: d.groups, history: d.history, game: d.game });
const gColor = g => GROUP_COLORS[(g?.color ?? 0) % GROUP_COLORS.length];

// ================= המסע =================
export function journeyPanel(T) {
  const d = T.d, stage = d.meta?.stage || 1, mode = d.meta?.mode || 'regular', p = d.meta?.project || {}, n = Object.keys(d.students || {}).length;
  const prog = {
    1: `${Object.values(d.profiles || {}).filter(x => Object.keys(x.scores || {}).length >= 4).length} מתוך ${n} סיימו אבחון`,
    2: `${Object.keys(d.groups || {}).length} צוותים`, 3: d.game?.active ? 'משחק פעיל' : 'אין משחק פעיל',
    4: `${Object.values(d.tasks || {}).reduce((a, g) => a + Object.values(g || {}).filter(t => t.col === 'done').length, 0)} משימות הושלמו`,
    5: `${Object.values(d.inbox || {}).reduce((a, o) => a + Object.values(o || {}).filter(x => x.at > weekAgo()).length, 0)} תודות השבוע`,
    6: `${Object.keys(d.challenge || {}).length} מתוך ${n} בחרו אתגר`,
  };
  return `<div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))">
  <section class="card" aria-labelledby="st-h"><h2 id="st-h">${icon('map')}השלב של הכיתה</h2>
    <p class="muted" style="font-size:14px;margin-bottom:12px">התלמידים רואים את כל השלבים עד השלב הפתוח. השלב הבא נפתח רק כשמחליטים.</p>
    <ol style="list-style:none;padding:0;margin:0;display:grid;gap:8px">${STAGES.map(s => `<li style="display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:14px;${s.n === stage ? 'background:var(--primary-soft);box-shadow:inset 0 0 0 2px var(--primary)' : 'background:#F8FAFC'}">
      <span class="av" style="background:${s.n < stage ? 'var(--ok)' : s.n === stage ? 'var(--primary)' : '#CBD5E1'}" aria-hidden="true">${s.n < stage ? icon('check', 18) : s.n}</span>
      <div style="flex:1"><b>${s.title}</b><div class="muted" style="font-size:13px">${prog[s.n]}</div></div>
      ${s.n === stage ? '<span class="chip" style="background:var(--primary);color:#fff">פתוח עכשיו</span>' : ''}</li>`).join('')}</ol>
    ${nextAction(T)}
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      ${stage < 6 ? `<button class="btn ${needsFirst(T)?.tab ? 'alt' : ''}" type="button" id="stage-next">לפתוח את שלב ${stage + 1}: ${STAGES[stage].title}</button>` : ''}
      ${stage > 1 ? `<button class="btn alt" type="button" id="stage-prev">לחזור לשלב ${stage - 1}</button>` : ''}</div></section>
  <div style="display:grid;gap:16px">
    <section class="card" aria-labelledby="md-h"><h2 id="md-h">מצב כיתה</h2>
      <div class="tabs" role="radiogroup" aria-labelledby="md-h">${[['regular', 'רגיל'], ['gifted', 'מחוננים ומצוינות']].map(([k, t]) => `<button type="button" role="radio" aria-checked="${mode === k}" aria-selected="${mode === k}" data-mode="${k}" id="mode-${k}">${t}</button>`).join('')}</div>
      <p class="muted" style="font-size:14px;margin-top:10px">${mode === 'gifted' ? 'נוספים: 3 אתגרי אבחון (חשיבה מערכתית, בקרה לוגית, הובלה רעיונית), פיזור מובילים בשיבוץ, תפקיד משני, חניון רעיונות, התראת איזון, ומשחק חימום ברמה קשה.' : 'האבחון כולל 4 חוזקות ליבה, והמשחק ברמה רגילה.'}</p></section>
    <section class="card" aria-labelledby="pr-h"><h2 id="pr-h">הפרויקט</h2>
      <form id="proj" style="display:grid;gap:10px"><div><label class="lbl" for="p-name">שם הפרויקט</label><input class="field" id="p-name" maxlength="40" value="${esc(p.name || '')}" placeholder="למשל: עיר של מחר"></div>
        <div><label class="lbl" for="p-desc">תיאור הפרויקט</label><textarea class="field" id="p-desc" rows="3" maxlength="400" placeholder="מה הצוותים עושים, ומה המטרה?">${esc(p.desc || '')}</textarea></div>
        <div><label class="lbl" for="p-items">מה צריך להגיש</label><textarea class="field" id="p-items" rows="4" maxlength="600" placeholder="תוצר אחד בכל שורה, למשל:&#10;מצגת של 5 שקפים&#10;דגם של העיר">${esc((p.items || []).join('\n'))}</textarea>
          <p class="help">התלמידים רואים את הפרויקט בגדול ליד לוח המשימות, ומסמנים תוצרים שהושלמו.</p></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="lbl" for="p-week">שבוע נוכחי</label><input class="field" id="p-week" type="number" min="1" max="20" value="${p.week || 1}"></div>
        <div><label class="lbl" for="p-weeks">מתוך</label><input class="field" id="p-weeks" type="number" min="1" max="20" value="${p.weeks || 5}"></div></div>
        <button class="btn" type="submit">לשמור</button></form></section>
  </div></div>`;
}
// מה צריך לפני שפותחים את השלב הבא (למשל צוותים)
function needsFirst(T) {
  const d = T.d, stage = d.meta?.stage || 1, hasGroups = Object.keys(d.groups || {}).length > 0;
  if (stage === 1 && !hasGroups) return { auto: true, text: 'פתיחת שלב 2 תשבץ את כל הכיתה לצוותים אוטומטית. אחר כך אפשר לשנות שיבוץ של כל תלמיד/ה.' };
  if (stage === 2 && !d.game?.active) return { tab: 'game', text: 'בשלב 3 התלמידים משחקים בזוגות. הפעלת המשחק תפתח את שלב 3 אוטומטית.', btn: 'להפעלת המשחק' };
  if (stage >= 3 && !hasGroups) return { tab: 'groups', text: 'הפרויקט עובד בצוותים, ועוד אין צוותים.', btn: 'לשיבוץ הצוותים' };
  return null;
}
function nextAction(T) {
  const d = T.d, stage = d.meta?.stage || 1, n = Object.keys(d.students || {}).length, need = needsFirst(T);
  const keys = d.meta?.mode === 'gifted' ? [...CORE, ...GIFT] : CORE;
  const diagDone = Object.values(d.profiles || {}).filter(p => keys.every(k => p.scores?.[k] != null)).length;
  const gameDone = Object.keys(d.results || {}).filter(id => Object.keys(d.results[id] || {}).length).length;
  const ready = { 1: `${diagDone} מתוך ${n} סיימו את האבחון.`, 2: 'התלמידים מגלים את הצוות והתפקיד שלהם.', 3: `${gameDone} מתוך ${n} סיימו משחק.`,
    4: 'הצוותים עובדים בלוח. כשהפרויקט מסתיים, פותחים את השיקוף.', 5: 'התלמידים רואים את מדד הצוות ומודים זה לזה.', 6: `${Object.keys(d.challenge || {}).length} מתוך ${n} בחרו אתגר.` }[stage];
  return `<div class="nudge" style="margin-top:12px;background:var(--primary-soft);color:#1E3A8A;display:grid;gap:8px">
    <b>הצעד הבא שלך</b><span>${ready}${need ? ' ' + need.text : stage < 6 ? ` כשמוכנים, פותחים את שלב ${stage + 1}.` : ' המסע הושלם. אפשר לשבץ צוותים חדשים לפרויקט הבא.'}</span>
    ${need?.tab ? `<button class="btn sm" type="button" data-gotab="${need.tab}" style="justify-self:start">${need.btn}</button>` : ''}
    ${stage === 6 ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" type="button" id="next-same">${icon('users', 16)}פרויקט חדש לאותם צוותים</button>
      <button class="btn sm alt" type="button" id="next-new">פרויקט חדש עם שיבוץ חדש</button></div>
      <p style="font-size:13px">בשתי האפשרויות התפקידים ייקבעו לפי מה שכל תלמיד/ה בחר/ה (להמשיך עם החוזקה או לאתגר בחוזקה אחרת). הפרויקט הנוכחי יישמר בארכיון, והפרופילים יתעדכנו בניסיון בתפקיד.</p>` : ''}</div>`;
}
// פתיחת הפרויקט הבא: ארכיון, ניסיון בתפקיד לפרופיל, תפקידים לפי הבחירות, וחזרה לשלב 2
export async function startNextProject(T, keepTeams) {
  const d = T.d, B = T.base, no = (d.meta?.projectNo || 1), pid = 'p' + no + '_' + Date.now().toString(36);
  const del = {}, put = {};
  put[`${B}/archive/${pid}`] = JSON.parse(JSON.stringify({ project: d.meta?.project || null, groups: d.groups || null, tasks: d.tasks || null, decisions: d.decisions || null,
    deliver: d.deliver || null, parking: d.parking || null, challenge: d.challenge || null, reflection: d.reflection || null, at: Date.now() }));
  // הפרופיל "משתכלל": כל תפקיד שבוצע בפרויקט נספר כניסיון בחוזקה
  Object.values(d.groups || {}).forEach(g => Object.entries(g.members || {}).forEach(([sid, role]) => {
    if (d.students?.[sid] && STR[role]) put[`${B}/profiles/${sid}/xp/${role}`] = (d.profiles?.[sid]?.xp?.[role] || 0) + 1;
  }));
  ['tasks', 'decisions', 'deliver', 'parking', 'play', 'reflection', 'challenge'].forEach(k => { del[`${B}/${k}`] = null; });
  del[`${B}/game`] = null;
  if (keepTeams) Object.entries(d.groups || {}).forEach(([gid, g]) => {
    const m = membersOf(g).filter(id => d.students?.[id]);
    put[`${B}/groups/${gid}/members`] = assignRoles(m, d.profiles, d.challenge);
  });
  put[`${B}/meta/stage`] = 2; put[`${B}/meta/projectNo`] = no + 1;
  put[`${B}/meta/project`] = { name: '', desc: '', items: [], week: 1, weeks: d.meta?.project?.weeks || 5 };
  await T.update(del); await T.update(put);
  if (!keepTeams) { const [d2, p2] = autoGroupUpdates({ ...T, d: { ...d, groups: d.groups, history: d.history } }); delete p2[`${B}/meta/stage`]; await T.update(d2); await T.update(p2); }
}
export function wireJourney(T) {
  const d = T.d, stage = d.meta?.stage || 1, m = `${T.base}/meta`;
  document.querySelectorAll('[data-gotab]').forEach(b => b.onclick = () => T.goTab(b.dataset.gotab));
  const startNext = async keepTeams => {
    const n = Object.keys(d.challenge || {}).length, all = ids(d).length;
    if (!await T.confirm(keepTeams ? 'לפתוח פרויקט חדש לאותם צוותים?' : 'לפתוח פרויקט חדש עם שיבוץ חדש?',
      `${n} מתוך ${all} תלמידים בחרו איך להמשיך, והתפקידים ייקבעו לפי הבחירות. הלוח, ההחלטות והתוצרים של הפרויקט הנוכחי יישמרו בארכיון, והכיתה תחזור לשלב 2 ("הצוות שלי") כדי שכל אחד יראה את התפקיד החדש.`, 'לפתוח פרויקט חדש')) return;
    await startNextProject(T, keepTeams);
    T.toast('הפרויקט החדש נפתח. עכשיו כדאי למלא את שם הפרויקט, התיאור והתוצרים.'); T.focus('p-name');
  };
  $('next-same')?.addEventListener('click', () => startNext(true));
  $('next-new')?.addEventListener('click', () => startNext(false));
  $('stage-next')?.addEventListener('click', async () => {
    const next = STAGES[stage], need = needsFirst(T);
    if (stage === 1 && !Object.keys(d.groups || {}).length) {
      if (!await T.confirm('לפתוח את שלב 2: הצוות שלי?', 'המערכת תשבץ עכשיו את כל הכיתה לצוותים באופן אוטומטי. אחר כך אפשר לשנות שיבוץ של כל תלמיד/ה בלשונית "צוותים ושיבוץ".', 'לשבץ ולפתוח')) return;
      await autoGroup(T, { openStage: true }); T.toast('הכיתה שובצה ושלב 2 נפתח. התלמידים מגלים עכשיו את הצוות.'); return T.goTab('groups');
    }
    if (need && need.tab === 'groups') { T.toast(need.text); return T.goTab('groups'); }
    if (!await T.confirm(`לפתוח את שלב ${stage + 1}: ${next.title}?`, need ? need.text + ' אפשר לפתוח גם עכשיו.' : 'התלמידים יראו את השלב החדש מיד במסע שלהם.', 'לפתוח')) return;
    await T.update({ [`${m}/stage`]: stage + 1 }); T.toast(`שלב ${stage + 1} נפתח. התלמידים רואים אותו עכשיו.`);
  });
  $('stage-prev')?.addEventListener('click', async () => { await T.update({ [`${m}/stage`]: stage - 1 }); T.toast(`חזרנו לשלב ${stage - 1}`); });
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = async () => { await T.update({ [`${m}/mode`]: b.dataset.mode }); T.focus('mode-' + b.dataset.mode); });
  $('proj').onsubmit = async e => {
    e.preventDefault();
    const week = Math.max(1, +$('p-week').value || 1), weeks = Math.max(week, +$('p-weeks').value || week);
    const items = $('p-items').value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12).map(x => x.slice(0, 80));
    await T.update({ [`${m}/project`]: { name: $('p-name').value.trim().slice(0, 40), desc: $('p-desc').value.trim().slice(0, 400), items, week, weeks } }); T.toast('נשמר. התלמידים רואים את הפרויקט מיד.');
  };
}

// ================= חוזקות =================
export function strengthsPanel(T) {
  const d = T.d, gifted = d.meta?.mode === 'gifted', ks = gifted ? [...CORE, ...GIFT] : CORE, list = ids(d);
  const done = list.filter(id => Object.keys(d.profiles?.[id]?.scores || {}).length >= 4).length;
  return `<section class="card"><h2>${icon('search')}פרופילי חוזקות <span class="side">${done} מתוך ${list.length} סיימו</span></h2>
    <p class="help" style="margin-bottom:10px">${icon('lock', 14)} רק את/ה רואה את הציונים. התלמידים רואים פרופיל בלי מספרים.</p>
    <div class="table-wrap"><table style="min-width:${ks.length * 90 + 260}px"><thead><tr><th scope="col">שם</th><th scope="col">חוזקה מובילה</th>${ks.map(k => `<th scope="col">${STR[k].name}</th>`).join('')}<th scope="col">כוח־על</th></tr></thead>
    <tbody>${list.map(id => { const p = d.profiles?.[id], sc = p?.scores || {};
      return `<tr><td>${nm(d, id)}${gifted && isLeader(p) ? ' <span class="chip" style="background:#EDE9FE;color:#5B21B6">מוביל/ה</span>' : ''}</td><td>${p ? strChip(primaryOf(p)) : '<span class="muted">עוד לא התחיל/ה</span>'}</td>
        ${ks.map(k => `<td>${sc[k] != null ? `<span style="display:inline-flex;gap:6px;align-items:center"><span class="bar" style="width:48px"><i style="width:${sc[k]}%;background:${STR[k].color}"></i></span>${sc[k]}</span>` : '<span class="muted">—</span>'}</td>`).join('')}
        <td>${p?.sup && p.sup !== 'none' ? strChip(p.sup) : '<span class="muted">—</span>'}</td></tr>`; }).join('')}</tbody></table></div></section>`;
}

// ================= צוותים ושיבוץ =================
export const choiceLabel = ch => ch?.role && STR[ch.role] ? `${ch.kind === 'continue' ? 'ממשיך/ה' : 'מאתגר/ת'}: ${STR[ch.role].name}${ch.partner ? ' · שותף חדש' : ''}` : 'בחר/ה אתגר';
// השיבוץ אוטומטי. המורה יכול/ה לשנות שיבוץ של תלמיד/ה מסוים/ת: להעביר, להחליף או לשנות תפקיד.
const NAMES = ['גשר', 'מגדלור', 'כוכב צפון', 'שורשים', 'מצפן', 'גל', 'אופק', 'ניצוץ'];
const pastEdges = d => collaborationEdges({ history: d.history, game: d.game }); // בלי הצוותים הנוכחיים
function groupStats(d, members, W) {
  const P = id => primaryOf(d.profiles?.[id]), prim = new Set(members.map(P).filter(Boolean));
  const repeats = [];
  for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) { const w = pastWeight(W, members[i], members[j]); if (w >= 2) repeats.push([members[i], members[j], w]); }
  return { missing: CORE.filter(k => !prim.has(k)), repeats, leads: members.filter(id => isLeader(d.profiles?.[id])) };
}
// שיבוץ אוטומטי לכל הכיתה (הצוותים הקודמים נשמרים בהיסטוריה)
export function autoGroupUpdates(T, { openStage = false } = {}) {
  const d = T.d, all = ids(d), k = Math.max(1, Math.min(8, Math.round(all.length / 4)));
  const res = proposeGroups({ ids: all, profiles: d.profiles || {}, W: collaborationEdges({ groups: d.groups, history: d.history, game: d.game }),
    challenges: d.challenge || {}, k, mode: d.meta?.mode, seed: (Date.now() % 100000) + 7 });
  const del = { [`${T.base}/groups`]: null, [`${T.base}/groupOf`]: null }, put = {};
  if (d.groups) put[`${T.base}/history/h${Date.now()}`] = Object.fromEntries(Object.entries(d.groups).map(([g, x]) => [g, Object.fromEntries(membersOf(x).map(id => [id, true]))]));
  res.groups.filter(m => m.length).forEach((m, i) => {
    const gid = 'g' + Date.now().toString(36) + i;
    put[`${T.base}/groups/${gid}`] = { name: NAMES[i % NAMES.length], color: i, members: assignRoles(m, d.profiles, d.challenge) };
    m.forEach(id => { put[`${T.base}/groupOf/${id}`] = gid; });
  });
  if (openStage && (d.meta?.stage || 1) < 2) put[`${T.base}/meta/stage`] = 2;
  return [del, put];
}
export async function autoGroup(T, opts) { const [del, put] = autoGroupUpdates(T, opts); await T.update(del); await T.update(put); }
// תלמיד/ה חדש/ה מצטרף/ת אוטומטית לצוות שהכי מתאים: הקטן ביותר, ועדיף שחסרה בו החוזקה שלו/ה
export function placeNewcomers(T) {
  const d = T.d, groups = Object.entries(d.groups || {});
  if (!groups.length) return null;
  const missing = ids(d).filter(id => !d.groupOf?.[id]);
  if (!missing.length) return null;
  const size = Object.fromEntries(groups.map(([g, x]) => [g, membersOf(x).length])), upd = {};
  missing.forEach(id => {
    const p = primaryOf(d.profiles?.[id]);
    const [gid, g] = groups.slice().sort(([a, ga], [b, gb]) => (size[a] - size[b]) || ((p && Object.values(ga.members || {}).includes(p) ? 1 : 0) - (p && Object.values(gb.members || {}).includes(p) ? 1 : 0)))[0];
    const taken = new Set(Object.values(g.members || {})), role = (p && !taken.has(p)) ? p : (CORE.find(c => !taken.has(c)) || p || 'research');
    upd[`${T.base}/groups/${gid}/members/${id}`] = role; upd[`${T.base}/groupOf/${id}`] = gid; size[gid]++;
  });
  return upd;
}
function groupCard(T, gid, g, W) {
  const d = T.d, members = membersOf(g).filter(id => d.students?.[id]), st = groupStats(d, members, W), color = gColor(g), pick = T.state.pick;
  const pickedHere = pick && members.includes(pick);
  return `<section class="card" style="border-top:6px solid ${color};display:grid;gap:10px" aria-labelledby="gh-${gid}">
    <div style="display:flex;align-items:center;gap:8px"><h3 id="gh-${gid}" style="font-family:var(--head);font-size:20px;font-weight:600">${esc(g.name)}</h3><span class="muted" style="font-size:14px">${members.length} תלמידים</span></div>
    <div class="covers" style="justify-content:flex-start">${CORE.map(k => st.missing.includes(k) ? `<span class="str-chip" style="background:#fff;color:var(--bad);box-shadow:inset 0 0 0 1.5px var(--bad)">${icon('x', 12)}${STR[k].name}</span>` : strChip(k)).join('')}</div>
    <ul class="mates">${members.map(id => { const ch = d.challenge?.[id], isPick = pick === id;
      return `<li class="mate" style="${isPick ? 'box-shadow:inset 0 0 0 2px var(--primary);background:var(--primary-soft)' : pick && !pickedHere ? 'outline:2px dashed var(--primary);outline-offset:-2px' : ''};flex-wrap:wrap">
        <button type="button" class="btn-ghost" data-pick="${id}" id="pk-${id}" aria-pressed="${isPick}" style="padding:0;gap:10px;color:inherit;font-weight:400;flex:1;justify-content:flex-start;min-width:150px"
          aria-label="${nm(d, id)}: ${pick && !isPick && !pickedHere ? 'להחליף עם ' + nm(d, pick) : isPick ? 'נבחר/ה, לחיצה מבטלת' : 'לבחור כדי להעביר או להחליף'}">
          ${avatar(id, d.students?.[id]?.name)}<span style="text-align:right"><b>${nm(d, id)}</b><span class="rl" style="display:block">${primaryOf(d.profiles?.[id]) ? 'חוזקה: ' + STR[primaryOf(d.profiles[id])].name : 'עוד בלי אבחון'}</span></span></button>
        <label class="sr-only" for="role-${id}">תפקיד של ${nm(d, id)}</label>
        <select class="field" id="role-${id}" data-role="${id}" data-gid="${gid}" style="width:auto;min-height:38px;padding:0 8px;font-size:14px">${CORE.map(k => `<option value="${k}" ${g.members[id] === k ? 'selected' : ''}>${STR[k].role}</option>`).join('')}</select>
        ${ch || (d.meta?.mode === 'gifted' && isLeader(d.profiles?.[id])) ? `<span style="width:100%;display:flex;gap:4px;flex-wrap:wrap">${ch ? `<span class="chip" style="background:var(--primary-soft);color:var(--primary-press)">${choiceLabel(ch)}</span>` : ''}${d.meta?.mode === 'gifted' && isLeader(d.profiles?.[id]) ? '<span class="chip" style="background:#EDE9FE;color:#5B21B6">מוביל/ה</span>' : ''}</span>` : ''}</li>`; }).join('')}</ul>
    ${st.repeats.map(([a, b, w]) => `<p class="nudge" style="font-size:13px">${icon('bell', 16)}${nm(d, a)} ו${nm(d, b)} כבר עבדו יחד ${w} פעמים</p>`).join('')}
    ${d.meta?.mode === 'gifted' && st.leads.length > 1 ? `<p class="nudge" style="font-size:13px">${icon('bell', 16)}${st.leads.length} מובילים באותה קבוצה</p>` : ''}
    ${!st.repeats.length && !st.missing.length ? `<p style="font-size:13px;background:var(--ok-soft);color:var(--ok-ink);border-radius:10px;padding:6px 8px">${icon('check', 14)} כל החוזקות מכוסות, ואין קליקות</p>` : ''}
    ${pick && !pickedHere ? `<button class="btn sm" type="button" data-moveto="${gid}" id="mv-${gid}">${icon('next', 16)}להעביר את ${nm(d, pick)} לצוות הזה</button>` : ''}</section>`;
}
export function groupsPanel(T) {
  const d = T.d, groups = Object.entries(d.groups || {}), W = pastEdges(d), noProfile = ids(d).filter(id => !d.profiles?.[id]).length, pick = T.state.pick;
  if (!groups.length) return `<section class="card" style="display:grid;gap:12px;max-width:720px"><h2>${icon('users')}שיבוץ אוטומטי</h2>
      <p>כשפותחים את שלב 2, המערכת משבצת את כל הכיתה לצוותים: חוזקות משלימות, שבירת קליקות, עדיפות למי שעוד לא עבד עם אחרים${d.meta?.mode === 'gifted' ? ', פיזור מובילים' : ''} והאתגרים האישיים. אחר כך אפשר לשנות שיבוץ של כל תלמיד/ה.</p>
      ${noProfile ? `<p class="nudge">${icon('bell', 18)}${noProfile} תלמידים עוד לא סיימו את האבחון. השיבוץ יהיה מדויק יותר אחרי האבחון.</p>` : ''}
      <button class="btn" type="button" id="auto-now" ${ids(d).length < 2 ? 'disabled' : ''} style="justify-self:start">${icon('users')}לשבץ אוטומטית עכשיו${(d.meta?.stage || 1) < 2 ? ' ולפתוח את שלב 2' : ''}</button></section>`;
  return `<section class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h2 style="margin:0">${icon('users')}הצוותים</h2>
      <span class="muted" style="font-size:14px">השיבוץ נעשה אוטומטית. כדי לשנות: לוחצים על תלמיד/ה, ואז על תלמיד/ה בצוות אחר (החלפה) או "להעביר לצוות הזה". אפשר גם לשנות תפקיד. כל שינוי נשמר מיד.</span>
      <span style="flex:1"></span><button class="btn alt" type="button" id="regroup">שיבוץ מחדש לכל הכיתה</button></section>
    ${pick ? `<p class="nudge" role="status"><b>${nm(d, pick)}</b>&nbsp;נבחר/ה. לוחצים על תלמיד/ה בצוות אחר כדי להחליף ביניהם, או על "להעביר לצוות הזה". <button class="btn-ghost" type="button" id="pick-cancel">ביטול</button></p>` : ''}
    <div class="grid2" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${groups.map(([gid, g]) => groupCard(T, gid, g, W)).join('')}</div>`;
}
export function wireGroups(T) {
  const d = T.d, S = T.state, B = T.base, gOf = id => d.groupOf?.[id];
  $('auto-now')?.addEventListener('click', async () => { await autoGroup(T, { openStage: true }); T.toast((d.meta?.stage || 1) < 2 ? 'הכיתה שובצה ושלב 2 נפתח.' : 'הכיתה שובצה לצוותים.'); });
  $('regroup')?.addEventListener('click', async () => {
    if (!await T.confirm('שיבוץ מחדש לכל הכיתה?', 'כל התלמידים יקבלו צוותים חדשים. הצוותים הנוכחיים יישמרו בהיסטוריה (למפת הכוכבים), והלוחות של הפרויקט הנוכחי יוסתרו מהתלמידים.', 'לשבץ מחדש')) return;
    S.pick = null; await autoGroup(T); T.toast('הכיתה שובצה מחדש.');
  });
  $('pick-cancel')?.addEventListener('click', () => { const id = S.pick; S.pick = null; T.render('pk-' + id); });
  // תפקיד חדש למי שעובר/ת לצוות: החוזקה שלו/ה אם פנויה, אחרת תפקיד שחסר בצוות
  const roleIn = (gid, id, exclude) => { const taken = new Set(Object.entries(d.groups[gid].members || {}).filter(([m]) => m !== exclude).map(([, r]) => r)), p = primaryOf(d.profiles?.[id]);
    return p && !taken.has(p) ? p : CORE.find(c => !taken.has(c)) || p || 'research'; };
  document.querySelectorAll('[data-pick]').forEach(b => b.onclick = async () => {
    const id = b.dataset.pick;
    if (!S.pick || S.pick === id) { S.pick = S.pick === id ? null : id; return T.render('pk-' + id); }
    const a = S.pick, ga = gOf(a), gb = gOf(id);
    if (ga === gb) { S.pick = id; return T.render('pk-' + id); }
    S.pick = null;
    await T.update({ [`${B}/groups/${ga}/members/${a}`]: null, [`${B}/groups/${gb}/members/${id}`]: null,
      [`${B}/groups/${gb}/members/${a}`]: roleIn(gb, a, id), [`${B}/groups/${ga}/members/${id}`]: roleIn(ga, id, a),
      [`${B}/groupOf/${a}`]: gb, [`${B}/groupOf/${id}`]: ga });
    T.toast(`${d.students[a].name} ו${d.students[id].name} הוחלפו`); T.focus('pk-' + a);
  });
  document.querySelectorAll('[data-moveto]').forEach(b => b.onclick = async () => {
    const to = b.dataset.moveto, id = S.pick, from = gOf(id); S.pick = null;
    if (membersOf(d.groups[from]).length <= 1) return T.toast('אי אפשר להשאיר צוות ריק. אפשר להחליף במקום להעביר.');
    await T.update({ [`${B}/groups/${from}/members/${id}`]: null, [`${B}/groups/${to}/members/${id}`]: roleIn(to, id), [`${B}/groupOf/${id}`]: to });
    T.toast(`${d.students[id].name} עבר/ה לצוות ${d.groups[to].name}`); T.focus('pk-' + id);
  });
  document.querySelectorAll('[data-role]').forEach(sel => sel.onchange = async () => {
    await T.update({ [`${B}/groups/${sel.dataset.gid}/members/${sel.dataset.role}`]: sel.value });
    T.toast(`התפקיד של ${d.students[sel.dataset.role].name}: ${STR[sel.value].role}`); T.focus(sel.id);
  });
}

// ================= משחק החימום =================
export function gamePanel(T) {
  const d = T.d, g = d.game, mode = d.meta?.mode || 'regular', L = GAME_LEVELS[mode];
  if (!g?.active) {
    const pairs = pairUp(d.groups || {}, ids(d));
    return `<section class="card" style="display:grid;gap:12px;max-width:720px"><h2>${icon('eyeoff')}המתאר העיוור</h2>
      <p>אחד/ת מתאר/ת בצ'אט, השאר בונים בלי לראות. בכל סיבוב מתחלפים. כ־${Math.round(L.seconds / 60 * 2)} דקות.</p>
      <ul style="margin:0;padding-inline-start:18px;display:grid;gap:4px"><li>רמה: <b>${L.name}</b> (לפי מצב הכיתה): לוח ${L.n}×${L.n}, ${L.shapes} צורות${L.msgLimit ? `, ${L.msgLimit} הודעות למתאר/ת` : ', צ\'אט חופשי'}</li>
        <li>${pairs.length} זוגות${pairs.some(p => p.length === 3) ? ' (אחת שלישייה)' : ''}, ${Object.keys(d.groups || {}).length ? 'מתוך הצוותים' : 'לפי סדר השמות'}</li></ul>
      <button class="btn" type="button" id="game-start" ${ids(d).length < 2 ? 'disabled' : ''}>${icon('play')}להפעיל עכשיו לכל הכיתה</button>
      ${(d.meta?.stage || 1) < 3 ? '<p class="help">הפעלת המשחק תפתח את שלב 3 במסע של התלמידים.</p>' : ''}</section>`;
  }
  const rows = Object.entries(g.pairs || {}).map(([pid, p]) => { const pl = d.play?.[pid] || {}, m = Object.entries(p.m).sort((a, b) => a[1] - b[1]).map(([id]) => id), sc = Object.values(pl.scores || {});
    return { pid, m, phase: pl.phase || 'lobby', round: (pl.round || 0) + 1, avg: sc.length ? Math.round(sc.reduce((a, x) => a + x, 0) / sc.length) : null }; });
  const doneN = rows.filter(r => r.phase === 'done').length, PH = { lobby: 'ממתינים', play: 'משחקים', result: 'רואים תוצאה', done: 'סיימו' };
  return `<section class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;background:linear-gradient(135deg,#FFFBEB,#FEF3C7)">
    <span class="orb" style="background:#fff;color:var(--yellow-ink)">${icon('eyeoff')}</span><div style="flex:1;min-width:200px"><b>המתאר העיוור פועל · רמה ${GAME_LEVELS[g.level]?.name}</b>
    <div class="muted">${doneN} מתוך ${rows.length} זוגות סיימו</div><span class="bar" style="margin-top:6px;max-width:360px;height:10px"><i style="width:${100 * doneN / Math.max(1, rows.length)}%;background:var(--yellow)"></i></span></div>
    <button class="btn alt" type="button" id="game-stop">לסיים את המשחק</button></section>
    <section class="card"><h2>הזוגות</h2><div class="table-wrap"><table><thead><tr><th scope="col">זוג</th><th scope="col">מצב</th><th scope="col">סיבוב</th><th scope="col">דיוק ממוצע</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${r.m.map(id => nm(d, id)).join(' · ')}</td><td>${PH[r.phase]}</td><td>${r.phase === 'done' ? '—' : `${r.round} מתוך ${r.m.length}`}</td><td>${r.avg != null ? r.avg + '%' : '—'}</td></tr>`).join('')}</tbody></table></div></section>`;
}
export function wireGame(T) {
  const d = T.d;
  $('game-start')?.addEventListener('click', async () => {
    const pairs = pairUp(d.groups || {}, ids(d)), id = 'w' + Date.now().toString(36), P = {};
    pairs.forEach((p, i) => { P['p' + i] = { m: Object.fromEntries(p.map((sid, k) => [sid, k])) }; });
    await T.update({ [`${T.base}/play`]: null });
    await T.update({ [`${T.base}/game`]: { id, level: d.meta?.mode === 'gifted' ? 'gifted' : 'regular', active: true, startedAt: T.ts(), pairs: P },
      ...((d.meta?.stage || 1) < 3 ? { [`${T.base}/meta/stage`]: 3 } : {}) });
    T.toast((d.meta?.stage || 1) < 3 ? 'המשחק הופעל ושלב 3 נפתח. התלמידים רואים אותו עכשיו.' : 'המשחק הופעל. התלמידים רואים אותו בשלב 3.');
  });
  $('game-stop')?.addEventListener('click', async () => {
    if (!await T.confirm('לסיים את המשחק לכל הכיתה?', 'זוגות שלא סיימו לא יקבלו תוצאה. התוצאות של מי שסיים נשמרות.', 'לסיים')) return;
    await T.update({ [`${T.base}/game/active`]: false }); T.toast('המשחק הסתיים');
  });
}

// ================= מעקב: מדד, התראות, מפת כוכבים, איזון =================
function teamCtx(d, gid, g) {
  const res = {}, inbox = {}; membersOf(g).forEach(id => { res[id] = d.results?.[id] || {}; inbox[id] = d.inbox?.[id] || {}; });
  return teamScore({ group: g, tasks: d.tasks?.[gid] || {}, decisions: d.decisions?.[gid] || {}, results: res, inbox });
}
export function overviewPanel(T) {
  const d = T.d, groups = Object.entries(d.groups || {}), W = edgesOf(d), S = T.state;
  const alerts = teacherAlerts({ students: d.students, groups: d.groups || {}, tasks: d.tasks || {}, W, mode: d.meta?.mode }).filter(a => !S.dismissed?.[a.type + a.who + a.gid]);
  const scores = groups.map(([gid, g]) => ({ gid, g, t: teamCtx(d, gid, g), b: balanceInfo(g, d.tasks?.[gid]) }));
  const avg = scores.filter(x => x.t.parts.length).map(x => x.t.score), outside = ids(d).filter(id => !Object.keys(W).some(k => k.split('|').includes(id)));
  const thanksWeek = Object.values(d.inbox || {}).reduce((a, o) => a + Object.values(o || {}).filter(x => x.at > weekAgo()).length, 0);
  return `<div class="stat-row">
      <div class="card stat"><b>${avg.length ? Math.round(avg.reduce((a, x) => a + x, 0) / avg.length) : '—'}</b><span>מדד צוות ממוצע</span></div>
      <div class="card stat"><b class="${alerts.length ? 'zero' : ''}">${alerts.length}</b><span>התראות פתוחות</span></div>
      <div class="card stat"><b class="${outside.length ? 'zero' : ''}">${outside.length}</b><span>מחוץ למפת הכוכבים</span></div>
      <div class="card stat"><b>${thanksWeek}</b><span>תודות השבוע</span></div></div>
  <div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr))">
    <section class="card" aria-labelledby="al-h"><h2 id="al-h">${icon('bell')}התראות ${alerts.length ? `<span class="chip" style="background:var(--bad-soft);color:var(--bad)">${alerts.length}</span>` : ''}</h2>
      ${alerts.length ? `<ul style="list-style:none;padding:0;margin:0;display:grid;gap:10px">${alerts.map((a, i) => `<li style="background:#F8FAFC;border-radius:14px;padding:12px;border-inline-start:5px solid ${a.sev === 'high' ? 'var(--bad)' : '#B45309'};display:grid;gap:8px">
        <div><div style="font-size:13px;font-weight:700;color:${a.sev === 'high' ? 'var(--bad)' : '#B45309'}">${a.type}</div><div style="font-weight:500">${a.what}</div></div>
        <div style="background:#fff;border-radius:10px;padding:8px 10px;font-size:14px;display:flex;gap:8px">${icon('bulb', 18)}<span><b>צעד מומלץ:</b> ${a.rec}</span></div>
        <div><button class="btn sm" type="button" data-dismiss="${esc(a.type + a.who + a.gid)}" id="dis-${i}">${icon('check', 16)}טיפלתי</button></div></li>`).join('')}</ul>`
        : `<p class="empty" style="color:var(--ok)">אין התראות פתוחות</p>`}</section>
    <section class="card" aria-labelledby="map-h"><h2 id="map-h">${icon('nodes')}מפת כוכבים</h2>
      <p class="muted" style="font-size:14px">קו = עבדו יחד בצוות או בזוג. קו עבה = יותר פעמים.</p>${starMap(d, W, true)}
      <details style="margin-top:8px"><summary style="cursor:pointer;color:var(--primary-press);font-weight:500">להציג כרשימה</summary><ul style="font-size:14px">${ids(d).map(id => { const p = Object.entries(W).filter(([k]) => k.split('|').includes(id));
        return `<li><b>${nm(d, id)}</b>: ${p.length ? p.map(([k, w]) => `${nm(d, k.split('|').find(x => x !== id))} (${w})`).join(', ') : 'עוד בלי שותפים'}</li>`; }).join('')}</ul></details></section>
  </div>
  <section class="card"><h2>${icon('users')}הצוותים</h2>${groups.length ? `<div class="table-wrap"><table style="min-width:760px"><thead><tr><th scope="col">צוות</th><th scope="col">חברים ותפקידים</th><th scope="col">מדד צוות</th><th scope="col">רכיבים</th><th scope="col">איזון תרומה</th></tr></thead><tbody>
    ${scores.map(({ g, t, b }) => `<tr><td><b style="display:inline-flex;gap:6px;align-items:center"><i style="width:12px;height:12px;border-radius:50%;background:${gColor(g)}"></i>${esc(g.name)}</b></td>
      <td class="muted" style="font-size:14px">${membersOf(g).map(id => `${nm(d, id)} (${STR[g.members[id]]?.role || ''})`).join(' · ')}</td>
      <td>${t.parts.length ? `<b style="font-family:var(--head);font-size:18px">${t.score}</b> <span class="chip">${t.level}</span>` : '<span class="muted">עוד לא נמדד</span>'}</td>
      <td style="font-size:13px">${t.parts.map(([k, v]) => `${k} ${v}`).join(' · ') || '—'}</td>
      <td>${b.done >= 3 && b.topShare > 0.7 ? `<span style="color:var(--bad);font-weight:700">${nm(d, b.top)}: ${Math.round(b.topShare * 100)}%</span>` : `<span class="muted">${b.done ? 'מאוזן' : '—'}</span>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">עוד אין צוותים.</p>'}</section>
  ${groups.length ? `<section class="card"><h2>${icon('scale')}איזון תרומה בצוותים <span class="side">רק את/ה רואה את הפירוט</span></h2>
    <div class="grid2" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${scores.map(({ g, b }) => `<div style="background:#F8FAFC;border-radius:14px;padding:12px;${b.done >= 3 && b.topShare > 0.7 ? 'box-shadow:inset 0 0 0 2px var(--bad)' : ''}">
      <b>${esc(g.name)}</b>${membersOf(g).map(id => { const c = b.per[id] || 0, p = b.done ? Math.round(100 * c / b.done) : 0;
        return `<div style="display:grid;grid-template-columns:60px 1fr 56px;gap:6px;align-items:center;font-size:14px;margin-top:6px"><span>${nm(d, id)}</span><span class="bar"><i style="width:${p}%;background:${gColor(g)}"></i></span><span class="muted" style="text-align:left">${c} · ${p}%</span></div>`; }).join('')}</div>`).join('')}</div></section>` : ''}`;
}
export function wireOverview(T) {
  document.querySelectorAll('[data-dismiss]').forEach(b => b.onclick = () => { T.state.dismissed ||= {}; T.state.dismissed[b.dataset.dismiss] = true; T.render(); T.toast('סומן כטופל'); });
}

// מפת כוכבים: כל צוות באשכול; בהקרנה לא מסמנים אף תלמיד
export function starMap(d, W, markLonely) {
  const groups = Object.values(d.groups || {}), all = ids(d), pos = {}, Wd = 640, H = 420;
  const k = Math.max(1, groups.length), cols = Math.ceil(Math.sqrt(k)), rows = Math.ceil(k / cols);
  groups.forEach((g, gi) => { const cx = (gi % cols + 0.5) * Wd / cols, cy = (Math.floor(gi / cols) + 0.5) * H / rows, m = membersOf(g), R = Math.min(70, Wd / cols / 3);
    m.forEach((id, j) => { const a = j / m.length * Math.PI * 2 + gi; pos[id] = [cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.8]; }); });
  const loose = all.filter(id => !pos[id]); loose.forEach((id, j) => { pos[id] = [Wd / 2 + (j - (loose.length - 1) / 2) * 60, H / 2]; });
  const colorOf = id => { const g = groups.find(x => x.members?.[id]); return g ? gColor(g) : '#94A3B8'; };
  const edges = Object.entries(W).filter(([key]) => key.split('|').every(x => pos[x])).map(([key, w]) => { const [a, b] = key.split('|');
    return `<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" stroke="#CBD5E1" stroke-width="${1 + w * 1.5}" stroke-linecap="round"/>`; }).join('');
  const nodes = all.map(id => { const [x, y] = pos[id], lonely = markLonely && !Object.keys(W).some(kk => kk.split('|').includes(id));
    return `${lonely ? `<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#B91C1C" stroke-width="2.5" stroke-dasharray="4 4"/>` : ''}<circle cx="${x}" cy="${y}" r="14" fill="${colorOf(id)}" stroke="#fff" stroke-width="3"/>
      <text x="${x}" y="${y + 32}" text-anchor="middle" font-family="Rubik,sans-serif" font-size="${markLonely ? 13 : 18}" font-weight="700" fill="#0F172A" paint-order="stroke" stroke="#fff" stroke-width="4">${nm(d, id)}</text>`; }).join('');
  return `<svg viewBox="0 0 ${Wd} ${H + 20}" style="width:100%;height:auto;direction:ltr" role="img" aria-label="מפת כוכבים של הכיתה">${edges}${nodes}</svg>`;
}
