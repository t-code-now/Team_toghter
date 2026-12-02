// שלב 1: אבחון חוזקות – אתגרים משוחקים, מבחן כוח־על ופרופיל
import { $, esc, icon } from './ui.js';
import { STR, CORE, GIFT, sortedStrengths } from './model.js';
import { backRow, nextStep } from './student.js';

const RESEARCH = { q: 'בלשים! הגינה של השכונה ריקה בבקרים, ומלאה אחר הצהריים. בחר/י עד 3 רמזים שהכי כדאי לבדוק כדי להבין למה.',
  clues: [['מתי נפתחים השערים של הגינה?', 1, 'השלט על השער: פתוח 10:00–20:00. בבוקר הגינה סגורה!'],
    ['כמה עצים יש בגינה?', 0, 'יש 12 עצים. זה לא משתנה בין בוקר לערב, אז זה לא מסביר.'],
    ['איפה הילדים של השכונה בבוקר?', 1, 'רוב הילדים בבית הספר עד 13:30. אין מי שיבוא בבוקר!'],
    ['באיזה צבע הספסלים?', 0, 'הספסלים ירוקים. זה לא קשור לשעה ביום.'],
    ['מה קורה בגינה בשעות הבוקר?', 1, 'בבוקר מנקים את הגינה ומשקים את הדשא, עד 9:30.'],
    ['מתי נבנתה הגינה?', 0, 'לפני 15 שנה. זה לא מסביר למה ריק דווקא בבוקר.']],
  concl: ['כי הגינה ישנה ואף אחד לא אוהב אותה', 'כי בבוקר הגינה סגורה ובניקיון, ורוב הילדים בבית הספר', 'כי הספסלים לא נוחים'], right: 1 };
const WRITING = ['נועה מצאה מפה ישנה בעליית הגג.', 'על המפה היה מסומן איקס ליד העץ הגדול בחצר.', 'היא קראה לאחיה, והם התחילו לחפור.', 'אחרי חצי שעה האת פגעה במשהו קשה.'];
const ORGANIZE = ['לכתוב רשימה של מה צריך לדוכן', 'להביא את החומרים מהרשימה', 'לבנות את הדוכן מהחומרים', 'לסדר את המוצרים על הדוכן', 'לפתוח את הדוכן לקונים'];
const COMMON = ['לשתות', 'עציץ', 'עפרונות', 'כוס', 'טלפון', 'כובע'];
const MCQ = {
  systems: [{ q: 'העירייה סוגרת את הרחוב הראשי לרכבים. מה מהבאים הוא השפעה <b>עקיפה</b>, שלא רואים מיד?', o: ['פחות רכבים ברחוב', 'יותר רעש ברחובות הצדדיים, כי הרכבים עוברים לשם', 'אפשר ללכת באמצע הרחוב'], r: 1 },
            { q: 'בבית הספר הוסיפו עוד הפסקה. מה עלול לקרות בהמשך?', o: ['יום הלימודים יתארך או שיעור יתקצר', 'התלמידים ישמחו', 'שום דבר'], r: 0 }],
  logic: [{ q: '"כל מי שמתאמן מנצח. דני ניצח. לכן דני התאמן." איפה הטעות?', o: ['אין טעות', 'אפשר לנצח גם בלי להתאמן, אז הניצחון לא מוכיח אימון', 'דני לא באמת ניצח'], r: 1 },
          { q: '"בכיתה שלנו 3 תלמידים אוהבים שוקולד, אז רוב הילדים בארץ אוהבים שוקולד." מה הבעיה?', o: ['3 תלמידים זה מעט מדי כדי להסיק על כל הארץ', 'שוקולד לא בריא', 'אין בעיה'], r: 0 }],
  lead: [{ q: 'הצוות תקוע: חצי רוצים סרטון, חצי רוצים מצגת. מה הכי עוזר להתקדם?', o: ['להחליט לבד ולהודיע לכולם', 'לשאול מה כל רעיון נותן, ולחפש פתרון שמחבר את שניהם', 'לדחות לשבוע הבא'], r: 1 },
         { q: 'חבר/ה בצוות שותק/ת כל הפגישה. מה כדאי לעשות?', o: ['להמשיך בלי לשאול', 'לשאול ישירות מה דעתו/ה על רעיון מסוים', 'לבקש מהמורה להתערב'], r: 1 }],
};
const SUPER = {
  research: { q: 'סקר בכיתה מצא ש־80% מהתלמידים מגיעים ברגל. מה <b>הכי</b> חשוב לבדוק לפני שמסיקים על כל העיר?', o: ['כמה תלמידים ענו על הסקר', 'האם הכיתה שלנו גרה קרוב לבית הספר יותר מאחרים', 'איזה צבע הטופס'], r: 1 },
  creative: { q: 'צריך לפרסם יריד בלי כסף ובלי אינטרנט. איזה רעיון הכי מקורי ועדיין עובד?', o: ['לתלות מודעות', 'מסלול גירי צבע על המדרכה מבית הספר עד היריד', 'לספר לחברים'], r: 1 },
  writing: { q: 'איזו כותרת הכי טובה לכתבה על גינה שהתלמידים שיפצו?', o: ['גינה', 'התלמידים שיפצו את הגינה שבשכונה שלנו בשבוע שעבר', 'מהשערים הנעולים לגינה של כולם'], r: 2 },
  organize: { q: 'נשארו 3 ימים, ו־2 משימות תלויות זו בזו. מה עושים קודם?', o: ['את המשימה הקלה', 'את המשימה שהשנייה תלויה בה', 'את שתיהן במקביל'], r: 1 },
  systems: MCQ.systems[0], logic: MCQ.logic[0], lead: MCQ.lead[0],
};
const GAME = { research: ['הבלש', 'למצוא את הרמזים החשובים'], creative: ['כוס נייר', 'כמה שיותר רעיונות בדקה'], writing: ['הסיפור המבולבל', 'לסדר סיפור ולכתוב לו סוף'],
  organize: ['הדוכן ביריד', 'לתכנן מה עושים קודם'], systems: ['מה יקרה אם', 'לראות השפעות שלא רואים מיד'], logic: ['איפה הטעות', 'למצוא את החור בטיעון'], lead: ['הצוות התקוע', 'לעזור לצוות להתקדם'] };
const shuffle = (a, seed) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const orb = (k, extra = '') => `<span class="orb" style="background:${STR[k].color}${extra}" aria-hidden="true">${icon(STR[k].icon)}</span>`;
const keysFor = ctx => ctx.mode === 'gifted' ? [...CORE, ...GIFT] : CORE;
let timer;

export function view(ctx) {
  clearInterval(timer);
  const L = ctx.local, p = ctx.d.profile || {}, scores = p.scores || {}, ks = keysFor(ctx);
  const allDone = ks.every(k => scores[k] != null);
  L.phase ||= (p.sup && allDone) ? 'profile' : 'hub';
  if (L.phase === 'hub') return hub(ctx, ks, scores, allDone, p);
  if (L.phase === 'play') return play(ctx);
  if (L.phase === 'after') return after(ctx, ks, scores);
  return profile(ctx, scores, p);
}

function hub(ctx, ks, scores, allDone, p) {
  const done = ks.filter(k => scores[k] != null).length, top = sortedStrengths(p).find(k => ks.includes(k));
  return backRow('בואו נגלה במה את/ה הכי חזק/ה', 'שלב 1 · גילוי חוזקות') + `
  <section class="card"><ul style="list-style:none;padding:0;margin:0;display:grid;gap:6px">
    <li style="display:flex;gap:8px">${icon('check')}<span><b>זה לא מבחן.</b> אין ציון ואין "נכשלת". בסוף מקבלים פרופיל.</span></li>
    <li style="display:flex;gap:8px">${icon('check')}<span>${ks.length} אתגרים קצרים, כ־2 דקות כל אחד, בכל סדר. אפשר לעצור ולחזור.</span></li>
    <li style="display:flex;gap:8px">${icon('lock')}<span>רק את/ה והמורה רואים את הפרופיל.</span></li></ul>
    <div style="display:flex;align-items:center;gap:12px;margin-top:12px"><span class="muted" style="font-size:14px">${done} מתוך ${ks.length}</span>
      <span class="bar" style="flex:1;height:10px" role="progressbar" aria-label="התקדמות" aria-valuemin="0" aria-valuemax="${ks.length}" aria-valuenow="${done}"><i style="width:${100 * done / ks.length}%"></i></span></div></section>
  <div class="hub">${ks.map(k => { const d = scores[k] != null;
    return `<button type="button" class="tile" data-play="${k}" id="tile-${k}" ${d ? 'disabled' : ''}>${orb(k)}<b>${GAME[k][0]}</b><span>${STR[k].name} · ${GAME[k][1]}</span>${d ? '<span class="done-pill">בוצע</span>' : ''}</button>`; }).join('')}
    ${allDone ? `<button type="button" class="tile" data-play="super" id="tile-super" style="grid-column:1/-1;background:linear-gradient(135deg,#FFFBEB,#FEF3C7)" ${p.sup ? 'disabled' : ''}>
      <span class="orb" style="background:var(--yellow)" aria-hidden="true">${icon('star')}</span><b>מבחן כוח־על: ${STR[top].name}</b>
      <span>${p.sup ? 'בוצע' : 'יצאת הכי חזק/ה ב' + STR[top].name + '. רוצה אתגר קשה יותר?'}</span></button>` : ''}</div>
  ${allDone ? `<div style="display:flex;justify-content:center"><button class="btn ${p.sup ? '' : 'alt'}" type="button" id="to-prof">לראות את הפרופיל שלי</button></div>` : ''}`;
}

function play(ctx) {
  const L = ctx.local, k = L.cur, c = L.c;
  const isSup = k === 'super', s = isSup ? STR[L.top] : STR[k];
  let body = '', ready = false;
  if (k === 'research') {
    body = `<p class="task-q">${RESEARCH.q}</p><div class="opts">${RESEARCH.clues.map(([t, , f], i) => `<button type="button" class="opt" aria-pressed="${c.picks.includes(i)}" data-clue="${i}" id="clue-${i}">
      <span class="box">${c.picks.includes(i) ? icon('check') : ''}</span><span>${t}${c.checked && c.picks.includes(i) ? `<span class="fact">${icon('search', 14)} ${f}</span>` : ''}</span></button>`).join('')}</div>
      <p class="muted" style="margin:8px 0">${c.picks.length} מתוך 3 רמזים</p>
      ${c.checked ? `<p class="task-q" style="margin-top:14px">לפי מה שגילית: למה הגינה ריקה בבקרים?</p><div class="opts" role="radiogroup" aria-label="מסקנה">${RESEARCH.concl.map((t, i) => `<button type="button" class="opt" role="radio" aria-checked="${c.concl === i}" data-concl="${i}" id="concl-${i}">${t}</button>`).join('')}</div>`
        : `<button class="btn alt" type="button" id="check" ${c.picks.length ? '' : 'disabled'}>לבדוק את הרמזים</button>`}`;
    ready = c.concl != null;
  } else if (k === 'creative') {
    body = `<p class="task-q">מה עוד אפשר לעשות עם כוס נייר? כמה שיותר רעיונות, גם משוגעים.</p>
      <form class="compose" id="idea-f"><label class="sr-only" for="idea">רעיון</label><input class="field" id="idea" maxlength="40" placeholder="רעיון ואז Enter" autocomplete="off" ${c.left <= 0 ? 'disabled' : ''}>
      <button class="btn" type="submit" ${c.left <= 0 ? 'disabled' : ''}>להוסיף</button></form>
      <ul class="ideas-l" aria-live="polite">${c.ideas.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="muted" style="margin-top:8px">${c.ideas.length} רעיונות${c.left <= 0 ? ' · נגמר הזמן!' : ''}</p>`;
    ready = c.ideas.length > 0;
  } else if (k === 'writing' || k === 'organize') {
    body = `<p class="task-q">${k === 'writing' ? 'המשפטים של הסיפור התבלבלו. סדר/י אותם כך שהסיפור יהיה הגיוני, ואז כתוב/כתבי לו סוף.' : 'הצוות שלכם מקים דוכן ביריד. סדר/י את המשימות לפי הסדר שבו צריך לעשות אותן.'}</p>
      <p class="muted" style="font-size:14px;margin:-6px 0 10px">החץ ${icon('up', 14)} מקדים משימה, והחץ ${icon('down', 14)} מאחר אותה.</p>
      <ol class="order">${c.order.map((t, i) => `<li><span class="num">${i + 1}</span><span class="txt">${t}</span><span class="mv">
        <button type="button" data-up="${i}" id="up-${i}" ${i === 0 ? 'disabled' : ''} aria-label="להזיז למעלה: ${t}">${icon('up', 18)}</button>
        <button type="button" data-down="${i}" id="down-${i}" ${i === c.order.length - 1 ? 'disabled' : ''} aria-label="להזיז למטה: ${t}">${icon('down', 18)}</button></span></li>`).join('')}</ol>
      ${k === 'writing' ? `<label class="lbl" for="ending" style="margin-top:14px">משפט אחד שיסיים את הסיפור</label><input class="field" id="ending" maxlength="120" value="${esc(c.ending || '')}" placeholder="מה הם מצאו?">` : ''}`;
    ready = k === 'organize' || (c.ending || '').trim().split(/\s+/).filter(Boolean).length >= 3;
  } else {
    const qs = isSup ? [SUPER[L.top]] : MCQ[k];
    body = qs.map((q, qi) => `<p class="task-q" ${qi ? 'style="margin-top:18px"' : ''}>${q.q}</p><div class="opts" role="radiogroup" aria-label="שאלה ${qi + 1}">${q.o.map((t, i) =>
      `<button type="button" class="opt" role="radio" aria-checked="${c.ans[qi] === i}" data-q="${qi}" data-a="${i}" id="q${qi}-${i}">${t}</button>`).join('')}</div>`).join('');
    ready = Object.keys(c.ans).length === qs.length;
  }
  const enjoy = isSup ? '' : `<div style="margin-top:18px;border-top:1px solid var(--line);padding-top:14px"><p class="lbl" id="enj-l">כמה נהנית מהאתגר הזה?</p>
    <div class="seg3" role="radiogroup" aria-labelledby="enj-l">${['פחות', 'בסדר', 'מאוד'].map((t, i) => `<button type="button" role="radio" aria-checked="${L.enjoy === i}" data-enj="${i}" id="enj-${i}">${t}</button>`).join('')}</div></div>`;
  // מה חסר כדי לסיים – כתוב במפורש ליד הכפתור
  const need = [];
  if (!ready) need.push({ research: c.checked ? 'לבחור מסקנה' : 'לבחור רמזים וללחוץ "לבדוק את הרמזים"', creative: 'להוסיף לפחות רעיון אחד',
    writing: 'לכתוב סוף לסיפור (לפחות 3 מילים)', organize: '' }[k] || 'לענות על כל השאלות');
  if (!isSup && L.enjoy == null) need.push('לבחור כמה נהנית');
  return `<section class="card" aria-labelledby="page-h">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">${isSup ? `<span class="orb" style="background:var(--yellow)" aria-hidden="true">${icon('star')}</span>` : orb(k)}
      <div><div class="kicker">${isSup ? 'מבחן כוח־על · ' + s.name : s.name}</div><h1 class="stage-h" style="font-size:24px" id="page-h" tabindex="-1">${isSup ? 'אתגר קשה יותר' : GAME[k][0]}</h1></div>
      ${k === 'creative' ? `<span class="timer" style="margin-inline-start:auto" role="timer" id="timer">${Math.floor(Math.max(0, c.left) / 60)}:${String(Math.max(0, c.left) % 60).padStart(2, '0')}</span>` : ''}</div>
    ${body}${enjoy}
    <div style="display:flex;justify-content:space-between;gap:12px;margin-top:18px;flex-wrap:wrap"><button class="btn-ghost" type="button" id="d-back">חזרה לאתגרים</button>
      <span style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">${need.filter(Boolean).length ? `<span class="muted" id="need" style="font-size:14px">כדי לסיים: ${need.filter(Boolean).join(' ו')}</span>` : ''}
      <button class="btn" type="button" id="finish" ${ready && (isSup || L.enjoy != null) ? '' : 'disabled'}>סיימתי</button></span></div></section>`;
}

function after(ctx, ks, scores) {
  const L = ctx.local, k = L.cur, left = ks.filter(x => scores[x] == null).length;
  if (k === 'super') {
    const sup = ctx.d.profile?.sup, ok = sup && sup !== 'none';
    return `<section class="card" style="text-align:center;display:grid;gap:12px;justify-items:center"><span class="orb" style="background:var(--yellow);width:72px;height:72px;border-radius:22px">${icon('star', 34)}</span>
      <h1 class="stage-h" id="page-h" tabindex="-1">${ok ? `יש לך כוח־על: ${STR[sup].name}!` : `${STR[L.top].name} היא החוזקה המובילה שלך`}</h1>
      <p class="muted">${ok ? 'עברת את האתגר הקשה. בצוות, זה המקום שבו את/ה יכול/ה ללמד אחרים.' : 'האתגר הקשה עוד לא הצליח, וזה בסדר. ננסה שוב אחרי הפרויקט הבא.'}</p>
      <button class="btn" type="button" id="to-prof">לראות את הפרופיל שלי</button></section>` + nextStep(ctx, 'diagnosis');
  }
  const msgs = { research: 'בדקת לפני שהחלטת. ככה חוקרים.', creative: `${L.c.ideas.length} רעיונות בדקה אחת!`, writing: 'סידרת סיפור ונתת לו סוף משלך.', organize: 'תכננת את הסדר לפני שמתחילים.',
    systems: 'חשבת גם על מה שקורה אחר כך.', logic: 'חיפשת את החור בטיעון.', lead: 'חשבת איך לקדם את כל הצוות.' };
  return `<section class="card" style="text-align:center;display:grid;gap:12px;justify-items:center">${orb(k, ';width:72px;height:72px;border-radius:22px')}
    <h1 class="stage-h" id="page-h" tabindex="-1">${msgs[k]}</h1><p class="muted">${left ? `נשארו עוד ${left} אתגרים.` : 'סיימת את כל האתגרים! עכשיו אפשר לנסות את מבחן כוח־העל.'}</p>
    <button class="btn" type="button" id="to-hub">${left ? 'לאתגר הבא' : 'למבחן כוח־על'} ${icon('next')}</button></section>`;
}

function profile(ctx, scores, p) {
  const ks = sortedStrengths(p).filter(k => scores[k] != null), top = ks[0], grow = ks.slice(-2).reverse(), sup = p.sup && p.sup !== 'none' ? p.sup : null;
  return backRow(`הפרופיל של ${esc(ctx.me?.name || '')}`, 'שלב 1 · גילוי חוזקות') + `
  <p class="muted" style="display:flex;gap:6px;align-items:center">${icon('lock', 16)}רק את/ה והמורה רואים את הפרופיל. הוא מתעדכן לאורך השנה.</p>
  ${sup ? `<div class="superpower">${orb(sup)}<div><div class="kicker" style="color:var(--yellow-ink)">כוח־על</div><b style="font-family:var(--head);font-size:22px">${STR[sup].name}</b>
    <div>${STR[sup].team}. זה המקום שבו את/ה יכול/ה ללמד אחרים בצוות.</div></div></div>` : ''}
  ${p.xp && Object.keys(p.xp).length ? `<section class="card"><h2>${icon('star')}הניסיון שלך בתפקידים</h2><div class="covers" style="justify-content:flex-start">${Object.entries(p.xp).sort((a, b) => b[1] - a[1]).map(([k, n]) =>
    `<span class="str-chip" style="background:${STR[k].soft};color:${STR[k].ink}"><span class="d" style="background:${STR[k].color}">${icon(STR[k].icon)}</span>${STR[k].role}: ${n === 1 ? 'פרויקט אחד' : n + ' פרויקטים'}</span>`).join('')}</div>
    <p class="muted" style="font-size:14px;margin-top:8px">הפרופיל מתעדכן אחרי כל פרויקט, לפי התפקידים שעשית.</p></section>` : ''}
  <section class="card"><h2>החוזקות שלך</h2><ul class="sbars">${ks.map(k => `<li>${orb(k)}<b>${STR[k].name}</b>
    <span class="bar" role="img" aria-label="${STR[k].name}: ${scores[k]} מתוך 100"><i style="width:${scores[k]}%;background:${STR[k].color}"></i></span></li>`).join('')}</ul></section>
  <div class="grid2">
    <section class="card"><h2>איך זה עוזר לצוות</h2><p>${STR[top].team}.</p>
      <p class="muted" style="margin-top:8px">תפקיד שיכול להתאים לך: <b style="color:var(--fg)">${STR[top].role}</b>. המורה מחליט/ה על התפקידים יחד עם הצוות.</p></section>
    <section class="card"><h2>אזורי צמיחה</h2>${grow.map(k => `<div style="display:flex;gap:10px;background:#F8FAFC;border-radius:14px;padding:10px 12px;margin-bottom:8px">${icon('sprout')}
      <span><b>${STR[k].name}</b><br><span class="muted" style="font-size:14px">לא חולשה. מקום שבו שותף/ה עם חוזקה אחרת יכול/ה לעזור לך לגדול.</span></span></div>`).join('')}</section></div>
  ${nextStep(ctx, 'diagnosis')}`;
}

export function wire(ctx) {
  const L = ctx.local, c = L.c, ks = keysFor(ctx), base = `${ctx.base}/profiles/${ctx.sid}`;
  const re = id => ctx.rerender(id);
  document.querySelectorAll('[data-play]').forEach(b => b.onclick = () => {
    const k = b.dataset.play;
    Object.assign(L, { phase: 'play', cur: k, enjoy: null, top: sortedStrengths(ctx.d.profile).find(x => ks.includes(x)),
      c: { picks: [], concl: null, ideas: [], ans: {}, left: 60, order: k === 'writing' ? shuffle(WRITING, 5) : k === 'organize' ? shuffle(ORGANIZE, 11) : null } });
    ctx.first = true; re();
  });
  $('to-prof')?.addEventListener('click', () => { L.phase = 'profile'; ctx.first = true; re(); });
  $('to-hub')?.addEventListener('click', () => { L.phase = 'hub'; ctx.first = true; re(); });
  $('d-back')?.addEventListener('click', () => { clearInterval(timer); L.phase = 'hub'; ctx.first = true; re(); });
  if (L.phase !== 'play') return;
  document.querySelectorAll('[data-enj]').forEach(b => b.onclick = () => { L.enjoy = +b.dataset.enj; re('enj-' + L.enjoy); });
  document.querySelectorAll('[data-clue]').forEach(b => b.onclick = () => {
    if (c.checked) return; const i = +b.dataset.clue;
    if (c.picks.includes(i)) c.picks = c.picks.filter(x => x !== i); else if (c.picks.length < 3) c.picks.push(i); else ctx.toast('אפשר לבחור עד 3 רמזים');
    re('clue-' + i);
  });
  $('check')?.addEventListener('click', () => { c.checked = true; re('concl-0'); });
  document.querySelectorAll('[data-concl]').forEach(b => b.onclick = () => { c.concl = +b.dataset.concl; re('concl-' + c.concl); });
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { c.ans[b.dataset.q] = +b.dataset.a; re(b.id); });
  const mv = (i, d) => { const o = c.order; [o[i], o[i + d]] = [o[i + d], o[i]]; re((d < 0 ? (i + d === 0 ? 'down-' : 'up-') : (i + d === o.length - 1 ? 'up-' : 'down-')) + (i + d)); };
  document.querySelectorAll('[data-up]').forEach(b => b.onclick = () => mv(+b.dataset.up, -1));
  document.querySelectorAll('[data-down]').forEach(b => b.onclick = () => mv(+b.dataset.down, 1));
  const end = $('ending'); if (end) end.oninput = () => { const was = c.ending?.trim().split(/\s+/).filter(Boolean).length >= 3; c.ending = end.value;
    const ok = c.ending.trim().split(/\s+/).filter(Boolean).length >= 3; if (ok !== was) re('ending'); };
  const f = $('idea-f');
  if (f) {
    f.onsubmit = e => { e.preventDefault(); const v = $('idea').value.trim(); if (!v || c.left <= 0) return; c.ideas.push(v); re('idea'); };
    clearInterval(timer);
    if (c.left > 0) timer = setInterval(() => {
      c.left--; const t = $('timer'); if (t) t.textContent = `0:${String(Math.max(0, c.left)).padStart(2, '0')}`;
      if (c.left <= 0) { clearInterval(timer); re(); }
    }, 1000);
  }
  $('finish').onclick = async () => {
    clearInterval(timer);
    const k = L.cur; let s = 0;
    if (k === 'research') { const good = c.picks.filter(i => RESEARCH.clues[i][1]).length; s = good * 20 - (c.picks.length - good) * 5 + (c.concl === RESEARCH.right ? 40 : 10); }
    else if (k === 'creative') { const orig = c.ideas.filter(t => !COMMON.some(w => t.includes(w))).length; s = Math.min(100, c.ideas.length * 12 + orig * 6); }
    else if (k === 'writing' || k === 'organize') { const right = k === 'writing' ? WRITING : ORGANIZE, pos = c.order.filter((t, i) => t === right[i]).length;
      s = Math.round(100 * pos / right.length * (k === 'writing' ? 0.7 : 1)) + (k === 'writing' && c.ending ? 30 : 0); }
    else { const qs = k === 'super' ? [SUPER[L.top]] : MCQ[k]; s = Math.round(100 * qs.filter((q, i) => c.ans[i] === q.r).length / qs.length); }
    s = Math.max(5, Math.min(100, s));
    const upd = {};
    if (k === 'super') upd[`${base}/sup`] = s >= 100 ? L.top : 'none';
    else upd[`${base}/scores/${k}`] = Math.min(100, Math.round(s * 0.85 + [0, 8, 15][L.enjoy])); // גם הנאה היא סימן לחוזקה
    upd[`${base}/at`] = ctx.ts();
    try { await ctx.update(upd); L.phase = 'after'; ctx.first = true; re(); }
    catch (e) { console.error(e); ctx.toast('לא הצלחנו לשמור. כדאי לנסות שוב.'); }
  };
}
