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
    const CELL_STEP = 40; // 36px width + 4px gap

    const textRow = document.getElementById('hp-text-row');
    const patStrip = document.getElementById('hp-pat-strip');
    const caliper = document.getElementById('hp-caliper');
    const shiftLiveEl = document.getElementById('hp-shift-live');
    const statusEl = document.getElementById('hp-status');
    const btnStep = document.getElementById('hp-btn-step');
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

    const shiftOf = ch => (SHIFT[ch] !== undefined ? SHIFT[ch] : M);

    function renderShiftBar() {
      if (!shiftLiveEl) return;
      const entries = Object.keys(SHIFT).sort((a, b) => SHIFT[a] - SHIFT[b]);
      let html = '<span style="color:var(--brass-bright);font-weight:600;">P = ' + PAT + ' (m=' + M + ')</span>';
      entries.forEach(ch => {
        html += '<span class="hp-shift-pill">t(' + ch + ') = <strong>' + SHIFT[ch] + '</strong></span>';
      });
      html += '<span class="hp-shift-pill">other = <strong>' + M + '</strong></span>';
      shiftLiveEl.innerHTML = html;
    }

    let textCells = [];
    let patCells = [];

    function rebuildTrack() {
      M = PAT.length;
      SHIFT = buildShiftTable(PAT);
      renderShiftBar();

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
        p.textContent = PAT[j];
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
        // Build a prefix of 11..18 chars with distractors that trigger partial shifts
        const parts = [];
        let len = 0;
        const targetPrefix = 11 + Math.floor(Math.random() * 8);
        while (len < targetPrefix) {
          let w;
          if (Math.random() < 0.35) {
            // Near-miss distractor sharing a character from pat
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

    let mode = 'demo'; // 'demo' | 'diy'
    let alignPos = 0;  // left index of pattern
    let cmpOffset = M - 1; // comparing index inside pattern (right-to-left)
    let awaitingShift = false;
    let done = false;
    let playTimer = null;

    function clearHighlights() {
      textCells.forEach(c => c.classList.remove('is-match', 'is-mismatch', 'is-pivot'));
      patCells.forEach(p => p.classList.remove('is-match', 'is-mismatch'));
    }

    function positionEntities() {
      patStrip.style.transform = 'translateX(' + (alignPos * CELL_STEP) + 'px)';
      const pointerIdx = Math.max(0, Math.min(TEXT.length - 1, alignPos + cmpOffset));
      caliper.style.transform = 'translateX(' + (pointerIdx * CELL_STEP) + 'px)';
      textCells[alignPos + M - 1]?.classList.add('is-pivot');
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

    function setupDiyAlignment(isInitial) {
      clearHighlights();
      if (TEXT.slice(alignPos, alignPos + M) === PAT) {
        done = true;
        cmpOffset = 0;
        positionEntities();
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
        setStatus(
          'Mismatch! Rightmost pivot is <code>' + pivotChar + '</code> with <code>t(' + pivotChar + ') = ' + s + '</code>, which slides past the end of the text → <code>' + PAT + '</code> is not in the text.',
          'اختلاف! آخر حرف مقابل <code>' + pivotChar + '</code> وإزاحته <code>t(' + pivotChar + ') = ' + s + '</code> تطلع برا نهاية النص → النمط <code>' + PAT + '</code> مو موجود بالنص.',
          'err'
        );
        return;
      }
      if (isInitial) {
        setStatus(
          'Do It Yourself Mode: Rightmost aligned text char is <code>' + pivotChar + '</code>. Check the Shift Table <code>t(' + pivotChar + ') = ' + s + '</code> and <strong>drag the ' + PAT + ' strip</strong> right by that exact shift!',
          'وضع التجربة بيدك: آخر حرف مقابل للنمط هو <code>' + pivotChar + '</code>. شوف جدول الإزاحة <code>t(' + pivotChar + ') = ' + s + '</code> و<strong>اسحب شريط ' + PAT + ' لليمين</strong> بنفس عدد الخانات!'
        );
      } else {
        setStatus(
          'Correct shift! Now at index <code>' + alignPos + '</code>. Mismatch occurs, and the rightmost aligned text char is <code>' + pivotChar + '</code>. Drag the strip right by <code>t(' + pivotChar + ')</code>!',
          'إزاحة صحيحة! الحين عند خانة <code>' + alignPos + '</code>. طلع اختلاف وآخر حرف مقابل للنمط هو <code>' + pivotChar + '</code>. اسحب الشريط لليمين بمقدار <code>t(' + pivotChar + ')</code>!',
          'ok'
        );
      }
    }

    function reset() {
      clearInterval(playTimer); playTimer = null;
      alignPos = 0;
      cmpOffset = M - 1;
      awaitingShift = false;
      done = false;
      clearHighlights();
      positionEntities();
      patStrip.classList.toggle('draggable', mode === 'diy');
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Next Step</strong> or <strong>Auto-Play</strong>. Watch the brass caliper glide right-to-left and the pattern strip slide smoothly by <code>t(c)</code>.',
          'وضع العرض: اضغط <strong>الخطوة الجاية</strong> أو <strong>تشغيل تلقائي</strong> وشوف المؤشر النحاسي يتحرك من اليمين لليسار والنمط ينزلق بسلاسة حسب <code>t(c)</code>.'
        );
      } else {
        setupDiyAlignment(true);
      }
      btnStep.disabled = mode === 'diy';
      btnPlay.disabled = mode === 'diy';
    }

    function demoStep() {
      if (done) return;
      if (awaitingShift) {
        const pivotChar = TEXT[alignPos + M - 1];
        const s = shiftOf(pivotChar);
        if (alignPos + s + M > TEXT.length) {
          done = true;
          clearInterval(playTimer); playTimer = null;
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

    // Direct Manipulation Drag-and-Drop in DIY Mode
    let dragging = false, startX = 0, startPosPx = 0;
    patStrip.addEventListener('pointerdown', e => {
      if (mode !== 'diy' || done) return;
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
        // Spring back smoothly!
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
    btnPlay.addEventListener('click', () => {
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
    let INIT_D = [1, 4, 6]; // Cumulative D for values 11, 12, 13

    const aWrap = document.getElementById('cs-a-row');
    const dWrap = document.getElementById('cs-d-row');
    const sWrap = document.getElementById('cs-s-row');
    const rangeLabel = document.getElementById('cs-range-label');
    const sRangeLabel = document.getElementById('cs-s-range-label');
    const statusEl = document.getElementById('cs-status');
    const btnStep = document.getElementById('cs-btn-step');
    const btnRand = document.getElementById('cs-btn-rand');
    const btnReset = document.getElementById('cs-btn-reset');
    const customIn = document.getElementById('cs-custom-in');
    const btnApply = document.getElementById('cs-btn-apply');
    const modeBtns = document.querySelectorAll('[data-cs-mode]');

    if (!aWrap || !dWrap || !sWrap) return;

    function computeDistribution(arr) {
      const l = Math.min(...arr);
      const u = Math.max(...arr);
      const counts = new Array(u - l + 1).fill(0);
      arr.forEach(v => { counts[v - l]++; });
      for (let j = 1; j < counts.length; j++) counts[j] += counts[j - 1];
      return { l, u, initD: counts };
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
      INIT_D = dist.initD;
      reset();
    }

    let mode = 'demo';
    let curIdx = A.length - 1; // Scan right-to-left!
    let D = INIT_D.slice();
    let S = new Array(A.length).fill(null);

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    function animateFlight(fromEl, toEl, val, onArrive) {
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
        onArrive();
      };
    }

    function render() {
      if (rangeLabel) rangeLabel.innerHTML = '<bdi dir="ltr">l = ' + L + ', u = ' + U + '</bdi>';
      if (sRangeLabel) sRangeLabel.innerHTML = '<bdi dir="ltr">0 .. ' + (A.length - 1) + '</bdi>';

      aWrap.innerHTML = '';
      A.forEach((val, idx) => {
        const el = document.createElement('div');
        el.className = 'cs-tile' + (idx === curIdx ? ' active-src' : '') + (idx > curIdx ? ' done-src' : '');
        el.innerHTML = '<span>' + val + '</span><span class="sub">A[' + idx + ']</span>';
        el.dataset.idx = idx;
        if (mode === 'diy' && idx === curIdx) {
          el.setAttribute('draggable', 'true');
          el.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', String(idx)));
        }
        aWrap.appendChild(el);
      });

      dWrap.innerHTML = '';
      D.forEach((cnt, j) => {
        const el = document.createElement('div');
        el.className = 'cs-tile' + (curIdx >= 0 && A[curIdx] - L === j ? ' d-pulse' : '');
        el.innerHTML = '<span>' + cnt + '</span><span class="sub">val ' + (L + j) + '</span>';
        dWrap.appendChild(el);
      });

      sWrap.innerHTML = '';
      S.forEach((val, idx) => {
        const el = document.createElement('div');
        el.className = 'cs-tile ' + (val === null ? 'drop-slot' : 'filled-slot');
        el.innerHTML = '<span>' + (val === null ? '·' : val) + '</span><span class="sub">S[' + idx + ']</span>';
        if (mode === 'diy' && val === null && curIdx >= 0) {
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
    }

    function checkDrop(targetSlot) {
      if (curIdx < 0) return;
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
            setStatus(
              'Placed <code>' + val + '</code> into <code>S[' + targetSlot + ']</code> and decremented <code>D</code>! Next: drag <code>A[' + curIdx + '] = ' + nv + '</code> to its slot using <code>D[val ' + nv + '] − 1</code>.',
              'حطينا <code>' + val + '</code> داخل <code>S[' + targetSlot + ']</code> ونقصنا <code>D</code> واحد! الحين اسحب <code>A[' + curIdx + '] = ' + nv + '</code> لمكانه باستخدام <code>D[val ' + nv + '] − 1</code>.',
              'ok'
            );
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

    function demoStep() {
      if (curIdx < 0) return;
      const val = A[curIdx];
      const targetSlot = D[val - L] - 1;
      checkDrop(targetSlot);
    }

    function reset() {
      curIdx = A.length - 1;
      D = INIT_D.slice();
      S = new Array(A.length).fill(null);
      render();
      btnStep.disabled = mode === 'diy';
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Place Next Tile</strong> to watch each element arc from <code>A</code> (right-to-left) into <code>S[D[v−' + L + '] − 1]</code>.',
          'وضع العرض: اضغط <strong>انقل العنصر الجاي</strong> وشوف كل رقم يطير بقوس من <code>A</code> (من اليمين لليسار) لمكانه الصح بـ <code>S</code>.'
        );
      } else {
        const firstVal = A[curIdx];
        const firstD = D[firstVal - L];
        setStatus(
          'Do It Yourself Mode: <strong>Drag</strong> (or click the target slot in <code>S</code> for) the highlighted tile <code>A[' + curIdx + '] = ' + firstVal + '</code>. Check <code>D[val ' + firstVal + '] = ' + firstD + '</code> → slot <code>' + firstD + ' − 1 = ' + (firstD - 1) + '</code>!',
          'وضع التجربة بيدك: <strong>اسحب</strong> الرقم المحدد <code>A[' + curIdx + '] = ' + firstVal + '</code> (أو اضغط على خانته بـ <code>S</code>). شوف <code>D[val ' + firstVal + '] = ' + firstD + '</code> → يعني خانة <code>' + firstD + ' − 1 = ' + (firstD - 1) + '</code>!'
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
