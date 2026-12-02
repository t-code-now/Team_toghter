// אפליקציית התלמיד: כניסה עם קוד כיתה + קוד אישי, ומסך בית עם תודות
import { getStore, isDemo } from './store.js';
import { $, esc, avatar, icon, toast, timeAgo, weekAgo, codeBoxes } from './ui.js';

const app = $('app');
const state = { code: null, sid: null, data: null, to: null, tag: null, filter: '', unsub: null };
let store;

init();
async function init() {
  if (isDemo) $('demo-bar').hidden = false;
  app.innerHTML = '<div class="center"><p class="muted">טוען…</p></div>';
  try { store = await getStore(); } catch (e) { return fatal(e); }
  const saved = await store.restoreStudent().catch(() => null);
  if (saved) openHome(saved.code, saved.sid); else renderJoin();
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
    openHome(code, me.sid);
  };
  cls.focus();
}

// ---------------- בית ----------------
function openHome(code, sid) {
  Object.assign(state, { code, sid, to: null, tag: null, filter: '' });
  state.unsub?.();
  state.unsub = store.watchStudent(code, sid, data => {
    if (!data) { toast('הקוד שלך כבר לא פעיל. אפשר לקבל קוד חדש מהמורה.'); return leave(); }
    const first = !state.data; state.data = data; renderHome(first);
  });
}
async function leave() { state.unsub?.(); state.unsub = null; state.data = null; await store.studentLeave(); renderJoin(); }

function renderHome(first) {
  const d = state.data, me = d.students[state.sid], name = me.name;
  const active = document.activeElement?.id;
  const inbox = Object.values(d.inbox || {}).sort((a, b) => b.at - a.at);
  const outbox = Object.values(d.outbox || {}).sort((a, b) => b.at - a.at);
  const nameOf = id => d.students[id]?.name || 'חבר/ה לשעבר';
  const sentWeek = outbox.filter(x => x.at > weekAgo()).length;
  app.innerHTML = `
  <header class="topbar"><div class="topbar-in">
    <div class="logo" style="font-size:24px">צוות<span>+</span></div>
    <span class="muted">${esc(d.meta?.name || '')}</span><span class="spacer"></span>
    ${avatar(state.sid, name)}<span>${esc(name)}</span>
    <button class="btn-ghost" type="button" id="logout">${icon('out', 18)}יציאה</button>
  </div></header>
  <main class="page">
    <div><h1 class="hello" id="hello" tabindex="-1">היי ${esc(name)}!</h1>
      ${d.content?.welcome ? `<p class="muted" style="margin-top:4px;max-width:680px">${esc(d.content.welcome)}</p>` : ''}</div>
    <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));align-items:start">
      <section class="card" aria-labelledby="give-h">
        <h2 id="give-h" tabindex="-1">${icon('heart')}לתת תודה <span class="side">${sentWeek ? `שלחת ${sentWeek} השבוע` : 'עוד לא שלחת תודה השבוע'}</span></h2>
        <form id="give" style="display:grid;gap:14px">${giveForm(d)}</form>
      </section>
      <div style="display:grid;gap:16px">
        <section class="card" aria-labelledby="in-h">
          <h2 id="in-h">תודות שקיבלת</h2>
          ${inbox.length ? `<ul class="thanks">${inbox.map(x => `<li>${avatar(x.from, nameOf(x.from))}<div class="bubble">
            <div class="hd">${esc(nameOf(x.from))}<span class="tag">${esc(x.tag)}</span><span style="font-weight:400;opacity:.8">${timeAgo(x.at)}</span></div>${x.text ? esc(x.text) : ''}</div></li>`).join('')}</ul>`
            : '<p class="empty">עוד אין תודות. הן יגיעו כשתעבדו יחד.</p>'}
        </section>
        <section class="card" aria-labelledby="out-h">
          <h2 id="out-h">תודות ששלחת</h2>
          ${outbox.length ? `<ul class="thanks">${outbox.slice(0, 5).map(x => `<li>${avatar(x.to, nameOf(x.to))}<div class="bubble sent">
            <div class="hd">ל${esc(nameOf(x.to))}<span class="tag">${esc(x.tag)}</span><span style="font-weight:400;opacity:.8">${timeAgo(x.at)}</span></div>${x.text ? esc(x.text) : ''}</div></li>`).join('')}</ul>`
            : '<p class="empty">כשתשלח/י תודה, היא תופיע כאן.</p>'}
        </section>
        <section class="card" aria-labelledby="soon-h" style="background:#F8FAFC;box-shadow:none">
          <h2 id="soon-h">${icon('sprout')}בקרוב</h2>
          <p class="muted">אבחון החוזקות, משחקי חימום בזוגות ועבודה בצוותים. המורה יפתח/תפתח אותם בהמשך.</p>
        </section>
      </div>
    </div>
  </main>`;
  wireHome();
  if (first) $('hello').focus();
  else if (active && $(active)) $(active).focus();
}

function giveForm(d) {
  const mates = Object.entries(d.students).filter(([id]) => id !== state.sid).sort((a, b) => a[1].name.localeCompare(b[1].name, 'he'));
  if (!mates.length) return '<p class="empty">עוד אין בני כיתה נוספים.</p>';
  const f = state.filter.trim(), shown = f ? mates.filter(([, s]) => s.name.includes(f)) : mates;
  const tags = d.content?.tags?.length ? d.content.tags : [];
  return `
    <fieldset style="border:0;padding:0;margin:0"><legend class="lbl" id="to-l">למי?</legend>
      ${mates.length > 12 ? `<label class="sr-only" for="q">חיפוש לפי שם</label><input class="field" id="q" placeholder="חיפוש לפי שם" value="${esc(state.filter)}" style="margin-bottom:8px" autocomplete="off">` : ''}
      <div class="pick-grid" role="radiogroup" aria-labelledby="to-l">${shown.map(([id, s]) =>
        `<button type="button" class="pick" role="radio" aria-checked="${state.to === id}" data-to="${id}" id="to-${id}">${avatar(id, s.name)}${esc(s.name)}</button>`).join('') || '<p class="muted">לא נמצא</p>'}</div>
    </fieldset>
    <fieldset style="border:0;padding:0;margin:0"><legend class="lbl" id="tag-l">על מה?</legend>
      <div class="tags" role="radiogroup" aria-labelledby="tag-l">${tags.map((t, i) => `<button type="button" role="radio" aria-checked="${state.tag === t}" data-tag="${i}" id="tag-${i}">${esc(t)}</button>`).join('')}</div>
    </fieldset>
    <div><label class="lbl" for="msg">במילים שלך <span class="muted" style="font-weight:400">(לא חובה)</span></label>
      <textarea class="field" id="msg" rows="2" maxlength="140" placeholder="למשל: בלי הרעיון שלך לא היינו…">${esc(state.msg || '')}</textarea></div>
    <button class="btn" type="submit" id="send" ${state.to && state.tag ? '' : 'disabled'}>${icon('heart')}לשלוח תודה</button>`;
}

function wireHome() {
  $('logout').onclick = leave;
  const rerender = focusId => { renderHome(false); if (focusId) $(focusId)?.focus(); };
  document.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { state.to = b.dataset.to; rerender('to-' + state.to); });
  document.querySelectorAll('[data-tag]').forEach(b => b.onclick = () => { state.tag = state.data.content.tags[+b.dataset.tag]; rerender('tag-' + b.dataset.tag); });
  const q = $('q'); if (q) q.oninput = () => { state.filter = q.value; const pos = q.selectionStart; rerender('q'); $('q').setSelectionRange(pos, pos); };
  const msg = $('msg'); if (msg) msg.oninput = () => { state.msg = msg.value; };
  const form = $('give');
  if (form) form.onsubmit = async e => {
    e.preventDefault(); if (!state.to || !state.tag) return;
    const to = state.to, toName = state.data.students[to]?.name;
    $('send').disabled = true;
    try {
      await store.sendThanks(state.code, state.sid, to, state.tag, (state.msg || '').trim());
      Object.assign(state, { to: null, tag: null, msg: '' });
      renderHome(false); toast(`התודה נשלחה ל${toName}!`); $('give-h').focus?.();
    } catch (err) { console.error(err); $('send').disabled = false; toast('התודה לא נשלחה. כדאי לנסות שוב.'); }
  };
}
