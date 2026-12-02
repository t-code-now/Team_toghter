// שלב 4: עבודה בפרויקט – לוח משימות עם משוב מחבר, החלטות "לבד ואז ביחד" וחניון רעיונות
import { $, esc, avatar, icon } from './ui.js';
import { STR, GIFT, membersOf, balanceInfo, sortedStrengths, primaryOf } from './model.js';
import { backRow, nextStep } from './student.js';

const COLS = [
  { id: 'todo', name: 'לעשות', color: '#94A3B8' }, { id: 'doing', name: 'בעבודה', color: '#2563EB' },
  { id: 'review', name: 'משוב מחבר/ה', color: '#F59E0B', note: 'חבר/ה בצוות נותן/ת משוב לפני שמסיימים' }, { id: 'done', name: 'בוצע', color: '#059669' },
];
const name = (ctx, id) => id === ctx.sid ? 'את/ה' : esc(ctx.d.students?.[id]?.name || '');

export function view(ctx) {
  if (!ctx.group) return backRow('עובדים על הפרויקט', 'שלב 4') + '<p class="empty">עוד אין לך צוות. כשהמורה ישבץ/תשבץ, הלוח יופיע כאן.</p>';
  const L = ctx.local, tasks = ctx.d.tasks || {}, proj = ctx.d.meta?.project || {};
  L.filter ||= 'me';
  const mine = L.filter === 'me', all = Object.entries(tasks).map(([id, t]) => ({ id, ...t }));
  // "רק שלי": המשימות שלי, משימות פנויות, ומשימות של חברים שמחכות למשוב ממני. "כל הצוות": הכול, לצפייה בלבד.
  const list = mine ? all.filter(t => t.owner === ctx.sid || !t.owner || (t.col === 'review' && t.owner !== ctx.sid)) : all;
  const role = STR[ctx.group.members[ctx.sid]], gifted = ctx.mode === 'gifted';
  const second = gifted ? sortedStrengths(ctx.d.profile).find(k => GIFT.includes(k)) : null;
  const b = balanceInfo(ctx.group, tasks), n = membersOf(ctx.group).length;
  const doneN = all.filter(t => t.col === 'done').length, pct = all.length ? Math.round(100 * doneN / all.length) : 0;
  return backRow(esc(proj.name || 'הפרויקט שלנו'), `שלב 4 · צוות ${ctx.group.name}`) + `
  <div class="proj-layout">
  ${projectPanel(ctx, proj)}
  <section class="card" aria-labelledby="board-h" style="min-width:0">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px">
      <h2 id="board-h" style="margin:0">${icon('board')}לוח המשימות</h2>
      <div class="tabs" role="tablist" aria-label="תצוגה">${[['me', 'רק שלי'], ['all', 'כל הצוות']].map(([k, t]) => `<button type="button" role="tab" aria-selected="${L.filter === k}" data-filter="${k}" id="f-${k}">${t}</button>`).join('')}</div></div>
    ${mine ? `<p class="muted" style="font-size:14px;margin:-4px 0 12px">כאן מוסיפים ועורכים את המשימות שלך, נותנים משוב לחברים ולוקחים משימות פנויות.</p>`
      : `<div style="background:#F8FAFC;border-radius:14px;padding:12px 14px;margin-bottom:12px;display:grid;gap:8px">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${icon('eye', 18)}<b>ההתקדמות של כל הצוות</b><span class="muted" style="font-size:14px">צפייה בלבד. מוסיפים ועורכים ב"רק שלי".</span></div>
          <div style="display:flex;align-items:center;gap:10px"><span class="bar" style="flex:1;height:12px" role="progressbar" aria-label="משימות שהושלמו" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%;background:var(--ok)"></i></span>
            <b style="white-space:nowrap">${doneN} מתוך ${all.length} משימות</b></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:13px">${COLS.map(c => `<span class="chip"><i style="width:10px;height:10px;border-radius:50%;background:${c.color}"></i>${c.name}: ${all.filter(t => t.col === c.id).length}</span>`).join('')}</div></div>`}
    <div class="kanban">${COLS.map(c => { const items = list.filter(t => t.col === c.id).sort((a, b) => (b.doneAt || b.at || 0) - (a.doneAt || a.at || 0));
      const shown = c.id === 'done' && !L.allDone ? items.slice(0, 3) : items;
      return `<section class="kcol" aria-label="${c.name}, ${items.length} משימות"><div class="kcol-h"><span class="dot" style="background:${c.color}"></span>${c.name}<span class="n">${items.length}</span></div>
        ${c.note ? `<div class="kcol-note">${c.note}</div>` : ''}${shown.map(t => taskHtml(ctx, t, mine)).join('') || (mine && c.id !== 'todo' ? '<p class="muted" style="font-size:13px;padding:4px">אין כאן משימות שלך</p>' : '')}
        ${c.id === 'done' && items.length > 3 ? `<button class="btn-ghost" type="button" id="more-done">${L.allDone ? 'להציג פחות' : `להציג עוד ${items.length - 3}`}</button>` : ''}
        ${c.id === 'todo' && mine ? addForm(ctx) : ''}</section>`; }).join('')}</div>
    <p class="sr-only" aria-live="polite" id="announce"></p>
  </section></div>
  <div class="grid2">
    ${role ? `<section class="card" style="border-top:6px solid ${role.color}"><div class="kicker">התפקיד שלך · בזכות החוזקה ב${role.name}</div>
      <h2 style="font-family:var(--head);font-size:22px;font-weight:600;margin:4px 0 8px">${role.role}</h2><p>${role.team}.</p>
      ${second ? `<p style="margin-top:10px;font-size:14px;background:#EDE9FE;color:#5B21B6;border-radius:10px;padding:8px 10px"><b>תפקיד משני: ${STR[second].role}.</b> ${STR[second].team}.</p>` : ''}</section>` : ''}
    <section class="card"><h2>${icon('users')}איך אנחנו עובדים ביחד <span class="side">השבוע</span></h2>
      <div class="facts3" style="grid-template-columns:1fr 1fr"><div><b>${b.done}</b><span>משימות הושלמו</span></div><div><b>${b.fb}</b><span>משובים שנתתם זה לזה</span></div></div>
      <p style="margin-top:10px;display:flex;gap:8px;align-items:center"><span style="display:flex;gap:4px" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="width:14px;height:14px;border-radius:50%;background:${i < b.contributed ? 'var(--ok)' : 'var(--line)'}"></i>`).join('')}</span>
        <span><b>${b.contributed} מתוך ${n}</b> מהצוות סיימו משימה</span></p>
      ${gifted && b.done >= 3 && b.topShare > 0.7 ? `<div class="nudge" role="status" style="margin-top:10px">${icon('scale', 18)}<span>רוב המשימות שהושלמו אצל אחד מכם. כדאי לחלק את המשימות הבאות כך שכולם יקבלו.</span></div>` : ''}</section>
    ${decisionHtml(ctx)}
    ${gifted ? parkingHtml(ctx) : ''}
  </div>${ctx.stage > 4 ? nextStep(ctx, 'project') : ''}`;
}

// הפרויקט לביצוע: מה שהמורה הגדיר/ה, עם סימון של תוצרים שהצוות השלים
function projectPanel(ctx, proj) {
  const items = proj.items || [], done = ctx.d.deliver || {}, doneN = items.filter((_, i) => done[i]).length;
  return `<aside class="card project-panel" aria-labelledby="pp-h">
    <div class="kicker">הפרויקט לביצוע${proj.week ? ` · שבוע ${proj.week}${proj.weeks ? ` מתוך ${proj.weeks}` : ''}` : ''}</div>
    <h2 id="pp-h">${esc(proj.name || 'הפרויקט שלנו')}</h2>
    ${proj.desc ? `<p style="font-size:17px;line-height:1.6;white-space:pre-line">${esc(proj.desc)}</p>` : '<p class="muted">המורה עוד לא כתב/ה תיאור לפרויקט.</p>'}
    ${items.length ? `<div><div style="display:flex;justify-content:space-between;align-items:center;margin:4px 0 8px"><b>מה צריך להגיש</b><span class="muted" style="font-size:14px">${doneN} מתוך ${items.length}</span></div>
      <span class="bar" style="height:10px;margin-bottom:10px" aria-hidden="true"><i style="width:${100 * doneN / items.length}%;background:var(--ok)"></i></span>
      <ul class="deliver">${items.map((t, i) => `<li><button type="button" class="opt" aria-pressed="${!!done[i]}" data-deliver="${i}" id="dl-${i}">
        <span class="box">${done[i] ? icon('check') : ''}</span><span style="${done[i] ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(t)}</span></button></li>`).join('')}</ul>
      <p class="muted" style="font-size:13px;margin-top:6px">מסמנים תוצר כשהצוות סיים אותו. כל הצוות רואה את הסימון.</p></div>` : ''}
  </aside>`;
}

function taskHtml(ctx, t, editable) {
  const s = STR[t.str] || STR.research, mine = t.owner === ctx.sid, L = ctx.local;
  let acts = '', extra = '';
  if (editable && L.editing === t.id) return `<article class="ktask mine" style="border-inline-start-color:${s.color}"><form data-editform="${t.id}" style="display:grid;gap:6px">
      <label class="sr-only" for="ed-t-${t.id}">שם המשימה</label><input class="field" id="ed-t-${t.id}" maxlength="80" value="${esc(L.editT ?? t.t)}" required>
      <label class="sr-only" for="ed-d-${t.id}">עד מתי</label><input class="field" id="ed-d-${t.id}" maxlength="20" value="${esc(L.editD ?? t.due ?? '')}" placeholder="עד מתי? (לא חובה)">
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" type="submit">לשמור</button><button class="btn-ghost" type="button" id="ed-cancel">ביטול</button>
        <button class="btn-ghost danger" type="button" data-del="${t.id}" style="margin-inline-start:auto">${icon('trash', 16)}למחוק</button></div></form></article>`;
  if (editable) {
    if (!t.owner) acts = `<button class="btn sm" type="button" data-take="${t.id}" id="take-${t.id}">${icon('hand', 16)}אני לוקח/ת</button>`;
    else if (mine && t.col === 'todo') acts = `<button class="btn sm" type="button" data-move="${t.id}" data-to="doing" id="mv-${t.id}">${icon('next', 16)}להתחיל</button>`;
    else if (mine && t.col === 'doing') acts = `<button class="btn sm" type="button" data-move="${t.id}" data-to="review" id="mv-${t.id}">${icon('next', 16)}לבקש משוב</button>
      <button class="btn-ghost" type="button" data-move="${t.id}" data-to="todo" id="bk-${t.id}">${icon('back', 16)}להחזיר</button>`;
    if (mine && t.col !== 'done') acts += `<button class="btn-ghost" type="button" data-edit="${t.id}" id="ed-${t.id}">${icon('pen', 16)}לערוך</button>`;
  }
  if (t.col === 'review') {
    if (mine) extra = `<div class="wait">${icon('clock', 16)}מחכה למשוב מחבר/ה בצוות</div>`;
    else if (editable && L.fbOpen === t.id) extra = `<form class="fb-form" data-fbform="${t.id}" style="display:grid;gap:6px"><label class="sr-only" for="fb-${t.id}">משוב</label>
      <textarea class="field" id="fb-${t.id}" maxlength="140" rows="2" placeholder="מה טוב? מה אפשר לשפר?" required>${esc(L.fbText || '')}</textarea>
      <div style="display:flex;gap:6px"><button class="btn sm" type="submit">${icon('check', 16)}לאשר ולסיים</button><button class="btn-ghost" type="button" id="fb-cancel">ביטול</button></div></form>`;
    else if (editable) acts = `<button class="btn sm" type="button" data-fb="${t.id}" id="fbb-${t.id}">לתת משוב ל${name(ctx, t.owner)}</button>`;
  }
  if (t.col === 'done' && t.fb) extra = `<div class="fbx"><b>${name(ctx, t.fb.from)}:</b> "${esc(t.fb.text)}"</div>`;
  return `<article class="ktask ${mine ? 'mine' : ''}" style="border-inline-start-color:${s.color}"><div class="t">${esc(t.t)}</div>
    <div class="meta"><span class="tag" style="background:${s.soft};color:${s.ink}">${s.name}</span>
      ${t.owner ? `<span style="display:inline-flex;gap:4px;align-items:center">${avatar(t.owner, ctx.d.students?.[t.owner]?.name, 'xs')}${name(ctx, t.owner)}</span>` : '<span style="color:#B45309;font-weight:700">עוד אין בעלים</span>'}
      ${t.due && t.col !== 'done' ? `<span>${icon('clock', 14)} ${esc(t.due)}</span>` : ''}</div>${extra}${acts ? `<div class="acts">${acts}</div>` : ''}</article>`;
}
// משימה חדשה: שייכת אוטומטית למי שיצר/ה אותה, עם החוזקה של התפקיד שלו/ה
function addForm(ctx) {
  const L = ctx.local;
  if (!L.adding) return `<button class="btn-ghost" type="button" id="add-open">${icon('plus', 16)}משימה חדשה שלי</button>`;
  return `<form id="add-form" style="display:grid;gap:6px;background:#fff;border-radius:14px;padding:10px">
    <label class="sr-only" for="add-t">מה צריך לעשות?</label><input class="field" id="add-t" maxlength="80" placeholder="מה צריך לעשות?" required value="${esc(L.addT || '')}">
    <label class="sr-only" for="add-d">עד מתי</label><input class="field" id="add-d" maxlength="20" placeholder="עד מתי? (לא חובה)">
    <div style="display:flex;gap:6px"><button class="btn sm" type="submit">להוסיף</button><button class="btn-ghost" type="button" id="add-cancel">ביטול</button></div></form>`;
}

function decisionHtml(ctx) {
  const decs = Object.entries(ctx.d.decisions || {}).map(([id, d]) => ({ id, ...d })).sort((a, b) => (b.at || 0) - (a.at || 0));
  const open = decs.find(d => !d.chosen), past = decs.filter(d => d.chosen).slice(0, 3), ids = membersOf(ctx.group), L = ctx.local;
  let body;
  if (!open) body = `<p class="muted" style="font-size:14px;margin-bottom:8px">החלטה גדולה? קודם כל אחד חושב לבד, ורק אז מחליטים יחד.</p>
    <form id="dec-new" style="display:flex;gap:6px"><label class="sr-only" for="dec-q">שאלה להחלטה</label><input class="field" id="dec-q" maxlength="80" placeholder="למשל: איך נקרא לעיר שלנו?" value="${esc(L.decQ || '')}"><button class="btn sm" type="submit">לפתוח</button></form>`;
  else {
    const ideas = open.ideas || {}, wrote = Object.keys(ideas).length, revealed = open.revealed || wrote >= ids.length, votes = open.votes || {};
    const phase = !revealed ? 1 : 2;
    body = `<p style="font-weight:700">${esc(open.q)}</p>
      <div style="display:flex;gap:6px;margin:8px 0;font-size:13px">${['1. כל אחד לבד', '2. ביחד', '3. החלטנו'].map((t, i) => `<span style="flex:1;text-align:center;border-radius:999px;padding:3px 0;${i + 1 === phase ? 'background:var(--primary);color:#fff;font-weight:700' : i + 1 < phase ? 'background:var(--primary-soft)' : 'background:#F1F5F9;color:var(--muted)'}">${t}</span>`).join('')}</div>`;
    if (phase === 1) body += `<p class="muted" style="font-size:14px">כותבים רעיון בלי לראות של אחרים. ${wrote} מתוך ${ids.length} כתבו.</p>
      ${ideas[ctx.sid] ? `<p style="margin-top:6px">הרעיון שלך: <b>${esc(ideas[ctx.sid])}</b></p>` : `<form id="dec-idea" style="display:grid;gap:6px;margin-top:6px"><label class="sr-only" for="dec-in">הרעיון שלך</label><input class="field" id="dec-in" maxlength="60" placeholder="הרעיון שלך" value="${esc(L.decIdea || '')}"><button class="btn sm" type="submit">לשלוח את הרעיון שלי</button></form>`}
      ${wrote >= 2 && ideas[ctx.sid] ? `<button class="btn-ghost" type="button" id="dec-reveal" style="margin-top:6px">לחשוף את הרעיונות עכשיו</button>` : ''}`;
    else body += `<p class="muted" style="font-size:14px">כל הרעיונות נחשפו. מצביעים על אחד, אפשר גם על רעיון של מישהו אחר.</p>
      <div class="opts" role="radiogroup" aria-label="הצבעה" style="margin-top:6px">${Object.entries(ideas).map(([who, t]) => `<button type="button" class="opt" role="radio" aria-checked="${votes[ctx.sid] === who}" data-vote="${who}" id="vote-${who}">
        ${avatar(who, ctx.d.students?.[who]?.name, 'xs')}${esc(t)}<span style="margin-inline-start:auto;font-size:13px;color:var(--muted)">${Object.values(votes).filter(v => v === who).length} קולות</span></button>`).join('')}</div>
      ${Object.keys(votes).length >= 2 ? `<button class="btn sm" type="button" id="dec-close" style="margin-top:8px">לסגור את ההחלטה</button>` : ''}`;
  }
  return `<section class="card"><h2>${icon('users')}החלטה: לבד ואז ביחד</h2>${body}
    ${past.length ? `<div style="margin-top:12px;display:grid;gap:6px">${past.map(d => `<div style="background:var(--ok-soft);color:var(--ok-ink);border-radius:12px;padding:8px 10px;font-size:14px">${esc(d.q)} <b>${esc(d.ideas?.[d.chosen] || '')}</b></div>`).join('')}</div>` : ''}</section>`;
}
function parkingHtml(ctx) {
  const notes = Object.values(ctx.d.parking || {}).sort((a, b) => (a.at || 0) - (b.at || 0));
  return `<section class="card" style="background:#EDE9FE"><h2 style="color:#5B21B6">${icon('bulb')}חניון רעיונות</h2>
    <p style="font-size:14px;margin-bottom:8px">רעיון טוב שלא שייך עכשיו? מחנים אותו כאן וחוזרים אליו בסוף.</p>
    ${notes.length ? `<ul style="list-style:none;padding:0;margin:0 0 10px;display:grid;gap:6px">${notes.map(n => `<li style="background:#fff;border-radius:10px;padding:8px 10px;font-size:14px;display:flex;gap:8px">${esc(n.text)}<small class="muted" style="margin-inline-start:auto">${name(ctx, n.from)}</small></li>`).join('')}</ul>` : ''}
    <form id="park-f" style="display:flex;gap:6px"><label class="sr-only" for="park-in">רעיון חדש</label><input class="field" id="park-in" maxlength="80" placeholder="רעיון לחניון…" value="${esc(ctx.local.park || '')}"><button class="btn sm" type="submit">להחנות</button></form></section>`;
}

export function wire(ctx) {
  if (!ctx.group) return;
  const L = ctx.local, T = id => `${ctx.base}/tasks/${ctx.gid}/${id}`, tasks = ctx.d.tasks || {}, say = t => { const a = $('announce'); if (a) a.textContent = t; };
  const act = async (upd, msg, focus) => { try { await ctx.update(upd); if (msg) say(msg); if (focus) ctx.rerender(focus); } catch (e) { console.error(e); ctx.toast('הפעולה לא הצליחה. כדאי לנסות שוב.'); } };
  document.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { L.filter = b.dataset.filter; ctx.rerender('f-' + L.filter); });
  $('more-done')?.addEventListener('click', () => { L.allDone = !L.allDone; ctx.rerender('more-done'); });
  document.querySelectorAll('[data-take]').forEach(b => b.onclick = () => act({ [`${T(b.dataset.take)}/owner`]: ctx.sid }, 'לקחת את המשימה', 'mv-' + b.dataset.take));
  document.querySelectorAll('[data-move]').forEach(b => b.onclick = () => {
    const id = b.dataset.move, to = b.dataset.to;
    act({ [`${T(id)}/col`]: to }, `המשימה עברה ל${COLS.find(c => c.id === to).name}`, 'mv-' + id);
    if (to === 'review') ctx.toast('נשלח למשוב. חבר/ה בצוות יראה/תראה את זה בלוח.');
  });
  document.querySelectorAll('[data-fb]').forEach(b => b.onclick = () => { L.fbOpen = b.dataset.fb; L.fbText = ''; ctx.rerender('fb-' + L.fbOpen); });
  $('fb-cancel')?.addEventListener('click', () => { const id = L.fbOpen; L.fbOpen = null; ctx.rerender('fbb-' + id); });
  document.querySelectorAll('[data-fbform]').forEach(f => {
    const ta = f.querySelector('textarea'); ta.oninput = () => { L.fbText = ta.value; };
    f.onsubmit = e => { e.preventDefault(); const id = f.dataset.fbform, txt = ta.value.trim(); if (!txt) return;
      L.fbOpen = null; L.fbText = '';
      act({ [`${T(id)}/col`]: 'done', [`${T(id)}/fb`]: { from: ctx.sid, text: txt.slice(0, 140) }, [`${T(id)}/doneAt`]: ctx.ts() }, 'המשוב נשלח והמשימה בוצעה');
      ctx.toast(`תודה! ${ctx.d.students?.[tasks[id]?.owner]?.name || ''} יראה/תראה את המשוב שלך.`); };
  });
  $('add-open')?.addEventListener('click', () => { L.adding = true; ctx.rerender('add-t'); });
  $('add-cancel')?.addEventListener('click', () => { L.adding = false; ctx.rerender('add-open'); });
  const af = $('add-form');
  if (af) { $('add-t').oninput = () => { L.addT = $('add-t').value; };
    af.onsubmit = e => { e.preventDefault(); const t = $('add-t').value.trim(); if (!t) return;
      const id = ctx.key(); L.adding = false; L.addT = '';
      const str = ctx.group.members[ctx.sid] || primaryOf(ctx.d.profile) || 'research';
      act({ [T(id)]: { t: t.slice(0, 80), owner: ctx.sid, str, col: 'todo', due: $('add-d').value.trim().slice(0, 20) || null, at: ctx.ts(), by: ctx.sid } }, 'המשימה נוספה', 'add-open'); }; }
  // עריכה ומחיקה של משימה שלי
  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { L.editing = b.dataset.edit; L.editT = null; L.editD = null; ctx.rerender('ed-t-' + L.editing); });
  $('ed-cancel')?.addEventListener('click', () => { const id = L.editing; L.editing = null; ctx.rerender('ed-' + id); });
  document.querySelectorAll('[data-editform]').forEach(f => {
    const id = f.dataset.editform; $('ed-t-' + id).oninput = e => { L.editT = e.target.value; }; $('ed-d-' + id).oninput = e => { L.editD = e.target.value; };
    f.onsubmit = e => { e.preventDefault(); const t = $('ed-t-' + id).value.trim(); if (!t) return; L.editing = null;
      act({ [`${T(id)}/t`]: t.slice(0, 80), [`${T(id)}/due`]: $('ed-d-' + id).value.trim().slice(0, 20) || null }, 'המשימה עודכנה', 'ed-' + id); };
  });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (!confirm('למחוק את המשימה?')) return; L.editing = null; act({ [T(b.dataset.del)]: null }, 'המשימה נמחקה', 'add-open'); });
  // סימון תוצר של הפרויקט
  document.querySelectorAll('[data-deliver]').forEach(b => b.onclick = () => {
    const i = b.dataset.deliver, on = !(ctx.d.deliver || {})[i];
    act({ [`${ctx.base}/deliver/${ctx.gid}/${i}`]: on ? true : null }, on ? 'התוצר סומן כהושלם' : 'הסימון בוטל', b.id);
  });
  // החלטות
  const D = `${ctx.base}/decisions/${ctx.gid}`, open = Object.entries(ctx.d.decisions || {}).find(([, d]) => !d.chosen);
  const dq = $('dec-new'); if (dq) { $('dec-q').oninput = () => { L.decQ = $('dec-q').value; };
    dq.onsubmit = e => { e.preventDefault(); const q = $('dec-q').value.trim(); if (!q) return; L.decQ = ''; act({ [`${D}/${ctx.key()}`]: { q: q.slice(0, 80), by: ctx.sid, at: ctx.ts() } }, 'ההחלטה נפתחה', 'dec-in'); }; }
  const di = $('dec-idea'); if (di && open) { $('dec-in').oninput = () => { L.decIdea = $('dec-in').value; };
    di.onsubmit = e => { e.preventDefault(); const v = $('dec-in').value.trim(); if (!v) return; L.decIdea = ''; act({ [`${D}/${open[0]}/ideas/${ctx.sid}`]: v.slice(0, 60) }, 'הרעיון נשלח'); }; }
  $('dec-reveal')?.addEventListener('click', () => act({ [`${D}/${open[0]}/revealed`]: true }));
  document.querySelectorAll('[data-vote]').forEach(b => b.onclick = () => act({ [`${D}/${open[0]}/votes/${ctx.sid}`]: b.dataset.vote }, 'ההצבעה נקלטה', b.id));
  $('dec-close')?.addEventListener('click', () => {
    const votes = Object.values(open[1].votes || {}), count = {}; votes.forEach(v => { count[v] = (count[v] || 0) + 1; });
    const win = Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
    act({ [`${D}/${open[0]}/chosen`]: win }, 'ההחלטה התקבלה');
  });
  const pf = $('park-f'); if (pf) { $('park-in').oninput = () => { L.park = $('park-in').value; };
    pf.onsubmit = e => { e.preventDefault(); const v = $('park-in').value.trim(); if (!v) return; L.park = '';
      act({ [`${ctx.base}/parking/${ctx.gid}/${ctx.key()}`]: { from: ctx.sid, text: v.slice(0, 80), at: ctx.ts() } }, 'הרעיון חנה', 'park-in'); }; }
}
