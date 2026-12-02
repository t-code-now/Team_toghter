// שלבים 5–6: חיזוקים ושיקוף, ורפלקציה ובחירת אתגר
import { $, esc, avatar, icon, timeAgo } from './ui.js';
import { STR, CORE, membersOf, badgesFor, collaborationEdges, sortedStrengths, weekAgo } from './model.js';
import { backRow, nextStep } from './student.js';

const name = (ctx, id) => id === ctx.sid ? 'את/ה' : esc(ctx.d.students?.[id]?.name || '');
const ring = (v, size = '') => `<div class="ring ${size}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--line)" stroke-width="3.5"/>
  <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--primary)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${v / 100 * 97.4} 97.4"/></svg>
  <div class="num"><b>${v}</b><small>מתוך 100</small></div></div>`;
const BADGE_IC = { bridge: 'users', fb: 'chat', thanks: 'heart', listen: 'bulb' };

// ---------------- שלב 5: מה עשינו ביחד ----------------
export const reflectView = {
  view(ctx) {
    if (!ctx.group) return backRow('מה עשינו ביחד', 'שלב 5') + '<p class="empty">כשיהיה לך צוות, כאן יופיע מה עשיתם ביחד.</p>';
    const { d, sid, group, team } = ctx, ids = membersOf(group), tasks = Object.values(d.tasks || {});
    const done = tasks.filter(t => t.col === 'done'), fbs = done.filter(t => t.fb);
    const decs = Object.values(d.decisions || {}).filter(x => x.chosen);
    const wall = ids.flatMap(id => Object.values(ctx.mateInbox[id] || {})).filter(x => ids.includes(x.from)).sort((a, b) => (b.at || 0) - (a.at || 0));
    const combos = [
      ...decs.slice(0, 2).map(x => `<span class="chip">${Object.keys(x.ideas || {}).length} רעיונות</span><span aria-hidden="true">←</span><b>"${esc(x.ideas?.[x.chosen] || '')}": ${esc(x.q)}</b>`),
      ...fbs.filter(t => t.owner !== t.fb.from).slice(0, 2).map(t => `<span class="chip">${icon('board', 14)} העבודה של ${name(ctx, t.owner)}</span><span aria-hidden="true">+</span><span class="chip">${icon('chat', 14)} המשוב של ${name(ctx, t.fb.from)}</span><span aria-hidden="true">=</span><b>${esc(t.t)}</b>`),
    ];
    const myDone = done.filter(t => t.owner === sid), myFb = done.filter(t => t.fb?.from === sid).length, myGame = Object.values(d.myResults || {}).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
    const W = collaborationEdges({ groups: d.groups, game: d.game });
    const chatQ = Object.values(d.play?.chat || {}).flatMap(r => Object.values(r || {})).filter(m => m.from === sid && /\?$/.test(m.text || '')).length;
    const badges = badgesFor(sid, { group, tasks: d.tasks || {}, outbox: d.outbox || {}, W, chatQuestions: chatQ });
    return backRow('מה עשינו ביחד', `שלב 5 · צוות ${group.name}`) + `<div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))">
    <div style="display:grid;gap:16px">
      <section class="card" style="background:linear-gradient(135deg,#EFF6FF,#fff 60%)"><h2 style="font-family:var(--head);font-size:22px;font-weight:600">מה עשינו ביחד, שלא היינו עושים לבד</h2>
        ${combos.length ? `<div style="display:grid;gap:8px">${combos.map(c => `<div class="combo">${c}</div>`).join('')}</div>` : '<p class="empty">כשתקבלו החלטות ותיתנו משוב זה לזה, זה יופיע כאן.</p>'}
        <div class="facts3" style="margin-top:12px"><div><b>${done.length}</b><span>משימות הושלמו</span></div><div><b>${fbs.length}</b><span>משובים הדדיים</span></div><div><b>${wall.filter(x => x.at > weekAgo()).length}</b><span>תודות בצוות השבוע</span></div></div></section>
      <section class="card"><h2>מה את/ה תרמת <span class="side">${icon('lock', 14)} רק את/ה רואה</span></h2><ul style="list-style:none;padding:0;margin:0;display:grid;gap:8px">
        <li style="display:flex;gap:8px">${icon('board')}<span>${myDone.length ? `השלמת ${myDone.length} משימות, למשל "${esc(myDone[0].t)}".` : 'עוד לא השלמת משימה. אפשר לקחת אחת מהלוח.'}</span></li>
        <li style="display:flex;gap:8px">${icon('chat')}<span>${myFb ? `נתת ${myFb} משובים לחברי הצוות.` : 'עוד לא נתת משוב. כשחבר/ה מבקש/ת משוב בלוח, זה הזמן.'}</span></li>
        ${myGame ? `<li style="display:flex;gap:8px">${icon('eyeoff')}<span>במשחק החימום הגעת ל־${myGame.score}% דיוק בתקשורת.</span></li>` : ''}</ul></section>
      ${d.note ? `<section class="card" style="background:var(--yellow-soft)"><h2 style="color:var(--yellow-ink)">${icon('pen')}הערה מהמורה</h2><p style="font-size:17px;line-height:1.6">${esc(d.note)}</p></section>` : ''}
      <section class="card"><h2>התגים שלך <span class="side">רק על שיתוף פעולה</span></h2><div class="badges">${badges.map(b => { const got = b.have >= b.need;
        return `<div class="badge ${got ? '' : 'locked'}"><span class="medal" style="background:${b.color}" aria-hidden="true">${icon(BADGE_IC[b.id])}</span><b>${b.name}</b><span>${b.desc}</span>
        ${got ? '<span style="color:var(--ok);font-weight:700">יש!</span>' : `<span class="bar" style="width:80%"><i style="width:${100 * b.have / b.need}%"></i></span><span>${b.have} מתוך ${b.need}</span>`}</div>`; }).join('')}</div></section>
    </div>
    <div style="display:grid;gap:16px">
      <section class="card"><h2>מדד הצוות</h2>${team?.parts.length ? `<div style="display:flex;gap:16px;align-items:center">${ring(team.score)}<div><span class="chip" style="background:var(--primary-soft);color:var(--primary-press)">${team.level}</span>
        <p class="muted" style="font-size:14px;margin-top:6px">ממוצע של מה שכבר נמדד</p></div></div>
        <ul class="parts">${team.parts.map(([k, v]) => `<li><span>${k}</span><span class="bar"><i style="width:${v}%"></i></span><b>${v}</b></li>`).join('')}</ul>` : '<p class="empty">המדד יופיע אחרי שתשחקו, תחליטו ותיתנו משוב יחד.</p>'}</section>
      <section class="card"><h2>${icon('heart')}קיר ההוקרה של הצוות</h2>
        ${wall.length ? `<ul class="thanks">${wall.slice(0, 8).map(x => `<li>${avatar(x.from, d.students?.[x.from]?.name)}<div class="bubble ${x.to === sid ? 'sent' : ''}"><div class="hd">${name(ctx, x.from)} ל${x.to === sid ? 'ך' : name(ctx, x.to)}<span class="tag">${esc(x.tag)}</span><span style="font-weight:400;opacity:.8">${timeAgo(x.at)}</span></div>${x.text ? esc(x.text) : ''}</div></li>`).join('')}</ul>`
          : '<p class="empty">עוד אין תודות בצוות. אפשר להתחיל!</p>'}
        <button class="btn" type="button" data-go="thanks" style="margin-top:10px;width:100%">${icon('heart')}לתת תודה</button></section>
    </div></div>${nextStep(ctx, 'reflect')}`;
  },
  wire() {},
};

// ---------------- שלב 6: רפלקציה ואתגר ----------------
export const challengeView = {
  view(ctx) {
    const L = ctx.local, ch = ctx.d.challenge;
    if (ch && !L.redo) { const k = STR[ch.role];
      return backRow('האתגר הבא שלי', 'שלב 6') + `<section class="card" style="text-align:center;display:grid;gap:12px;justify-items:center">
      <span class="orb" style="background:var(--ok);width:72px;height:72px;border-radius:50%">${icon('check', 34)}</span><h2 class="stage-h">המעגל נסגר!</h2>
      <div class="superpower" style="width:100%;max-width:560px;text-align:right">${k ? `<span class="orb" style="background:${k.color}">${icon(k.icon)}</span>` : ''}
        <div><div class="kicker" style="color:var(--yellow-ink)">${ch.kind === 'continue' ? 'ממשיך/ה עם החוזקה שלי' : 'מאתגר/ת את עצמי בחוזקה אחרת'}</div>
        <b style="font-family:var(--head);font-size:20px">${k ? `בפרויקט הבא: ${k.role} · ${k.name}` : esc(ch.title)}</b>${ch.partner ? '<div style="font-size:14px">וגם: לעבוד עם מישהו שעוד לא עבדתי איתו</div>' : ''}</div></div>
      <p class="muted">הבחירה נשמרת. כשהמורה יפתח/תפתח את הפרויקט הבא, התפקידים בצוות ייקבעו לפיה.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="btn alt" type="button" id="redo">לשנות את הבחירה</button></div></section>` + nextStep(ctx, 'challenge'); }
    L.step ||= 1; L.a ||= {};
    const steps = `<ol style="list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:13px;text-align:center">${['שאלון', 'המראה שלך', 'החוזקה בפרויקט הבא'].map((t, i) =>
      `<li style="color:${i + 1 === L.step ? 'var(--fg);font-weight:700' : 'var(--muted)'}"><span style="display:block;height:6px;border-radius:3px;margin-bottom:6px;background:${i + 1 < L.step ? 'var(--primary-soft)' : i + 1 === L.step ? 'var(--primary)' : 'var(--line)'}"></span>${t}</li>`).join('')}</ol>`;
    return backRow('האתגר הבא שלי', 'שלב 6 · רפלקציה') + steps + `<section class="card">${L.step === 1 ? step1(ctx) : L.step === 2 ? step2(ctx) : step3(ctx)}</section>`;
  },
  wire(ctx) {
    const L = ctx.local, a = L.a || {};
    $('redo')?.addEventListener('click', () => { L.redo = true; L.step = 1; ctx.first = true; ctx.rerender(); });
    document.querySelectorAll('[data-scale]').forEach(b => b.onclick = () => { a.scale = +b.dataset.scale; ctx.rerender(b.id); });
    document.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { a[b.dataset.pick] = b.dataset.v; ctx.rerender(b.id); });
    document.querySelectorAll('[data-hard]').forEach(b => b.onclick = () => { a.hard ||= []; const h = b.dataset.hard; a.hard = a.hard.includes(h) ? a.hard.filter(x => x !== h) : [...a.hard, h]; ctx.rerender(b.id); });
    ['contrib', 'synergy'].forEach(k => { const el = $('a-' + k); if (el) el.oninput = () => { a[k] = el.value; }; });
    document.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { L.step = +b.dataset.step; ctx.first = true; ctx.rerender(); });
    document.querySelectorAll('[data-path]').forEach(b => b.onclick = () => { L.path = b.dataset.path; if (L.path === 'stay') L.str = null; ctx.rerender(b.id); });
    document.querySelectorAll('[data-str]').forEach(b => b.onclick = () => { L.str = b.dataset.str; ctx.rerender(b.id); });
    $('partner')?.addEventListener('change', e => { L.partner = e.target.checked; });
    $('pick-chal')?.addEventListener('click', async () => {
      const cur = currentStrength(ctx), k = L.path === 'stay' ? cur : L.str, base = ctx.base;
      if (!k) return;
      const title = L.path === 'stay' ? `להמשיך בתפקיד ה${STR[k].role} (${STR[k].name})` : `לאתגר את עצמי: ${STR[k].role} (${STR[k].name})`;
      try {
        await ctx.update({ [`${base}/reflection/${ctx.sid}`]: { ...a, mode: ctx.mode, at: ctx.ts() },
          [`${base}/challenge/${ctx.sid}`]: { kind: L.path === 'stay' ? 'continue' : 'role', role: k, from: cur, title, partner: !!L.partner, at: ctx.ts() } });
        L.redo = false; ctx.first = true; ctx.rerender();
      } catch (e) { console.error(e); ctx.toast('לא הצלחנו לשמור. כדאי לנסות שוב.'); }
    });
  },
};
function step1(ctx) {
  const a = ctx.local.a, gifted = ctx.mode === 'gifted';
  const pick = (key, opts, label) => `<fieldset style="border:0;padding:0;margin:0 0 18px"><legend class="lbl" id="l-${key}">${label}</legend><div class="tags" role="radiogroup" aria-labelledby="l-${key}">${opts.map((o, i) =>
    `<button type="button" role="radio" aria-checked="${a[key] === o}" data-pick="${key}" data-v="${o}" id="p-${key}-${i}">${o}</button>`).join('')}</div></fieldset>`;
  const ready = a.scale && (gifted ? a.flex : a.goals);
  return `<h2 class="stage-h" style="font-size:24px;margin-bottom:4px">איך היה הפרויקט?</h2><p class="muted" style="margin-bottom:16px">שאלות קצרות. אין תשובות נכונות, רק המורה רואה אותן.</p>
    <fieldset style="border:0;padding:0;margin:0 0 18px"><legend class="lbl" id="l-scale">כמה הצוות עזר לך להגיע למשהו שלא היית מגיע/ה אליו לבד?</legend>
      <div class="scale5" role="radiogroup" aria-labelledby="l-scale">${['בכלל לא', 'קצת', 'בינוני', 'הרבה', 'מאוד'].map((t, i) => `<button type="button" role="radio" aria-checked="${a.scale === i + 1}" data-scale="${i + 1}" id="sc-${i}"><b>${i + 1}</b><span>${t}</span></button>`).join('')}</div></fieldset>
    <div style="margin-bottom:18px"><label class="lbl" for="a-contrib">משהו שחבר/ה בצוות תרם/ה, ולא היית חושב/ת עליו לבד</label>
      <textarea class="field" id="a-contrib" rows="2" maxlength="200">${esc(a.contrib || '')}</textarea></div>
    ${gifted ? pick('flex', ['כן, לגמרי', 'קצת', 'לא, נשארתי עם הרעיון שלי'], 'גמישות מחשבתית: שינית דעה בעקבות מישהו בצוות?') +
      `<div style="margin-bottom:18px"><label class="lbl" for="a-synergy">סינרגיה: איזה רעיון נולד רק מהחיבור בין שני רעיונות שונים?</label><textarea class="field" id="a-synergy" rows="2" maxlength="200">${esc(a.synergy || '')}</textarea></div>`
      : pick('goals', ['כן', 'חלקית', 'לא'], 'עמדנו ביעדים של הפרויקט?')}
    <fieldset style="border:0;padding:0;margin:0 0 18px"><legend class="lbl">מה היה הכי קשה בעבודה ביחד?</legend><div class="tags">${['לחלק את העבודה', 'להסכים על החלטה', 'לחכות לאחרים', 'לתת למישהו אחר להוביל', 'לבקש עזרה', 'לא היה קשה'].map((h, i) =>
      `<button type="button" aria-pressed="${(a.hard || []).includes(h)}" data-hard="${h}" id="h-${i}" style="${(a.hard || []).includes(h) ? 'background:var(--primary);color:#fff;font-weight:700' : ''}">${h}</button>`).join('')}</div></fieldset>
    <div style="display:flex;justify-content:flex-end"><button class="btn" type="button" data-step="2" ${ready ? '' : 'disabled'}>הבא ${icon('next')}</button></div>`;
}
function step2(ctx) {
  const p = ctx.d.profile?.scores || {}, core = CORE.filter(k => p[k] != null), alone = core.length ? Math.round(core.reduce((s, k) => s + p[k], 0) / core.length) : null;
  const together = ctx.team?.parts.length ? ctx.team.score : null, ks = sortedStrengths(ctx.d.profile).filter(k => CORE.includes(k)), grow = ks.slice(-2).reverse();
  const W = collaborationEdges({ groups: ctx.d.groups, game: ctx.d.game }), partners = new Set(Object.keys(W).filter(k => k.includes(ctx.sid)).flatMap(k => k.split('|')).filter(x => x !== ctx.sid)).size;
  const total = Object.keys(ctx.d.students || {}).length - 1;
  return `<h2 class="stage-h" style="font-size:24px;margin-bottom:4px">המראה שלך</h2><p class="muted" style="margin-bottom:16px">מה הנתונים מראים על הפרויקט הזה. רק את/ה והמורה רואים את זה.</p>
    ${alone != null && together != null ? `<div class="facts3" style="grid-template-columns:1fr 1fr"><div><span>לבד (אתגרי החוזקות)</span><b style="color:#64748B">${alone}</b></div><div><span>ביחד (מדד הצוות)</span><b style="color:var(--ok)">${together}</b></div></div>
      <p style="margin:10px 0 16px">${together >= alone ? `ביחד הגעתם ל־<b>${together - alone} נקודות יותר</b> ממה שהגעת לבד.` : 'הצוות עוד בונה את החיבור. בפרויקט הבא יש הזדמנות לסגור את הפער.'}</p>` : ''}
    <h3 style="font-size:17px;margin-bottom:8px">אזורי הצמיחה שלך</h3><ul style="list-style:none;padding:0;margin:0;display:grid;gap:8px">
      ${grow.map(k => `<li style="display:flex;gap:10px;background:var(--yellow-soft);border-radius:14px;padding:10px 12px">${icon('sprout')}<span><b>${STR[k].name}</b><br><small style="color:var(--yellow-ink)">מהאבחון: חוזקה שאפשר לחזק</small></span></li>`).join('')}
      <li style="display:flex;gap:10px;background:var(--yellow-soft);border-radius:14px;padding:10px 12px">${icon('sprout')}<span><b>שותפים חדשים</b><br><small style="color:var(--yellow-ink)">עבדת עם ${partners} מתוך ${total} בני הכיתה</small></span></li></ul>
    <div style="display:flex;justify-content:space-between;margin-top:16px"><button class="btn-ghost" type="button" data-step="1">${icon('back', 18)}חזרה</button><button class="btn" type="button" data-step="3">לבחור אתגר ${icon('next')}</button></div>`;
}
// החוזקה של התלמיד/ה בפרויקט הזה: התפקיד בצוות, ואם אין – החוזקה המובילה מהאבחון
function currentStrength(ctx) { return ctx.group?.members?.[ctx.sid] || sortedStrengths(ctx.d.profile).find(k => CORE.includes(k)) || 'research'; }
function step3(ctx) {
  const L = ctx.local, cur = currentStrength(ctx), S = STR[cur];
  const others = CORE.filter(k => k !== cur), scores = ctx.d.profile?.scores || {};
  const grow = others.slice().sort((x, y) => (scores[x] ?? 50) - (scores[y] ?? 50))[0];
  const ready = L.path === 'stay' || (L.path === 'grow' && L.str);
  const big = (id, path, color, ic, title, sub) => `<button type="button" class="chal" role="radio" aria-checked="${L.path === path}" data-path="${path}" id="${id}" style="padding:18px">
    <span class="orb" style="background:${color};width:56px;height:56px;border-radius:18px">${icon(ic, 28)}</span><b style="font-size:20px">${title}</b><span class="how">${sub}</span></button>`;
  return `<h2 class="stage-h" style="font-size:24px;margin-bottom:4px">איך ממשיכים בפרויקט הבא?</h2>
    <p class="muted" style="margin-bottom:16px">בפרויקט הזה התפקיד שלך היה <b style="color:var(--fg)">${S.role}</b>, בזכות החוזקה ב${S.name}.</p>
    <div role="radiogroup" aria-label="הבחירה לפרויקט הבא" style="display:grid;gap:10px">
      ${big('path-stay', 'stay', S.color, S.icon, 'אני ממשיך/ה עם החוזקה שלי', `בפרויקט הבא: ${S.role} · ${S.name}. להעמיק במה שאני כבר טוב/ה בו.`)}
      ${big('path-grow', 'grow', '#F59E0B', 'star', 'אני מאתגר/ת את עצמי בחוזקה אחרת', 'לנסות תפקיד חדש ולגדול בחוזקה שעוד לא התנסיתי בה.')}
    </div>
    ${L.path === 'grow' ? `<fieldset style="border:0;padding:0;margin:16px 0 0"><legend class="lbl" id="str-l">איזו חוזקה לפרויקט הבא?</legend>
      <div role="radiogroup" aria-labelledby="str-l" style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${others.map(k => `<button type="button" class="chal" role="radio" aria-checked="${L.str === k}" data-str="${k}" id="str-${k}">
        <span class="orb" style="background:${STR[k].color}">${icon(STR[k].icon)}</span><span class="kicker">${STR[k].name}${k === grow ? ' · מומלץ: אזור הצמיחה שלך' : ''}</span><b>${STR[k].role}</b><span class="how">${STR[k].team}.</span></button>`).join('')}</div></fieldset>` : ''}
    <label style="display:flex;gap:10px;align-items:center;margin-top:16px;background:#F8FAFC;border-radius:12px;padding:10px 12px;cursor:pointer">
      <input type="checkbox" id="partner" ${L.partner ? 'checked' : ''} style="width:20px;height:20px">וגם: אני רוצה לעבוד עם מישהו שעוד לא עבדתי איתו</label>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:10px;flex-wrap:wrap"><button class="btn-ghost" type="button" data-step="2">${icon('back', 18)}חזרה</button>
      <span style="display:flex;gap:10px;align-items:center">${ready ? '' : `<span class="muted" style="font-size:14px">${L.path === 'grow' ? 'כדי להמשיך: לבחור חוזקה' : 'כדי להמשיך: לבחור אחת משתי האפשרויות'}</span>`}
      <button class="btn" type="button" id="pick-chal" ${ready ? '' : 'disabled'}>זו הבחירה שלי</button></span></div>`;
}
