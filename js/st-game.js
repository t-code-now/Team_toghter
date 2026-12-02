// שלב 3: משחק החימום "המתאר העיוור" – בזוגות, בזמן אמת, בשני מחשבים
import { $, esc, avatar, icon } from './ui.js';
import { SHAPES, COLORS, GAME_LEVELS, blindTarget, boardScore } from './model.js';
import { backRow } from './student.js';

let tick;
const shapeSvg = (shape, color) => {
  const f = COLORS[color]?.[1] || '#334155';
  const inner = { circle: `<circle cx="20" cy="20" r="15" fill="${f}"/>`, square: `<rect x="6" y="6" width="28" height="28" rx="4" fill="${f}"/>`,
    triangle: `<path d="M20 4 36 34H4z" fill="${f}"/>`, star: `<path d="M20 3l4.9 10.4 11.3 1.3-8.4 7.7 2.3 11.2L20 28l-10.1 5.6 2.3-11.2-8.4-7.7 11.3-1.3z" fill="${f}"/>` }[shape];
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${inner}</svg>`;
};
const cellName = (i, n) => `שורה ${Math.floor(i / n) + 1}, עמודה ${i % n + 1}`;
const label = v => { if (!v) return 'ריק'; const [s, c] = v.split(':'); return `${SHAPES[s]} ${COLORS[c][0]}`; };

function info(ctx) {
  const g = ctx.d.game, entry = Object.entries(g?.pairs || {}).find(([, p]) => p.m?.[ctx.sid] != null);
  if (!g?.active || !entry) return null;
  const [pid, pair] = entry, members = Object.entries(pair.m).sort((a, b) => a[1] - b[1]).map(([id]) => id);
  const P = ctx.d.play || {}, L = GAME_LEVELS[g.level] || GAME_LEVELS.regular, r = P.round || 0;
  const describer = members[r % members.length];
  return { g, pid, members, P, L, r, describer, isDescriber: describer === ctx.sid, path: `${ctx.base}/play/${pid}`,
    target: blindTarget(`${g.id}:${pid}:${r}`, g.level), built: P.built?.[r] || {} };
}
const nameOf = (ctx, id) => id === ctx.sid ? 'את/ה' : esc(ctx.d.students?.[id]?.name || '');

export function view(ctx) {
  clearInterval(tick);
  const I = info(ctx);
  if (!I) {
    const res = Object.values(ctx.d.myResults || {}).sort((a, b) => (b.at || 0) - (a.at || 0));
    return backRow('חימום בזוגות', 'שלב 3') + `<section class="card" style="text-align:center;display:grid;gap:12px;justify-items:center">
      <span class="orb" style="background:var(--yellow);width:72px;height:72px;border-radius:22px">${icon('eyeoff', 34)}</span>
      <h2 class="stage-h" style="font-size:24px">${ctx.d.game?.active ? 'המשחק כבר התחיל בלעדיך' : 'אין משחק פעיל כרגע'}</h2>
      <p class="muted">${ctx.d.game?.active ? 'אפשר לבקש מהמורה לצרף אותך לזוג.' : 'המורה יפעיל/תפעיל את "המתאר העיוור" בתחילת השיעור, וכאן תראה/תראי עם מי משחקים.'}</p></section>
      ${res.length ? `<section class="card"><h2>המשחקים שלך</h2><p>דיוק בתקשורת במשחק האחרון: <b>${res[0].score}%</b>${res.length > 1 ? ` (לפני כן: ${res[1].score}%)` : ''}</p></section>` : ''}`;
  }
  const { P, members, L, r } = I, phase = P.phase || 'lobby';
  const head = `${backRow('המתאר העיוור', `שלב 3 · חימום · רמה: ${L.name}`)}`;
  if (phase === 'lobby') return head + lobby(ctx, I);
  if (phase === 'done') return head + done(ctx, I);
  const timerHtml = phase === 'play' ? `<span class="timer" id="timer" role="timer">--:--</span>` : '';
  return head + `<p style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>סיבוב ${r + 1} מתוך ${members.length}</b>
    <span class="muted">מתאר/ת: ${nameOf(ctx, I.describer)}</span>${timerHtml}</p>` + (phase === 'result' ? result(ctx, I) : playing(ctx, I));
}

function lobby(ctx, I) {
  const ready = I.P.ready || {}, mine = !!ready[ctx.sid];
  return `<section class="card" style="display:grid;gap:14px;text-align:center;justify-items:center">
    <h2 class="stage-h" style="font-size:26px">רק ביחד אפשר להצליח</h2>
    <p class="muted">אחד/ת רואה לוח עם צורות, והשאר בונים אותו בלי לראות. מדברים רק בצ'אט. בכל סיבוב מתחלפים.</p>
    <ul class="mates" style="width:100%;max-width:420px;text-align:right">${I.members.map((id, i) => `<li class="mate ${id === ctx.sid ? 'me' : ''}">${avatar(id, ctx.d.students?.[id]?.name)}
      <b>${nameOf(ctx, id)}</b><span class="rl">${i === 0 ? 'מתאר/ת ראשון/ה' : 'בונה'}</span><span style="margin-inline-start:auto" class="chip" ${ready[id] ? 'style="background:var(--ok-soft);color:var(--ok-ink)"' : ''}>${ready[id] ? 'מוכן/ה' : 'מחכים'}</span></li>`).join('')}</ul>
    <ul style="text-align:right;list-style:none;padding:0;margin:0;display:grid;gap:6px;max-width:460px">
      <li style="display:flex;gap:8px">${icon('check')}כותבים בצ'אט. מותר לשאול כמה שרוצים.</li>
      <li style="display:flex;gap:8px">${icon('check')}אסור להסתכל על המסך של השותף/ה.</li>
      ${I.L.msgLimit ? `<li style="display:flex;gap:8px">${icon('check')}למתאר/ת יש רק ${I.L.msgLimit} הודעות בסיבוב. כל מילה צריכה לעבוד.</li>` : ''}</ul>
    <button class="btn" type="button" id="ready" ${mine ? 'disabled' : ''}>${mine ? 'מחכים לשאר…' : 'אני מוכן/ה'}</button></section>`;
}

function chatHtml(ctx, I) {
  const msgs = Object.values(I.P.chat?.[I.r] || {}).sort((a, b) => (a.at || 0) - (b.at || 0));
  const used = msgs.filter(m => m.from === I.describer).length, lim = I.L.msgLimit, left = lim ? lim - used : null;
  const blocked = I.isDescriber && lim && left <= 0, partner = I.isDescriber ? 'הבונים' : nameOf(ctx, I.describer);
  return `<section class="card" style="display:grid;gap:8px" aria-labelledby="chat-h"><h2 id="chat-h" style="margin:0">${icon('chat')}צ'אט ${lim && I.isDescriber ? `<span class="side">נשארו ${left} הודעות</span>` : ''}</h2>
    <ul class="msgs" id="msgs" aria-live="polite">${msgs.length ? msgs.map(m => `<li class="${m.from === ctx.sid ? 'mine' : 'theirs'}"><span class="who">${nameOf(ctx, m.from)}</span>${esc(m.text)}</li>`).join('')
      : `<li class="sys">${I.isDescriber ? 'התחל/י לתאר. למשל: "בפינה הימנית העליונה יש…"' : 'כאן יופיעו ההודעות של ' + partner}</li>`}</ul>
    ${!I.isDescriber ? `<div class="quick">${['איפה בדיוק?', 'איזה צבע?', 'אפשר לחזור על זה?', 'הבנתי, הבא'].map(q => `<button type="button" data-q="${q}">${q}</button>`).join('')}</div>` : ''}
    <form class="compose" id="compose"><label class="sr-only" for="msg-in">הודעה</label><input class="field" id="msg-in" maxlength="140" autocomplete="off" value="${esc(ctx.local.draft || '')}"
      placeholder="${blocked ? 'נגמרו ההודעות. סומכים על השותפים!' : I.isDescriber ? 'מה יש על הלוח?' : 'מה לא ברור?'}" ${blocked ? 'disabled' : ''}>
      <button class="btn sm" type="submit" ${blocked ? 'disabled' : ''} aria-label="שליחה">${icon('next', 18)}</button></form></section>`;
}

function grid(ctx, I, items, { interactive = false, compare = null } = {}) {
  const n = I.L.n; let h = '';
  for (let i = 0; i < n * n; i++) {
    const v = items[i], t = compare?.[i]; let cls = '', lab = `${cellName(i, n)}: ${label(v)}`, inner = v ? shapeSvg(...v.split(':')) : '';
    if (compare) { if (v && t === v) { cls = 'ok'; lab += ' – נכון'; } else if (v) { cls = 'bad'; lab += ' – לא תואם'; } else if (t) { cls = 'bad miss'; inner = shapeSvg(...t.split(':')); lab += ` – חסר ${label(t)}`; } }
    h += interactive ? `<button type="button" class="gcell" data-cell="${i}" id="cell-${i}" aria-label="${lab}">${inner}</button>` : `<div class="gcell ${cls}" role="img" aria-label="${lab}">${inner}</div>`;
  }
  return `<div class="gboard" style="grid-template-columns:repeat(${n},1fr);grid-template-rows:repeat(${n},1fr)">${h}</div>`;
}

function playing(ctx, I) {
  const L = ctx.local; L.shape ||= 'circle'; L.color ||= 'blue';
  if (I.isDescriber) return `<div class="game-layout"><section class="card" style="display:grid;gap:10px">
      <b style="display:flex;gap:6px;align-items:center;justify-content:center">${icon('eye')}רק את/ה רואה את הלוח הזה</b>${grid(ctx, I, I.target)}
      <p class="muted" style="text-align:center">על הלוח של הבונים: ${Object.keys(I.built).length} צורות</p></section>
    <div style="display:grid;gap:16px">${chatHtml(ctx, I)}<section class="card"><h2>טיפים</h2><ul style="margin:0;padding-inline-start:18px;display:grid;gap:4px">
      <li>להתחיל מהפינות, הן הכי קלות למצוא.</li><li>להגיד גם צורה וגם צבע.</li><li>${I.L.msgLimit ? 'הודעה אחת = כמה צורות. לתכנן לפני ששולחים.' : 'לבקש מהבונים לחזור על מה שהבינו.'}</li></ul></section></div></div>`;
  return `<div class="game-layout"><section class="card" style="display:grid;gap:10px"><b style="text-align:center">הלוח שלכם</b>${grid(ctx, I, I.built, { interactive: true })}
      <p class="muted" style="text-align:center;font-size:14px">בוחרים צורה וצבע, ולוחצים על משבצת. לחיצה נוספת מוחקת.</p>
      <div style="display:flex;justify-content:center;gap:12px;align-items:center"><span class="muted">${Object.keys(I.built).length} צורות</span><button class="btn" type="button" id="finish">סיימנו!</button></div></section>
    <div style="display:grid;gap:16px"><section class="card" style="display:grid;gap:10px">
      <fieldset style="border:0;padding:0;margin:0"><legend class="lbl">צורה</legend><div class="gopts">${Object.keys(SHAPES).map(s => `<button type="button" class="gopt" data-shape="${s}" id="sh-${s}" aria-pressed="${L.shape === s}">${shapeSvg(s, null)}${SHAPES[s]}</button>`).join('')}</div></fieldset>
      <fieldset style="border:0;padding:0;margin:0"><legend class="lbl">צבע</legend><div class="gopts">${Object.keys(COLORS).map(c => `<button type="button" class="gopt" data-color="${c}" id="co-${c}" aria-pressed="${L.color === c}"><span style="width:24px;height:24px;border-radius:50%;background:${COLORS[c][1]}"></span>${COLORS[c][0]}</button>`).join('')}</div></fieldset>
      <p class="muted" style="font-size:14px;display:flex;gap:8px;align-items:center"><span style="width:28px;height:28px;display:inline-block">${shapeSvg(L.shape, L.color)}</span>עכשיו מניחים: <b style="color:var(--fg)">${SHAPES[L.shape]} ${COLORS[L.color][0]}</b></p></section>
    ${chatHtml(ctx, I)}</div></div>`;
}

function result(ctx, I) {
  const score = I.P.scores?.[I.r] ?? boardScore(I.target, I.built), last = I.r + 1 >= I.members.length;
  return `<section class="card" style="text-align:center"><h2 class="stage-h" style="font-size:26px;justify-content:center">${score >= 80 ? 'וואו, הבנתם אחד את השני!' : score >= 50 ? 'יפה, הרבה התחבר!' : 'התחלה טובה!'}</h2>
    <div style="font-family:var(--head);font-weight:700;font-size:56px;color:var(--primary);line-height:1.1">${score}%</div><p class="muted">דיוק בתקשורת</p></section>
    <div class="grid2"><section class="card" style="display:grid;gap:8px"><b style="text-align:center">הלוח המקורי</b>${grid(ctx, I, I.target)}</section>
      <section class="card" style="display:grid;gap:8px"><b style="text-align:center">מה שנבנה</b>${grid(ctx, I, I.built, { compare: I.target })}</section></div>
    <p class="muted" style="text-align:center">ירוק = נכון · אדום = לא תואם · חיוור = צורה שחסרה</p>
    <div style="display:flex;justify-content:center"><button class="btn" type="button" id="next-round">${last ? 'לסיים את המשחק' : 'לסיבוב הבא: מתחלפים'}</button></div>`;
}

function done(ctx, I) {
  const sc = Object.values(I.P.scores || {}), avg = sc.length ? Math.round(sc.reduce((a, x) => a + x, 0) / sc.length) : 0;
  const L = ctx.local;
  return `<section class="card" style="text-align:center;display:grid;gap:10px;justify-items:center"><h2 class="stage-h" style="font-size:26px">סיימתם!</h2>
    <div style="font-family:var(--head);font-weight:700;font-size:56px;color:var(--primary);line-height:1.1">${avg}%</div>
    <p>דיוק ממוצע בתקשורת. הוא נכנס לרכיב "תקשורת" במדד הצוות.</p></section>
    <section class="card"><h2>מה הכי עזר לכם להבין אחד את השני?</h2><div class="tags">${['להתחיל מהפינות', 'לספור משבצות', 'לשאול שאלות', 'לחזור על מה ששמעתי'].map((t, i) =>
      `<button type="button" aria-pressed="${!!L.helped?.[i]}" data-help="${i}" id="help-${i}" style="${L.helped?.[i] ? 'background:var(--primary);color:#fff;font-weight:700' : ''}">${t}</button>`).join('')}</div></section>
    <div style="display:flex;justify-content:center"><button class="btn" type="button" data-go="home">חזרה למסע</button></div>`;
}

export function wire(ctx) {
  const I = info(ctx); if (!I) return;
  const L = ctx.local, p = I.path, phase = I.P.phase || 'lobby';
  $('ready')?.addEventListener('click', async () => {
    const upd = { [`${p}/ready/${ctx.sid}`]: true };
    if (I.members.every(id => id === ctx.sid || I.P.ready?.[id])) Object.assign(upd, { [`${p}/phase`]: 'play', [`${p}/round`]: 0, [`${p}/roundAt`]: ctx.ts() });
    await ctx.update(upd);
  });
  // כולם מוכנים, אבל אף אחד לא התחיל (למשל אם מישהו התחבר באיחור)
  if (phase === 'lobby' && I.members.every(id => I.P.ready?.[id])) ctx.update({ [`${p}/phase`]: 'play', [`${p}/round`]: 0, [`${p}/roundAt`]: ctx.ts() });
  const finish = async () => {
    if (L.finishing === I.r) return; L.finishing = I.r;
    await ctx.update({ [`${p}/scores/${I.r}`]: boardScore(I.target, I.built), [`${p}/phase`]: 'result' });
  };
  if (phase === 'play') {
    const end = (I.P.roundAt || Date.now()) + I.L.seconds * 1000;
    const upd = () => { const left = Math.max(0, Math.round((end - Date.now()) / 1000)), t = $('timer');
      if (t) { t.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; t.classList.toggle('low', left <= 30); }
      if (left <= 0) { clearInterval(tick); finish(); } };
    upd(); tick = setInterval(upd, 1000);
    const m = $('msgs'); if (m) m.scrollTop = m.scrollHeight;
  }
  $('finish')?.addEventListener('click', finish);
  document.querySelectorAll('[data-shape]').forEach(b => b.onclick = () => { L.shape = b.dataset.shape; ctx.rerender('sh-' + L.shape); });
  document.querySelectorAll('[data-color]').forEach(b => b.onclick = () => { L.color = b.dataset.color; ctx.rerender('co-' + L.color); });
  document.querySelectorAll('[data-cell]').forEach(b => b.onclick = () => {
    const i = b.dataset.cell, v = `${L.shape}:${L.color}`;
    ctx.rerender('cell-' + i);
    ctx.update({ [`${p}/built/${I.r}/${i}`]: I.built[i] === v ? null : v });
  });
  const send = async text => {
    text = text.trim(); if (!text) return;
    const lim = I.L.msgLimit, used = Object.values(I.P.chat?.[I.r] || {}).filter(m => m.from === I.describer).length;
    if (I.isDescriber && lim && used >= lim) return;
    L.draft = ''; ctx.rerender('msg-in');
    await ctx.update({ [`${p}/chat/${I.r}/${ctx.key()}`]: { from: ctx.sid, text: text.slice(0, 140), at: ctx.ts() } });
  };
  const f = $('compose'); if (f) { f.onsubmit = e => { e.preventDefault(); send($('msg-in').value); }; $('msg-in').oninput = () => { L.draft = $('msg-in').value; }; }
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => send(b.dataset.q));
  $('next-round')?.addEventListener('click', async () => {
    if (I.r + 1 >= I.members.length) await ctx.update({ [`${p}/phase`]: 'done' });
    else await ctx.update({ [`${p}/round`]: I.r + 1, [`${p}/phase`]: 'play', [`${p}/roundAt`]: ctx.ts() });
  });
  // בסוף המשחק כל אחד/ת שומר/ת את התוצאה שלו/ה (לרכיב "תקשורת" במדד הצוות)
  if (phase === 'done' && !ctx.d.myResults?.[I.g.id]) {
    const sc = Object.values(I.P.scores || {}); if (sc.length) ctx.update({ [`${ctx.base}/results/${ctx.sid}/${I.g.id}`]: { score: Math.round(sc.reduce((a, x) => a + x, 0) / sc.length), at: ctx.ts() } });
  }
  document.querySelectorAll('[data-help]').forEach(b => b.onclick = () => { L.helped ||= {}; L.helped[b.dataset.help] = !L.helped[b.dataset.help]; ctx.rerender(b.id); });
}
