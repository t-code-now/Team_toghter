// אפליקציית התלמיד: כניסה, מפת המסע (6 תחנות), ומעבר בין השלבים
import { getStore, isDemo } from './store.js';
import { $, esc, avatar, icon, toast, timeAgo, weekAgo, codeBoxes } from './ui.js';
import { STAGES, STR, CORE, GIFT, membersOf, teamScore } from './model.js';
import * as Diagnosis from './st-diagnosis.js';
import * as Game from './st-game.js';
import * as Project from './st-project.js';
import * as Reflect from './st-reflect.js';

const app = $('app');
let store, ctx = null;
const VIEWS = { diagnosis: Diagnosis, game: Game, project: Project, reflect: Reflect.reflectView, challenge: Reflect.challengeView };
const STAGE_ICON = { diagnosis: 'search', group: 'users', game: 'eyeoff', project: 'board', reflect: 'heart', challenge: 'flag' };

init();
async function init() {
  if (isDemo) $('demo-bar').hidden = false;
  app.innerHTML = '<div class="center"><p class="muted">טוען…</p></div>';
  try { store = await getStore(); } catch (e) { return fatal(e); }
  const saved = await store.restoreStudent().catch(() => null);
  if (saved) start(saved.code, saved.sid); else renderJoin();
}
function fatal(e) {
  console.error(e);
  app.innerHTML = `<div class="center"><div class="card login-card"><div class="logo">צוות<span>+</span></div>
    <h1>משהו השתבש</h1><p class="muted">לא הצלחנו להתחבר. כדאי לרענן את הדף, ואם זה חוזר, לספר למורה.</p></div></div>`;
}

// ---------------- כניסה ----------------
function renderJoin() {
  app.innerHTML = `<main class="center"><div class="card login-card">
    <div class="logo">צוות<span>+</span></div>
    <div class="steps" aria-hidden="true"><i class="on"></i><i id="dot2"></i></div>
    <form id="f-class" novalidate>
      <h1 id="h-class" tabindex="-1">מה קוד הכיתה?</h1>
      <p class="muted" id="class-help">4 תווים. הקוד מופיע על הלוח.</p>
      <fieldset class="codes" id="class-codes" aria-describedby="class-help class-msg"><legend class="sr-only">קוד כיתה</legend></fieldset>
      <p class="msg" id="class-msg" role="alert"></p>
      <button class="btn" type="submit" id="class-go" style="width:100%" disabled>המשך ${icon('next')}</button>
    </form>
    <form id="f-pin" novalidate hidden>
      <span class="pill-ok">${icon('check', 18)}<span id="class-name"></span></span>
      <h1 id="h-pin" tabindex="-1">ועכשיו הקוד האישי שלך</h1>
      <p class="muted" id="pin-help">4 ספרות. קיבלת אותו מהמורה.</p>
      <fieldset class="codes" id="pin-codes" aria-describedby="pin-help pin-msg"><legend class="sr-only">קוד אישי</legend></fieldset>
      <p class="msg" id="pin-msg" role="alert"></p>
      <button class="btn" type="submit" id="pin-go" style="width:100%" disabled>כניסה ${icon('next')}</button>
      <button class="btn-ghost" type="button" id="back" style="margin-top:8px">לא הכיתה שלי</button>
    </form>
  </div></main>`;
  const setMsg = (id, fs, t) => { $(id).textContent = t; $(id).classList.toggle('err', !!t); $(fs).classList.toggle('err', !!t); };
  const cls = codeBoxes($('class-codes'), 'text', () => { $('class-go').disabled = cls.value.length < 4; setMsg('class-msg', 'class-codes', ''); });
  const pin = codeBoxes($('pin-codes'), 'digits', () => { $('pin-go').disabled = pin.value.length < 4; setMsg('pin-msg', 'pin-codes', ''); });
  let code = null;
  $('f-class').onsubmit = async e => {
    e.preventDefault(); $('class-go').disabled = true;
    const meta = await store.getClassMeta(cls.value).catch(() => null);
    $('class-go').disabled = false;
    if (!meta) { setMsg('class-msg', 'class-codes', 'לא מצאנו כיתה עם הקוד הזה. כדאי לבדוק שוב בלוח.'); cls.focus(); return; }
    code = cls.value; $('class-name').textContent = meta.name;
    $('f-class').hidden = true; $('f-pin').hidden = false; $('dot2').classList.add('on'); pin.focus();
  };
  $('back').onclick = () => { pin.clear(); $('pin-go').disabled = true; $('f-pin').hidden = true; $('f-class').hidden = false; $('dot2').classList.remove('on'); cls.focus(); };
  $('f-pin').onsubmit = async e => {
    e.preventDefault(); $('pin-go').disabled = true;
    const me = await store.studentJoin(code, pin.value).catch(err => { console.error(err); return null; });
    $('pin-go').disabled = false;
    if (!me) { setMsg('pin-msg', 'pin-codes', 'הקוד האישי לא נכון. אם שכחת אותו, המורה יכול/ה לעזור.'); pin.focus(); return; }
    start(code, me.sid);
  };
  cls.focus();
}

// ---------------- טעינת נתונים חיה ----------------
function start(code, sid) {
  const base = `classes/${code}`;
  ctx = { store, code, sid, base, d: { mates: {} }, view: 'home', local: {}, subs: {}, first: true,
    go, rerender: scheduleRender, toast, ts: () => store.ts(), key: () => store.key(), update: map => store.update(map) };
  // מידע בסיסי + ביטול מיידי אם הקוד אופס
  ctx.subs.base = store.watchStudent(code, sid, data => {
    if (!data) { toast('הקוד שלך כבר לא פעיל. אפשר לקבל קוד חדש מהמורה.'); return leave(); }
    const before = ctx.d.meta ? (ctx.d.meta.stage || 1) : null, after = data.meta?.stage || 1;
    Object.assign(ctx.d, data); syncSubs(); scheduleRender();
    if (before && after > before) toast(`נפתח שלב חדש במסע: ${STAGES[after - 1].title}!`);
  });
  const watch = (k, path) => { ctx.subs[k] = store.watch(path, v => { ctx.d[k] = v; syncSubs(); scheduleRender(); }); };
  watch('profile', `${base}/profiles/${sid}`); watch('groupOf', `${base}/groupOf`); watch('groups', `${base}/groups`);
  watch('game', `${base}/game`); watch('challenge', `${base}/challenge/${sid}`); watch('reflection', `${base}/reflection/${sid}`);
  watch('note', `${base}/notes/${sid}`); watch('myResults', `${base}/results/${sid}`);
}
// מנויים שתלויים בקבוצה ובזוג במשחק
function syncSubs() {
  if (!ctx) return;
  const { d, base, sid } = ctx, gid = d.groupOf?.[sid] || null;
  const need = {};
  if (gid) {
    need.tasks = `${base}/tasks/${gid}`; need.decisions = `${base}/decisions/${gid}`; need.parking = `${base}/parking/${gid}`; need.deliver = `${base}/deliver/${gid}`;
    membersOf(d.groups?.[gid]).filter(id => id !== sid).forEach(id => { need['mi:' + id] = `${base}/inbox/${id}`; need['mr:' + id] = `${base}/results/${id}`; });
  }
  const pid = Object.entries(d.game?.pairs || {}).find(([, p]) => p.m?.[sid] != null)?.[0];
  if (d.game?.active && pid) need.play = `${base}/play/${pid}`;
  Object.keys(ctx.subs).filter(k => k.startsWith('dyn:')).forEach(k => {
    const name = k.slice(4); if (need[name] !== ctx.subs[k].path) { ctx.subs[k].un(); delete ctx.subs[k]; if (name.startsWith('m')) delete d.mates[name]; else d[name] = null; }
  });
  Object.entries(need).forEach(([name, path]) => {
    if (ctx.subs['dyn:' + name]) return;
    const un = store.watch(path, v => { if (name.includes(':')) d.mates[name] = v; else d[name] = v; scheduleRender(); });
    ctx.subs['dyn:' + name] = { path, un };
  });
}
async function leave() {
  if (ctx) Object.values(ctx.subs).forEach(s => (typeof s === 'function' ? s() : s.un()));
  ctx = null; await store.studentLeave(); renderJoin();
}

// נתונים נגזרים שכל המסכים משתמשים בהם
function derive() {
  const { d, sid } = ctx, gid = d.groupOf?.[sid] || null, group = gid ? d.groups?.[gid] : null;
  const ids = membersOf(group), mateRes = {}, mateInbox = {};
  ids.forEach(id => { mateRes[id] = id === sid ? (d.myResults || {}) : (d.mates['mr:' + id] || {}); mateInbox[id] = id === sid ? (d.inbox || {}) : (d.mates['mi:' + id] || {}); });
  Object.assign(ctx, { gid, group, mode: d.meta?.mode || 'regular', stage: d.meta?.stage || 1, me: d.students?.[sid],
    team: group ? teamScore({ group, tasks: d.tasks || {}, decisions: d.decisions || {}, results: mateRes, inbox: mateInbox }) : null, mateInbox, mateRes });
}

let renderQueued = false;
function scheduleRender(focusId) {
  if (focusId) ctx.focusId = focusId;
  if (renderQueued) return; renderQueued = true;
  queueMicrotask(() => { renderQueued = false; if (ctx?.d?.meta && ctx.d.students) render(); });
}
function go(view) { ctx.view = view; ctx.local = {}; ctx.first = true; render(); window.scrollTo({ top: 0 }); }

function render() {
  derive();
  const keep = ctx.focusId || document.activeElement?.id, caret = document.activeElement?.selectionStart;
  const v = ctx.view;
  let body;
  if (v === 'home') body = homeView();
  else if (v === 'thanks') body = thanksView();
  else if (v === 'group') body = groupView();
  else body = VIEWS[v].view(ctx);
  app.innerHTML = topbar() + `<main class="page">${body}</main>`;
  wireTop();
  if (v === 'home') wireHome(); else if (v === 'thanks') wireThanks(); else if (v === 'group') wireGroup(); else VIEWS[v].wire(ctx);
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
  if (ctx.first) { ctx.first = false; $('page-h')?.focus(); }
  else if (keep && $(keep)) { const el = $(keep); el.focus(); if (caret != null && el.setSelectionRange && /^(text|search|)$/.test(el.type || '')) try { el.setSelectionRange(caret, caret); } catch { /* ignore */ } }
  ctx.focusId = null;
}

function topbar() {
  const { d, sid } = ctx, unread = Object.values(d.inbox || {}).filter(x => x.at > weekAgo()).length;
  return `<header class="topbar"><div class="topbar-in">
    <button class="btn-ghost logo" style="font-size:24px;padding:0 4px" type="button" data-go="home" aria-label="למסע שלי">צוות<span>+</span></button>
    <span class="muted">${esc(d.meta?.name || '')}</span><span class="spacer"></span>
    <button class="btn-ghost" type="button" data-go="thanks">${icon('heart', 18)}תודות${unread ? ` <span class="chip" style="background:var(--pink-soft);color:var(--pink-ink)">${unread}</span>` : ''}</button>
    ${avatar(sid, ctx.me?.name)}<span>${esc(ctx.me?.name || '')}</span>
    <button class="btn-ghost" type="button" id="logout">${icon('out', 18)}יציאה</button>
  </div></header>`;
}
function wireTop() { $('logout').onclick = leave; }
export const backRow = (title, kicker) => `<div class="back-row"><button class="btn-ghost" type="button" data-go="home">${icon('back', 18)}למסע</button></div>
  <div>${kicker ? `<div class="kicker">${esc(kicker)}</div>` : ''}<h1 class="stage-h" id="page-h" tabindex="-1">${title}</h1></div>`;

// ---------------- מפת המסע ----------------
// האם התלמיד/ה כבר ראה/תה את חשיפת הצוות (נשמר במכשיר)
const seenKey = c => `tp-seen-${c.code}-${c.gid}-${c.d.meta?.projectNo || 1}`;
function seenGroup(c) { try { return localStorage.getItem(seenKey(c)) === '1'; } catch { return true; } }
// האם התלמיד/ה סיים/ה את התחנה (בלי קשר לשלב של הכיתה)
export function personalDone(c, key) {
  const d = c.d, keys = (d.meta?.mode === 'gifted') ? [...CORE, ...GIFT] : CORE;
  switch (key) {
    case 'diagnosis': return keys.every(k => d.profile?.scores?.[k] != null) && !!d.profile?.sup;
    case 'group': return !!c.group && seenGroup(c);
    case 'game': return (c.stage || 1) > 3 || !!(d.game?.id && d.myResults?.[d.game.id]);
    case 'project': return (c.stage || 1) > 4;
    case 'reflect': return (c.stage || 1) > 5;
    case 'challenge': return !!d.challenge;
  }
  return false;
}
function stationState(s) {
  const st = ctx.stage;
  if (s.n > st) return 'locked';
  if (s.n === st) return 'now';
  return personalDone(ctx, s.key) ? 'done' : 'todo';
}
// כרטיס "הצעד הבא" בסוף כל שלב: לאן ממשיכים, או למה מחכים
export function nextStep(c, key) {
  const i = STAGES.findIndex(s => s.key === key), next = STAGES[i + 1], done = personalDone(c, key);
  if (!next) return `<section class="card now-card" style="background:linear-gradient(135deg,#ECFDF5,#fff)"><span class="big-ic" style="background:var(--ok)" aria-hidden="true">${icon('star')}</span>
    <div><div class="kicker">סוף המסע</div><h2>סיימת את כל המסע!</h2><p class="muted">בפרויקט הבא נתחיל מחדש, עם הצוות החדש והאתגר שבחרת.</p></div>
    <button class="btn" type="button" data-go="home">למפת המסע</button></section>`;
  if (next.n <= c.stage) return `<section class="card now-card"><span class="big-ic" aria-hidden="true">${icon(STAGE_ICON[next.key])}</span>
    <div><div class="kicker">הצעד הבא · שלב ${next.n}</div><h2>${next.title}</h2><p class="muted">${next.desc}</p></div>
    <button class="btn" type="button" data-go="${next.key}">ממשיכים ${icon('next')}</button></section>`;
  return `<section class="card now-card" style="background:#F8FAFC;box-shadow:none"><span class="big-ic" style="background:#CBD5E1" aria-hidden="true">${icon('lock')}</span>
    <div><div class="kicker">${done ? 'סיימת את השלב הזה!' : 'הצעד הבא'} · שלב ${next.n}</div><h2>${next.title}</h2>
      <p class="muted">${done ? 'המורה יפתח/תפתח את השלב הבא כשכל הכיתה תהיה מוכנה. ' : ''}כשהשלב ייפתח, הוא יופיע כאן ובמפת המסע מיד, בלי לרענן.</p></div>
    <button class="btn alt" type="button" data-go="home">למפת המסע</button></section>`;
}
function nowInfo(s) {
  const { d, sid } = ctx;
  switch (s.key) {
    case 'diagnosis': return d.profile ? ['הפרופיל שלך מוכן!', 'לראות את הפרופיל'] : ['אתגרים קצרים, בלי ציון. בסוף מקבלים פרופיל חוזקות.', 'בואו נתחיל'];
    case 'group': return ctx.group ? ['הצוות שלך מוכן! בואו לגלות עם מי עובדים ומה התפקיד שלך.', 'לגלות את הצוות'] : ['המורה מרכיב/ה את הקבוצות. עוד רגע תגלה/תגלי עם מי עובדים.', 'לבדוק'];
    case 'game': return d.game?.active ? ['משחק החימום פתוח. השותף/ה שלך כבר כאן?', 'למשחק'] : ['המורה יפעיל/תפעיל את המשחק בתחילת השיעור.', 'לראות'];
    case 'project': return [`${Object.values(d.tasks || {}).filter(t => t.owner === sid && t.col !== 'done').length} משימות פתוחות שלך בלוח.`, 'ללוח המשימות'];
    case 'reflect': return ['מה הצוות עשה, שלא הייתם עושים לבד?', 'לראות'];
    case 'challenge': return d.challenge ? ['בחרת אתגר לפרויקט הבא.', 'לראות'] : ['3 שאלות קצרות ובחירת אתגר לפרויקט הבא.', 'להתחיל'];
  }
  return ['', ''];
}
function homeView() {
  const { d } = ctx, proj = d.meta?.project;
  // התחנה הראשונה שעוד לא הושלמה (עד השלב של הכיתה) – לשם מכוונים
  const open = STAGES.filter(s => s.n <= ctx.stage), cur = open.find(s => !personalDone(ctx, s.key) && s.n < ctx.stage) || STAGES.find(s => s.n === ctx.stage) || STAGES[0];
  const [txt, cta] = nowInfo(cur), waiting = cur.n === ctx.stage && personalDone(ctx, cur.key) && cur.n < 6;
  const mates = membersOf(ctx.group);
  return `
  <div class="journey-hero"><div>
    <div class="kicker">${proj?.name ? `${esc(proj.name)}${proj.week ? ` · שבוע ${proj.week}${proj.weeks ? ` מתוך ${proj.weeks}` : ''}` : ''}` : 'המסע שלי'}</div>
    <h1 class="hello" id="page-h" tabindex="-1">היי ${esc(ctx.me?.name || '')}!</h1>
    ${d.content?.welcome ? `<p class="muted" style="max-width:640px">${esc(d.content.welcome)}</p>` : ''}</div></div>
  <section class="card" aria-labelledby="map-h">
    <h2 id="map-h">${icon('map')}המסע של הצוות <span class="side">שלב ${cur.n} מתוך 6</span></h2>
    <ol class="journey">${STAGES.map(s => { const st = stationState(s);
      return `<li class="station ${st}"><button type="button" ${st === 'locked' ? 'disabled' : `data-go="${s.key}"`} aria-label="${s.n}. ${s.title}: ${{ done: 'הושלם', now: 'השלב הנוכחי', todo: 'פתוח, עוד לא הושלם', locked: 'נפתח בהמשך' }[st]}">
        ${st === 'now' ? '<span class="here" aria-hidden="true">את/ה כאן</span>' : ''}
        <span class="node" aria-hidden="true">${st === 'done' ? icon('check') : st === 'locked' ? icon('lock') : icon(STAGE_ICON[s.key])}</span>
        <span class="t">${s.title}</span><span class="s">${st === 'locked' ? 'המורה יפתח/תפתח' : st === 'todo' ? 'עוד לא הושלם' : st === 'now' && personalDone(ctx, s.key) ? 'הושלם ✓' : s.short}</span></button></li>`; }).join('')}</ol>
  </section>
  ${waiting ? `<section class="card now-card" aria-labelledby="now-h" style="background:linear-gradient(135deg,#ECFDF5,#fff)">
    <span class="big-ic" style="background:var(--ok)" aria-hidden="true">${icon('check')}</span>
    <div><div class="kicker">סיימת את שלב ${cur.n}: ${cur.title}</div><h2 id="now-h">הבא בתור: ${STAGES[cur.n].title}</h2>
      <p class="muted">המורה יפתח/תפתח את השלב הבא כשכל הכיתה תהיה מוכנה. כשזה יקרה, תופיע הודעה והמפה תתעדכן מיד.</p></div>
    <button class="btn alt" type="button" data-go="${cur.key}">${cur.key === 'diagnosis' ? 'לפרופיל שלי' : 'לחזור לשלב'}</button>
  </section>` : `<section class="card now-card" aria-labelledby="now-h">
    <span class="big-ic" aria-hidden="true">${icon(STAGE_ICON[cur.key])}</span>
    <div><div class="kicker">${cur.n < ctx.stage ? 'עוד לא סיימת' : 'עכשיו'} · שלב ${cur.n}</div><h2 id="now-h">${cur.title}</h2><p class="muted">${esc(txt)}</p></div>
    <button class="btn" type="button" data-go="${cur.key}">${cta} ${icon('next')}</button>
  </section>`}
  <div class="grid2">
    ${ctx.group ? `<section class="card" aria-labelledby="team-h"><h2 id="team-h">${icon('users')}צוות ${esc(ctx.group.name)}
        ${ctx.team?.parts.length ? `<span class="side">מדד: <b>${ctx.team.score}</b> · ${ctx.team.level}</span>` : ''}</h2>
      <ul class="mates">${mates.map(id => mateLi(id)).join('')}</ul></section>` : ''}
    <section class="card" aria-labelledby="th-h"><h2 id="th-h">${icon('heart')}תודות אחרונות</h2>
      ${recentThanks()}<button class="btn-ghost" type="button" data-go="thanks" style="margin-top:8px">לתת תודה ${icon('next', 16)}</button></section>
  </div>`;
}
export function mateLi(id) {
  const { d, sid, group } = ctx, role = group?.members?.[id], s = STR[role];
  return `<li class="mate ${id === sid ? 'me' : ''}">${avatar(id, d.students?.[id]?.name)}<div><b>${id === sid ? 'את/ה' : esc(d.students?.[id]?.name || '')}</b>
    <div class="rl">${s ? `${s.role} · ${s.name}` : ''}</div></div>${s ? `<span class="str-chip" style="margin-inline-start:auto;background:${s.soft};color:${s.ink}"><span class="d" style="background:${s.color}">${icon(s.icon)}</span>${s.name}</span>` : ''}</li>`;
}
function recentThanks() {
  const { d } = ctx, list = Object.values(d.inbox || {}).sort((a, b) => b.at - a.at).slice(0, 2);
  return list.length ? `<ul class="thanks">${list.map(x => `<li>${avatar(x.from, d.students?.[x.from]?.name)}<div class="bubble"><div class="hd">${esc(d.students?.[x.from]?.name || '')}<span class="tag">${esc(x.tag)}</span></div>${x.text ? esc(x.text) : ''}</div></li>`).join('')}</ul>`
    : '<p class="empty">עוד אין תודות. הן יגיעו כשתעבדו יחד.</p>';
}
function wireHome() {}

// ---------------- שלב 2: חשיפת הצוות ----------------
function groupView() {
  const { group } = ctx;
  if (!group) return backRow('הצוות שלי', 'שלב 2') + `<section class="card reveal"><span class="orb" style="background:var(--primary);width:72px;height:72px;border-radius:22px">${icon('users', 34)}</span>
    <h2 class="stage-h" style="font-size:24px">המורה מרכיב/ה את הקבוצות</h2><p class="muted">כשהקבוצות יהיו מוכנות, הצוות שלך יופיע כאן מיד.</p></section>`;
  const ids = membersOf(group), roles = ids.map(id => group.members[id]), covered = [...new Set(roles)].filter(k => STR[k]);
  const anim = !seenGroup(ctx) && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { localStorage.setItem(seenKey(ctx), '1'); } catch { /* ignore */ }
  const myRole = STR[group.members[ctx.sid]];
  return backRow('הצוות שלי', 'שלב 2') + `
  <section class="card reveal ${anim ? 'anim' : ''}" aria-labelledby="tn">
    <div class="kicker">הצוות שלך</div><div class="team-name" id="tn">${esc(group.name)}</div>
    <ul class="mates" style="width:100%;max-width:480px;text-align:right">${ids.map(mateLi).join('')}</ul>
    <div><p style="font-weight:700;margin-bottom:6px">למה דווקא אתם?</p><div class="covers">${covered.map(k => `<span class="str-chip" style="background:${STR[k].soft};color:${STR[k].ink}"><span class="d" style="background:${STR[k].color}">${icon(STR[k].icon)}</span>${STR[k].name}</span>`).join('')}</div>
      <p class="muted" style="margin-top:6px">כל אחד מביא חוזקה אחרת. ביחד יש לכם את כל מה שצריך.</p></div>
    ${myRole ? `<div class="superpower" style="text-align:right;width:100%;max-width:480px"><span class="orb" style="background:${myRole.color}">${icon(myRole.icon)}</span>
      <div><div class="kicker">התפקיד שלך</div><b style="font-family:var(--head);font-size:20px">${myRole.role}</b><div style="font-size:14px">${myRole.team}.</div></div></div>` : ''}
  </section>` + nextStep(ctx, 'group');
}
function wireGroup() {}

// ---------------- תודות ----------------
function thanksView() {
  const { d, sid } = ctx, L = ctx.local;
  const inbox = Object.values(d.inbox || {}).sort((a, b) => b.at - a.at), outbox = Object.values(d.outbox || {}).sort((a, b) => b.at - a.at);
  const nameOf = id => d.students?.[id]?.name || 'חבר/ה לשעבר';
  const all = Object.entries(d.students || {}).filter(([id]) => id !== sid).sort((a, b) => a[1].name.localeCompare(b[1].name, 'he'));
  const groupIds = membersOf(ctx.group), mates = all.filter(([id]) => groupIds.includes(id)), others = all.filter(([id]) => !groupIds.includes(id));
  const f = (L.filter || '').trim(), shown = list => f ? list.filter(([, s]) => s.name.includes(f)) : list;
  const pick = ([id, s]) => `<button type="button" class="pick" role="radio" aria-checked="${L.to === id}" data-to="${id}" id="to-${id}">${avatar(id, s.name)}${esc(s.name)}</button>`;
  const tags = d.content?.tags || [];
  return backRow('תודות') + `<div class="grid2">
  <section class="card" aria-labelledby="give-h"><h2 id="give-h">${icon('heart')}לתת תודה</h2>
    <form id="give" style="display:grid;gap:14px">
      <fieldset style="border:0;padding:0;margin:0"><legend class="lbl" id="to-l">למי?</legend>
        ${all.length > 12 ? `<label class="sr-only" for="q">חיפוש לפי שם</label><input class="field" id="q" placeholder="חיפוש לפי שם" value="${esc(L.filter || '')}" style="margin-bottom:8px" autocomplete="off">` : ''}
        <div role="radiogroup" aria-labelledby="to-l" style="display:grid;gap:8px">
          ${mates.length ? `<div class="kicker">הצוות שלך</div><div class="pick-grid">${shown(mates).map(pick).join('')}</div><div class="kicker">כל הכיתה</div>` : ''}
          <div class="pick-grid">${shown(others).map(pick).join('') || '<p class="muted">לא נמצא</p>'}</div></div></fieldset>
      <fieldset style="border:0;padding:0;margin:0"><legend class="lbl" id="tag-l">על מה?</legend>
        <div class="tags" role="radiogroup" aria-labelledby="tag-l">${tags.map((t, i) => `<button type="button" role="radio" aria-checked="${L.tag === t}" data-tag="${i}" id="tag-${i}">${esc(t)}</button>`).join('')}</div></fieldset>
      <div><label class="lbl" for="msg">במילים שלך <span class="muted" style="font-weight:400">(לא חובה)</span></label>
        <textarea class="field" id="msg" rows="2" maxlength="140" placeholder="למשל: בלי הרעיון שלך לא היינו…">${esc(L.msg || '')}</textarea></div>
      <button class="btn" type="submit" id="send" ${L.to && L.tag ? '' : 'disabled'}>${icon('heart')}לשלוח תודה</button></form></section>
  <div style="display:grid;gap:16px">
    <section class="card" aria-labelledby="in-h"><h2 id="in-h">תודות שקיבלת</h2>
      ${inbox.length ? `<ul class="thanks">${inbox.map(x => `<li>${avatar(x.from, nameOf(x.from))}<div class="bubble"><div class="hd">${esc(nameOf(x.from))}<span class="tag">${esc(x.tag)}</span><span style="font-weight:400;opacity:.8">${timeAgo(x.at)}</span></div>${x.text ? esc(x.text) : ''}</div></li>`).join('')}</ul>` : '<p class="empty">עוד אין תודות. הן יגיעו כשתעבדו יחד.</p>'}</section>
    <section class="card" aria-labelledby="out-h"><h2 id="out-h">תודות ששלחת</h2>
      ${outbox.length ? `<ul class="thanks">${outbox.slice(0, 6).map(x => `<li>${avatar(x.to, nameOf(x.to))}<div class="bubble sent"><div class="hd">ל${esc(nameOf(x.to))}<span class="tag">${esc(x.tag)}</span><span style="font-weight:400;opacity:.8">${timeAgo(x.at)}</span></div>${x.text ? esc(x.text) : ''}</div></li>`).join('')}</ul>` : '<p class="empty">כשתשלח/י תודה, היא תופיע כאן.</p>'}</section>
  </div></div>`;
}
function wireThanks() {
  const L = ctx.local;
  document.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { L.to = b.dataset.to; scheduleRender('to-' + L.to); });
  document.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => { L.tag = ctx.d.content.tags[+b.dataset.tag]; scheduleRender('tag-' + b.dataset.tag); });
  const q = $('q'); if (q) q.oninput = () => { L.filter = q.value; scheduleRender('q'); };
  $('msg').oninput = () => { L.msg = $('msg').value; };
  $('give').onsubmit = async e => {
    e.preventDefault(); if (!L.to || !L.tag) return;
    const to = L.to, name = ctx.d.students[to]?.name; $('send').disabled = true;
    try { await store.sendThanks(ctx.code, ctx.sid, to, L.tag, (L.msg || '').trim()); Object.assign(L, { to: null, tag: null, msg: '' }); toast(`התודה נשלחה ל${name}!`); scheduleRender('give-h'); }
    catch (err) { console.error(err); $('send').disabled = false; toast('התודה לא נשלחה. כדאי לנסות שוב.'); }
  };
}
