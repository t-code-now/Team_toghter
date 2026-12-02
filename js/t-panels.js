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
      ${stage < 6 ? `<button class="btn ${needsFirst(T) ? 'alt' : ''}" type="button" id="stage-next">לפתוח את שלב ${stage + 1}: ${STAGES[stage].title}</button>` : ''}
      ${stage > 1 ? `<button class="btn alt" type="button" id="stage-prev">לחזור לשלב ${stage - 1}</button>` : ''}</div></section>
  <div style="display:grid;gap:16px">
    <section class="card" aria-labelledby="md-h"><h2 id="md-h">מצב כיתה</h2>
      <div class="tabs" role="radiogroup" aria-labelledby="md-h">${[['regular', 'רגיל'], ['gifted', 'מחוננים ומצוינות']].map(([k, t]) => `<button type="button" role="radio" aria-checked="${mode === k}" aria-selected="${mode === k}" data-mode="${k}" id="mode-${k}">${t}</button>`).join('')}</div>
      <p class="muted" style="font-size:14px;margin-top:10px">${mode === 'gifted' ? 'נוספים: 3 אתגרי אבחון (חשיבה מערכתית, בקרה לוגית, הובלה רעיונית), פיזור מובילים בשיבוץ, תפקיד משני, חניון רעיונות, התראת איזון, ומשחק חימום ברמה קשה.' : 'האבחון כולל 4 חוזקות ליבה, והמשחק ברמה רגילה.'}</p></section>
    <section class="card" aria-labelledby="pr-h"><h2 id="pr-h">הפרויקט</h2>
      <form id="proj" style="display:grid;gap:10px"><div><label class="lbl" for="p-name">שם הפרויקט</label><input class="field" id="p-name" maxlength="40" value="${esc(p.name || '')}" placeholder="למשל: עיר של מחר"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="lbl" for="p-week">שבוע נוכחי</label><input class="field" id="p-week" type="number" min="1" max="20" value="${p.week || 1}"></div>
        <div><label class="lbl" for="p-weeks">מתוך</label><input class="field" id="p-weeks" type="number" min="1" max="20" value="${p.weeks || 5}"></div></div>
        <button class="btn" type="submit">לשמור</button></form></section>
  </div></div>`;
}
// מה צריך לפני שפותחים את השלב הבא (למשל צוותים)
function needsFirst(T) {
  const d = T.d, stage = d.meta?.stage || 1, hasGroups = Object.keys(d.groups || {}).length > 0;
  if (stage === 1 && !hasGroups) return { tab: 'groups', text: 'לפני שלב 2 צריך לאשר שיבוץ צוותים. אישור השיבוץ יפתח את שלב 2 אוטומטית.', btn: 'לשיבוץ הצוותים' };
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
    ${need ? `<button class="btn sm" type="button" data-gotab="${need.tab}" style="justify-self:start">${need.btn}</button>` : stage === 6 ? '<button class="btn sm" type="button" data-gotab="groups" style="justify-self:start">לשיבוץ לפרויקט הבא</button>' : ''}</div>`;
}
export function wireJourney(T) {
  const d = T.d, stage = d.meta?.stage || 1, m = `${T.base}/meta`;
  document.querySelectorAll('[data-gotab]').forEach(b => b.onclick = () => T.goTab(b.dataset.gotab));
  $('stage-next')?.addEventListener('click', async () => {
    const next = STAGES[stage], need = needsFirst(T);
    if (need && need.tab === 'groups') { T.toast(need.text); return T.goTab('groups'); }
    if (!await T.confirm(`לפתוח את שלב ${stage + 1}: ${next.title}?`, need ? need.text + ' אפשר לפתוח גם עכשיו.' : 'התלמידים יראו את השלב החדש מיד במסע שלהם.', 'לפתוח')) return;
    await T.update({ [`${m}/stage`]: stage + 1 }); T.toast(`שלב ${stage + 1} נפתח. התלמידים רואים אותו עכשיו.`);
  });
  $('stage-prev')?.addEventListener('click', async () => { await T.update({ [`${m}/stage`]: stage - 1 }); T.toast(`חזרנו לשלב ${stage - 1}`); });
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = async () => { await T.update({ [`${m}/mode`]: b.dataset.mode }); T.focus('mode-' + b.dataset.mode); });
  $('proj').onsubmit = async e => {
    e.preventDefault();
    const week = Math.max(1, +$('p-week').value || 1), weeks = Math.max(week, +$('p-weeks').value || week);
    await T.update({ [`${m}/project`]: { name: $('p-name').value.trim().slice(0, 40), week, weeks } }); T.toast('נשמר');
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
function groupStats(d, members, W) {
  const P = id => primaryOf(d.profiles?.[id]), prim = new Set(members.map(P).filter(Boolean));
  let repeats = [];
  for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) { const w = pastWeight(W, members[i], members[j]); if (w >= 2) repeats.push([members[i], members[j], w]); }
  return { missing: CORE.filter(k => !prim.has(k)), repeats, leads: members.filter(id => isLeader(d.profiles?.[id])) };
}
function groupCard(T, members, i, { editable = false, name, roles = {}, W }) {
  const d = T.d, st = groupStats(d, members, W), color = GROUP_COLORS[i % GROUP_COLORS.length], pick = T.state.pick;
  return `<section class="card" style="border-top:6px solid ${color};display:grid;gap:10px">
    <div style="display:flex;align-items:center;gap:8px"><h3 style="font-family:var(--head);font-size:20px;font-weight:600">${esc(name)}</h3><span class="muted" style="font-size:14px">${members.length} תלמידים</span>
      ${editable ? `<button class="btn-ghost" type="button" data-lock="${i}" aria-pressed="${!!T.state.locked?.[i]}" style="margin-inline-start:auto">${icon('lock', 16)}${T.state.locked?.[i] ? 'נעולה' : 'לנעול'}</button>` : ''}</div>
    <div class="covers" style="justify-content:flex-start">${CORE.map(k => st.missing.includes(k) ? `<span class="str-chip" style="background:#fff;color:var(--bad);box-shadow:inset 0 0 0 1.5px var(--bad)">${icon('x', 12)}${STR[k].name}</span>` : strChip(k)).join('')}</div>
    <ul class="mates">${members.map(id => { const r = STR[roles[id]], ch = d.challenge?.[id];
      const inner = `${avatar(id, d.students?.[id]?.name)}<div style="text-align:right"><b>${nm(d, id)}</b><div class="rl">${r ? r.role : ''}${primaryOf(d.profiles?.[id]) ? ` · ${STR[primaryOf(d.profiles[id])].name}` : ''}</div></div>
        <span style="margin-inline-start:auto;display:flex;flex-direction:column;gap:2px;align-items:flex-end">${ch ? `<span class="chip" style="background:var(--primary-soft);color:var(--primary-press)">אתגר: ${{ role: 'תפקיד חדש', partner: 'שותף חדש', skill: 'מיומנות' }[ch.kind] || ''}</span>` : ''}
        ${d.meta?.mode === 'gifted' && isLeader(d.profiles?.[id]) ? '<span class="chip" style="background:#EDE9FE;color:#5B21B6">מוביל/ה</span>' : ''}</span>`;
      return editable && !T.state.locked?.[i] ? `<li><button type="button" class="mate pick" data-pick="${id}" data-g="${i}" id="pk-${id}" aria-pressed="${pick === id}" style="width:100%;${pick === id ? 'box-shadow:inset 0 0 0 2px var(--primary);background:var(--primary-soft)' : pick ? 'outline:2px dashed var(--primary);outline-offset:-2px' : ''}">${inner}</button></li>` : `<li class="mate">${inner}</li>`; }).join('')}</ul>
    ${st.repeats.map(([a, b, w]) => `<p class="nudge" style="font-size:13px">${icon('bell', 16)}${nm(d, a)} ו${nm(d, b)} כבר עבדו יחד ${w} פעמים</p>`).join('')}
    ${d.meta?.mode === 'gifted' && st.leads.length > 1 ? `<p class="nudge" style="font-size:13px">${icon('bell', 16)}${st.leads.length} מובילים באותה קבוצה</p>` : ''}
    ${!st.repeats.length && !st.missing.length ? `<p style="font-size:13px;background:var(--ok-soft);color:var(--ok-ink);border-radius:10px;padding:6px 8px">${icon('check', 14)} כל החוזקות מכוסות, ואין קליקות</p>` : ''}
    ${editable && pick && !T.state.proposal[i].includes(pick) && !T.state.locked?.[i] ? `<button class="btn sm" type="button" data-moveto="${i}">להעביר את ${nm(d, pick)} לכאן</button>` : ''}</section>`;
}
export function groupsPanel(T) {
  const d = T.d, W = edgesOf(d), S = T.state;
  if (S.proposal) {
    const W2 = collaborationEdges({ history: { cur: Object.fromEntries(Object.entries(d.groups || {}).map(([g, x]) => [g, x.members])) , ...(d.history || {}) }, game: d.game });
    return `<section class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h2 style="margin:0">הצעת שיבוץ</h2>
      <span class="muted" style="font-size:14px">חוזקות משלימות · שבירת קליקות · עדיפות למי שעוד לא עבד עם אחרים${d.meta?.mode === 'gifted' ? ' · פיזור מובילים' : ''} · אתגרים אישיים</span><span style="flex:1"></span>
      <label class="sr-only" for="k-groups">מספר קבוצות</label><select class="field" id="k-groups" style="width:auto">${[2, 3, 4, 5, 6, 7, 8].filter(k => k <= Math.max(2, ids(d).length / 3)).map(k => `<option value="${k}" ${k === S.k ? 'selected' : ''}>${k} קבוצות</option>`).join('')}</select>
      <button class="btn alt" type="button" id="reshuffle">הצעה אחרת</button><button class="btn" type="button" id="approve">${icon('check')}לאשר ולשלוח לתלמידים</button>
      <button class="btn-ghost" type="button" id="cancel-prop">ביטול</button></section>
      ${S.pick ? `<p class="nudge" role="status"><b>${nm(d, S.pick)}</b>&nbsp;נבחר/ה. לחיצה על תלמיד/ה בקבוצה אחרת תחליף ביניהם. <button class="btn-ghost" type="button" id="pick-cancel">ביטול</button></p>` : ''}
      <div class="grid2" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${S.proposal.map((m, i) => groupCard(T, m, i, { editable: true, name: S.names[i], roles: assignRoles(m, d.profiles, d.challenge), W: W2 })).join('')}</div>`;
  }
  const groups = Object.entries(d.groups || {}), noProfile = ids(d).filter(id => !d.profiles?.[id]).length;
  return `<section class="card" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h2 style="margin:0">${icon('users')}הצוותים</h2><span style="flex:1"></span>
      <button class="btn" type="button" id="new-groups" ${ids(d).length < 2 ? 'disabled' : ''}>${groups.length ? 'שיבוץ חדש לפרויקט הבא' : 'להציע שיבוץ'}</button></section>
    ${noProfile ? `<p class="nudge">${icon('bell', 18)}${noProfile} תלמידים עוד לא סיימו את אבחון החוזקות. אפשר לשבץ, אבל השיבוץ יהיה מדויק יותר אחרי האבחון.</p>` : ''}
    ${groups.length ? `<div class="grid2" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${groups.map(([gid, g]) => groupCard(T, membersOf(g), g.color ?? 0, { name: g.name, roles: g.members, W })).join('')}</div>`
      : '<p class="empty">עוד אין צוותים. המערכת תציע שיבוץ, ואת/ה מאשר/ת או משנה.</p>'}`;
}
const NAMES = ['גשר', 'מגדלור', 'כוכב צפון', 'שורשים', 'מצפן', 'גל', 'אופק', 'ניצוץ'];
export function wireGroups(T) {
  const d = T.d, S = T.state, W = edgesOf(d);
  const build = () => {
    const locked = (S.proposal || []).filter((_, i) => S.locked?.[i]);
    const res = proposeGroups({ ids: ids(d), profiles: d.profiles || {}, W, challenges: d.challenge || {}, k: S.k, mode: d.meta?.mode, seed: S.seed, locked });
    const out = []; let li = 0, fi = 0; const free = res.groups.slice(locked.length);
    for (let i = 0; i < S.k; i++) out.push(S.locked?.[i] && S.proposal?.[i] ? locked[li++] : free[fi++] || []);
    S.proposal = out; S.names ||= NAMES.slice(0, S.k);
  };
  $('new-groups')?.addEventListener('click', () => { S.k = Math.min(8, Math.max(2, Math.round(ids(d).length / 4))); S.seed = 7; S.locked = {}; S.names = NAMES.slice(0, S.k); S.proposal = null; build(); T.render(); });
  $('k-groups')?.addEventListener('change', e => { S.k = +e.target.value; S.locked = {}; S.names = NAMES.slice(0, S.k); S.proposal = null; build(); T.render('k-groups'); });
  $('reshuffle')?.addEventListener('click', () => { S.seed = (S.seed * 31 + 11) % 2147483647; build(); T.render('reshuffle'); });
  $('cancel-prop')?.addEventListener('click', () => { S.proposal = null; S.pick = null; T.render(); });
  $('pick-cancel')?.addEventListener('click', () => { S.pick = null; T.render(); });
  document.querySelectorAll('[data-lock]').forEach(b => b.onclick = () => { S.locked ||= {}; S.locked[b.dataset.lock] = !S.locked[b.dataset.lock]; S.pick = null; T.render(b.id); });
  document.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
    const id = b.dataset.pick, g = +b.dataset.g;
    if (!S.pick || S.pick === id) { S.pick = S.pick === id ? null : id; return T.render('pk-' + id); }
    const from = S.proposal.findIndex(m => m.includes(S.pick));
    if (from === g) { S.pick = id; return T.render('pk-' + id); }
    const A = S.proposal[from], B = S.proposal[g]; A[A.indexOf(S.pick)] = id; B[B.indexOf(id)] = S.pick;
    const moved = S.pick; S.pick = null; T.render('pk-' + moved);
  });
  document.querySelectorAll('[data-moveto]').forEach(b => b.onclick = () => {
    const to = +b.dataset.moveto, from = S.proposal.findIndex(m => m.includes(S.pick)), id = S.pick;
    S.proposal[from] = S.proposal[from].filter(x => x !== id); S.proposal[to].push(id); S.pick = null; T.render('pk-' + id);
  });
  $('approve')?.addEventListener('click', async () => {
    if (S.proposal.some(m => !m.length)) return T.toast('יש קבוצה ריקה. אפשר להעביר אליה תלמידים או לבחור פחות קבוצות.');
    if (!await T.confirm('לשלוח את השיבוץ לתלמידים?', 'הצוותים הקודמים יישמרו בהיסטוריה (למפת הכוכבים), והלוחות של הפרויקט הקודם יוסתרו מהתלמידים.', 'לשלוח')) return;
    const upd = {}, hid = 'h' + Date.now();
    if (d.groups) upd[`${T.base}/history/${hid}`] = Object.fromEntries(Object.entries(d.groups).map(([g, x]) => [g, Object.fromEntries(membersOf(x).map(id => [id, true]))]));
    upd[`${T.base}/groups`] = null; upd[`${T.base}/groupOf`] = null;
    S.proposal.forEach((m, i) => {
      const gid = 'g' + Date.now().toString(36) + i, roles = assignRoles(m, d.profiles, d.challenge);
      upd[`${T.base}/groups/${gid}`] = { name: S.names[i], color: i, members: roles };
      m.forEach(id => { upd[`${T.base}/groupOf/${id}`] = gid; });
    });
    // הפלטפורמה מבצעת את הכתיבות לפי הסדר: קודם מחיקה, אחר כך כתיבה
    const del = Object.fromEntries(Object.entries(upd).filter(([, v]) => v === null)), put = Object.fromEntries(Object.entries(upd).filter(([, v]) => v !== null));
    if ((d.meta?.stage || 1) < 2) put[`${T.base}/meta/stage`] = 2;
    await T.update(del); await T.update(put);
    S.proposal = null; S.pick = null; T.toast((d.meta?.stage || 1) < 2 ? 'השיבוץ נשלח ושלב 2 נפתח. התלמידים מגלים עכשיו את הצוות.' : 'השיבוץ נשלח. כל תלמיד/ה יגלה את הצוות במסע שלו/ה.');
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
