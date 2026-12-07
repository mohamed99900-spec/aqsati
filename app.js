/* أقساطي: منظّم الأقساط الشهرية. كل الحسابات محلية، مفيش سيرفر. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const SAFE = 0.30, WARN = 0.40;
  // أول قسط لسه ما اتدفعش: الشهر ده (o=0)، الشهر الجاي (o=1)، أو متأخر (o=0 وفات ميعاده)
  const START = { now: { o: 0, late: false, label: 'هذا الشهر' }, next: { o: 1, late: false, label: 'الشهر الجاي' }, late: { o: 0, late: true, label: 'متأخر' } };
  const DEF = [
    { n: 'قسط الموبايل', a: 850, m: 8, d: 10, s: 'now' },
    { n: 'لابتوب', a: 1200, m: 14, d: 25, s: 'now' },
    { n: 'غسالة', a: 700, m: 4, d: 5, s: 'now' },
    { n: 'تكييف', a: 950, m: 6, d: 15, s: 'now' },
  ];
  let items = DEF.map((x) => ({ ...x }));

  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const fmt1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });
  const num = (id, d = 0) => { const v = parseFloat($(id).value); return Number.isFinite(v) && v >= 0 ? v : d; };
  const startOf = (x) => START[x.s] || START.now;
  // كل حاجة بتترسم بالـDOM وtextContent، عشان الأسماء تفضل نص عادي مهما كان فيها رموز
  const h = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const sp = (t, cls) => { const e = document.createElement('span'); if (cls) e.className = cls; e.textContent = t; return e; };
  const opt = (v, t, on) => { const o = document.createElement('option'); o.value = v; o.textContent = t; o.selected = !!on; return o; };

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
    const dueNow = act.reduce((s, x) => s + (startOf(x).o === 0 ? x.a : 0), 0);
    const dueNext = act.reduce((s, x) => s + (startOf(x).o === 1 ? x.a : 0), 0);
    const lateCount = act.filter((x) => startOf(x).late).length;
    const endOffset = act.reduce((s, x) => Math.max(s, startOf(x).o + x.m - 1), -1);
    const ratio = income > 0 ? total / income : 0;
    const plan = [];
    for (let k = 0; k < 12; k++) {
      const due = act.filter((x) => { const st = startOf(x); return k >= st.o && k < st.o + x.m; });
      plan.push({ label: monthLabel(k), amount: due.reduce((s, x) => s + x.a, 0), count: due.length });
    }
    const yearTotal = plan.reduce((s, p) => s + p.amount, 0);
    let peak = plan[0];
    plan.forEach((p) => { if (p.amount > peak.amount) peak = p; });
    return {
      act, income, total, remaining, dueNow, dueNext, lateCount, endOffset, ratio, plan, yearTotal, peak,
      lastLabel: endOffset >= 0 ? monthLabel(endOffset) : '—',
      freeLabel: endOffset >= 0 ? monthLabel(endOffset + 1) : '—',
      emptyMonths: plan.filter((p) => p.amount === 0).length,
    };
  }

  function renderList() {
    const box = $('list');
    box.textContent = '';
    const frag = document.createDocumentFragment();
    items.forEach((x, i) => {
      const s = START[x.s] ? x.s : 'now';
      const row = h('div', 'aq-row');
      row.dataset.i = String(i);

      const lN = h('label', 'fld f-nm');
      const inN = h('input', 'nm');
      inN.type = 'text'; inN.dataset.f = 'n'; inN.value = String(x.n == null ? '' : x.n);
      inN.setAttribute('aria-label', 'اسم القسط');
      lN.append(sp('القسط'), inN);

      const lA = h('label', 'fld f-a');
      const inA = h('input');
      inA.type = 'number'; inA.min = '0'; inA.step = '50'; inA.dataset.f = 'a'; inA.value = String(x.a);
      inA.setAttribute('aria-label', 'القسط الشهري');
      lA.append(sp('شهريًا'), inA);

      const lM = h('label', 'fld f-m');
      const inM = h('input');
      inM.type = 'number'; inM.min = '0'; inM.step = '1'; inM.dataset.f = 'm'; inM.value = String(x.m);
      inM.setAttribute('aria-label', 'عدد الأقساط المتبقية');
      lM.append(sp('باقي'), inM);

      const lD = h('label', 'fld f-d');
      const inD = h('input');
      inD.type = 'number'; inD.min = '1'; inD.max = '28'; inD.step = '1'; inD.dataset.f = 'd'; inD.value = String(x.d);
      inD.setAttribute('aria-label', 'يوم الاستحقاق');
      lD.append(sp('يوم'), inD);

      const lS = h('label', 'fld f-s');
      const sel = document.createElement('select');
      sel.dataset.f = 's';
      sel.setAttribute('aria-label', 'أول قسط غير مدفوع');
      sel.append(opt('now', 'هذا الشهر', s === 'now'), opt('next', 'الشهر الجاي', s === 'next'), opt('late', 'متأخر', s === 'late'));
      lS.append(sp('أول قسط'), sel);

      const del = h('button', 'del');
      del.dataset.del = String(i);
      del.setAttribute('aria-label', 'حذف');
      del.textContent = '×';

      row.append(lN, lA, lM, lD, lS, del);
      frag.appendChild(row);
    });
    box.appendChild(frag);
  }

  function render() {
    const c = calc();

    // --- النتيجة ---
    $('total').textContent = fmt(c.total);
    $('ratioLine').textContent = c.income > 0
      ? `${fmt1(c.ratio * 100)}% من دخلك الشهري`
      : (c.total > 0 ? 'اكتب دخلك عشان نعرف النسبة' : '');
    $('dueNow').textContent = fmt(c.dueNow);
    $('remaining').textContent = fmt(c.remaining);
    $('lastMonth').textContent = c.lastLabel;

    const max = Math.max(...c.act.map((x) => x.a), 1);
    const bands = $('bands');
    bands.textContent = '';
    const bfrag = document.createDocumentFragment();
    c.act.slice().sort((a, b) => b.a - a.a).forEach((x) => {
      const st0 = startOf(x);
      const tag = st0.late ? ' · متأخر' : (st0.o === 1 ? ' · يبدأ الشهر الجاي' : '');
      const row = h('div', 'band-row');
      const track = h('span', 'band-track');
      const fill = h('span', 'band-fill');
      fill.style.width = Math.max((x.a / max) * 100, 3) + '%';
      track.appendChild(fill);
      const val = sp(fmt(x.a), 'band-val');
      row.append(sp((x.n || 'قسط') + tag, 'band-lbl'), track, val);
      bfrag.appendChild(row);
    });
    bands.appendChild(bfrag);

    const st = $('statusBox'), ttl = $('statusTitle'), note = $('statusNote');
    st.classList.remove('ok');
    let base = '', late = '', nxt = '';
    if (c.lateCount) late = `فيه ${plural(c.lateCount)} متأخر محسوب من الشهر ده.`;
    if (c.dueNext > 0 && c.dueNow > 0) nxt = `${fmt(c.dueNext)} ج.م من الأقساط بيبدأوا الشهر الجاي.`;
    else if (c.dueNext > 0) nxt = `كل الأقساط بتبدأ الشهر الجاي (${fmt(c.dueNext)} ج.م).`;

    if (!c.act.length) {
      ttl.textContent = 'مفيش أقساط';
      base = 'ضيف أقساطك عشان نشوف الحمل الشهري والجدول.';
    } else if (c.income <= 0) {
      ttl.textContent = 'اكتب دخلك';
      base = `إجمالي أقساطك ${fmt(c.total)} ج.م شهريًا. اكتب دخلك الصافي عشان نعرف النسبة منه.`;
    } else if (c.ratio <= SAFE) {
      st.classList.add('ok');
      ttl.textContent = 'جوّا الحد المعتاد';
      base = `الأقساط ${fmt1(c.ratio * 100)}% من دخلك، جوّا قاعدة الـ30–35% الشائعة. سيب هامش للمصاريف الطارئة.`;
    } else if (c.ratio <= WARN) {
      ttl.textContent = 'مرتفع شوية';
      base = `الأقساط ${fmt1(c.ratio * 100)}% من دخلك. قربت من الحد، فأي قسط جديد هيبقى تقيل.`;
    } else {
      ttl.textContent = 'مرتفع';
      base = `الأقساط ${fmt1(c.ratio * 100)}% من دخلك، وفوق القاعدة الشائعة. يستاهل مراجعة قبل أي التزام جديد.`;
    }
    if (c.lateCount) { st.classList.remove('ok'); ttl.textContent = 'فيه قسط متأخر'; }
    note.textContent = [late, base, nxt].filter(Boolean).join(' ');

    $('freeMonth').textContent = c.endOffset >= 0 ? c.freeLabel : '—';
    $('freeNote').textContent = c.endOffset >= 0
      ? `ده الشهر اللي بعد آخر قسط (${c.lastLabel}). إجمالي اللي هتدفعه من النهارده لآخر قسط ${fmt(c.remaining)} ج.م.`
      : 'ضيف أقساطك عشان نعرف آخر قسط إمتى.';

    // --- الجدول ---
    const maxPlan = Math.max(...c.plan.map((p) => p.amount), 1);
    const planBox = $('plan');
    planBox.textContent = '';
    const pfrag = document.createDocumentFragment();
    c.plan.forEach((p) => {
      const row = h('div', 'plan-row' + (p.amount === c.peak.amount && p.amount > 0 ? ' hot' : ''));
      const track = h('span', 'band-track');
      const fill = h('span', 'band-fill');
      fill.style.width = (p.amount ? Math.max((p.amount / maxPlan) * 100, 3) : 0) + '%';
      track.appendChild(fill);
      row.append(sp(p.label, 'plan-lbl'), track, sp(p.amount ? fmt(p.amount) : '—', 'plan-val'));
      pfrag.appendChild(row);
    });
    planBox.appendChild(pfrag);

    $('peakVal').textContent = fmt(c.peak.amount);
    $('peakName').textContent = c.peak.amount > 0 ? `${c.peak.label} · ${plural(c.peak.count)}` : 'مفيش أقساط في السنة الجاية';
    $('avg').textContent = fmt(c.yearTotal / 12);
    $('yearTotal').textContent = fmt(c.yearTotal);
    $('emptyMonths').textContent = c.emptyMonths;

    const byEnd = c.act.slice().sort((a, b) => (startOf(a).o + a.m) - (startOf(b).o + b.m));
    const pb = $('planBreak');
    pb.textContent = '';
    const xfrag = document.createDocumentFragment();
    byEnd.forEach((x) => {
      const st2 = startOf(x);
      const d = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = `${fmt(x.a * x.m)} ج.م`;
      d.append(sp(`${x.n || 'قسط'} · بينتهي ${monthLabel(st2.o + x.m - 1)}`), b);
      xfrag.appendChild(d);
    });
    const tot = h('div', 'total');
    const tb = document.createElement('b');
    tb.textContent = `${fmt(c.remaining)} ج.م`;
    tot.append(sp('الإجمالي المتبقي'), tb);
    xfrag.appendChild(tot);
    pb.appendChild(xfrag);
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
      items = o.items.map((x) => ({
        n: String(x.n || ''), a: +x.a || 0, m: +x.m || 0, d: +x.d || 1,
        s: START[x.s] ? x.s : 'now', // المدخلات القديمة (قبل v1.0.1) ملهاش حقل «أول قسط»
      }));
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
    if (f === 's') it.s = START[e.target.value] ? e.target.value : 'now';
    else it[f] = f === 'n' ? e.target.value : Math.max(parseFloat(e.target.value) || 0, 0);
    save(); render();
  });
  $('list').addEventListener('change', (e) => {
    if (e.target.dataset.f !== 's') return;
    const row = e.target.closest('.aq-row'); if (!row) return;
    const it = items[+row.dataset.i];
    if (it) { it.s = START[e.target.value] ? e.target.value : 'now'; save(); render(); }
  });
  $('list').addEventListener('click', (e) => {
    const d = e.target.closest('[data-del]');
    if (d) { items.splice(+d.dataset.del, 1); renderList(); save(); render(); }
  });
  $('addBtn').addEventListener('click', () => {
    items.push({ n: 'قسط جديد', a: 500, m: 12, d: 1, s: 'now' });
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
      ...c.act.map((x) => `${x.n || 'قسط'}: ${fmt(x.a)} ج.م × ${x.m} قسط (يوم ${x.d}، أول قسط ${startOf(x).label})`),
      `الحمل الشهري: ${fmt(c.total)} ج.م`,
      `مستحق هذا الشهر: ${fmt(c.dueNow)} ج.م`,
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
  window.__aqsati = { calc, monthLabel, MONTHS, START };
})();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) { navigator.serviceWorker.register('sw.js').catch(function () {}); }
