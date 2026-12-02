// עזרים משותפים לממשק
export const $ = id => document.getElementById(id);
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const initials = n => String(n || '?').trim().slice(0, 2);

const COLORS = ['#2563EB', '#DB2777', '#7C3AED', '#059669', '#EA580C', '#0891B2', '#4F46E5', '#C2410C'];
export function colorFor(id) { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; }
export const avatar = (id, name, cls = '') => `<span class="av ${cls}" style="background:${colorFor(id)}" aria-hidden="true">${esc(initials(name))}</span>`;

const ICONS = {
  next: '<path d="M19 12H5M11 18l-6-6 6-6"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  screen: '<rect x="2" y="3" width="20" height="13" rx="2"/><path d="M8 21h8M12 16v5"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>', trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  sprout: '<path d="M12 22V12M12 12C12 7 8 4 3 4c0 5 4 8 9 8zM12 12c0-4 3-7 8-7 0 4-3 7-8 7z"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
};
export const icon = (k, size) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${size ? ` style="width:${size}px;height:${size}px"` : ''}>${ICONS[k]}</svg>`;

export function toast(text) {
  let el = $('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = text; el.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { el.hidden = true; }, 3000);
}

export function timeAgo(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'עכשיו'; if (m < 60) return `לפני ${m} דק׳`;
  const h = Math.round(m / 60); if (h < 24) return `לפני ${h} שע׳`;
  const d = Math.round(h / 24); return d === 1 ? 'אתמול' : `לפני ${d} ימים`;
}
export const weekAgo = () => Date.now() - 7 * 864e5;

// תיבות קוד: 4 תווים, מעבר אוטומטי, הדבקה, חזרה אחורה
export function codeBoxes(container, kind, onChange) {
  const inputs = [];
  for (let n = 0; n < 4; n++) {
    const el = document.createElement('input');
    el.maxLength = 2; el.autocomplete = 'off'; el.spellcheck = false;
    el.inputMode = kind === 'digits' ? 'numeric' : 'text';
    el.setAttribute('aria-label', `תו ${n + 1} מתוך 4`);
    el.addEventListener('focus', () => el.select());
    el.addEventListener('input', () => {
      el.value = el.value.replace(kind === 'digits' ? /\D/g : /[^a-z0-9]/gi, '').toUpperCase().slice(-1);
      if (el.value && n < 3) inputs[n + 1].focus();
      onChange();
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !el.value && n > 0) { inputs[n - 1].focus(); inputs[n - 1].value = ''; onChange(); e.preventDefault(); }
      if (e.key === 'ArrowLeft' && n < 3) inputs[n + 1].focus();
      if (e.key === 'ArrowRight' && n > 0) inputs[n - 1].focus();
    });
    el.addEventListener('paste', e => {
      e.preventDefault();
      const t = (e.clipboardData.getData('text') || '').replace(/\s/g, '').toUpperCase().slice(0, 4);
      [...t].forEach((c, k) => { if (inputs[k]) inputs[k].value = c; });
      inputs[Math.min(t.length, 3)].focus(); onChange();
    });
    container.appendChild(el); inputs.push(el);
  }
  return {
    get value() { return inputs.map(i => i.value).join(''); },
    focus() { inputs[0].focus(); }, clear() { inputs.forEach(i => { i.value = ''; }); }, inputs,
  };
}
