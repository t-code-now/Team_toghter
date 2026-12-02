// אפליקציית המורה: כיתות, תלמידים וקודים, תודות, ועריכת תוכן
import { getStore, isDemo } from './store.js';
import { $, esc, avatar, icon, toast, timeAgo, weekAgo } from './ui.js';
import * as P from './t-panels.js';

const app = $('app');
const state = { user: null, code: null, data: null, tab: 'journey', showPins: false, unsub: null, draft: null, ui: {} };
let store;

init();
async function init() {
  if (isDemo) $('demo-bar').hidden = false;
  app.innerHTML = '<div class="center"><p class="muted">טוען…</p></div>';
  try { store = await getStore(); } catch (e) { console.error(e); app.innerHTML = '<div class="center"><p>לא הצלחנו להתחבר. כדאי לרענן את הדף.</p></div>'; return; }
  store.onTeacher(u => { state.user = u; u ? openClasses() : renderSignIn(); });
}

function topbar(extra = '') {
  return `<header class="topbar"><div class="topbar-in">
    <a class="logo" style="font-size:24px;text-decoration:none" href="#" id="home-link">צוות<span>+</span></a>
    <span class="muted">מרכז הבקרה</span>${extra}<span class="spacer"></span>
    <span class="muted" style="font-size:14px">${esc(state.user?.name || '')}</span>
    <button class="btn-ghost" type="button" id="signout">${icon('out', 18)}יציאה</button></div></header>`;
}
function wireTop() {
  $('signout').onclick = async () => { state.unsub?.(); await store.signOut(); state.user = null; renderSignIn(); };
  $('home-link').onclick = e => { e.preventDefault(); state.unsub?.(); openClasses(); };
}

// ---------------- כניסה ----------------
function renderSignIn() {
  app.innerHTML = `<main class="center"><div class="card login-card">
    <div class="logo">צוות<span>+</span></div>
    <h1 tabindex="-1" id="h">כניסת מורים</h1>
    <p class="muted">${isDemo ? 'במצב הדגמה אין צורך בחשבון.' : 'נכנסים עם חשבון Google. תלמידים נכנסים עם קודים, בלי חשבון.'}</p>
    <p class="msg" id="err" role="alert"></p>
    <button class="btn" type="button" id="signin" style="width:100%">${isDemo ? 'כניסה כמורה (הדגמה)' : 'כניסה עם Google'}</button>
    <p class="help" style="margin-top:16px"><a href="index.html${isDemo ? '?demo' : ''}">כניסת תלמידים</a></p>
  </div></main>`;
  $('signin').onclick = async () => {
    try { $('signin').disabled = true; await store.teacherSignIn(); if (isDemo) { state.user = { name: 'המורה (הדגמה)' }; openClasses(); } }
    catch (e) { console.error(e); $('err').textContent = 'הכניסה לא הצליחה. אפשר לנסות שוב.'; $('err').classList.add('err'); $('signin').disabled = false; }
  };
  $('h').focus();
}

// ---------------- הכיתות שלי ----------------
async function openClasses() {
  state.code = null; state.data = null;
  app.innerHTML = topbar() + '<main class="page"><p class="muted">טוען…</p></main>';
  wireTop();
  const list = await store.listMyClasses().catch(e => { console.error(e); return []; });
  app.querySelector('main').innerHTML = `
    <h1 class="hello" tabindex="-1" id="h">הכיתות שלי</h1>
    ${list.length ? `<div class="classes">${list.map(c => `<button type="button" class="card class-tile" data-open="${esc(c.code)}">
      <b>${esc(c.name)}</b><span class="muted">קוד כיתה: <span class="code-cell">${esc(c.code)}</span></span></button>`).join('')}</div>`
      : '<p class="empty">עוד אין כיתות. אפשר ליצור את הראשונה כאן למטה.</p>'}
    <section class="card" aria-labelledby="new-h" style="max-width:520px">
      <h2 id="new-h">${icon('plus')}כיתה חדשה</h2>
      <form id="new" style="display:flex;gap:8px;flex-wrap:wrap">
        <label class="sr-only" for="cname">שם הכיתה</label>
        <input class="field" id="cname" maxlength="40" required placeholder="למשל: ו׳2" style="flex:1;min-width:160px">
        <button class="btn" type="submit">ליצור כיתה</button></form>
      <p class="help">המערכת תיצור קוד כיתה בן 4 תווים להקרנה על הלוח.</p>
    </section>`;
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openClass(b.dataset.open));
  $('new').onsubmit = async e => {
    e.preventDefault(); const name = $('cname').value.trim(); if (!name) return;
    try { const code = await store.createClass(name); toast(`הכיתה נוצרה. הקוד: ${code}`); openClass(code, 'students'); }
    catch (err) { console.error(err); toast('לא הצלחנו ליצור את הכיתה. כדאי לנסות שוב.'); }
  };
  $('h').focus();
}

// ---------------- כיתה ----------------
function openClass(code, tab) {
  state.unsub?.(); state.code = code; state.tab = tab || 'journey'; state.draft = null; state.data = null; state.ui = {};
  state.unsub = store.watch(`classes/${code}`, data => {
    if (!data?.meta) { toast('אין גישה לכיתה הזו.'); state.unsub?.(); return openClasses(); }
    const first = !state.data; state.data = data; renderClass(first);
    // תלמידים חדשים מצטרפים אוטומטית לצוות קיים
    const add = P.placeNewcomers(T);
    if (add && !state.placing) { state.placing = true; store.update(add).then(() => toast(`${Object.keys(add).filter(k => k.includes('/groupOf/')).length} תלמידים חדשים שובצו לצוותים`)).finally(() => { state.placing = false; }); }
  });
}
const TABS = [['journey', 'המסע'], ['students', 'תלמידים וקודים'], ['strengths', 'חוזקות'], ['groups', 'צוותים ושיבוץ'],
  ['game', 'משחק חימום'], ['overview', 'מעקב והתראות'], ['thanks', 'תודות'], ['content', 'תוכן']];
// ההקשר שהלוחות מקבלים
const T = {
  get d() { return state.data; }, get base() { return `classes/${state.code}`; }, get state() { return state.ui; },
  update: map => store.update(map), ts: () => store.ts(), toast, confirm: (...a) => confirmDlg(...a),
  render: focusId => { renderClass(false); if (focusId) $(focusId)?.focus(); }, focus: id => setTimeout(() => $(id)?.focus(), 0),
  goTab: tab => { state.tab = tab; renderClass(false); $('tab-' + tab)?.focus(); window.scrollTo({ top: 0 }); },
};
function renderClass(first) {
  const d = state.data, active = document.activeElement?.id, n = Object.keys(d.students || {}).length;
  const panels = { journey: P.journeyPanel, students: studentsPanel, strengths: P.strengthsPanel, groups: P.groupsPanel, game: P.gamePanel, overview: P.overviewPanel, thanks: thanksPanel, content: contentPanel };
  app.innerHTML = topbar() + `<main class="page">
    <div class="class-head">
      <h1 tabindex="-1" id="h">${esc(d.meta.name)}</h1><span class="muted">${n} תלמידים · שלב ${d.meta.stage || 1} · ${d.meta.mode === 'gifted' ? 'מחוננים' : 'רגיל'}</span><span style="flex:1"></span>
      <span class="codebox"><span class="lbl2">קוד כיתה</span><b>${esc(state.code)}</b>
        <button class="btn alt sm" type="button" id="proj-open">${icon('screen', 18)}הקרנה</button></span>
    </div>
    <div class="tabs" role="tablist" aria-label="אזורי הכיתה">${TABS.map(([k, t]) =>
      `<button type="button" role="tab" id="tab-${k}" aria-selected="${state.tab === k}" aria-controls="panel" tabindex="${state.tab === k ? 0 : -1}">${t}</button>`).join('')}</div>
    <section id="panel" role="tabpanel" aria-labelledby="tab-${state.tab}" style="display:grid;gap:16px">${panels[state.tab](T)}</section>
  </main>`;
  wireTop(); wireClass();
  ({ journey: P.wireJourney, groups: P.wireGroups, game: P.wireGame, overview: P.wireOverview })[state.tab]?.(T);
  if (first) $('h').focus(); else if (active && $(active)) $(active).focus();
}

function studentsPanel() {
  const d = state.data, list = Object.entries(d.students || {}).sort((a, b) => a[1].name.localeCompare(b[1].name, 'he'));
  return `<div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start">
    <section class="card" aria-labelledby="add-h">
      <h2 id="add-h">${icon('plus')}הוספת תלמידים</h2>
      <form id="add" style="display:grid;gap:10px">
        <label class="lbl" for="names">שם פרטי בכל שורה</label>
        <textarea class="field" id="names" rows="6" placeholder="יוני&#10;נועה&#10;איתי"></textarea>
        <p class="help" style="margin-top:-4px">שומרים רק שמות פרטיים. לכל תלמיד/ה נוצר קוד אישי בן 4 ספרות.</p>
        <button class="btn" type="submit">להוסיף</button></form>
    </section>
    <section class="card" aria-labelledby="list-h">
      <h2 id="list-h">התלמידים <span class="side">${list.length}</span></h2>
      ${list.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <button class="btn alt sm" type="button" id="toggle-pins" aria-pressed="${state.showPins}">${icon('eye', 18)}${state.showPins ? 'להסתיר קודים' : 'להציג קודים'}</button>
          <button class="btn alt sm" type="button" id="print-btn">${icon('print', 18)}להדפיס כרטיסי כניסה</button></div>
        <div class="table-wrap"><table><thead><tr><th scope="col">שם</th><th scope="col">קוד אישי</th><th scope="col"><span class="sr-only">פעולות</span></th></tr></thead><tbody>
        ${list.map(([sid, s]) => `<tr><td><span style="display:inline-flex;gap:8px;align-items:center">${avatar(sid, s.name, '')}${esc(s.name)}</span></td>
          <td><span class="code-cell">${state.showPins ? esc(d.pins?.[sid] || '----') : '••••'}</span></td>
          <td style="white-space:nowrap"><button class="btn-ghost" type="button" data-note="${sid}" aria-label="הערה ל${esc(s.name)}">${icon('pen', 16)}${d.notes?.[sid] ? 'הערה ✓' : 'הערה'}</button>
            <button class="btn-ghost" type="button" data-reset="${sid}" id="reset-${sid}" aria-label="קוד חדש ל${esc(s.name)}">${icon('refresh', 16)}קוד חדש</button>
            <button class="btn-ghost danger" type="button" data-remove="${sid}" aria-label="להסיר את ${esc(s.name)}">${icon('trash', 16)}</button></td></tr>`).join('')}
        </tbody></table></div>`
        : '<p class="empty">עוד אין תלמידים. מוסיפים שמות בטופס.</p>'}
    </section></div>`;
}

function thanksPanel() {
  const d = state.data, students = d.students || {}, all = Object.values(d.inbox || {}).flatMap(o => Object.values(o || {}));
  const week = all.filter(x => x.at > weekAgo()), nameOf = id => students[id]?.name || 'הוסר/ה';
  const rows = Object.entries(students).map(([sid, s]) => ({ sid, name: s.name,
    got: week.filter(x => x.to === sid).length, gave: week.filter(x => x.from === sid).length }))
    .sort((a, b) => a.got - b.got || a.name.localeCompare(b.name, 'he'));
  const noneGot = rows.filter(r => r.got === 0).length, noneGave = rows.filter(r => r.gave === 0).length;
  return `<div class="stat-row">
      <div class="card stat"><b>${week.length}</b><span>תודות השבוע</span></div>
      <div class="card stat"><b class="${noneGot ? 'zero' : ''}">${noneGot}</b><span>עוד לא קיבלו תודה השבוע</span></div>
      <div class="card stat"><b>${noneGave}</b><span>עוד לא נתנו תודה השבוע</span></div></div>
    <p class="help">${icon('lock', 14)} הנתונים לפי תלמיד מוצגים רק לך.</p>
    <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));align-items:start">
      <section class="card" aria-labelledby="per-h"><h2 id="per-h">לפי תלמיד/ה <span class="side">השבוע</span></h2>
        ${rows.length ? `<div class="table-wrap"><table><thead><tr><th scope="col">שם</th><th scope="col">קיבל/ה</th><th scope="col">נתן/ה</th></tr></thead><tbody>
          ${rows.map(r => `<tr><td>${esc(r.name)}</td><td class="${r.got ? '' : 'zero'}">${r.got}</td><td>${r.gave}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">אין תלמידים עדיין.</p>'}
      </section>
      <section class="card" aria-labelledby="feed-h"><h2 id="feed-h">תודות אחרונות</h2>
        ${all.length ? `<ul class="feed">${all.sort((a, b) => b.at - a.at).slice(0, 20).map(x =>
          `<li><b>${esc(nameOf(x.from))}</b> ל<b>${esc(nameOf(x.to))}</b> <span class="tag">${esc(x.tag)}</span> <span class="muted" style="font-size:13px">${timeAgo(x.at)}</span>${x.text ? `<div>${esc(x.text)}</div>` : ''}</li>`).join('')}</ul>`
          : '<p class="empty">עוד לא נשלחו תודות.</p>'}
      </section></div>`;
}

function contentPanel() {
  const c = state.draft || JSON.parse(JSON.stringify(state.data.content || { welcome: '', tags: [] }));
  state.draft = c;
  return `<section class="card" aria-labelledby="ct-h" style="max-width:680px">
    <h2 id="ct-h">מה התלמידים רואים</h2>
    <form id="content" style="display:grid;gap:18px">
      <div><label class="lbl" for="welcome">הודעת פתיחה במסך הבית</label>
        <textarea class="field" id="welcome" rows="3" maxlength="300">${esc(c.welcome)}</textarea></div>
      <fieldset style="border:0;padding:0;margin:0"><legend class="lbl">סוגי תודה</legend>
        <p class="help" style="margin:-2px 0 10px">התלמידים בוחרים אחד מהם כששולחים תודה. עד 8.</p>
        <ul class="tag-list">${c.tags.map((t, i) => `<li class="tag-edit"><label class="sr-only" for="tag-${i}">סוג תודה ${i + 1}</label>
          <input class="field" id="tag-${i}" data-tag="${i}" value="${esc(t)}" maxlength="40">
          <button class="btn-ghost danger" type="button" data-deltag="${i}" aria-label="למחוק את ${esc(t)}" ${c.tags.length <= 1 ? 'disabled' : ''}>${icon('x', 18)}</button></li>`).join('')}</ul>
        ${c.tags.length < 8 ? `<button class="btn-ghost" type="button" id="addtag" style="margin-top:6px">${icon('plus', 18)}להוסיף סוג תודה</button>` : ''}
      </fieldset>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">לשמור</button>
        <button class="btn alt" type="button" id="revert">לבטל שינויים</button></div>
    </form></section>`;
}

function wireClass() {
  const d = state.data;
  const tabs = [...document.querySelectorAll('[role=tab]')];
  tabs.forEach((t, i) => {
    t.onclick = () => { state.tab = t.id.slice(4); renderClass(false); $(t.id).focus(); };
    t.onkeydown = e => { const k = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (k) { e.preventDefault(); tabs[(i + k + tabs.length) % tabs.length].click(); } };
  });
  $('proj-open').onclick = openProjection;

  const add = $('add');
  if (add) add.onsubmit = async e => {
    e.preventDefault();
    const names = $('names').value.split('\n').map(s => s.trim()).filter(Boolean).map(s => s.slice(0, 30));
    if (!names.length) return;
    try { await store.addStudents(state.code, names); toast(`נוספו ${names.length} תלמידים`); if ($('names')) $('names').value = ''; }
    catch (err) { console.error(err); toast('ההוספה לא הצליחה. כדאי לנסות שוב.'); }
  };
  $('toggle-pins')?.addEventListener('click', () => { state.showPins = !state.showPins; renderClass(false); $('toggle-pins').focus(); });
  $('print-btn')?.addEventListener('click', printCards);
  document.querySelectorAll('[data-reset]').forEach(b => b.onclick = async () => {
    const sid = b.dataset.reset, name = d.students[sid].name;
    if (!await confirmDlg(`קוד אישי חדש ל${name}?`, 'הקוד הישן יפסיק לעבוד מיד.', 'ליצור קוד חדש')) return;
    const pin = await store.resetPin(state.code, sid); state.showPins = true; toast(`הקוד החדש של ${name}: ${pin}`);
  });
  document.querySelectorAll('[data-remove]').forEach(b => b.onclick = async () => {
    const sid = b.dataset.remove, name = d.students[sid].name;
    if (!await confirmDlg(`להסיר את ${name} מהכיתה?`, 'הקוד האישי יפסיק לעבוד. אי אפשר לבטל את הפעולה.', 'להסיר', true)) return;
    await store.removeStudent(state.code, sid); toast(`${name} הוסר/ה מהכיתה`);
  });
  document.querySelectorAll('[data-note]').forEach(b => b.onclick = async () => {
    const sid = b.dataset.note, name = d.students[sid].name;
    const text = await promptDlg(`הערה ל${name}`, 'מופיעה לתלמיד/ה בשלב "מה עשינו ביחד". כדאי לפתוח במשהו שעשה/תה טוב.', d.notes?.[sid] || '');
    if (text == null) return;
    await store.update({ [`classes/${state.code}/notes/${sid}`]: text.trim() ? text.trim().slice(0, 400) : null }); toast('ההערה נשמרה');
  });

  const form = $('content');
  if (form) {
    const c = state.draft;
    document.querySelectorAll('[data-tag]').forEach(inp => inp.oninput = () => { c.tags[+inp.dataset.tag] = inp.value; });
    $('welcome').oninput = () => { c.welcome = $('welcome').value; };
    document.querySelectorAll('[data-deltag]').forEach(b => b.onclick = () => { c.tags.splice(+b.dataset.deltag, 1); renderClass(false); $('tag-0')?.focus(); });
    $('addtag')?.addEventListener('click', () => { c.tags.push(''); renderClass(false); $('tag-' + (c.tags.length - 1)).focus(); });
    $('revert').onclick = () => { state.draft = null; renderClass(false); toast('השינויים בוטלו'); };
    form.onsubmit = async e => {
      e.preventDefault();
      const clean = { welcome: c.welcome.trim().slice(0, 300), tags: [...new Set(c.tags.map(t => t.trim()).filter(Boolean))].slice(0, 8) };
      if (!clean.tags.length) { toast('צריך לפחות סוג תודה אחד'); return; }
      try { await store.saveContent(state.code, clean); state.draft = null; toast('נשמר. התלמידים רואים את השינוי מיד.'); }
      catch (err) { console.error(err); toast('השמירה לא הצליחה. כדאי לנסות שוב.'); }
    };
  }
}

function confirmDlg(title, text, okLabel, danger) {
  return new Promise(res => {
    const dlg = document.createElement('dialog');
    dlg.setAttribute('aria-labelledby', 'cd-h');
    dlg.innerHTML = `<form method="dialog" class="dlg"><h2 id="cd-h">${esc(title)}</h2><p class="muted">${esc(text)}</p>
      <div class="acts"><button class="btn ${danger ? 'danger' : ''}" value="ok">${esc(okLabel)}</button><button class="btn alt" value="cancel" autofocus>ביטול</button></div></form>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => { res(dlg.returnValue === 'ok'); dlg.remove(); });
    dlg.showModal();
  });
}
function promptDlg(title, help, value) {
  return new Promise(res => {
    const dlg = document.createElement('dialog');
    dlg.setAttribute('aria-labelledby', 'pd-h');
    dlg.innerHTML = `<form method="dialog" class="dlg"><h2 id="pd-h">${esc(title)}</h2><p class="muted">${esc(help)}</p>
      <label class="sr-only" for="pd-t">הטקסט</label><textarea class="field" id="pd-t" rows="4" maxlength="400">${esc(value)}</textarea>
      <div class="acts"><button class="btn" value="ok">לשמור</button><button class="btn alt" value="cancel">ביטול</button></div></form>`;
    document.body.appendChild(dlg);
    dlg.addEventListener('close', () => { res(dlg.returnValue === 'ok' ? dlg.querySelector('textarea').value : null); dlg.remove(); });
    dlg.showModal(); dlg.querySelector('textarea').focus();
  });
}

// הקרנה על הלוח: קוד, צוותים ומפת כוכבים. בלי ציונים ובלי סימון של אף תלמיד.
function openProjection() {
  const d = state.data, url = location.href.replace(/teacher\.html.*$/, '');
  const groups = Object.values(d.groups || {});
  const el = document.createElement('div');
  el.className = 'proj'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'הקרנה');
  el.style.cssText = 'place-content:start;overflow:auto;padding-top:72px';
  el.innerHTML = `<button class="btn alt close" type="button">יציאה מהקרנה</button>
    <div style="display:flex;align-items:center;justify-content:center;gap:32px;flex-wrap:wrap;background:var(--bg);border-radius:28px;padding:20px 32px">
      <p>נכנסים עם קוד הכיתה:</p><div class="big" style="font-size:clamp(72px,12vw,160px)">${esc(state.code)}</div><p class="url">${esc(url.replace(/^https?:\/\//, ''))}</p></div>
    ${groups.length ? `<div style="display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));text-align:right">
      <section><h2 style="font-family:var(--head);font-size:32px;font-weight:600;margin-bottom:12px">הצוותים שלנו</h2><div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">
        ${groups.map(g => `<div style="background:#F8FAFC;border-radius:20px;padding:16px;border-top:8px solid ${['#2563EB', '#DB2777', '#7C3AED', '#059669', '#EA580C', '#0891B2', '#4F46E5', '#C2410C'][(g.color || 0) % 8]};font-size:22px">
          <b style="font-family:var(--head);font-size:26px;display:block">${esc(g.name)}</b>${Object.keys(g.members || {}).map(id => esc(d.students?.[id]?.name || '')).join(' · ')}</div>`).join('')}</div></section>
      <section><h2 style="font-family:var(--head);font-size:32px;font-weight:600;margin-bottom:12px">מפת הכוכבים שלנו</h2>${P.starMap(d, collaborationW(d), false)}</section></div>` : ''}`;
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey); $('proj-open')?.focus(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  el.querySelector('button').onclick = close; document.addEventListener('keydown', onKey);
  document.body.appendChild(el); el.querySelector('button').focus();
}
import { collaborationEdges } from './model.js';
const collaborationW = d => collaborationEdges({ groups: d.groups, history: d.history, game: d.game });

function printCards() {
  const d = state.data, url = location.href.replace(/teacher\.html.*$/, '').replace(/^https?:\/\//, '');
  $('print').innerHTML = Object.entries(d.students || {}).sort((a, b) => a[1].name.localeCompare(b[1].name, 'he')).map(([sid, s]) => `<div class="pcard">
    <div class="n">${esc(s.name)}</div><div>כניסה לצוות+: ${esc(url)}</div>
    <div>קוד כיתה: <span class="c">${esc(state.code)}</span></div><div>קוד אישי: <span class="c">${esc(d.pins?.[sid] || '')}</span></div></div>`).join('');
  print();
}
