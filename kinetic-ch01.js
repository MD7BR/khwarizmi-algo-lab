/* ==========================================================================
   CPCS 324 — Kinetic Algorithm Stage Engine (Ch 01)
   Dual-Mode: Smooth Animated Entity Motion + Direct Drag-and-Drop Manipulation
   Bilingual (English + Gulf Arabic)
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
      en: ['Input Size (n)', 'Total number of elements in the array or characters in the text T.'],
      ar: ['حجم المدخلات (n)', 'عدد العناصر الكلي بالمصفوفة أو عدد الحروف بالنص T.']
    },
    'm': {
      en: ['Pattern Length / Table Size (m)', 'Length of the search pattern P in string matching, or total number of slots in a Hash Table.'],
      ar: ['طول النمط أو حجم الجدول (m)', 'طول الكلمة اللي قاعد تدور عليها P، أو عدد الخانات الكلي بـ Hash Table.']
    },
    'k': {
      en: ['Matched Suffix Count (k)', 'Number of characters already matched from right to left before hitting a mismatch in Boyer-Moore.'],
      ar: ['عدد الحروف المتطابقة (k)', 'كم حرف تطابق من اليمين لليسار قبل ما يطلع اختلاف بـ Boyer-Moore.']
    },
    't(c)': {
      en: ['Shift Table Entry t(c)', 'How many slots to slide the pattern right when the rightmost aligned text character is c.'],
      ar: ['قيمة الإزاحة t(c)', 'كم خانة تحرك النمط لليمين لما يكون الحرف المقابل لآخر النمط هو c.']
    },
    'd1': {
      en: ['Bad-Symbol Shift (d₁)', 'max(t₁(c) − k, 1): shift suggested by the mismatched text character c, adjusted for k already-matched chars.'],
      ar: ['إزاحة الحرف الغلط (d₁)', 'max(t₁(c) − k, 1): الإزاحة اللي يقترحها الحرف اللي ما تطابق بعد ما نطرح k.']
    },
    'd2': {
      en: ['Good-Suffix Shift (d₂)', 'Shift suggested by aligning the already-matched suffix of length k with another matching occurrence in P.'],
      ar: ['إزاحة الجزء المتطابق (d₂)', 'الإزاحة اللي تطابق الجزء اللي نجح من اليمين مع تكرار ثاني له داخل النمط P.']
    },
    'alpha': {
      en: ['Load Factor (α = n / m)', 'Ratio of stored keys n to table slots m. Controls average probe/chain length in Hashing.'],
      ar: ['معامل الامتلاء (α = n / m)', 'نسبة المفاتيح المخزنة n إلى عدد خانات الجدول m، وهو اللي يحدد سرعة البحث.']
    },
    'D[j]': {
      en: ['Distribution Array D[j]', 'First stores frequency of value (l + j), then prefix sums giving the 1-based last index in sorted output S.'],
      ar: ['مصفوفة التوزيع D[j]', 'بالبداية تخزن تكرار كل رقم، وبعد الجمع التراكمي تعطيك آخر مكان للرقم بالمصفوفة المرتبة S.']
    },
    'h(x)': {
      en: ['Hash Function h(x)', 'Maps search key x directly to a table index in 0 .. m−1 (e.g., x mod m).'],
      ar: ['دالة التجزئة h(x)', 'تحول المفتاح x مباشرة إلى رقم خانة بالجدول من 0 إلى m−1 مثل x mod m.']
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

  /* ==================== 1. HORSPOOL KINETIC SLIDING-WINDOW STAGE ==================== */
  (function initHorspoolStage() {
    let TEXT = 'JIM_SAW_ME_IN_A_BARBERSHOP';
    let PAT = 'BARBER';
    let M = PAT.length;
    let SHIFT = {};
    let PREFIX_CHARS = []; // Unique chars in P[0..m-2] in first-appearance order (no order spoiler!)
    const CELL_STEP = 40; // 36px width + 4px gap

    const textRow = document.getElementById('hp-text-row');
    const patStrip = document.getElementById('hp-pat-strip');
    const caliper = document.getElementById('hp-caliper');
    const shiftLiveEl = document.getElementById('hp-shift-live');
    const phasePills = document.querySelectorAll('[data-hp-pill]');
    const statusEl = document.getElementById('hp-status');
    const btnStep = document.getElementById('hp-btn-step');
    const btnSkip = document.getElementById('hp-btn-skip');
    const btnPlay = document.getElementById('hp-btn-play');
    const btnRand = document.getElementById('hp-btn-rand');
    const btnReset = document.getElementById('hp-btn-reset');
    const customTextIn = document.getElementById('hp-custom-text');
    const customPatIn = document.getElementById('hp-custom-pat');
    const btnApply = document.getElementById('hp-btn-apply');
    const modeBtns = document.querySelectorAll('[data-hp-mode]');

    if (!textRow || !patStrip) return;

    function buildShiftTable(pat) {
      const tbl = {};
      const m = pat.length;
      for (let j = 0; j < m - 1; j++) {
        tbl[pat[j]] = m - 1 - j;
      }
      return tbl;
    }

    function getUniquePrefixChars(pat) {
      const seen = new Set();
      const out = [];
      for (let j = 0; j < pat.length - 1; j++) {
        if (!seen.has(pat[j])) {
          seen.add(pat[j]);
          out.push(pat[j]);
        }
      }
      return out;
    }

    const shiftOf = ch => (SHIFT[ch] !== undefined ? SHIFT[ch] : M);

    let mode = 'demo'; // 'demo' | 'diy'
    let phase = 'table'; // 'table' | 'slide'
    let tableStep = 0; // 0..M in demo Phase 1
    let builtShift = {}; // Partial shift table during demo Phase 1
    let otherBuilt = false;
    let activeBuildChar = null;
    let alignPos = 0;  // left index of pattern
    let cmpOffset = M - 1; // comparing index inside pattern (right-to-left)
    let awaitingShift = false;
    let done = false;
    let playTimer = null;

    function updatePhasePills() {
      phasePills.forEach(pill => {
        const p = pill.dataset.hpPill;
        pill.classList.remove('is-active', 'is-done');
        if (phase === 'table') {
          if (p === 'table') pill.classList.add('is-active');
        } else {
          if (p === 'table') pill.classList.add('is-done');
          if (p === 'slide') pill.classList.add('is-active');
        }
      });
    }

    function renderShiftBar() {
      if (!shiftLiveEl) return;
      shiftLiveEl.innerHTML = '';

      const head = document.createElement('span');
      head.style.cssText = 'color:var(--brass-bright);font-weight:600;margin-inline-end:4px;';
      head.textContent = 'P = ' + PAT + ' (m=' + M + ')';
      shiftLiveEl.appendChild(head);

      if (mode === 'diy' && phase === 'table') {
        PREFIX_CHARS.forEach(ch => {
          const pill = document.createElement('span');
          pill.className = 'hp-shift-pill';
          const lbl = document.createElement('span');
          lbl.textContent = 't(' + ch + ') =';
          const inp = document.createElement('input');
          inp.type = 'number';
          inp.min = '1';
          inp.max = String(M);
          inp.placeholder = '?';
          inp.className = 'hp-shift-input';
          inp.dataset.key = ch;
          inp.setAttribute('aria-label', 'Shift for ' + ch);
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') checkShiftInputs(); });
          pill.appendChild(lbl);
          pill.appendChild(inp);
          shiftLiveEl.appendChild(pill);
        });

        const otherPill = document.createElement('span');
        otherPill.className = 'hp-shift-pill';
        const otherLbl = document.createElement('span');
        otherLbl.textContent = 'Other =';
        const otherInp = document.createElement('input');
        otherInp.type = 'number';
        otherInp.min = '1';
        otherInp.max = String(M);
        otherInp.placeholder = '?';
        otherInp.className = 'hp-shift-input';
        otherInp.dataset.key = '__OTHER__';
        otherInp.setAttribute('aria-label', 'Shift for Other characters');
        otherInp.addEventListener('keydown', e => { if (e.key === 'Enter') checkShiftInputs(); });
        otherPill.appendChild(otherLbl);
        otherPill.appendChild(otherInp);
        shiftLiveEl.appendChild(otherPill);
        return;
      }

      if (mode === 'demo' && phase === 'table') {
        PREFIX_CHARS.forEach(ch => {
          const pill = document.createElement('span');
          const isCur = activeBuildChar === ch;
          pill.className = 'hp-shift-pill' + (isCur ? ' is-building' : '');
          const val = builtShift[ch] !== undefined ? builtShift[ch] : '?';
          pill.innerHTML = 't(' + ch + ') = <strong>' + val + '</strong>';
          shiftLiveEl.appendChild(pill);
        });
        const otherPill = document.createElement('span');
        otherPill.className = 'hp-shift-pill' + (activeBuildChar === '__OTHER__' ? ' is-building' : '');
        otherPill.innerHTML = 'Other = <strong>' + (otherBuilt ? M : '?') + '</strong>';
        shiftLiveEl.appendChild(otherPill);
        return;
      }

      // Completed Shift Table (Phase 2 in both modes)
      const entries = Object.keys(SHIFT).sort((a, b) => SHIFT[a] - SHIFT[b]);
      entries.forEach(ch => {
        const pill = document.createElement('span');
        pill.className = 'hp-shift-pill';
        pill.innerHTML = 't(' + ch + ') = <strong>' + SHIFT[ch] + '</strong>';
        shiftLiveEl.appendChild(pill);
      });
      const otherPill = document.createElement('span');
      otherPill.className = 'hp-shift-pill';
      otherPill.innerHTML = 'Other = <strong>' + M + '</strong>';
      shiftLiveEl.appendChild(otherPill);
    }

    let textCells = [];
    let patCells = [];

    function rebuildTrack() {
      M = PAT.length;
      SHIFT = buildShiftTable(PAT);
      PREFIX_CHARS = getUniquePrefixChars(PAT);

      textRow.innerHTML = '';
      textCells = [];
      for (let i = 0; i < TEXT.length; i++) {
        const c = document.createElement('div');
        c.className = 'hp-cell';
        c.innerHTML = '<span>' + TEXT[i] + '</span><span class="idx">' + i + '</span>';
        textRow.appendChild(c);
        textCells.push(c);
      }

      patStrip.innerHTML = '';
      patCells = [];
      for (let j = 0; j < M; j++) {
        const p = document.createElement('div');
        p.className = 'hp-pcell';
        p.innerHTML = '<span>' + PAT[j] + '</span><span class="pidx">' + j + '</span>';
        patStrip.appendChild(p);
        patCells.push(p);
      }
    }

    function simulateHorspool(text, pat) {
      const m = pat.length;
      const tbl = buildShiftTable(pat);
      let pos = 0;
      let shifts = 0;
      while (pos + m <= text.length) {
        let j = m - 1;
        while (j >= 0 && text[pos + j] === pat[j]) j--;
        if (j < 0) return { found: true, shifts, matchPos: pos };
        const pivot = text[pos + m - 1];
        const s = tbl[pivot] !== undefined ? tbl[pivot] : m;
        pos += s;
        shifts++;
      }
      return { found: false, shifts, matchPos: -1 };
    }

    const PAT_POOL = [
      'BREAD', 'SEARCH', 'SORTED', 'TABLES', 'MATRIX', 'GRAPH',
      'QUEUE', 'STACK', 'HEAPS', 'NODES', 'TREES', 'SHIFT',
      'PROBE', 'CODES', 'LOOPS', 'BYTES', 'CACHE', 'INDEX',
      'STONE', 'PAPER', 'CLOCK', 'SCALE', 'WHEEL', 'TRAIN',
      'CLOUD', 'BANANA', 'LEADER', 'MARKER'
    ];
    const FILLER_WORDS = [
      'WE', 'SAW', 'THE', 'NEW', 'BIG', 'OLD', 'FAST', 'RUN',
      'MAP', 'KEY', 'DATA', 'CODE', 'LAB', 'TEST', 'PATH', 'NODE',
      'SORT', 'FIND', 'SCAN', 'HASH', 'LOOP', 'TIME', 'STEP', 'GRID'
    ];

    function generateRandomHorspool() {
      const candidates = PAT_POOL.filter(p => p !== PAT);
      for (let attempt = 0; attempt < 200; attempt++) {
        const pat = candidates[Math.floor(Math.random() * candidates.length)];
        const m = pat.length;
        const parts = [];
        let len = 0;
        const targetPrefix = 11 + Math.floor(Math.random() * 8);
        while (len < targetPrefix) {
          let w;
          if (Math.random() < 0.35) {
            const ch = pat[Math.floor(Math.random() * (m - 1))];
            const last = pat[m - 1];
            w = (Math.random() < 0.5 ? ch + 'X' + last : 'A' + ch + pat[0]);
          } else {
            w = FILLER_WORDS[Math.floor(Math.random() * FILLER_WORDS.length)];
          }
          if (w === pat) continue;
          parts.push(w);
          len += w.length + 1;
        }
        const suffix = Math.random() < 0.65 ? '_' + FILLER_WORDS[Math.floor(Math.random() * FILLER_WORDS.length)] : '';
        const text = (parts.join('_') + '_' + pat + suffix).slice(0, 30);
        if (text.indexOf(pat) === -1) continue;
        const sim = simulateHorspool(text, pat);
        if (sim.found && sim.shifts >= 2 && sim.shifts <= 4) {
          return { text, pat };
        }
      }
      return { text: 'FIND_THE_FAST_SEARCH_PATH', pat: 'SEARCH' };
    }

    function clearHighlights() {
      textCells.forEach(c => c.classList.remove('is-match', 'is-mismatch', 'is-pivot'));
      patCells.forEach(p => p.classList.remove('is-match', 'is-mismatch', 'is-scan', 'is-ignored'));
    }

    function positionEntities() {
      patStrip.style.transform = 'translateX(' + (alignPos * CELL_STEP) + 'px)';
      const pointerIdx = Math.max(0, Math.min(TEXT.length - 1, alignPos + cmpOffset));
      caliper.style.transform = 'translateX(' + (pointerIdx * CELL_STEP) + 'px)';
      caliper.style.opacity = phase === 'slide' ? '1' : '0.3';
      if (phase === 'slide') {
        textCells[alignPos + M - 1]?.classList.add('is-pivot');
      }
    }

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }

    function refreshStatusLang() {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    }
    window.addEventListener('workshop:lang', refreshStatusLang);

    function syncControls() {
      updatePhasePills();
      patStrip.classList.toggle('draggable', mode === 'diy' && phase === 'slide' && !done);
      if (mode === 'demo') {
        btnStep.disabled = done;
        btnStep.innerHTML = '<span data-en-only>Next Step</span><span data-ar-only>الخطوة الجاية</span>';
        btnPlay.disabled = done;
        if (btnSkip) {
          btnSkip.disabled = phase === 'slide';
          btnSkip.innerHTML = '<span data-en-only>Skip to Sliding</span><span data-ar-only>تخطي للبحث</span>';
        }
      } else {
        btnPlay.disabled = true;
        if (phase === 'table') {
          btnStep.disabled = false;
          btnStep.innerHTML = '<span data-en-only>Check Shift Table</span><span data-ar-only>تحقق من جدول الإزاحة</span>';
          if (btnSkip) {
            btnSkip.disabled = false;
            btnSkip.innerHTML = '<span data-en-only>Skip to Drag</span><span data-ar-only>تخطي للسحب</span>';
          }
        } else {
          btnStep.disabled = true;
          btnStep.innerHTML = '<span data-en-only>Next Step</span><span data-ar-only>الخطوة الجاية</span>';
          if (btnSkip) {
            btnSkip.disabled = true;
            btnSkip.innerHTML = '<span data-en-only>Skip to Drag</span><span data-ar-only>تخطي للسحب</span>';
          }
        }
      }
    }

    function setupDiyAlignment(isInitial, prefixMsg) {
      clearHighlights();
      if (TEXT.slice(alignPos, alignPos + M) === PAT) {
        done = true;
        cmpOffset = 0;
        positionEntities();
        syncControls();
        for (let j = 0; j < M; j++) {
          textCells[alignPos + j].classList.add('is-match');
          patCells[j].classList.add('is-match');
        }
        setStatus(
          'Exact match <code>' + PAT + '</code> found at index <code>' + alignPos + '</code>!',
          'لقينا التطابق الكامل <code>' + PAT + '</code> عند خانة <code>' + alignPos + '</code>!',
          'ok'
        );
        return;
      }
      cmpOffset = M - 1;
      while (cmpOffset >= 0 && TEXT[alignPos + cmpOffset] === PAT[cmpOffset]) {
        textCells[alignPos + cmpOffset].classList.add('is-match');
        patCells[cmpOffset].classList.add('is-match');
        cmpOffset--;
      }
      textCells[alignPos + cmpOffset].classList.add('is-mismatch');
      patCells[cmpOffset].classList.add('is-mismatch');
      positionEntities();
      const pivotChar = TEXT[alignPos + M - 1];
      const s = shiftOf(pivotChar);
      awaitingShift = true;
      if (alignPos + s + M > TEXT.length) {
        done = true;
        syncControls();
        setStatus(
          'Mismatch! Rightmost pivot is <code>' + pivotChar + '</code> with <code>t(' + pivotChar + ') = ' + s + '</code>, which slides past the end of the text → <code>' + PAT + '</code> is not in the text.',
          'اختلاف! آخر حرف مقابل <code>' + pivotChar + '</code> وإزاحته <code>t(' + pivotChar + ') = ' + s + '</code> تطلع برا نهاية النص → النمط <code>' + PAT + '</code> مو موجود بالنص.',
          'err'
        );
        return;
      }
      syncControls();
      if (isInitial) {
        const enLead = prefixMsg ? prefixMsg.en + ' ' : '';
        const arLead = prefixMsg ? prefixMsg.ar + ' ' : '';
        setStatus(
          enLead + '<strong>Phase 2 (Slide &amp; Match):</strong> Rightmost aligned text char is <code>' + pivotChar + '</code>. Check your Shift Table <code>t(' + pivotChar + ') = ' + s + '</code> and <strong>drag the ' + PAT + ' strip</strong> right by that exact shift!',
          arLead + '<strong>المرحلة 2 (السحب والمطابقة):</strong> آخر حرف مقابل للنمط هو <code>' + pivotChar + '</code>. شوف جدول الإزاحة <code>t(' + pivotChar + ') = ' + s + '</code> و<strong>اسحب شريط ' + PAT + ' لليمين</strong> بنفس عدد الخانات!',
          prefixMsg ? 'ok' : ''
        );
      } else {
        setStatus(
          'Correct shift! Now at index <code>' + alignPos + '</code>. Mismatch occurs, and the rightmost aligned text char is <code>' + pivotChar + '</code>. Drag the strip right by <code>t(' + pivotChar + ')</code>!',
          'إزاحة صحيحة! الحين عند خانة <code>' + alignPos + '</code>. طلع اختلاف وآخر حرف مقابل للنمط هو <code>' + pivotChar + '</code>. اسحب الشريط لليمين بمقدار <code>t(' + pivotChar + ')</code>!',
          'ok'
        );
      }
    }

    function enterSlidePhase(prefixMsg) {
      phase = 'slide';
      tableStep = M;
      builtShift = Object.assign({}, SHIFT);
      otherBuilt = true;
      activeBuildChar = null;
      alignPos = 0;
      cmpOffset = M - 1;
      awaitingShift = false;
      done = false;
      clearHighlights();
      renderShiftBar();
      positionEntities();
      syncControls();
      if (mode === 'demo') {
        setStatus(
          '<strong>Phase 2 (Sliding Window):</strong> Shift Table ready! Press <strong>Next Step</strong> or <strong>Auto-Play</strong> to watch the brass caliper glide right-to-left and slide by <code>t(c)</code>.',
          '<strong>المرحلة 2 (البحث والإزاحة):</strong> جدول الإزاحة جاهز! اضغط <strong>الخطوة الجاية</strong> أو <strong>تشغيل تلقائي</strong> وشوف المؤشر النحاسي يقارن من اليمين لليسار ويقفز بمقدار <code>t(c)</code>.',
          'ok'
        );
      } else {
        setupDiyAlignment(true, prefixMsg);
      }
    }

    function checkShiftInputs() {
      const inputs = Array.from(shiftLiveEl.querySelectorAll('.hp-shift-input'));
      let allOk = true;
      inputs.forEach(inp => {
        const key = inp.dataset.key;
        const expected = key === '__OTHER__' ? M : SHIFT[key];
        const raw = inp.value.trim();
        const ok = raw !== '' && Number(raw) === expected;
        inp.classList.toggle('is-ok', ok);
        inp.classList.toggle('is-bad', !ok);
        if (!ok) allOk = false;
      });
      if (!allOk) {
        setStatus(
          'Check the red boxes! Use <code>t(c) = m − 1 − j</code> for the rightmost <code>j ∈ [0 .. ' + (M - 2) + ']</code> (ignore last char <code>P[' + (M - 1) + ']</code>!), and <code>Other = m = ' + M + '</code>.',
          'شيك على الخانات الحمراء! استخدم <code>t(c) = m − 1 − j</code> لآخر ظهور للحرف داخل <code>j ∈ [0 .. ' + (M - 2) + ']</code> (تجاهل آخر حرف <code>P[' + (M - 1) + ']</code>!)، و<code>Other = m = ' + M + '</code>.',
          'err'
        );
        return;
      }
      enterSlidePhase({
        en: 'Shift Table 100% correct!',
        ar: 'جدول الإزاحة صح 100%!'
      });
    }

    function reset() {
      clearInterval(playTimer); playTimer = null;
      phase = 'table';
      tableStep = 0;
      builtShift = {};
      otherBuilt = false;
      activeBuildChar = null;
      alignPos = 0;
      cmpOffset = M - 1;
      awaitingShift = false;
      done = false;
      clearHighlights();
      renderShiftBar();
      positionEntities();
      syncControls();
      if (mode === 'demo') {
        setStatus(
          'Watch Mode — <strong>Phase 1 of 2 (Build Shift Table <code>t(c)</code>)</strong>: Press <strong>Next Step</strong> or <strong>Auto-Play</strong> to compute <code>t(c) = m − 1 − j</code> for <code>P[0 .. ' + (M - 2) + ']</code> and see why <code>P[' + (M - 1) + ']</code> is ignored.',
          'وضع العرض — <strong>المرحلة 1 من 2 (بناء جدول الإزاحة <code>t(c)</code>)</strong>: اضغط <strong>الخطوة الجاية</strong> أو <strong>تشغيل تلقائي</strong> وشوف كيف نحسب <code>t(c) = m − 1 − j</code> للحروف <code>P[0 .. ' + (M - 2) + ']</code> وليش نتجاهل آخر حرف <code>P[' + (M - 1) + ']</code>.'
        );
      } else {
        setStatus(
          'DIY Mode — <strong>Phase 1 of 2 (Build Shift Table <code>t(c)</code>)</strong>: Fill <code>t(c) = m − 1 − j</code> for each character in <code>P[0 .. ' + (M - 2) + ']</code> (ignore last char <code>P[' + (M - 1) + '] = ' + PAT[M - 1] + '</code>!) plus <code>Other</code>, then click <strong>Check Shift Table</strong>.',
          'وضع التجربة — <strong>المرحلة 1 من 2 (بناء جدول الإزاحة <code>t(c)</code>)</strong>: عبّ قيم <code>t(c) = m − 1 − j</code> لكل حرف في <code>P[0 .. ' + (M - 2) + ']</code> (انتبه تتجاهل آخر حرف <code>P[' + (M - 1) + '] = ' + PAT[M - 1] + '</code>!) مع <code>Other</code>، واضغط <strong>تحقق من جدول الإزاحة</strong>.'
        );
      }
    }

    function demoStep() {
      if (mode === 'diy' && phase === 'table') {
        checkShiftInputs();
        return;
      }
      if (done) return;

      // Phase 1: Step-by-step Shift Table construction
      if (phase === 'table') {
        if (tableStep < M - 1) {
          const j = tableStep;
          const ch = PAT[j];
          const val = M - 1 - j;
          const prev = builtShift[ch];
          builtShift[ch] = val;
          activeBuildChar = ch;
          clearHighlights();
          patCells[j].classList.add('is-scan');
          renderShiftBar();
          if (prev !== undefined) {
            setStatus(
              '<strong>Phase 1 (Shift Table):</strong> <code>j = ' + j + '</code>, <code>P[' + j + '] = \'' + ch + '\'</code> → <code>t(\'' + ch + '\') = ' + M + ' − 1 − ' + j + ' = ' + val + '</code> (overwrites older <code>' + prev + '</code> — rightmost index wins!).',
              '<strong>المرحلة 1 (جدول الإزاحة):</strong> <code>j = ' + j + '</code>، الحرف <code>P[' + j + '] = \'' + ch + '\'</code> ← <code>t(\'' + ch + '\') = ' + M + ' − 1 − ' + j + ' = ' + val + '</code> (يحدث القيمة القديمة <code>' + prev + '</code> لأن آخر ظهور من اليمين هو المعتمد!).'
            );
          } else {
            setStatus(
              '<strong>Phase 1 (Shift Table):</strong> <code>j = ' + j + '</code>, <code>P[' + j + '] = \'' + ch + '\'</code> → <code>t(\'' + ch + '\') = ' + M + ' − 1 − ' + j + ' = ' + val + '</code>.',
              '<strong>المرحلة 1 (جدول الإزاحة):</strong> <code>j = ' + j + '</code>، الحرف <code>P[' + j + '] = \'' + ch + '\'</code> ← <code>t(\'' + ch + '\') = ' + M + ' − 1 − ' + j + ' = ' + val + '</code>.'
            );
          }
          tableStep++;
          return;
        }
        if (tableStep === M - 1) {
          otherBuilt = true;
          activeBuildChar = '__OTHER__';
          clearHighlights();
          patCells[M - 1].classList.add('is-ignored');
          renderShiftBar();
          setStatus(
            '<strong>Phase 1 Complete:</strong> <code>P[' + (M - 1) + '] = \'' + PAT[M - 1] + '\'</code> is the <strong>LAST char</strong> — <strong>IGNORE it</strong> so shift is never <code>0</code>! All other chars get <code>Other = m = ' + M + '</code>. Next step starts <strong>Phase 2 (Sliding Window)</strong>!',
            '<strong>خلصنا المرحلة 1:</strong> الحرف <code>P[' + (M - 1) + '] = \'' + PAT[M - 1] + '\'</code> هو <strong>آخر حرف بالنمط</strong> — <strong>نتجاهله</strong> عشان الإزاحة ما تصير <code>0</code>! وباقي الحروف تاخذ <code>Other = m = ' + M + '</code>. الخطوة الجاية تبدأ <strong>المرحلة 2 (البحث والإزاحة)</strong>!',
            'ok'
          );
          tableStep++;
          return;
        }
        // Automatically transition into Phase 2 and execute first comparison
        phase = 'slide';
        activeBuildChar = null;
        clearHighlights();
        renderShiftBar();
        syncControls();
      }

      // Phase 2: Sliding Window & Right-to-Left Caliper
      if (awaitingShift) {
        const pivotChar = TEXT[alignPos + M - 1];
        const s = shiftOf(pivotChar);
        if (alignPos + s + M > TEXT.length) {
          done = true;
          clearInterval(playTimer); playTimer = null;
          syncControls();
          setStatus(
            'Shifting right by <code>t(' + pivotChar + ') = ' + s + '</code> passes the end of the text → Pattern <code>' + PAT + '</code> not found.',
            'الإزاحة بمقدار <code>t(' + pivotChar + ') = ' + s + '</code> تتعدى نهاية النص → النمط <code>' + PAT + '</code> مو موجود بالنص.',
            'err'
          );
          return;
        }
        alignPos += s;
        cmpOffset = M - 1;
        awaitingShift = false;
        clearHighlights();
        positionEntities();
        setStatus(
          'Slid pattern smoothly right by <code>t(' + pivotChar + ') = ' + s + '</code> → now aligned at index <code>' + alignPos + '</code>. Comparing right-to-left again.',
          'حركنا النمط لليمين بمقدار <code>t(' + pivotChar + ') = ' + s + '</code> → الحين واقف عند خانة <code>' + alignPos + '</code>. نرجع نقارن من اليمين لليسار.'
        );
        return;
      }

      const tIdx = alignPos + cmpOffset;
      positionEntities();
      const tc = TEXT[tIdx];
      const pc = PAT[cmpOffset];

      if (tc === pc) {
        textCells[tIdx].classList.add('is-match');
        patCells[cmpOffset].classList.add('is-match');
        if (cmpOffset === 0) {
          done = true;
          clearInterval(playTimer); playTimer = null;
          syncControls();
          setStatus(
            'Match found at index <code>' + alignPos + '</code>! Every character of <code>' + PAT + '</code> matched smoothly from right to left.',
            'لقينا التطابق عند خانة <code>' + alignPos + '</code>! كل حروف <code>' + PAT + '</code> تطابقت من اليمين لليسار.',
            'ok'
          );
          return;
        }
        setStatus(
          'Match at <code>T[' + tIdx + '] = ' + tc + '</code>! Caliper glides left to check index <code>' + (tIdx - 1) + '</code>.',
          'تطابق عند <code>T[' + tIdx + '] = ' + tc + '</code>! المؤشر يتحرك لليسار عشان يشيك خانة <code>' + (tIdx - 1) + '</code>.',
          'ok'
        );
        cmpOffset--;
      } else {
        textCells[tIdx].classList.add('is-mismatch');
        patCells[cmpOffset].classList.add('is-mismatch');
        const pivotChar = TEXT[alignPos + M - 1];
        const s = shiftOf(pivotChar);
        awaitingShift = true;
        setStatus(
          'Mismatch at <code>T[' + tIdx + '] = ' + tc + '</code> vs <code>' + pc + '</code>. Always look up the <strong>rightmost aligned text char</strong> <code>T[' + (alignPos + M - 1) + '] = ' + pivotChar + '</code> → shift <code>t(' + pivotChar + ') = ' + s + '</code>.',
          'اختلاف عند <code>T[' + tIdx + '] = ' + tc + '</code> مقابل <code>' + pc + '</code>. دايما نطالع <strong>آخر حرف مقابل للنمط</strong> <code>T[' + (alignPos + M - 1) + '] = ' + pivotChar + '</code> → الإزاحة <code>t(' + pivotChar + ') = ' + s + '</code>.',
          'err'
        );
      }
    }

    // Direct Manipulation Drag-and-Drop in DIY Mode (Phase 2 only)
    let dragging = false, startX = 0, startPosPx = 0;
    patStrip.addEventListener('pointerdown', e => {
      if (mode !== 'diy' || phase !== 'slide' || done) return;
      dragging = true;
      startX = e.clientX;
      startPosPx = alignPos * CELL_STEP;
      patStrip.classList.add('dragging');
      patStrip.setPointerCapture(e.pointerId);
    });
    patStrip.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const clamped = Math.max(0, Math.min((TEXT.length - M) * CELL_STEP, startPosPx + dx));
      patStrip.style.transform = 'translateX(' + clamped + 'px)';
    });
    patStrip.addEventListener('pointerup', e => {
      if (!dragging) return;
      dragging = false;
      patStrip.classList.remove('dragging');
      const dx = e.clientX - startX;
      const droppedPos = Math.round(Math.max(0, Math.min(TEXT.length - M, alignPos + dx / CELL_STEP)));
      const pivotChar = TEXT[alignPos + M - 1];
      const expectedShift = shiftOf(pivotChar);
      const expectedPos = alignPos + expectedShift;

      if (droppedPos === expectedPos) {
        alignPos = expectedPos;
        if (TEXT.slice(alignPos, alignPos + M) === PAT) {
          clearHighlights();
          done = true;
          cmpOffset = 0;
          positionEntities();
          syncControls();
          for (let j = 0; j < M; j++) {
            textCells[alignPos + j].classList.add('is-match');
            patCells[j].classList.add('is-match');
          }
          setStatus(
            'Spot on! You slid by <code>' + expectedShift + '</code> straight onto the exact match <code>' + PAT + '</code> at index <code>' + alignPos + '</code>!',
            'برافو عليك! حركته بمقدار <code>' + expectedShift + '</code> بالضبط ووصلت للتطابق الكامل <code>' + PAT + '</code> عند خانة <code>' + alignPos + '</code>!',
            'ok'
          );
        } else {
          setupDiyAlignment(false);
        }
      } else {
        positionEntities();
        setStatus(
          'Not quite — you shifted by <code>' + (droppedPos - alignPos) + '</code>. Look at the rightmost aligned text char <code>' + pivotChar + '</code>: the Shift Table gives <code>t(' + pivotChar + ') = ' + expectedShift + '</code>. Drag to index <code>' + expectedPos + '</code>!',
          'مو هذا المكان — انت حركته <code>' + (droppedPos - alignPos) + '</code>. طالع آخر حرف مقابل للنمط <code>' + pivotChar + '</code>: جدول الإزاحة يعطيك <code>t(' + pivotChar + ') = ' + expectedShift + '</code>. اسحبه لخانة <code>' + expectedPos + '</code>!',
          'err'
        );
      }
    });

    function applyCustomHorspool() {
      const rawText = (customTextIn?.value || '').trim().toUpperCase().replace(/\s+/g, '_');
      const rawPat = (customPatIn?.value || '').trim().toUpperCase().replace(/\s+/g, '_');
      if (!rawText || !rawPat) {
        setStatus(
          'Enter both a Text (6–34 chars) and a Pattern (2–8 chars) using letters, digits, or <code>_</code>.',
          'اكتب النص (6 إلى 34 حرف) والنمط (2 إلى 8 حروف) بالإنجليزي أو أرقام أو <code>_</code>.',
          'err'
        );
        return;
      }
      if (!/^[A-Z0-9_]+$/.test(rawText) || !/^[A-Z0-9_]+$/.test(rawPat)) {
        setStatus(
          'Use only English letters <code>A-Z</code>, digits <code>0-9</code>, or underscore <code>_</code>.',
          'استخدم حروف إنجليزية <code>A-Z</code> أو أرقام أو شرطة سفلية <code>_</code> بس.',
          'err'
        );
        return;
      }
      if (rawPat.length < 2 || rawPat.length > 8) {
        setStatus(
          'Pattern length must be between <code>2</code> and <code>8</code> characters.',
          'طول النمط لازم يكون بين <code>2</code> و <code>8</code> حروف.',
          'err'
        );
        return;
      }
      if (rawText.length < rawPat.length || rawText.length > 34) {
        setStatus(
          'Text length must be between pattern length (<code>' + rawPat.length + '</code>) and <code>34</code> characters.',
          'طول النص لازم يكون على الأقل بطول النمط (<code>' + rawPat.length + '</code>) وما يتعدى <code>34</code> حرف.',
          'err'
        );
        return;
      }
      TEXT = rawText;
      PAT = rawPat;
      rebuildTrack();
      reset();
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.hpMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    if (btnSkip) {
      btnSkip.addEventListener('click', () => {
        if (phase === 'slide') return;
        clearInterval(playTimer); playTimer = null;
        enterSlidePhase();
      });
    }
    btnPlay.addEventListener('click', () => {
      if (mode !== 'demo' || done) return;
      if (playTimer) { clearInterval(playTimer); playTimer = null; return; }
      playTimer = setInterval(demoStep, 950);
    });
    if (btnRand) {
      btnRand.addEventListener('click', () => {
        const gen = generateRandomHorspool();
        TEXT = gen.text;
        PAT = gen.pat;
        rebuildTrack();
        reset();
      });
    }
    if (btnApply) btnApply.addEventListener('click', applyCustomHorspool);
    [customTextIn, customPatIn].forEach(inp => {
      if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') applyCustomHorspool(); });
    });
    btnReset.addEventListener('click', reset);
    rebuildTrack();
    reset();
  })();

  /* ==================== 2. DISTRIBUTION COUNTING SORT ARC-PLACER ==================== */
  (function initCountingStage() {
    let A = [13, 11, 12, 13, 12, 12];
    let L = 11;
    let U = 13;
    let FREQ = [1, 3, 2];
    let INIT_D = [1, 4, 6]; // Cumulative D for values 11, 12, 13

    const aWrap = document.getElementById('cs-a-row');
    const dWrap = document.getElementById('cs-d-row');
    const sWrap = document.getElementById('cs-s-row');
    const freqRefWrap = document.getElementById('cs-freq-ref-wrap');
    const freqRefRow = document.getElementById('cs-freq-ref');
    const aLabel = document.getElementById('cs-a-label');
    const dPhaseLabel = document.getElementById('cs-d-phase-label');
    const dHint = document.getElementById('cs-d-hint');
    const rangeLabel = document.getElementById('cs-range-label');
    const sRangeLabel = document.getElementById('cs-s-range-label');
    const phasePills = document.querySelectorAll('[data-cs-pill]');
    const statusEl = document.getElementById('cs-status');
    const btnStep = document.getElementById('cs-btn-step');
    const btnSkip = document.getElementById('cs-btn-skip');
    const btnRand = document.getElementById('cs-btn-rand');
    const btnReset = document.getElementById('cs-btn-reset');
    const customIn = document.getElementById('cs-custom-in');
    const btnApply = document.getElementById('cs-btn-apply');
    const modeBtns = document.querySelectorAll('[data-cs-mode]');

    if (!aWrap || !dWrap || !sWrap) return;

    function computeDistribution(arr) {
      const l = Math.min(...arr);
      const u = Math.max(...arr);
      const freq = new Array(u - l + 1).fill(0);
      arr.forEach(v => { freq[v - l]++; });
      const initD = freq.slice();
      for (let j = 1; j < initD.length; j++) initD[j] += initD[j - 1];
      return { l, u, freq, initD };
    }

    function generateRandomArray() {
      const prevKey = A.join(',');
      for (let attempt = 0; attempt < 60; attempt++) {
        const base = 1 + Math.floor(Math.random() * 20);
        const arr = [];
        for (let i = 0; i < 6; i++) {
          arr.push(base + Math.floor(Math.random() * 4));
        }
        const unique = new Set(arr).size;
        const mn = Math.min(...arr);
        const mx = Math.max(...arr);
        if (unique >= 2 && unique <= 4 && mx - mn >= 2 && arr.join(',') !== prevKey) {
          return arr;
        }
      }
      return [14, 12, 13, 14, 11, 12];
    }

    function loadArray(arr) {
      A = arr.slice();
      const dist = computeDistribution(A);
      L = dist.l;
      U = dist.u;
      FREQ = dist.freq;
      INIT_D = dist.initD;
      reset();
    }

    let mode = 'demo';
    let phase = 'freq'; // 'freq' | 'cum' | 'place'
    let scanIdx = 0;       // Phase 1 demo scan pointer (0 .. A.length)
    let lastScanIdx = -1;  // Last scanned index in A during Phase 1 demo
    let cumIdx = 1;        // Phase 2 demo cumulative pointer (1 .. D.length)
    let lastCumIdx = -1;   // Last updated index in D during Phase 2 demo
    let curIdx = A.length - 1; // Phase 3 right-to-left pointer
    let D = new Array(U - L + 1).fill(0);
    let S = new Array(A.length).fill(null);
    let isFlying = false;

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    function updatePhasePills() {
      const order = { freq: 0, cum: 1, place: 2 };
      const curOrd = order[phase];
      phasePills.forEach(pill => {
        const p = pill.dataset.csPill;
        const ord = order[p];
        pill.classList.remove('is-active', 'is-done');
        if (ord < curOrd) pill.classList.add('is-done');
        else if (ord === curOrd) pill.classList.add('is-active');
      });
    }

    function updateRowLabels() {
      if (aLabel) {
        if (phase === 'freq') {
          aLabel.innerHTML = '<span data-en-only>Input Array A[] (Phase 1: scan left → right)</span><span data-ar-only>مصفوفة الإدخال <bdi dir="ltr">A[]</bdi> (مرحلة 1: المسح من اليسار لليمين)</span>';
        } else if (phase === 'cum') {
          aLabel.innerHTML = '<span data-en-only>Input Array A[]</span><span data-ar-only>مصفوفة الإدخال <bdi dir="ltr">A[]</bdi></span>';
        } else {
          aLabel.innerHTML = '<span data-en-only>Input Array A[] (Phase 3: scan right → left)</span><span data-ar-only>مصفوفة الإدخال <bdi dir="ltr">A[]</bdi> (مرحلة 3: المسح من اليمين لليسار)</span>';
        }
      }
      if (dPhaseLabel) {
        if (phase === 'freq') {
          dPhaseLabel.innerHTML = '<span data-en-only>Phase 1 · Frequency Array Freq[] (stored in D[])</span><span data-ar-only>المرحلة 1 · مصفوفة التكرار <bdi dir="ltr">Freq[]</bdi> (داخل <bdi dir="ltr">D[]</bdi>)</span>';
        } else if (phase === 'cum') {
          dPhaseLabel.innerHTML = '<span data-en-only>Phase 2 · Cumulative Array D[j] = D[j−1] + D[j]</span><span data-ar-only>المرحلة 2 · المصفوفة التراكمية <bdi dir="ltr">D[j] = D[j−1] + D[j]</bdi></span>';
        } else {
          dPhaseLabel.innerHTML = '<span data-en-only>Phase 3 · Distribution Array D[] (1-based last slot)</span><span data-ar-only>المرحلة 3 · مصفوفة التوزيع <bdi dir="ltr">D[]</bdi> (آخر خانة للرقم)</span>';
        }
      }
      if (dHint) {
        if (phase === 'freq') {
          dHint.innerHTML = '<span data-en-only>counts occurrences of each key</span><span data-ar-only>تحسب تكرار كل رقم</span>';
        } else if (phase === 'cum') {
          dHint.innerHTML = '<span data-en-only>running prefix sum</span><span data-ar-only>جمع تراكمي</span>';
        } else {
          dHint.innerHTML = '<span data-en-only>decrements after each drop</span><span data-ar-only>ينقص 1 بعد كل عنصر</span>';
        }
      }
    }

    function syncControls() {
      updatePhasePills();
      updateRowLabels();
      if (btnSkip) {
        btnSkip.disabled = phase === 'place';
      }
      if (mode === 'demo') {
        btnStep.disabled = phase === 'place' && curIdx < 0;
        if (phase === 'place') {
          btnStep.innerHTML = '<span data-en-only>Place Next Tile</span><span data-ar-only>انقل العنصر الجاي</span>';
        } else {
          btnStep.innerHTML = '<span data-en-only>Next Step</span><span data-ar-only>الخطوة الجاية</span>';
        }
      } else {
        if (phase === 'freq') {
          btnStep.disabled = false;
          btnStep.innerHTML = '<span data-en-only>Check Frequency Freq[]</span><span data-ar-only>تحقق من التكرار Freq[]</span>';
        } else if (phase === 'cum') {
          btnStep.disabled = false;
          btnStep.innerHTML = '<span data-en-only>Check Cumulative D[]</span><span data-ar-only>تحقق من التراكمي D[]</span>';
        } else {
          btnStep.disabled = true;
          btnStep.innerHTML = '<span data-en-only>Place Next Tile</span><span data-ar-only>انقل العنصر الجاي</span>';
        }
      }
    }

    function animateFlight(fromEl, toEl, val, onArrive) {
      isFlying = true;
      const fr = fromEl.getBoundingClientRect();
      const tr = toEl.getBoundingClientRect();
      const ghost = document.createElement('div');
      ghost.className = 'flying-ghost';
      ghost.textContent = val;
      ghost.style.left = fr.left + 'px';
      ghost.style.top = fr.top + 'px';
      document.body.appendChild(ghost);

      const dx = tr.left - fr.left;
      const dy = tr.top - fr.top;
      const anim = ghost.animate([
        { transform: 'translate(0, 0) scale(1)' },
        { transform: 'translate(' + (dx * 0.5) + 'px, ' + (Math.min(0, dy) - 42) + 'px) scale(1.12)' },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(1)' }
      ], { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      anim.onfinish = () => {
        ghost.remove();
        isFlying = false;
        onArrive();
      };
    }

    function render() {
      if (rangeLabel) rangeLabel.innerHTML = '<bdi dir="ltr">l = ' + L + ', u = ' + U + '</bdi>';
      if (sRangeLabel) sRangeLabel.innerHTML = '<bdi dir="ltr">0 .. ' + (A.length - 1) + '</bdi>';

      aWrap.innerHTML = '';
      A.forEach((val, idx) => {
        const el = document.createElement('div');
        let cls = 'cs-tile';
        if (phase === 'freq' && mode === 'demo') {
          if (idx === lastScanIdx) cls += ' active-src';
          else if (idx < lastScanIdx) cls += ' done-src';
        } else if (phase === 'place') {
          if (idx === curIdx) cls += ' active-src';
          else if (idx > curIdx) cls += ' done-src';
        }
        el.className = cls;
        el.innerHTML = '<span>' + val + '</span><span class="sub">A[' + idx + ']</span>';
        el.dataset.idx = idx;
        if (mode === 'diy' && phase === 'place' && idx === curIdx) {
          el.setAttribute('draggable', 'true');
          el.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', String(idx)));
        }
        aWrap.appendChild(el);
      });

      // Reference Freq[] strip shown in DIY Phase 2 (Cumulative)
      if (freqRefWrap && freqRefRow) {
        const showRef = mode === 'diy' && phase === 'cum';
        freqRefWrap.hidden = !showRef;
        if (showRef) {
          freqRefRow.innerHTML = '';
          FREQ.forEach((cnt, j) => {
            const el = document.createElement('div');
            el.className = 'cs-tile ref-tile';
            el.innerHTML = '<span>' + cnt + '</span><span class="sub">val ' + (L + j) + '</span>';
            freqRefRow.appendChild(el);
          });
        }
      }

      dWrap.innerHTML = '';
      if (mode === 'diy' && (phase === 'freq' || phase === 'cum')) {
        const expected = phase === 'freq' ? FREQ : INIT_D;
        expected.forEach((_, j) => {
          const el = document.createElement('div');
          el.className = 'cs-tile d-pulse';
          const inp = document.createElement('input');
          inp.type = 'number';
          inp.min = '0';
          inp.max = String(A.length);
          inp.placeholder = '?';
          inp.dataset.j = String(j);
          inp.style.cssText = 'width:40px; text-align:center; background:#14110f; color:#f4efe6; border:1px solid #d8a642; border-radius:4px; font-family:var(--font-mono); font-size:0.9rem; font-weight:700; padding:2px;';
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') checkPhaseInputs(); });
          el.appendChild(inp);
          const sub = document.createElement('span');
          sub.className = 'sub';
          sub.textContent = 'val ' + (L + j);
          el.appendChild(sub);
          dWrap.appendChild(el);
        });
      } else {
        D.forEach((cnt, j) => {
          const el = document.createElement('div');
          let cls = 'cs-tile';
          if (phase === 'freq' && mode === 'demo' && lastScanIdx >= 0 && A[lastScanIdx] - L === j) {
            cls += ' d-pulse';
          } else if (phase === 'cum' && mode === 'demo' && lastCumIdx > 0) {
            if (j === lastCumIdx) cls += ' d-pulse';
            else if (j === lastCumIdx - 1) cls += ' d-prev';
          } else if (phase === 'place' && curIdx >= 0 && A[curIdx] - L === j) {
            cls += ' d-pulse';
          }
          el.className = cls;
          el.innerHTML = '<span>' + cnt + '</span><span class="sub">val ' + (L + j) + '</span>';
          dWrap.appendChild(el);
        });
      }

      sWrap.innerHTML = '';
      S.forEach((val, idx) => {
        const el = document.createElement('div');
        el.className = 'cs-tile ' + (val === null ? 'drop-slot' : 'filled-slot');
        el.innerHTML = '<span>' + (val === null ? '·' : val) + '</span><span class="sub">S[' + idx + ']</span>';
        if (mode === 'diy' && phase === 'place' && val === null && curIdx >= 0) {
          el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drop-hover'); });
          el.addEventListener('dragleave', () => el.classList.remove('drop-hover'));
          el.addEventListener('drop', e => {
            e.preventDefault();
            el.classList.remove('drop-hover');
            checkDrop(idx);
          });
          el.addEventListener('click', () => checkDrop(idx));
        }
        sWrap.appendChild(el);
      });

      syncControls();
    }

    function checkDrop(targetSlot) {
      if (isFlying || curIdx < 0) return;
      const val = A[curIdx];
      const j = val - L;
      const expectedSlot = D[j] - 1;
      if (targetSlot === expectedSlot) {
        const fromEl = aWrap.children[curIdx];
        const toEl = sWrap.children[targetSlot];
        animateFlight(fromEl, toEl, val, () => {
          S[targetSlot] = val;
          D[j]--;
          curIdx--;
          render();
          if (curIdx < 0) {
            setStatus(
              'Sorted in linear time <code>Θ(n + k)</code>! Scanning right-to-left preserved exact relative order (stability).',
              'ترتبت بزمن خطي <code>Θ(n + k)</code>! المسح من اليمين لليسار حافظ على ترتيب العناصر المتشابهة (Stability).',
              'ok'
            );
          } else {
            const nv = A[curIdx];
            if (mode === 'diy') {
              setStatus(
                'Placed <code>' + val + '</code> into <code>S[' + targetSlot + ']</code> and decremented <code>D</code>! Next: drag <code>A[' + curIdx + '] = ' + nv + '</code> to its slot using <code>D[val ' + nv + '] − 1</code>.',
                'حطينا <code>' + val + '</code> داخل <code>S[' + targetSlot + ']</code> ونقصنا <code>D</code> واحد! الحين اسحب <code>A[' + curIdx + '] = ' + nv + '</code> لمكانه باستخدام <code>D[val ' + nv + '] − 1</code>.',
                'ok'
              );
            } else {
              setStatus(
                'Placed <code>A[' + (curIdx + 1) + '] = ' + val + '</code> into <code>S[' + targetSlot + ']</code> and decremented <code>D[val ' + val + ']</code> → <code>' + D[j] + '</code>. Next: <code>A[' + curIdx + '] = ' + nv + '</code>.',
                'حطينا <code>A[' + (curIdx + 1) + '] = ' + val + '</code> داخل <code>S[' + targetSlot + ']</code> ونقصنا <code>D[val ' + val + ']</code> ← <code>' + D[j] + '</code>. الجاي: <code>A[' + curIdx + '] = ' + nv + '</code>.',
                'ok'
              );
            }
          }
        });
      } else {
        setStatus(
          'Wrong slot! For <code>A[' + curIdx + '] = ' + val + '</code>, look at <code>D[val ' + val + '] = ' + D[j] + '</code> → destination index is <code>' + D[j] + ' − 1 = ' + expectedSlot + '</code> (<code>S[' + expectedSlot + ']</code>).',
          'خانة غلط! قيمة <code>A[' + curIdx + '] = ' + val + '</code> وعندك <code>D[val ' + val + '] = ' + D[j] + '</code> → يعني مكانه <code>' + D[j] + ' − 1 = ' + expectedSlot + '</code> (<code>S[' + expectedSlot + ']</code>).',
          'err'
        );
      }
    }

    function checkPhaseInputs() {
      const expected = phase === 'freq' ? FREQ : INIT_D;
      const inputs = Array.from(dWrap.querySelectorAll('input'));
      let allOk = true;
      inputs.forEach((inp, j) => {
        const v = Number(inp.value.trim());
        const ok = inp.value.trim() !== '' && v === expected[j];
        inp.style.borderColor = ok ? '#49b388' : '#e06353';
        inp.style.background = ok ? 'rgba(73,179,136,0.2)' : 'rgba(224,99,83,0.22)';
        if (!ok) allOk = false;
      });
      if (!allOk) {
        setStatus(
          phase === 'freq'
            ? 'Check the red cells! Count how many times each value appears in <code>A[]</code>.'
            : 'Check the red cells! Each cumulative entry is <code>D[j] = D[j−1] + Freq[j]</code>.',
          phase === 'freq'
            ? 'شيك على الخانات الحمراء! عد كم مرة يتكرر كل رقم داخل <code>A[]</code>.'
            : 'شيك على الخانات الحمراء! كل خانة تراكمية = <code>D[j−1] + Freq[j]</code>.',
          'err'
        );
        return;
      }
      if (phase === 'freq') {
        phase = 'cum';
        render();
        setStatus(
          'Phase 1 correct! Now <strong>Phase 2 of 3 (Cumulative Sum)</strong>: use the <code>Freq[]</code> reference row above to fill <code>D[j] = D[j−1] + Freq[j]</code>.',
          'المرحلة 1 صح! الحين <strong>المرحلة 2 من 3 (الجمع التراكمي)</strong>: استخدم صف مرجع <code>Freq[]</code> اللي فوق واحسب <code>D[j] = D[j−1] + Freq[j]</code>.',
          'ok'
        );
      } else {
        phase = 'place';
        D = INIT_D.slice();
        curIdx = A.length - 1;
        render();
        const firstVal = A[curIdx];
        const firstD = D[firstVal - L];
        setStatus(
          'Phase 2 correct! Now <strong>Phase 3 of 3 (Place Right → Left)</strong>: drag (or tap) <code>A[' + curIdx + '] = ' + firstVal + '</code> into <code>S[' + (firstD - 1) + ']</code> (since <code>D[val ' + firstVal + '] = ' + firstD + '</code>).',
          'المرحلة 2 صح! الحين <strong>المرحلة 3 من 3 (التوزيع من اليمين لليسار)</strong>: اسحب (أو اضغط) <code>A[' + curIdx + '] = ' + firstVal + '</code> لخانة <code>S[' + (firstD - 1) + ']</code>!',
          'ok'
        );
      }
    }

    function fastForwardPhase() {
      if (isFlying || phase === 'place') return;
      if (phase === 'freq') {
        phase = 'cum';
        D = FREQ.slice();
        scanIdx = A.length;
        lastScanIdx = -1;
        cumIdx = 1;
        lastCumIdx = -1;
        render();
        if (mode === 'demo') {
          setStatus(
            'Jumped to <strong>Phase 2 of 3 (Cumulative Sum)</strong>: <code>Freq[] = [' + FREQ.join(', ') + ']</code>. Press <strong>Next Step</strong> to compute <code>D[j] = D[j−1] + D[j]</code>.',
            'انتقلنا إلى <strong>المرحلة 2 من 3 (الجمع التراكمي)</strong>: التكرارات <code>[' + FREQ.join(', ') + ']</code>. اضغط <strong>الخطوة الجاية</strong> لحساب <code>D[j] = D[j−1] + D[j]</code>.'
          );
        } else {
          setStatus(
            'Jumped to <strong>Phase 2 of 3 (Cumulative Sum)</strong>: use the <code>Freq[]</code> reference row above to fill <code>D[j] = D[j−1] + Freq[j]</code>, then tap <strong>Check Cumulative</strong>.',
            'انتقلنا إلى <strong>المرحلة 2 من 3 (الجمع التراكمي)</strong>: استخدم مرجع <code>Freq[]</code> اللي فوق وعبّ <code>D[j] = D[j−1] + Freq[j]</code>، بعدين اضغط <strong>تحقق من التراكمي</strong>.'
          );
        }
      } else if (phase === 'cum') {
        phase = 'place';
        D = INIT_D.slice();
        cumIdx = D.length;
        lastCumIdx = -1;
        curIdx = A.length - 1;
        render();
        const firstVal = A[curIdx];
        const firstD = D[firstVal - L];
        if (mode === 'demo') {
          setStatus(
            'Jumped to <strong>Phase 3 of 3 (Place S[])</strong>: Cumulative <code>D[] = [' + INIT_D.join(', ') + ']</code> is ready! Press <strong>Place Next Tile</strong> to arc elements from right to left.',
            'انتقلنا إلى <strong>المرحلة 3 من 3 (التوزيع في S[])</strong>: المصفوفة التراكمية <code>D[] = [' + INIT_D.join(', ') + ']</code> جاهزة! اضغط <strong>انقل العنصر الجاي</strong> وشوف التوزيع من اليمين لليسار.'
          );
        } else {
          setStatus(
            'Jumped to <strong>Phase 3 of 3 (Place Right → Left)</strong>: drag (or tap) <code>A[' + curIdx + '] = ' + firstVal + '</code> into <code>S[' + (firstD - 1) + ']</code> (since <code>D[val ' + firstVal + '] = ' + firstD + '</code>).',
            'انتقلنا إلى <strong>المرحلة 3 من 3 (التوزيع من اليمين لليسار)</strong>: اسحب (أو اضغط) <code>A[' + curIdx + '] = ' + firstVal + '</code> لخانة <code>S[' + (firstD - 1) + ']</code>!'
          );
        }
      }
    }

    function demoStep() {
      if (isFlying) return;
      if (mode === 'diy' && (phase === 'freq' || phase === 'cum')) {
        checkPhaseInputs();
        return;
      }

      // Watch Demo — Phase 1: Frequency Count (left → right)
      if (phase === 'freq') {
        if (scanIdx < A.length) {
          const i = scanIdx;
          const val = A[i];
          const j = val - L;
          const prev = D[j];
          D[j] = prev + 1;
          lastScanIdx = i;
          scanIdx++;
          render();
          if (scanIdx === A.length) {
            setStatus(
              '<code>A[' + i + '] = ' + val + '</code> → <code>Freq[' + val + '] = ' + prev + ' + 1 = ' + D[j] + '</code>. <strong>Phase 1 complete!</strong> Next step starts <strong>Phase 2 (Cumulative D[])</strong>.',
              '<code>A[' + i + '] = ' + val + '</code> ← <code>Freq[' + val + '] = ' + prev + ' + 1 = ' + D[j] + '</code>. <strong>خلصنا المرحلة 1!</strong> الخطوة الجاية تبدأ <strong>المرحلة 2 (التراكمي D[])</strong>.',
              'ok'
            );
          } else {
            setStatus(
              '<code>A[' + i + '] = ' + val + '</code> → <code>Freq[' + val + '] = ' + prev + ' + 1 = ' + D[j] + '</code>.',
              '<code>A[' + i + '] = ' + val + '</code> ← <code>Freq[' + val + '] = ' + prev + ' + 1 = ' + D[j] + '</code>.'
            );
          }
          return;
        }
        // Transition to Phase 2
        phase = 'cum';
        lastScanIdx = -1;
        cumIdx = 1;
        lastCumIdx = -1;
      }

      // Watch Demo — Phase 2: Cumulative Sum D[j] = D[j-1] + D[j]
      if (phase === 'cum') {
        if (cumIdx < D.length) {
          const j = cumIdx;
          const prevVal = D[j - 1];
          const curVal = D[j];
          D[j] = prevVal + curVal;
          lastCumIdx = j;
          cumIdx++;
          render();
          if (cumIdx === D.length) {
            setStatus(
              '<code>D[' + j + ']</code> (val <code>' + (L + j) + '</code>) = <code>' + prevVal + ' + ' + curVal + ' = ' + D[j] + '</code>. <strong>Phase 2 complete!</strong> Next step starts <strong>Phase 3 (Place S[] right → left)</strong>.',
              '<code>D[' + j + ']</code> (للقيمة <code>' + (L + j) + '</code>) = <code>' + prevVal + ' + ' + curVal + ' = ' + D[j] + '</code>. <strong>خلصنا المرحلة 2!</strong> الخطوة الجاية تبدأ <strong>المرحلة 3 (التوزيع من اليمين لليسار)</strong>.',
              'ok'
            );
          } else {
            setStatus(
              '<code>D[' + j + ']</code> (val <code>' + (L + j) + '</code>) = <code>' + prevVal + ' + ' + curVal + ' = ' + D[j] + '</code>.',
              '<code>D[' + j + ']</code> (للقيمة <code>' + (L + j) + '</code>) = <code>' + prevVal + ' + ' + curVal + ' = ' + D[j] + '</code>.'
            );
          }
          return;
        }
        // Transition to Phase 3 and immediately place first element
        phase = 'place';
        lastCumIdx = -1;
        curIdx = A.length - 1;
        render();
      }

      // Watch Demo — Phase 3: Place S[] right → left
      if (curIdx < 0) return;
      const val = A[curIdx];
      const targetSlot = D[val - L] - 1;
      checkDrop(targetSlot);
    }

    function reset() {
      isFlying = false;
      phase = 'freq';
      scanIdx = 0;
      lastScanIdx = -1;
      cumIdx = 1;
      lastCumIdx = -1;
      curIdx = A.length - 1;
      D = new Array(U - L + 1).fill(0);
      S = new Array(A.length).fill(null);
      render();
      if (mode === 'demo') {
        setStatus(
          'Watch Mode — <strong>Phase 1 of 3 (Frequency Count)</strong>: <code>D[]</code> starts at all <code>0</code>s. Press <strong>Next Step</strong> to scan <code>A[0] → A[' + (A.length - 1) + ']</code> left-to-right and tally each value.',
          'وضع العرض — <strong>المرحلة 1 من 3 (حساب التكرار)</strong>: مصفوفة <code>D[]</code> تبدأ كلها أصفار. اضغط <strong>الخطوة الجاية</strong> عشان نمسح <code>A[0] ← A[' + (A.length - 1) + ']</code> من اليسار لليمين ونعد تكرار كل رقم.'
        );
      } else {
        setStatus(
          'DIY Mode — <strong>Phase 1 of 3 (Frequency Count)</strong>: Count how many times each value appears in <code>A[]</code>, type it in the <code>D[]</code> boxes, then tap <strong>Check Frequency</strong>!',
          'وضع التجربة — <strong>المرحلة 1 من 3 (حساب التكرار)</strong>: عد كم مرة ظهر كل رقم في <code>A[]</code>، اكتبه داخل خانات <code>D[]</code> واضغط <strong>تحقق من التكرار</strong>!'
        );
      }
    }

    function applyCustomArray() {
      const raw = (customIn?.value || '').trim();
      const parts = raw.split(/[\s,]+/).filter(Boolean);
      if (parts.length < 4 || parts.length > 8) {
        setStatus(
          'Enter between <code>4</code> and <code>8</code> integers separated by commas (e.g. <code>14,12,13,14,11,12</code>).',
          'اكتب من <code>4</code> إلى <code>8</code> أرقام صحيحة مفصولة بفاصلة (مثل <code>14,12,13,14,11,12</code>).',
          'err'
        );
        return;
      }
      if (!parts.every(p => /^-?\d+$/.test(p))) {
        setStatus(
          'All entries must be valid integers (no letters or decimals).',
          'لازم كل القيم تكون أرقام صحيحة بدون حروف أو كسور.',
          'err'
        );
        return;
      }
      const vals = parts.map(Number);
      const l = Math.min(...vals);
      const u = Math.max(...vals);
      if (u - l > 5) {
        setStatus(
          'Keep the value range tight: <code>u − l</code> must be <code>≤ 5</code> (yours is <code>' + u + ' − ' + l + ' = ' + (u - l) + '</code>).',
          'لازم الفرق بين أكبر وأصغر رقم ما يتعدى <code>5</code> (الفرق عندك <code>' + u + ' − ' + l + ' = ' + (u - l) + '</code>).',
          'err'
        );
        return;
      }
      loadArray(vals);
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.csMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    if (btnSkip) btnSkip.addEventListener('click', fastForwardPhase);
    if (btnRand) btnRand.addEventListener('click', () => loadArray(generateRandomArray()));
    if (btnApply) btnApply.addEventListener('click', applyCustomArray);
    if (customIn) customIn.addEventListener('keydown', e => { if (e.key === 'Enter') applyCustomArray(); });
    btnReset.addEventListener('click', reset);
    reset();
  })();

  /* ==================== 3. HASH TABLE PROBE-HOP ARENA (Deck 06 Slides 47-50) ==================== */
  (function initHashStage() {
    let KEYS = [1837, 2209, 7777, 2100, 6897, 4012];
    const SIZE = 10;

    const qWrap = document.getElementById('hash-queue');
    const grid = document.getElementById('hash-grid');
    const stratSel = document.getElementById('hash-strategy');
    const statusEl = document.getElementById('hash-status');
    const btnStep = document.getElementById('hash-btn-step');
    const btnRand = document.getElementById('hash-btn-rand');
    const btnReset = document.getElementById('hash-btn-reset');
    const modeBtns = document.querySelectorAll('[data-hash-mode]');

    if (!qWrap || !grid) return;

    function testKeysAllStrategies(keys) {
      const strats = ['linear', 'quad', 'double'];
      for (let sIdx = 0; sIdx < strats.length; sIdx++) {
        const strat = strats[sIdx];
        const sim = new Array(SIZE).fill(false);
        let collisions = 0;
        for (let kIdx = 0; kIdx < keys.length; kIdx++) {
          const key = keys[kIdx];
          const h1 = key % SIZE;
          const h2 = 4 - (key % 2);
          let placed = false;
          for (let i = 0; i < SIZE; i++) {
            let idx = h1;
            if (strat === 'linear') idx = (h1 + i) % SIZE;
            else if (strat === 'quad') idx = (h1 + i * i) % SIZE;
            else if (strat === 'double') idx = (h1 + i * h2) % SIZE;
            if (!sim[idx]) {
              sim[idx] = true;
              if (i > 0) collisions++;
              placed = true;
              break;
            }
          }
          if (!placed) return false;
        }
        if (collisions < 2) return false;
      }
      return true;
    }

    function generateRandomKeys() {
      const prevKey = KEYS.join(',');
      for (let attempt = 0; attempt < 100; attempt++) {
        const d1 = Math.floor(Math.random() * 10);
        const d2 = (d1 + 1) % 10;
        const d3 = (d1 + 4) % 10;
        const targets = [d1, d1, d1, d2, d2, d3];
        const used = new Set();
        const keys = [];
        for (let i = 0; i < targets.length; i++) {
          let k;
          do {
            k = (100 + Math.floor(Math.random() * 900)) * 10 + targets[i];
          } while (used.has(k));
          used.add(k);
          keys.push(k);
        }
        const shuffled = fisherYates(keys);
        if (shuffled.join(',') !== prevKey && testKeysAllStrategies(shuffled)) {
          return shuffled;
        }
      }
      return [2413, 5084, 7193, 3324, 8843, 1957];
    }

    let mode = 'demo';
    let keyIdx = 0;
    let table = Array.from({ length: SIZE }, () => []);
    let probeArrow = null;

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    function computeProbeSequence(key, strat) {
      const h1 = key % SIZE;
      if (strat === 'chain') return [h1];
      const seq = [];
      const h2 = 4 - (key % 2); // Exact Slide 49 formula!
      for (let i = 0; i < SIZE; i++) {
        let idx = h1;
        if (strat === 'linear') idx = (h1 + i) % SIZE;
        else if (strat === 'quad') idx = (h1 + i * i) % SIZE;
        else if (strat === 'double') idx = (h1 + i * h2) % SIZE;
        seq.push(idx);
        if (table[idx].length === 0) break;
      }
      return seq;
    }

    function render() {
      qWrap.innerHTML = '';
      KEYS.forEach((k, i) => {
        const chip = document.createElement('div');
        chip.className = 'key-chip' + (i === keyIdx ? ' current' : '') + (i < keyIdx ? ' inserted' : '');
        chip.textContent = k;
        if (mode === 'diy' && i === keyIdx) {
          chip.setAttribute('draggable', 'true');
          chip.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', String(k)));
        }
        qWrap.appendChild(chip);
      });

      grid.innerHTML = '';
      probeArrow = document.createElement('div');
      probeArrow.className = 'hash-probe-arrow';
      probeArrow.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 2v10M4 8l4 5 4-5" stroke="#d8a642" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
      probeArrow.style.opacity = '0';
      grid.appendChild(probeArrow);

      for (let i = 0; i < SIZE; i++) {
        const b = document.createElement('div');
        b.className = 'hash-bucket' + (table[i].length ? ' is-placed' : '');
        let inner = '<span class="b-idx">[' + i + ']</span>';
        if (stratSel.value === 'chain') {
          table[i].forEach(v => { inner += '<span class="chain-node">' + v + '</span>'; });
        } else if (table[i].length) {
          inner += '<span class="b-val">' + table[i][0] + '</span>';
        }
        b.innerHTML = inner;
        if (mode === 'diy' && keyIdx < KEYS.length) {
          b.addEventListener('dragover', e => { e.preventDefault(); b.classList.add('drop-hover'); });
          b.addEventListener('dragleave', () => b.classList.remove('drop-hover'));
          b.addEventListener('drop', e => { e.preventDefault(); b.classList.remove('drop-hover'); checkDrop(i); });
          b.addEventListener('click', () => checkDrop(i));
        }
        grid.appendChild(b);
      }
    }

    function animateProbeSequence(seq, key, onDone) {
      let step = 0;
      const buckets = grid.querySelectorAll('.hash-bucket');
      probeArrow.style.opacity = '1';
      function hop() {
        const idx = seq[step];
        const b = buckets[idx];
        probeArrow.style.transform = 'translateX(' + b.offsetLeft + 'px)';
        if (step < seq.length - 1) {
          b.classList.add('is-collide');
          setTimeout(() => b.classList.remove('is-collide'), 360);
          step++;
          setTimeout(hop, 440);
        } else {
          setTimeout(onDone, 360);
        }
      }
      hop();
    }

    function checkDrop(bucketIdx) {
      if (keyIdx >= KEYS.length) return;
      const key = KEYS[keyIdx];
      const strat = stratSel.value;
      const seq = computeProbeSequence(key, strat);
      const target = seq[seq.length - 1];
      if (bucketIdx === target) {
        animateProbeSequence(seq, key, () => {
          table[target].push(key);
          keyIdx++;
          render();
          const hopText = seq.join(' → ');
          if (keyIdx >= KEYS.length) {
            setStatus(
              'All 6 keys inserted! Probe path for <code>' + key + '</code>: <code>' + hopText + '</code>. Load factor <code>α = 6/10 = 0.60</code>.',
              'خلصنا إدخال الـ 6 مفاتيح! مسار <code>' + key + '</code> كان <code>' + hopText + '</code>، ومعامل الامتلاء <code>α = 6/10 = 0.60</code>.',
              'ok'
            );
          } else {
            setStatus(
              'Inserted <code>' + key + '</code> via probe path <code>' + hopText + '</code>! Next key: <code>' + KEYS[keyIdx] + '</code> (<code>h₁ = ' + (KEYS[keyIdx] % SIZE) + '</code>).',
              'دخلنا <code>' + key + '</code> عبر المسار <code>' + hopText + '</code>! المفتاح الجاي: <code>' + KEYS[keyIdx] + '</code> (<code>h₁ = ' + (KEYS[keyIdx] % SIZE) + '</code>).',
              'ok'
            );
          }
        });
      } else {
        setStatus(
          'Not bucket <code>[' + bucketIdx + ']</code>! For <code>' + key + '</code>, <code>h₁(' + key + ') = ' + (key % SIZE) + '</code>. Follow <strong>' + stratSel.options[stratSel.selectedIndex].text + '</strong> probe sequence to find the open slot!',
          'مو خانة <code>[' + bucketIdx + ']</code>! المفتاح <code>' + key + '</code> يعطيك <code>h₁ = ' + (key % SIZE) + '</code>. امش على قاعدة <strong>' + stratSel.options[stratSel.selectedIndex].text + '</strong> عشان توصل للخانة الفاضية!',
          'err'
        );
      }
    }

    function demoStep() {
      if (keyIdx >= KEYS.length) return;
      const seq = computeProbeSequence(KEYS[keyIdx], stratSel.value);
      checkDrop(seq[seq.length - 1]);
    }

    function reset(isRandom) {
      keyIdx = 0;
      table = Array.from({ length: SIZE }, () => []);
      render();
      btnStep.disabled = mode === 'diy';
      if (isRandom) {
        if (mode === 'demo') {
          setStatus(
            'Generated 6 fresh colliding keys! Press <strong>Insert Next Key</strong> to watch the probe arrow handle the collisions.',
            'ولدنا 6 مفاتيح عشوائية فيها تصادمات مضمونة! اضغط <strong>أدخل المفتاح الجاي</strong> وشوف السهم كيف يحل التصادمات.'
          );
        } else {
          setStatus(
            'Generated 6 fresh colliding keys! <strong>Drag</strong> <code>' + KEYS[0] + '</code> (or click its bucket <code>0–9</code>) using <code>h₁(x) = x mod 10</code>.',
            'ولدنا 6 مفاتيح عشوائية فيها تصادمات مضمونة! <strong>اسحب</strong> المفتاح <code>' + KEYS[0] + '</code> (أو اضغط خانته <code>0–9</code>) باستخدام <code>h₁(x) = x mod 10</code>.'
          );
        }
      } else if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Insert Next Key</strong> to watch the brass probe arrow hop across collisions.',
          'وضع العرض: اضغط <strong>أدخل المفتاح الجاي</strong> وشوف سهم البحث يقفز فوق التصادمات.'
        );
      } else {
        setStatus(
          'Do It Yourself Mode: <strong>Drag</strong> key <code>' + KEYS[0] + '</code> (or click its target bucket <code>0–9</code>) using <code>h₁(x) = x mod 10</code>.',
          'وضع التجربة بيدك: <strong>اسحب</strong> المفتاح <code>' + KEYS[0] + '</code> (أو اضغط على خانته من <code>0–9</code>) باستخدام <code>h₁(x) = x mod 10</code>.'
        );
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.hashMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset(false);
    }));
    stratSel.addEventListener('change', () => reset(false));
    btnStep.addEventListener('click', demoStep);
    if (btnRand) {
      btnRand.addEventListener('click', () => {
        KEYS = generateRandomKeys();
        reset(true);
      });
    }
    btnReset.addEventListener('click', () => reset(false));
    reset(false);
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
