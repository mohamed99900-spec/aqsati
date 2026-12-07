/* أقساطي: منظّم الأقساط الشهرية. كل الحسابات محلية، مفيش سيرفر. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const SAFE = 0.30, WARN = 0.40;
  const DEF = [
    { n: 'قسط الموبايل', a: 850, m: 8, d: 10 },
    { n: 'لابتوب', a: 1200, m: 14, d: 25 },
    { n: 'غسالة', a: 700, m: 4, d: 5 },
    { n: 'تكييف', a: 950, m: 6, d: 15 },
  ];
  let items = DEF.map((x) => ({ ...x }));

  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const fmt1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });
  const num = (id, d = 0) => { const v = parseFloat($(id).value); return Number.isFinite(v) && v >= 0 ? v : d; };

  // الشهر الحالي من تاريخ الجهاز
  const TODAY = new Date();
  function monthLabel(offset) {
    const t = new Date(TODAY.getFullYear(), TODAY.getMonth() + offset, 1);
    return `${MONTHS[t.getMonth()]} ${t.getFullYear()}`;
  }

  function plural(n) { return n === 1 ? 'قسط واحد' : (n === 2 ? 'قسطان' : (n <= 10 ? n + ' أقساط' : n + ' قسط')); }
  function active() { return items.filter((x) => x.a > 0 && x.m > 0); }

  function calc() {
    const act = active();
    const income = num('income');
    const total = act.reduce((s, x) => s + x.a, 0);
    const remaining = act.reduce((s, x) => s + x.a * x.m, 0);
    const maxM = act.reduce((s, x) => Math.max(s, x.m), 0);
    const ratio = income > 0 ? total / income : 0;
    const plan = [];
    for (let k = 0; k < 12; k++) {
      const due = act.filter((x) => x.m > k);
      plan.push({ label: monthLabel(k), amount: due.reduce((s, x) => s + x.a, 0), count: due.length });
    }
    const yearTotal = plan.reduce((s, p) => s + p.amount, 0);
    let peak = plan[0];
    plan.forEach((p) => { if (p.amount > peak.amount) peak = p; });
    return {
      act, income, total, remaining, maxM, ratio, plan, yearTotal, peak,
      lastLabel: maxM ? monthLabel(maxM - 1) : '—',
      freeLabel: maxM ? monthLabel(maxM) : '—',
      emptyMonths: plan.filter((p) => p.amount === 0).length,
    };
  }

  function renderList() {
    $('list').innerHTML = items.map((x, i) =>
      `<div class="aq-row" data-i="${i}">` +
      `<input class="nm" data-f="n" type="text" value="${String(x.n).replace(/"/g, '&quot;')}" aria-label="اسم القسط">` +
      `<input data-f="a" type="number" min="0" step="50" value="${x.a}" aria-label="القسط الشهري">` +
      `<input data-f="m" type="number" min="0" step="1" value="${x.m}" aria-label="عدد الأقساط المتبقية">` +
      `<input data-f="d" type="number" min="1" max="28" step="1" value="${x.d}" aria-label="يوم الاستحقاق">` +
      `<button class="del" data-del="${i}" aria-label="حذف">×</button></div>`).join('');
  }

  function render() {
    const c = calc();

    // --- النتيجة ---
    $('total').textContent = fmt(c.total);
    $('ratioLine').textContent = c.income > 0
      ? `${fmt1(c.ratio * 100)}% من دخلك الشهري`
      : (c.total > 0 ? 'اكتب دخلك عشان نعرف النسبة' : '');
    $('count').textContent = c.act.length;
    $('remaining').textContent = fmt(c.remaining);
    $('lastMonth').textContent = c.lastLabel;

    const max = Math.max(...c.act.map((x) => x.a), 1);
    $('bands').innerHTML = c.act.slice().sort((a, b) => b.a - a.a).map((x) =>
      `<div class="band-row"><span class="band-lbl">${x.n || 'قسط'}</span>` +
      `<span class="band-track"><span class="band-fill" style="width:${Math.max((x.a / max) * 100, 3)}%"></span></span>` +
      `<span class="band-val">${fmt(x.a)}</span></div>`).join('');

    const st = $('statusBox'), ttl = $('statusTitle'), note = $('statusNote');
    st.classList.remove('ok');
    if (!c.act.length) {
      ttl.textContent = 'مفيش أقساط';
      note.textContent = 'ضيف أقساطك من الشمال عشان نشوف الحمل الشهري والجدول.';
    } else if (c.income <= 0) {
      ttl.textContent = 'اكتب دخلك';
      note.textContent = `إجمالي أقساطك ${fmt(c.total)} ج.م شهريًا. اكتب دخلك الصافي عشان نعرف النسبة منه.`;
    } else if (c.ratio <= SAFE) {
      st.classList.add('ok');
      ttl.textContent = 'جوّا الحد المعتاد';
      note.textContent = `الأقساط ${fmt1(c.ratio * 100)}% من دخلك، جوّا قاعدة الـ30–35% الشائعة. سيب هامش للمصاريف الطارئة.`;
    } else if (c.ratio <= WARN) {
      ttl.textContent = 'مرتفع شوية';
      note.textContent = `الأقساط ${fmt1(c.ratio * 100)}% من دخلك. قربت من الحد، فأي قسط جديد هيبقى تقيل.`;
    } else {
      ttl.textContent = 'مرتفع';
      note.textContent = `الأقساط ${fmt1(c.ratio * 100)}% من دخلك، وفوق القاعدة الشائعة. يستاهل مراجعة قبل أي التزام جديد.`;
    }

    $('freeMonth').textContent = c.maxM ? c.freeLabel : '—';
    $('freeNote').textContent = c.maxM
      ? `ده الشهر اللي بعد آخر قسط (${c.lastLabel}). إجمالي اللي هتدفعه من النهارده لآخر قسط ${fmt(c.remaining)} ج.م.`
      : 'ضيف أقساطك عشان نعرف آخر قسط إمتى.';

    // --- الجدول ---
    const maxPlan = Math.max(...c.plan.map((p) => p.amount), 1);
    $('plan').innerHTML = c.plan.map((p) =>
      `<div class="plan-row${p.amount === c.peak.amount && p.amount > 0 ? ' hot' : ''}">` +
      `<span class="plan-lbl">${p.label}</span>` +
      `<span class="band-track"><span class="band-fill" style="width:${p.amount ? Math.max((p.amount / maxPlan) * 100, 3) : 0}%"></span></span>` +
      `<span class="plan-val">${p.amount ? fmt(p.amount) : '—'}</span></div>`).join('');

    $('peakVal').textContent = fmt(c.peak.amount);
    $('peakName').textContent = c.peak.amount > 0 ? `${c.peak.label} · ${plural(c.peak.count)}` : 'مفيش أقساط في السنة الجاية';
    $('avg').textContent = fmt(c.yearTotal / 12);
    $('yearTotal').textContent = fmt(c.yearTotal);
    $('emptyMonths').textContent = c.emptyMonths;

    const byEnd = c.act.slice().sort((a, b) => a.m - b.m);
    $('planBreak').innerHTML = byEnd.map((x) =>
      `<div><span>${x.n || 'قسط'} · بينتهي ${monthLabel(x.m - 1)}</span><b>${fmt(x.a * x.m)} ج.م</b></div>`).join('')
      + `<div class="total"><span>الإجمالي المتبقي</span><b>${fmt(c.remaining)} ج.م</b></div>`;
  }

  // ---------- الحفظ ----------
  const KEY = 'aqsati-v1';
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ items, income: $('income').value })); } catch (e) { /* التخزين مقفول */ }
  }
  function load() {
    let o = null;
    try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    if (!o) return;
    if (Array.isArray(o.items) && o.items.length) {
      items = o.items.map((x) => ({ n: String(x.n || ''), a: +x.a || 0, m: +x.m || 0, d: +x.d || 1 }));
    }
    if (o.income !== undefined && o.income !== null) $('income').value = o.income;
  }

  // ---------- الأحداث ----------
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-selected', x === b); });
    document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('is-on', p.id === 'panel-' + b.dataset.tab));
  }));

  $('list').addEventListener('input', (e) => {
    const row = e.target.closest('.aq-row'); if (!row) return;
    const it = items[+row.dataset.i], f = e.target.dataset.f;
    if (!it || !f) return;
    it[f] = f === 'n' ? e.target.value : Math.max(parseFloat(e.target.value) || 0, 0);
    save(); render();
  });
  $('list').addEventListener('click', (e) => {
    const d = e.target.closest('[data-del]');
    if (d) { items.splice(+d.dataset.del, 1); renderList(); save(); render(); }
  });
  $('addBtn').addEventListener('click', () => {
    items.push({ n: 'قسط جديد', a: 500, m: 12, d: 1 });
    renderList(); save(); render();
    const rows = document.querySelectorAll('.aq-row'); const last = rows[rows.length - 1];
    if (last) { const inp = last.querySelector('.nm'); inp.focus(); inp.select(); }
  });
  $('income').addEventListener('input', () => { save(); render(); });
  $('resetBtn').addEventListener('click', () => {
    items = DEF.map((x) => ({ ...x }));
    $('income').value = 25000;
    renderList(); save(); render();
    toast('رجعنا للأمثلة الافتراضية');
  });

  let tt = null;
  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1800);
  }

  const copyBtn = $('copyBtn');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const c = calc();
    if (!c.act.length) { toast('مفيش أقساط تنسخها'); return; }
    const lines = [
      'ملخص أقساطي — أقساطي',
      '———————————',
      ...c.act.map((x) => `${x.n || 'قسط'}: ${fmt(x.a)} ج.م × ${x.m} قسط (يوم ${x.d})`),
      `الحمل الشهري: ${fmt(c.total)} ج.م`,
      c.income > 0 ? `النسبة من الدخل: ${fmt1(c.ratio * 100)}%` : 'النسبة من الدخل: —',
      `إجمالي المتبقي: ${fmt(c.remaining)} ج.م`,
      `آخر قسط: ${c.lastLabel}`,
      `أثقل شهر في السنة الجاية: ${c.peak.label} (${fmt(c.peak.amount)} ج.م)`,
    ];
    const txt = lines.join('\n');
    const done = () => toast('تم نسخ الملخص');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => fallback(txt, done));
    else fallback(txt, done);
  });
  function fallback(txt, done) {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('مقدرناش ننسخ'); }
    document.body.removeChild(ta);
  }

  load(); renderList(); render();
  window.__aqsati = { calc, monthLabel, MONTHS };
})();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) { navigator.serviceWorker.register('sw.js').catch(function () {}); }
