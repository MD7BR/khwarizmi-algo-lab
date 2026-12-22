/* ==========================================================================
   CPCS 324 — Kinetic Algorithm Stage Engine (Ch 00: Algorithm Analysis)
   Dual-Mode: Watch Demo vs. Try by Hand (Interactive Stepper & Builders)
   Default Language: Arabic (Natural Saudi Dialect) + Full English Toggle
   ========================================================================== */
(function () {
  'use strict';

  const getLang = () => document.documentElement.getAttribute('data-lang') || 'ar';
  const t = (en, ar) => (getLang() === 'ar' ? ar : en);

  function fisherYates(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  /* ==================== 0. LANGUAGE TOGGLE & TOOLTIP ENGINE ==================== */
  const langBtns = document.querySelectorAll('.lang-btn');
  function setLang(lang) {
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('lang', lang === 'ar' ? 'ar' : 'en');
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    langBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    window.dispatchEvent(new CustomEvent('workshop:lang', { detail: lang }));
  }
  langBtns.forEach(b => b.addEventListener('click', () => setLang(b.dataset.setLang)));
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.key === 'l' || e.key === 'L') setLang(getLang() === 'en' ? 'ar' : 'en');
  });

  const GLOSSARY = {
    'n': {
      en: ['Input Size (n)', 'Measure of how large the input is (e.g., array length, matrix dimension, or number of disks).'],
      ar: ['حجم المدخلات (n)', 'مقياس حجم البيانات الداخلة للخوارزمية (مثل طول المصفوفة أو أبعاد المصفوفة).']
    },
    'cop': {
      en: ['Basic Operation Cost (c_op)', 'Constant execution time of one basic operation on a given machine. Ignored in asymptotic notation.'],
      ar: ['زمن العملية الواحدة (c_op)', 'الوقت الثابت لتنفيذ عملية أساسية وحدة على الجهاز، ونتجاهله بالتحليل المقارب.']
    },
    'C(n)': {
      en: ['Basic Operation Count C(n)', 'Exact number of times the basic operation executes as a function of input size n.'],
      ar: ['عدد العمليات الأساسية C(n)', 'كم مرة تتكرر العملية الأساسية بالضبط بدلالة حجم المدخل n.']
    },
    'l': {
      en: ['Lower Loop Bound (l)', 'Starting index of the summation or loop (inclusive).'],
      ar: ['بداية الحلقة (l)', 'أول قيمة يبدأ منها عداد المجموع أو الحلقة.']
    },
    'u': {
      en: ['Upper Loop Bound (u)', 'Ending index of the summation or loop (inclusive). Total iterations = u − l + 1.'],
      ar: ['نهاية الحلقة (u)', 'آخر قيمة يوصلها العداد، وعدد اللفات الكلي يساوي u − l + 1.']
    },
    't(n)': {
      en: ['Algorithm Time Function t(n)', 'The actual running-time function of the algorithm we want to classify.'],
      ar: ['دالة وقت الخوارزمية t(n)', 'معادلة الوقت الحقيقية للخوارزمية اللي نبي نصنف سرعتها.']
    },
    'g(n)': {
      en: ['Reference Growth Function g(n)', 'The clean benchmark function (like n, n log n, n²) we compare t(n) against.'],
      ar: ['الدالة المرجعية g(n)', 'الدالة البسيطة (مثل n أو n² أو n log n) اللي نقارن فيها t(n).']
    },
    'c': {
      en: ['Positive Constant (c)', 'Any fixed positive multiplier c > 0 independent of n.'],
      ar: ['ثابت موجب (c)', 'أي رقم ثابت أكبر من الصفر وما يعتمد على n.']
    },
    'n0': {
      en: ['Threshold Size (n₀)', 'Starting input size beyond which the asymptotic inequality holds for every n ≥ n₀.'],
      ar: ['نقطة البداية (n₀)', 'حجم المدخل اللي بعده المتباينة تظل صحيحة دايم لكل n ≥ n₀.']
    },
    'a': {
      en: ['Branching Factor (a)', 'Number of recursive subproblems spawned in each call (must be a ≥ 1).'],
      ar: ['معامل التفرع (a)', 'كم استدعاء فرعي تسويه الخوارزمية بكل مرة (لازم a ≥ 1).']
    },
    'b': {
      en: ['Subproblem Shrink Factor (b)', 'Factor by which input size n is divided in each recursive call (must be b > 1).'],
      ar: ['معامل التصغير (b)', 'الرقم اللي نقسم عليه حجم المدخل n بكل استدعاء (لازم b > 1).']
    },
    'd': {
      en: ['Combine Work Exponent (d)', 'Degree of the polynomial non-recursive work f(n) ∈ Θ(nᵈ) done at each call.'],
      ar: ['أس شغل الدمج (d)', 'درجة كثيرة الحدود لشغل التقسيم والدمج f(n) ∈ Θ(nᵈ).']
    },
    'bd': {
      en: ['Threshold Value (bᵈ)', 'Compare branching a against bᵈ to pick Master Theorem Case 1 (<), Case 2 (=), or Case 3 (>).'],
      ar: ['قيمة المقارنة (bᵈ)', 'نقارن a مع bᵈ عشان نحدد الحالة: أصغر (حالة 1)، يساوي (حالة 2)، أكبر (حالة 3).']
    }
  };

  const tipEl = document.getElementById('floating-tip');
  function showTip(el) {
    const key = el.getAttribute('data-term');
    const item = GLOSSARY[key];
    if (!item || !tipEl) return;
    const pair = item[getLang()] || item.en;
    tipEl.innerHTML = '<span class="tip-head">' + pair[0] + '</span>' + pair[1];
    tipEl.hidden = false;
    const r = el.getBoundingClientRect();
    const tw = tipEl.offsetWidth || 260;
    const th = tipEl.offsetHeight || 60;
    const left = Math.max(10, Math.min(window.innerWidth - tw - 10, r.left + r.width / 2 - tw / 2));
    let top = r.top - th - 10;
    if (top < 10) top = r.bottom + 10;
    tipEl.style.left = left + 'px';
    tipEl.style.top = top + 'px';
  }
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('.term-tip');
    if (el) showTip(el);
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest('.term-tip') && tipEl) tipEl.hidden = true;
  });

  /* ==================== 1. LOOP-TO-SUMMATION INTERACTIVE STEPPER ==================== */
  (function initLoopStepper() {
    const presetSel = document.getElementById('loop-preset');
    const codeBox = document.getElementById('loop-code-box');
    const pipelineEl = document.getElementById('loop-pipeline');
    const diyChoicesEl = document.getElementById('loop-diy-choices');
    const statusEl = document.getElementById('loop-status');
    const btnStep = document.getElementById('loop-btn-step');
    const btnReset = document.getElementById('loop-btn-reset');
    const modeBtns = document.querySelectorAll('[data-loop-mode]');
    if (!presetSel || !codeBox) return;

    const LOOPS = {
      single: {
        lines: [
          { txt: 'int maxVal = A[0];', role: '' },
          { txt: 'for (int i = 1; i < n; i++) {', role: 'loop' },
          { txt: '    if (A[i] > maxVal) maxVal = A[i];', role: 'op' },
          { txt: '}', role: '' }
        ],
        basicOp: { en: 'A[i] > maxVal', ar: 'المقارنة A[i] > maxVal' },
        summation: '∑(i = 1 .. n−1) 1',
        closed: '(n − 1) − 1 + 1 = n − 1',
        theta: 'Θ(n)',
        diySummationOpts: [
          { label: '∑(i = 1 .. n−1) 1', ok: true },
          { label: '∑(i = 0 .. n) i', ok: false },
          { label: '∑(i = 1 .. n) ∑(j = 1 .. n) 1', ok: false }
        ],
        diyThetaOpts: [
          { label: 'Θ(1)', ok: false },
          { label: 'Θ(n)', ok: true },
          { label: 'Θ(n²)', ok: false }
        ]
      },
      triangular: {
        lines: [
          { txt: 'for (int i = 0; i < n - 1; i++) {', role: 'loop' },
          { txt: '    for (int j = i + 1; j < n; j++) {', role: 'loop' },
          { txt: '        if (A[i] == A[j]) return false;', role: 'op' },
          { txt: '    }', role: '' },
          { txt: '}', role: '' }
        ],
        basicOp: { en: 'A[i] == A[j]', ar: 'المقارنة A[i] == A[j]' },
        summation: '∑(i = 0 .. n−2) ∑(j = i+1 .. n−1) 1',
        closed: 'n(n − 1) / 2',
        theta: 'Θ(n²)',
        diySummationOpts: [
          { label: '∑(i = 0 .. n−2) ∑(j = i+1 .. n−1) 1', ok: true },
          { label: '∑(i = 0 .. n−1) 1', ok: false },
          { label: '∑(i = 0 .. n−1) ∑(j = 0 .. n−1) i', ok: false }
        ],
        diyThetaOpts: [
          { label: 'Θ(n log n)', ok: false },
          { label: 'Θ(n²)', ok: true },
          { label: 'Θ(n³)', ok: false }
        ]
      },
      halving: {
        lines: [
          { txt: 'int count = 0;', role: '' },
          { txt: 'while (n > 1) {', role: 'loop' },
          { txt: '    n = n / 2;   // halves n each step', role: 'op' },
          { txt: '    count++;', role: '' },
          { txt: '}', role: '' }
        ],
        basicOp: { en: 'n = n / 2', ar: 'القسمة n = n / 2' },
        summation: 'n / 2ᵏ = 1  ⇒  k = ⌊log₂ n⌋',
        closed: '⌊log₂ n⌋',
        theta: 'Θ(log n)',
        diySummationOpts: [
          { label: '∑(i = 1 .. n) 2', ok: false },
          { label: 'n / 2ᵏ = 1  ⇒  k = ⌊log₂ n⌋', ok: true },
          { label: '∑(i = 0 .. n) 2ⁱ', ok: false }
        ],
        diyThetaOpts: [
          { label: 'Θ(log n)', ok: true },
          { label: 'Θ(n / 2) = Θ(n)', ok: false },
          { label: 'Θ(2ⁿ)', ok: false }
        ]
      },
      triple: {
        lines: [
          { txt: 'for (int i = 0; i < n; i++)', role: 'loop' },
          { txt: '  for (int j = 0; j < n; j++)', role: 'loop' },
          { txt: '    for (int k = 0; k < n; k++)', role: 'loop' },
          { txt: '      C[i][j] += A[i][k] * B[k][j];', role: 'op' }
        ],
        basicOp: { en: 'A[i][k] * B[k][j]', ar: 'الضرب A[i][k] * B[k][j]' },
        summation: '∑(i=0..n−1) ∑(j=0..n−1) ∑(k=0..n−1) 1',
        closed: 'n · n · n = n³',
        theta: 'Θ(n³)',
        diySummationOpts: [
          { label: '∑(i=0..n−1) ∑(j=0..n−1) 1', ok: false },
          { label: '∑(i=0..n−1) ∑(j=0..n−1) ∑(k=0..n−1) 1', ok: true },
          { label: '∑(i=1..n) i', ok: false }
        ],
        diyThetaOpts: [
          { label: 'Θ(n²)', ok: false },
          { label: 'Θ(3n)', ok: false },
          { label: 'Θ(n³)', ok: true }
        ]
      }
    };

    let mode = 'demo';
    let step = 0; // Demo: 0..4; DIY: 0 (pick sum), 1 (pick theta), 2 (done)

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }

    function render() {
      const data = LOOPS[presetSel.value];
      // Render code with line highlights
      codeBox.innerHTML = '';
      data.lines.forEach((line, idx) => {
        const div = document.createElement('div');
        div.className = 'code-line';
        if (mode === 'demo') {
          if (step >= 1 && line.role === 'loop') div.classList.add('hl-loop');
          if (step >= 1 && line.role === 'op') div.classList.add('hl-op');
        } else {
          if (line.role === 'loop') div.classList.add('hl-loop');
          if (line.role === 'op') div.classList.add('hl-op');
        }
        div.innerHTML = '<span class="ln">' + (idx + 1) + '</span><span>' + line.txt.replace(/</g, '&lt;') + '</span>';
        codeBox.appendChild(div);
      });

      // Render 4 pipeline cards
      const cards = [
        {
          num: '01',
          en: 'Basic Operation',
          ar: 'العملية الأساسية',
          val: t(data.basicOp.en, data.basicOp.ar),
          shown: mode === 'demo' ? step >= 1 : true
        },
        {
          num: '02',
          en: 'Summation / Count Setup',
          ar: 'إعداد المجموع / العد',
          val: data.summation,
          shown: mode === 'demo' ? step >= 2 : step >= 1
        },
        {
          num: '03',
          en: 'Closed Form',
          ar: 'الصيغة المغلقة',
          val: data.closed,
          shown: mode === 'demo' ? step >= 3 : step >= 1
        },
        {
          num: '04',
          en: 'Tight Bound Θ(...)',
          ar: 'الحد المحكم Θ(...)',
          val: data.theta,
          shown: mode === 'demo' ? step >= 4 : step >= 2
        }
      ];

      pipelineEl.innerHTML = '';
      cards.forEach((c, idx) => {
        const card = document.createElement('div');
        card.className = 'pipe-card';
        if (c.shown) {
          const isLatest = (mode === 'demo' && step === idx + 1) || (mode === 'diy' && step === 2 && idx === 3);
          card.classList.add(isLatest ? 'is-active' : 'is-done');
        }
        card.innerHTML =
          '<div class="pipe-step-num">STEP ' + c.num + '</div>' +
          '<div class="pipe-label">' + t(c.en, c.ar) + '</div>' +
          '<div class="pipe-val">' + (c.shown ? c.val : '—') + '</div>';
        pipelineEl.appendChild(card);
      });

      // DIY Choice Buttons
      if (mode === 'diy' && step < 2) {
        diyChoicesEl.hidden = false;
        diyChoicesEl.innerHTML = '';
        const opts = step === 0 ? data.diySummationOpts : data.diyThetaOpts;
        opts.forEach(opt => {
          const btn = document.createElement('button');
          btn.className = 'diy-choice-btn';
          btn.innerHTML = '<code>' + opt.label + '</code>';
          btn.addEventListener('click', () => {
            if (opt.ok) {
              step++;
              render();
              if (step === 1) {
                setStatus(
                  'Spot on! Closed form is <code>' + data.closed + '</code>. Now pick the final tight bound <code>Θ(...)</code>.',
                  'ممتاز! الصيغة المغلقة هي <code>' + data.closed + '</code>. الحين اختر الحد المحكم النهائي <code>Θ(...)</code>.',
                  'ok'
                );
              } else {
                setStatus(
                  'Complete! You converted the loop all the way to <code>' + data.theta + '</code>. Try another loop preset above!',
                  'كفو عليك! حوّلت الحلقة بالكامل وطلّعت <code>' + data.theta + '</code>. جرّب كود ثاني من القائمة فوق!',
                  'ok'
                );
              }
            } else {
              btn.classList.add('is-bad');
              setStatus(
                'Not quite — check the highlighted loop bounds and innermost operation above, then try another option.',
                'مو صح — طالع حدود الحلقة المظللة بالأزرق والعملية الأساسية فوق وجرّب خيار ثاني.',
                'err'
              );
            }
          });
          diyChoicesEl.appendChild(btn);
        });
      } else {
        diyChoicesEl.hidden = true;
      }

      btnStep.disabled = mode === 'diy' || step >= 4;
    }

    function demoStep() {
      if (mode !== 'demo' || step >= 4) return;
      const data = LOOPS[presetSel.value];
      step++;
      render();
      if (step === 1) {
        setStatus(
          'Step 1: Highlighted loop bounds (blue) and Basic Operation <code>' + data.basicOp.en + '</code> (brass).',
          'الخطوة 1: ظللنا حدود الحلقة (أزرق) والعملية الأساسية <code>' + data.basicOp.en + '</code> (ذهبي).'
        );
      } else if (step === 2) {
        setStatus(
          'Step 2: Translate each loop into a summation/count: <code>' + data.summation + '</code>.',
          'الخطوة 2: حوّلنا كل حلقة إلى مجموع أو معادلة عد: <code>' + data.summation + '</code>.'
        );
      } else if (step === 3) {
        setStatus(
          'Step 3: Evaluate from inside out using the Golden Identities → <code>' + data.closed + '</code>.',
          'الخطوة 3: فكينا المجموع من الداخل للخارج بالقوانين الذهبية ← <code>' + data.closed + '</code>.'
        );
      } else if (step === 4) {
        setStatus(
          'Step 4: Drop lower-order terms and constants → Final tight bound is <strong><code>' + data.theta + '</code></strong>!',
          'الخطوة 4: شلنا الثوابت والحدود الصغيرة ← النتيجة النهائية هي <strong><code>' + data.theta + '</code></strong>!',
          'ok'
        );
      }
    }

    function reset() {
      step = 0;
      render();
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Next Step</strong> to trace this loop from code → Basic Op → Summation → Closed Form → <code>Θ(...)</code>.',
          'وضع العرض: اضغط <strong>الخطوة الجاية</strong> عشان تشوف التحويل من الكود إلى العملية الأساسية ثم المجموع والنتيجة النهائية.'
        );
      } else {
        setStatus(
          'Try by Hand Mode: Look at the highlighted loop bounds and Basic Operation, then pick the matching <strong>Summation / Count</strong> below.',
          'وضع التجربة بيدك: طالع حدود الحلقة والعملية الأساسية المظللة فوق، وبعدها اختر <strong>المجموع / العد الصحيح</strong> تحت.'
        );
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.loopMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    presetSel.addEventListener('change', reset);
    btnStep.addEventListener('click', demoStep);
    btnReset.addEventListener('click', reset);
    window.addEventListener('workshop:lang', () => {
      render();
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });
    reset();
  })();

  /* ==================== 2. MASTER THEOREM LIVE WORKBENCH ==================== */
  (function initMasterTheorem() {
    const presetSel = document.getElementById('mt-preset');
    const eqBanner = document.getElementById('mt-eq-banner');
    const valA = document.getElementById('mt-val-a');
    const valB = document.getElementById('mt-val-b');
    const valD = document.getElementById('mt-val-d');
    const valCmp = document.getElementById('mt-val-cmp');
    const inA = document.getElementById('mt-in-a');
    const inB = document.getElementById('mt-in-b');
    const inD = document.getElementById('mt-in-d');
    const boxA = document.getElementById('mt-box-a');
    const boxB = document.getElementById('mt-box-b');
    const boxD = document.getElementById('mt-box-d');
    const boxCmp = document.getElementById('mt-box-cmp');
    const caseCards = document.querySelectorAll('[data-mt-case]');
    const diyThetaEl = document.getElementById('mt-diy-theta');
    const statusEl = document.getElementById('mt-status');
    const btnStep = document.getElementById('mt-btn-step');
    const btnCheck = document.getElementById('mt-btn-check');
    const btnRand = document.getElementById('mt-btn-rand');
    const btnReset = document.getElementById('mt-btn-reset');
    const modeBtns = document.querySelectorAll('[data-mt-mode]');
    if (!presetSel || !eqBanner) return;

    const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴' };
    const SUB = { 2: '₂', 3: '₃' };

    function buildRecurrence(a, b, d) {
      const fnTerm = d === 0 ? '1' : (d === 1 ? 'n' : 'n' + (SUP[d] || '^' + d));
      const eq = 'T(n) = ' + a + '·T(n/' + b + ') + ' + fnTerm + '   (f(n) = n' + (SUP[d] || '^' + d) + ')';
      const bd = Math.pow(b, d);
      const winCase = a < bd ? 1 : (a === bd ? 2 : 3);

      const c1Theta = 'Θ(' + fnTerm + ')';
      const c2Theta = d === 0 ? 'Θ(log n)' : (d === 1 ? 'Θ(n log n)' : 'Θ(n' + (SUP[d] || '^' + d) + ' log n)');
      const logVal = Math.log(a) / Math.log(b);
      let c3Theta;
      if (Math.abs(logVal - Math.round(logVal)) < 1e-9) {
        const k = Math.round(logVal);
        c3Theta = k === 0 ? 'Θ(1)' : (k === 1 ? 'Θ(n)' : 'Θ(n' + (SUP[k] || '^' + k) + ')');
      } else {
        c3Theta = 'Θ(n^(log' + (SUB[b] || '_' + b) + ' ' + a + ')) ≈ Θ(n^' + logVal.toFixed(2) + ')';
      }

      const theta = winCase === 1 ? c1Theta : (winCase === 2 ? c2Theta : c3Theta);
      const opts = [];
      [c1Theta, c2Theta, c3Theta].forEach(opt => {
        if (!opts.includes(opt)) opts.push(opt);
      });
      const fallbacks = ['Θ(1)', 'Θ(log n)', 'Θ(n)', 'Θ(n log n)', 'Θ(n²)', 'Θ(n³)'];
      for (let i = 0; i < fallbacks.length && opts.length < 3; i++) {
        if (!opts.includes(fallbacks[i])) opts.push(fallbacks[i]);
      }
      return { eq, a, b, d, winCase, theta, thetaOpts: opts };
    }

    const PRESETS = {
      bsearch: {
        eq: 'T(n) = 1·T(n/2) + 1   (f(n) = n⁰)',
        a: 1, b: 2, d: 0, winCase: 2,
        theta: 'Θ(log n)',
        thetaOpts: ['Θ(1)', 'Θ(log n)', 'Θ(n)']
      },
      mergesort: {
        eq: 'T(n) = 2·T(n/2) + n   (f(n) = n¹)',
        a: 2, b: 2, d: 1, winCase: 2,
        theta: 'Θ(n log n)',
        thetaOpts: ['Θ(n)', 'Θ(n log n)', 'Θ(n²)']
      },
      strassen: {
        eq: 'T(n) = 7·T(n/2) + n²   (f(n) = n²)',
        a: 7, b: 2, d: 2, winCase: 3,
        theta: 'Θ(n^(log₂ 7)) ≈ Θ(n^2.81)',
        thetaOpts: ['Θ(n²)', 'Θ(n² log n)', 'Θ(n^(log₂ 7)) ≈ Θ(n^2.81)']
      },
      karatsuba: {
        eq: 'T(n) = 3·T(n/2) + n   (f(n) = n¹)',
        a: 3, b: 2, d: 1, winCase: 3,
        theta: 'Θ(n^(log₂ 3)) ≈ Θ(n^1.585)',
        thetaOpts: ['Θ(n)', 'Θ(n log n)', 'Θ(n^(log₂ 3)) ≈ Θ(n^1.585)']
      },
      exam: {
        eq: 'T(n) = 4·T(n/2) + n³   (f(n) = n³)',
        a: 4, b: 2, d: 3, winCase: 1,
        theta: 'Θ(n³)',
        thetaOpts: ['Θ(n²)', 'Θ(n³)', 'Θ(n³ log n)']
      }
    };

    const RAND_A = [1, 2, 3, 4, 8, 9];
    const RAND_B = [2, 3];
    const RAND_D = [0, 1, 2, 3];

    let currentProblem = PRESETS[presetSel.value];
    let shuffledThetaOpts = fisherYates(currentProblem.thetaOpts);
    let mode = 'demo';
    let step = 0; // Demo: 0..3; DIY: 0 (enter a,b,d), 1 (pick case), 2 (pick theta), 3 (done)

    function genRandomRecurrence() {
      let a, b, d;
      do {
        a = RAND_A[Math.floor(Math.random() * RAND_A.length)];
        b = RAND_B[Math.floor(Math.random() * RAND_B.length)];
        d = RAND_D[Math.floor(Math.random() * RAND_D.length)];
      } while (a === currentProblem.a && b === currentProblem.b && d === currentProblem.d);
      return buildRecurrence(a, b, d);
    }

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }

    function cmpSymbol(a, bd) {
      if (a < bd) return '<';
      if (a === bd) return '=';
      return '>';
    }

    function render() {
      const p = currentProblem;
      const bd = Math.pow(p.b, p.d);
      const sym = cmpSymbol(p.a, bd);
      eqBanner.textContent = p.eq;

      const isDiyInput = mode === 'diy' && step === 0;
      valA.hidden = isDiyInput; inA.hidden = !isDiyInput;
      valB.hidden = isDiyInput; inB.hidden = !isDiyInput;
      valD.hidden = isDiyInput; inD.hidden = !isDiyInput;

      btnStep.hidden = mode === 'diy';
      btnCheck.hidden = !isDiyInput;
      btnStep.disabled = step >= 3;

      boxA.classList.toggle('lit', (mode === 'demo' && step >= 1) || (mode === 'diy' && step >= 1));
      boxB.classList.toggle('lit', (mode === 'demo' && step >= 1) || (mode === 'diy' && step >= 1));
      boxD.classList.toggle('lit', (mode === 'demo' && step >= 1) || (mode === 'diy' && step >= 1));
      boxCmp.classList.toggle('lit', (mode === 'demo' && step >= 2) || (mode === 'diy' && step >= 1));

      if (mode === 'demo') {
        valA.textContent = step >= 1 ? String(p.a) : '?';
        valB.textContent = step >= 1 ? String(p.b) : '?';
        valD.textContent = step >= 1 ? String(p.d) : '?';
        valCmp.textContent = step >= 2 ? (p.a + ' ' + sym + ' ' + p.b + '^' + p.d + ' (' + bd + ')') : '?';
      } else {
        valA.textContent = String(p.a);
        valB.textContent = String(p.b);
        valD.textContent = String(p.d);
        valCmp.textContent = step >= 1 ? (p.a + ' ' + sym + ' ' + bd) : '?';
      }

      caseCards.forEach(card => {
        const cNum = Number(card.dataset.mtCase);
        card.classList.remove('is-winner', 'is-wrong', 'clickable');
        if (mode === 'demo' && step >= 3 && cNum === p.winCase) {
          card.classList.add('is-winner');
        }
        if (mode === 'diy') {
          if (step === 1) card.classList.add('clickable');
          if (step >= 2 && cNum === p.winCase) card.classList.add('is-winner');
        }
      });

      if (mode === 'diy' && step === 2) {
        diyThetaEl.hidden = false;
        diyThetaEl.innerHTML = '';
        shuffledThetaOpts.forEach(opt => {
          const btn = document.createElement('button');
          btn.className = 'diy-choice-btn';
          btn.innerHTML = '<code>' + opt + '</code>';
          btn.addEventListener('click', () => {
            if (opt === p.theta) {
              step = 3;
              render();
              setStatus(
                'Solved! <code>' + p.eq.split('   ')[0] + '</code> belongs to <strong><code>' + p.theta + '</code></strong>.',
                'عاش! حل المعادلة <code>' + p.eq.split('   ')[0] + '</code> هو <strong><code>' + p.theta + '</code></strong>.',
                'ok'
              );
            } else {
              btn.classList.add('is-bad');
              setStatus(
                'Check the winning Case ' + p.winCase + ' formula above and plug in your a, b, d values!',
                'راجع معادلة الحالة ' + p.winCase + ' الفائزة فوق وعوض بقيم a و b و d!',
                'err'
              );
            }
          });
          diyThetaEl.appendChild(btn);
        });
      } else {
        diyThetaEl.hidden = true;
      }
    }

    function demoStep() {
      if (mode !== 'demo' || step >= 3) return;
      const p = currentProblem;
      const bd = Math.pow(p.b, p.d);
      const sym = cmpSymbol(p.a, bd);
      step++;
      render();
      if (step === 1) {
        setStatus(
          'Step 1: Read parameters directly from the recurrence → <code>a = ' + p.a + '</code>, <code>b = ' + p.b + '</code>, <code>d = ' + p.d + '</code>.',
          'الخطوة 1: استخرجنا القيم مباشرة من المعادلة ← <code>a = ' + p.a + '</code>، <code>b = ' + p.b + '</code>، <code>d = ' + p.d + '</code>.'
        );
      } else if (step === 2) {
        setStatus(
          'Step 2: Compute <code>bᵈ = ' + p.b + '^' + p.d + ' = ' + bd + '</code> and compare: <code>a (' + p.a + ') ' + sym + ' bᵈ (' + bd + ')</code>.',
          'الخطوة 2: حسبنا <code>bᵈ = ' + p.b + '^' + p.d + ' = ' + bd + '</code> وقارنا: <code>a (' + p.a + ') ' + sym + ' bᵈ (' + bd + ')</code>.'
        );
      } else if (step === 3) {
        setStatus(
          'Step 3: <strong>Case ' + p.winCase + '</strong> wins! Final complexity: <strong><code>' + p.theta + '</code></strong>.',
          'الخطوة 3: <strong>الحالة ' + p.winCase + '</strong> هي اللي تفوز! النتيجة النهائية: <strong><code>' + p.theta + '</code></strong>.',
          'ok'
        );
      }
    }

    btnCheck.addEventListener('click', () => {
      const p = currentProblem;
      const a = Number(inA.value);
      const b = Number(inB.value);
      const d = Number(inD.value);
      if (a === p.a && b === p.b && d === p.d) {
        step = 1;
        render();
        setStatus(
          'Correct! <code>a = ' + p.a + ', b = ' + p.b + ', d = ' + p.d + '</code> so <code>bᵈ = ' + Math.pow(p.b, p.d) + '</code>. Now click the winning <strong>Case 1, 2, or 3</strong> card below!',
          'صح عليك! <code>a = ' + p.a + ', b = ' + p.b + ', d = ' + p.d + '</code> يعني <code>bᵈ = ' + Math.pow(p.b, p.d) + '</code>. الحين اضغط على بطاقة <strong>الحالة الفائزة (1 أو 2 أو 3)</strong> تحت!',
          'ok'
        );
      } else {
        setStatus(
          'Not quite! Look closely at <code>a·T(n/b) + nᵈ</code> in the banner above and check your numbers.',
          'انتبه! راجع صيغة <code>a·T(n/b) + nᵈ</code> بالمعادلة فوق وتأكد من الأرقام الثلاثة.',
          'err'
        );
      }
    });

    caseCards.forEach(card => {
      card.addEventListener('click', () => {
        if (mode !== 'diy' || step !== 1) return;
        const p = currentProblem;
        const chosen = Number(card.dataset.mtCase);
        if (chosen === p.winCase) {
          step = 2;
          render();
          setStatus(
            'Right! Case ' + p.winCase + ' applies. Now pick the exact final <code>Θ(...)</code> answer below.',
            'ممتاز! الحالة ' + p.winCase + ' هي الصح. الحين اختر النتيجة النهائية <code>Θ(...)</code> تحت.',
            'ok'
          );
        } else {
          card.classList.add('is-wrong');
          setStatus(
            'Compare <code>a = ' + p.a + '</code> vs <code>bᵈ = ' + Math.pow(p.b, p.d) + '</code> carefully and pick again!',
            'قارن <code>a = ' + p.a + '</code> مع <code>bᵈ = ' + Math.pow(p.b, p.d) + '</code> بهدوء وجرب مرة ثانية!',
            'err'
          );
        }
      });
    });

    function reset(isRandom) {
      step = 0;
      inA.value = '';
      inB.value = '';
      inD.value = '';
      shuffledThetaOpts = fisherYates(currentProblem.thetaOpts);
      render();
      if (isRandom) {
        if (mode === 'demo') {
          setStatus(
            'Fresh random recurrence generated! Press <strong>Next Step</strong> to trace <code>a, b, d</code> and find the winning case.',
            'ولدنا لك معادلة عشوائية جديدة! اضغط <strong>الخطوة الجاية</strong> عشان نطلع <code>a, b, d</code> ونشوف الحالة الفائزة.'
          );
        } else {
          setStatus(
            'Fresh random recurrence generated! Type <code>a</code>, <code>b</code>, and <code>d</code> from the banner above, then press <strong>Check a, b, d</strong>.',
            'ولدنا لك معادلة عشوائية جديدة! اكتب قيم <code>a</code> و <code>b</code> و <code>d</code> من المعادلة فوق واضغط <strong>تحقق من a, b, d</strong>.'
          );
        }
      } else if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Next Step</strong> to extract <code>a, b, d</code>, compare <code>a</code> vs <code>bᵈ</code>, and light up the winning Master Theorem case.',
          'وضع العرض: اضغط <strong>الخطوة الجاية</strong> عشان نطلع <code>a, b, d</code> ونقارن <code>a</code> مع <code>bᵈ</code> ونحدد الحالة الفائزة.'
        );
      } else {
        setStatus(
          'Try by Hand Mode: Type <code>a</code>, <code>b</code>, and <code>d</code> from the recurrence above, then press <strong>Check a, b, d</strong>.',
          'وضع التجربة بيدك: اكتب قيم <code>a</code> و <code>b</code> و <code>d</code> من المعادلة فوق، واضغط <strong>تحقق من a, b, d</strong>.'
        );
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mtMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset(false);
    }));
    presetSel.addEventListener('change', () => {
      currentProblem = PRESETS[presetSel.value];
      reset(false);
    });
    if (btnRand) {
      btnRand.addEventListener('click', () => {
        currentProblem = genRandomRecurrence();
        reset(true);
      });
    }
    btnStep.addEventListener('click', demoStep);
    btnReset.addEventListener('click', () => reset(false));
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });
    reset();
  })();

  /* ==================== 3. MATHEMATICAL INDUCTION PROOF-STEP BUILDER ==================== */
  (function initInductionBuilder() {
    const presetSel = document.getElementById('ind-preset');
    const slotsEl = document.getElementById('ind-slots');
    const bankEl = document.getElementById('ind-bank');
    const statusEl = document.getElementById('ind-status');
    const btnStep = document.getElementById('ind-btn-step');
    const btnShuffle = document.getElementById('ind-btn-shuffle');
    const btnReset = document.getElementById('ind-btn-reset');
    const modeBtns = document.querySelectorAll('[data-ind-mode]');
    if (!presetSel || !slotsEl) return;

    const STAGE_TITLES = [
      { en: 'Stage 1 · Base Case', ar: 'المرحلة 1 · حالة الأساس (Base Case)' },
      { en: 'Stage 2 · Inductive Hypothesis (IH)', ar: 'المرحلة 2 · فرضية الاستقراء (IH)' },
      { en: 'Stage 3 · Inductive Step → Q.E.D.', ar: 'المرحلة 3 · خطوة الاستقراء ← الإثبات' }
    ];

    const PROOFS = {
      hanoi: {
        stages: [
          {
            en: 'For <code>n = 1</code>: Given <code>T(1) = 1</code>. Formula gives <code>2¹ − 1 = 1</code>. Base case holds!',
            ar: 'عند <code>n = 1</code>: معطى <code>T(1) = 1</code>، وبالمعادلة <code>2¹ − 1 = 1</code>. حالة الأساس صحيحة!'
          },
          {
            en: 'Assume <code>T(n − 1) = 2ⁿ⁻¹ − 1</code> holds for some integer <code>n ≥ 2</code>.',
            ar: 'نفرض إن <code>T(n − 1) = 2ⁿ⁻¹ − 1</code> صحيحة لعدد <code>n ≥ 2</code>.'
          },
          {
            en: 'Substitute IH: <code>T(n) = 2(2ⁿ⁻¹ − 1) + 1 = 2ⁿ − 2 + 1 = 2ⁿ − 1</code>. Q.E.D.!',
            ar: 'نعوض الفرضية: <code>T(n) = 2(2ⁿ⁻¹ − 1) + 1 = 2ⁿ − 2 + 1 = 2ⁿ − 1</code>. وهو المطلوب!'
          }
        ],
        trap: {
          en: 'Trap: Assume <code>T(n) = 2ⁿ − 1</code> directly for <code>n</code> (circular reasoning!).',
          ar: 'فخ: نفترض إن <code>T(n) = 2ⁿ − 1</code> صح مباشرة عند <code>n</code> (هذا خطأ دائري!).'
        }
      },
      gauss: {
        stages: [
          {
            en: 'For <code>n = 1</code>: Left side is <code>1</code>. Right side is <code>1(1 + 1) / 2 = 1</code>. Base case holds!',
            ar: 'عند <code>n = 1</code>: الطرف الأيسر <code>1</code>، والأيمن <code>1(1 + 1) / 2 = 1</code>. حالة الأساس صحيحة!'
          },
          {
            en: 'Assume <code>1 + 2 + ... + (n − 1) = (n − 1)n / 2</code> holds for <code>n − 1</code>.',
            ar: 'نفرض إن <code>1 + 2 + ... + (n − 1) = (n − 1)n / 2</code> صحيحة عند <code>n − 1</code>.'
          },
          {
            en: 'Add <code>n</code> to IH: <code>(n − 1)n / 2 + n = n(n − 1 + 2) / 2 = n(n + 1) / 2</code>. Q.E.D.!',
            ar: 'نضيف <code>n</code> للفرضية: <code>(n − 1)n / 2 + n = n(n − 1 + 2) / 2 = n(n + 1) / 2</code>. وهو المطلوب!'
          }
        ],
        trap: {
          en: 'Trap: Plug in <code>n = 2</code> and <code>n = 3</code> and stop (examples alone never prove all <code>n</code>!).',
          ar: 'فخ: نعوض <code>n = 2</code> و <code>n = 3</code> ونوقف (أمثلة بس ما تثبت لكل <code>n</code>!).'
        }
      }
    };

    let mode = 'demo';
    let filled = 0; // 0..3
    let cardOrder = [2, 0, 3, 1];

    function shuffleProofCards(prevOrder) {
      let next;
      let tries = 0;
      do {
        next = fisherYates([0, 1, 2, 3]);
        const realOrder = next.filter(x => x !== 3).join(',');
        const sameAsPrev = prevOrder && next.join(',') === prevOrder.join(',');
        tries++;
        if (realOrder !== '0,1,2' && !sameAsPrev) return next;
      } while (tries < 50);
      return [2, 0, 3, 1];
    }

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }

    function render() {
      const proof = PROOFS[presetSel.value];
      slotsEl.innerHTML = '';
      for (let i = 0; i < 3; i++) {
        const slot = document.createElement('div');
        slot.className = 'proof-slot';
        if (i < filled) slot.classList.add('is-filled');
        else if (i === filled) slot.classList.add('is-current');
        const body = i < filled
          ? '<div class="proof-slot-body">' + t(proof.stages[i].en, proof.stages[i].ar) + '</div>'
          : '<div class="proof-placeholder">' + t('Waiting for this proof stage…', 'بانتظار هذه المرحلة من الإثبات…') + '</div>';
        slot.innerHTML = '<div class="proof-slot-title">' + t(STAGE_TITLES[i].en, STAGE_TITLES[i].ar) + '</div>' + body;
        slotsEl.appendChild(slot);
      }

      if (mode === 'diy' && filled < 3) {
        bankEl.hidden = false;
        bankEl.innerHTML = '';
        cardOrder.forEach(idx => {
          const isTrap = idx === 3;
          const item = isTrap ? proof.trap : proof.stages[idx];
          const btn = document.createElement('button');
          btn.className = 'proof-card-btn';
          const alreadyUsed = !isTrap && idx < filled;
          if (alreadyUsed) {
            btn.classList.add('used');
            btn.disabled = true;
          }
          btn.innerHTML = t(item.en, item.ar);
          btn.addEventListener('click', () => {
            if (alreadyUsed) return;
            if (!isTrap && idx === filled) {
              filled++;
              render();
              if (filled < 3) {
                setStatus(
                  'Locked Stage ' + filled + '! Now pick the card for <strong>' + STAGE_TITLES[filled].en + '</strong>.',
                  'تم تثبيت المرحلة ' + filled + '! الحين اختر بطاقة <strong>' + STAGE_TITLES[filled].ar + '</strong>.',
                  'ok'
                );
              } else {
                setStatus(
                  'Q.E.D.! You assembled all 3 stages of a complete Mathematical Induction proof.',
                  'وهو المطلوب! ركّبت المراحل الثلاث لإثبات استقراء رياضي كامل بدون أي خطأ.',
                  'ok'
                );
              }
            } else {
              btn.classList.add('wrong-flash');
              setTimeout(() => btn.classList.remove('wrong-flash'), 550);
              setStatus(
                isTrap
                  ? 'Watch out — that card is an invalid proof trap! Pick the valid card for ' + STAGE_TITLES[filled].en + '.'
                  : 'Out of order! Right now we need <strong>' + STAGE_TITLES[filled].en + '</strong>.',
                isTrap
                  ? 'انتبه — هذه البطاقة فخ رياضي مو صحيح! اختر البطاقة الصحيحة لـ ' + STAGE_TITLES[filled].ar + '.'
                  : 'الترتيب مو صح! الحين نحتاج <strong>' + STAGE_TITLES[filled].ar + '</strong>.',
                'err'
              );
            }
          });
          bankEl.appendChild(btn);
        });
      } else {
        bankEl.hidden = true;
      }

      btnStep.disabled = mode === 'diy' || filled >= 3;
    }

    function demoStep() {
      if (mode !== 'demo' || filled >= 3) return;
      filled++;
      render();
      if (filled < 3) {
        setStatus(
          'Revealed <strong>' + STAGE_TITLES[filled - 1].en + '</strong>. Press <strong>Reveal Next Stage</strong> to continue.',
          'عرضنا <strong>' + STAGE_TITLES[filled - 1].ar + '</strong>. اضغط <strong>اعرض المرحلة الجاية</strong> عشان نكمل.'
        );
      } else {
        setStatus(
          'Proof complete (Q.E.D.)! Switch to <strong>Try by Hand</strong> to assemble the proof yourself.',
          'اكتمل الإثبات! حوّل إلى <strong>جرّب بيدك</strong> وركّب خطوات الإثبات بنفسك.',
          'ok'
        );
      }
    }

    function reset() {
      filled = 0;
      cardOrder = shuffleProofCards();
      render();
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Reveal Next Stage</strong> to step through Base Case → Inductive Hypothesis → Inductive Step.',
          'وضع العرض: اضغط <strong>اعرض المرحلة الجاية</strong> عشان تمشي على حالة الأساس ← الفرضية ← خطوة الاستقراء.'
        );
      } else {
        setStatus(
          'Try by Hand Mode: Cards were freshly shuffled! Click the correct card below for <strong>Stage 1 · Base Case</strong> (watch out for the trap card!).',
          'وضع التجربة بيدك: خلطنا البطاقات من جديد! اضغط على البطاقة الصح تحت لـ <strong>المرحلة 1 · حالة الأساس</strong> (وانتبه من البطاقة الفخ!).'
        );
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.indMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    presetSel.addEventListener('change', reset);
    btnStep.addEventListener('click', demoStep);
    if (btnShuffle) {
      btnShuffle.addEventListener('click', () => {
        if (mode !== 'diy') {
          mode = 'diy';
          modeBtns.forEach(x => x.classList.toggle('active', x.dataset.indMode === 'diy'));
          filled = 0;
          cardOrder = shuffleProofCards();
          render();
          setStatus(
            'Switched to Try by Hand & shuffled the proof cards! Pick <strong>Stage 1 · Base Case</strong> below.',
            'حولنا لوضع التجربة بيدك وخلطنا البطاقات! اختر <strong>المرحلة 1 · حالة الأساس</strong> تحت.'
          );
          return;
        }
        if (filled >= 3) filled = 0;
        cardOrder = shuffleProofCards(cardOrder);
        render();
        setStatus(
          'Cards reshuffled with Fisher-Yates! Pick the card for <strong>' + STAGE_TITLES[filled].en + '</strong>.',
          'خلطنا البطاقات من جديد! الحين اختر بطاقة <strong>' + STAGE_TITLES[filled].ar + '</strong>.'
        );
      });
    }
    btnReset.addEventListener('click', reset);
    window.addEventListener('workshop:lang', () => {
      render();
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });
    reset();
  })();

  /* ==================== 4. BILINGUAL INSTANT-GRADED MCQs ==================== */
  document.querySelectorAll('.mcq-card').forEach(card => {
    const ans = card.dataset.ans;
    const fb = card.querySelector('.mcq-fb');
    const btns = card.querySelectorAll('.mcq-opt');
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (card.dataset.done === '1') return;
        card.dataset.done = '1';
        const ok = btn.dataset.opt === ans;
        btns.forEach(b => {
          b.disabled = true;
          if (b.dataset.opt === ans) b.classList.add('is-ok');
        });
        if (!ok) btn.classList.add('is-bad');
        fb.className = 'mcq-fb show ' + (ok ? 'ok' : 'bad');
      });
    });
  });
})();
