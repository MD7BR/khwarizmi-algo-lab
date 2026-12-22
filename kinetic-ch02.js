/* ==========================================================================
   CPCS 324 — Kinetic Algorithm Stage Engine (Ch 02: Dynamic Programming)
   Dual-Mode: Watch Demo + Run Yourself (Coin-Row, LCS Matrix, Warshall)
   Bilingual (English + Saudi Arabic)
   ========================================================================== */
(function () {
  'use strict';

  const getLang = () => document.documentElement.getAttribute('data-lang') || 'en';
  const t = (en, ar) => (getLang() === 'ar' ? ar : en);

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
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'l' || e.key === 'L') setLang(getLang() === 'en' ? 'ar' : 'en');
  });

  const GLOSSARY = {
    'f1j': {
      en: ['Fastest Time f₁[j]', 'Minimum time to get a chassis all the way through station j on Assembly Line 1.'],
      ar: ['أسرع وقت f₁[j]', 'أقل وقت عشان يمر الهيكل لين يخلص محطة j على خط التجميع الأول.']
    },
    'ei': {
      en: ['Entry Cost eᵢ', 'Time required for a chassis to enter Assembly Line i before station 1.'],
      ar: ['تكلفة الدخول eᵢ', 'الوقت اللي ياخذه الهيكل عشان يدخل خط التجميع رقم i قبل أول محطة.']
    },
    'aij': {
      en: ['Station Time aᵢ,ⱼ', 'Assembly processing time spent inside station j of line i.'],
      ar: ['وقت المحطة aᵢ,ⱼ', 'وقت الشغل داخل محطة j على خط i.']
    },
    'tij': {
      en: ['Transfer Cost tᵢ,ⱼ', 'Extra time to move the chassis from line i after station j to the other line.'],
      ar: ['تكلفة التحويل tᵢ,ⱼ', 'الوقت الإضافي لو قررت تنقل الهيكل للخط الثاني بعد محطة j.']
    },
    'fstar': {
      en: ['Optimal Total Time f*', 'Minimum of exiting from line 1 (f₁[n] + x₁) or exiting from line 2 (f₂[n] + x₂).'],
      ar: ['أقل وقت كلي f*', 'الأصغر بين الخروج من خط 1 (f₁[n] + x₁) أو الخروج من خط 2 (f₂[n] + x₂).']
    },
    'Fn': {
      en: ['Coin-Row Value F(i)', 'Maximum total value obtainable from the first i coins without picking two adjacent coins.'],
      ar: ['قيمة صف العملات F(i)', 'أكبر مجموع تقدر تاخذه من أول i عملات بدون ما تاخذ عملتين جنب بعض.']
    },
    'Fchg': {
      en: ['Change-Making F(n)', 'Minimum number of coins needed to make exact change for amount n.'],
      ar: ['صرف العملات F(n)', 'أقل عدد عملات تحتاجه عشان تعطيك المبلغ n بالضبط.']
    },
    'Fgrid': {
      en: ['Coin-Collecting F(i, j)', 'Maximum coins the robot can collect reaching cell (i, j) moving only right or down.'],
      ar: ['جمع العملات F(i, j)', 'أكثر عدد عملات يجمعه الروبوت لين يوصل خلية (i, j) بحركة يمين أو تحت بس.']
    },
    'cij': {
      en: ['LCS Length c[i, j]', 'Length of the Longest Common Subsequence between prefix X[1..i] and prefix Y[1..j].'],
      ar: ['طول التسلسل c[i, j]', 'طول أطول تسلسل مشترك بين أول i حروف من X وأول j حروف من Y.']
    },
    'rijk': {
      en: ['Reachability rᵢⱼ⁽ᵏ⁾', '1 if a directed path exists from i to j using only intermediate vertices from {1..k}, else 0.'],
      ar: ['الوصول rᵢⱼ⁽ᵏ⁾', 'يساوي 1 لو في مسار موجه من i إلى j باستخدام رؤوس وسيطة من {1..k} بس، وإلا 0.']
    },
    'rik': {
      en: ['Path to Pivot rᵢₖ⁽ᵏ⁻¹⁾', '1 if vertex i can already reach intermediate vertex k in the previous matrix R⁽ᵏ⁻¹⁾.'],
      ar: ['الوصول للوسيط rᵢₖ⁽ᵏ⁻¹⁾', 'يساوي 1 لو الرأس i يقدر يوصل للرأس الوسيط k بالمصفوفة السابقة.']
    },
    'rkj': {
      en: ['Path from Pivot rₖⱼ⁽ᵏ⁻¹⁾', '1 if intermediate vertex k can already reach vertex j in the previous matrix R⁽ᵏ⁻¹⁾.'],
      ar: ['الخروج من الوسيط rₖⱼ⁽ᵏ⁻¹⁾', 'يساوي 1 لو الرأس الوسيط k يقدر يوصل للرأس j بالمصفوفة السابقة.']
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

  /* ==================== 1. COIN-ROW DP TRACK STAGE ==================== */
  (function initCoinRowStage() {
    let COINS = [0, 5, 1, 2, 10, 6, 2]; // 1-indexed (0 is base placeholder)
    const N = 6;
    const CELL_PITCH = 76; // 68px width + 8px gap
    const ROW_TAG_W = 72;  // 64px tag + 8px gap

    const coinsRow = document.getElementById('cr-coins-row');
    const dpRow = document.getElementById('cr-dp-row');
    const caliper = document.getElementById('cr-caliper');
    const caliperLbl = document.getElementById('cr-caliper-lbl');
    const diyChoices = document.getElementById('cr-diy-choices');
    const statusEl = document.getElementById('cr-status');
    const btnStep = document.getElementById('cr-btn-step');
    const btnPlay = document.getElementById('cr-btn-play');
    const btnReset = document.getElementById('cr-btn-reset');
    const btnRand = document.getElementById('cr-btn-rand');
    const modeBtns = document.querySelectorAll('[data-cr-mode]');

    if (!coinsRow || !dpRow) return;

    let mode = 'demo';
    let curI = 2;
    let F = [0, COINS[1], null, null, null, null, null];
    let done = false;
    let playTimer = null;

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
      renderDIYChoices();
    });

    function getOptimalCoinIndices() {
      const picked = new Set();
      let i = N;
      while (i >= 1) {
        if (i === 1) { picked.add(1); break; }
        if (F[i] === COINS[i] + F[i - 2]) {
          picked.add(i);
          i -= 2;
        } else {
          i -= 1;
        }
      }
      return picked;
    }

    function positionCaliper(idx) {
      const x = ROW_TAG_W + idx * CELL_PITCH;
      caliper.style.transform = 'translateX(' + x + 'px)';
      caliperLbl.textContent = idx <= N ? ('i = ' + idx) : 'done';
    }

    function renderDIYChoices() {
      if (mode !== 'diy' || done) {
        diyChoices.hidden = true;
        diyChoices.innerHTML = '';
        return;
      }
      diyChoices.hidden = false;
      const takeVal = F[curI - 2] + COINS[curI];
      const skipVal = F[curI - 1];
      diyChoices.innerHTML = '';

      const bTake = document.createElement('button');
      bTake.className = 'dp-choice-btn';
      bTake.innerHTML = t(
        'Take coin ' + curI + ': F[' + (curI - 2) + '] + C[' + curI + '] = ' + F[curI - 2] + ' + ' + COINS[curI] + ' = ' + takeVal,
        'خذ عملة ' + curI + ': F[' + (curI - 2) + '] + C[' + curI + '] = ' + F[curI - 2] + ' + ' + COINS[curI] + ' = ' + takeVal
      );
      bTake.addEventListener('click', () => handleDIY('take'));

      const bSkip = document.createElement('button');
      bSkip.className = 'dp-choice-btn';
      bSkip.innerHTML = t(
        'Skip coin ' + curI + ': F[' + (curI - 1) + '] = ' + skipVal,
        'اترك عملة ' + curI + ': F[' + (curI - 1) + '] = ' + skipVal
      );
      bSkip.addEventListener('click', () => handleDIY('skip'));

      diyChoices.appendChild(bTake);
      diyChoices.appendChild(bSkip);
    }

    function render() {
      const picked = done ? getOptimalCoinIndices() : new Set();

      coinsRow.innerHTML = '<div class="dp-row-tag">C[i]</div>';
      for (let i = 0; i <= N; i++) {
        const el = document.createElement('div');
        let cls = 'dp-cell';
        if (i === 0) cls += ' is-base';
        if (!done && i === curI) cls += ' is-src-take';
        if (done && picked.has(i)) cls += ' is-picked';
        el.className = cls;
        el.innerHTML = '<span>' + (i === 0 ? '—' : COINS[i]) + '</span><span class="sub">c' + i + '</span>';
        coinsRow.appendChild(el);
      }

      dpRow.innerHTML = '<div class="dp-row-tag">F[i]</div>';
      for (let i = 0; i <= N; i++) {
        const el = document.createElement('div');
        let cls = 'dp-cell';
        if (!done && i === curI) cls += ' is-target';
        else if (!done && i === curI - 2) cls += ' is-src-take';
        else if (!done && i === curI - 1) cls += ' is-src-skip';
        else if (F[i] !== null) cls += ' is-filled';
        if (done && i === N) cls += ' is-picked';
        el.className = cls;
        el.innerHTML = '<span>' + (F[i] === null ? '?' : F[i]) + '</span><span class="sub">F[' + i + ']</span>';
        dpRow.appendChild(el);
      }

      positionCaliper(done ? N : curI);
      renderDIYChoices();
    }

    function commitStep() {
      const takeVal = F[curI - 2] + COINS[curI];
      const skipVal = F[curI - 1];
      const best = Math.max(takeVal, skipVal);
      const took = takeVal >= skipVal;
      F[curI] = best;

      const prevI = curI;
      curI++;
      if (curI > N) {
        done = true;
        clearInterval(playTimer); playTimer = null;
        render();
        const pickedArr = Array.from(getOptimalCoinIndices()).sort((a, b) => a - b);
        const enList = pickedArr.map(idx => '<code>c' + idx + '=' + COINS[idx] + '</code>').join(', ');
        const arSum = pickedArr.map(idx => COINS[idx]).join(' + ') + ' = ' + F[N];
        setStatus(
          'Done! <code>F[' + N + '] = ' + F[N] + '</code>. Backtracking selects non-adjacent coins ' + enList + ' (highlighted in green).',
          'خلصنا! أكبر مجموع <code>F[' + N + '] = ' + F[N] + '</code>. العملات المختارة بدون تجاور هي <code>' + arSum + '</code> (مظللة بالأخضر).',
          'ok'
        );
      } else {
        render();
        setStatus(
          'At <code>i = ' + prevI + '</code>: <code>max(F[' + (prevI - 2) + ']+C[' + prevI + '] = ' + takeVal + ', F[' + (prevI - 1) + '] = ' + skipVal + ') = ' + best + '</code> (' + (took ? 'took coin' : 'skipped coin') + '). Ready for <code>i = ' + curI + '</code>.',
          'عند <code>i = ' + prevI + '</code>: <code>max(' + takeVal + ', ' + skipVal + ') = ' + best + '</code> (' + (took ? 'أخذنا العملة' : 'تركنا العملة') + '). الحين جاهزين لـ <code>i = ' + curI + '</code>.',
          'ok'
        );
      }
    }

    function handleDIY(choice) {
      if (done) return;
      const takeVal = F[curI - 2] + COINS[curI];
      const skipVal = F[curI - 1];
      const best = Math.max(takeVal, skipVal);
      const chosenVal = choice === 'take' ? takeVal : skipVal;
      if (chosenVal === best) {
        commitStep();
      } else {
        setStatus(
          'Not the maximum! Compare <code>Take = ' + takeVal + '</code> vs <code>Skip = ' + skipVal + '</code>. Pick the larger branch (<code>' + best + '</code>).',
          'مو الأكبر! قارن بين الأخذ <code>' + takeVal + '</code> والترك <code>' + skipVal + '</code>، واختار القيمة الأكبر (<code>' + best + '</code>).',
          'err'
        );
      }
    }

    function reset() {
      clearInterval(playTimer); playTimer = null;
      curI = 2;
      F = [0, COINS[1], null, null, null, null, null];
      done = false;
      render();
      btnStep.disabled = mode === 'diy';
      btnPlay.disabled = mode === 'diy';
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Base cases <code>F[0] = 0</code> and <code>F[1] = ' + COINS[1] + '</code> are set. Press <strong>Compute Next F[i]</strong> to glide across the coins.',
          'وضع العرض: حالات البداية <code>F[0] = 0</code> و <code>F[1] = ' + COINS[1] + '</code> جاهزة. اضغط <strong>احسب F[i] الجاي</strong> وشوف المؤشر يمشي عليها.'
        );
      } else {
        setStatus(
          'Do It Yourself Mode: For <code>i = 2</code>, click the winning branch below to fill <code>F[2]</code>!',
          'وضع التجربة بيدك: عند <code>i = 2</code>، اضغط على الخيار الأكبر تحت عشان تعبّي <code>F[2]</code>!'
        );
      }
    }

    function randomizeCoins() {
      COINS = [0];
      for (let i = 1; i <= N; i++) {
        COINS.push(1 + Math.floor(Math.random() * 15));
      }
      reset();
      setStatus(
        'Generated fresh coins <code>C = [' + COINS.slice(1).join(', ') + ']</code>! Base cases <code>F[0] = 0</code>, <code>F[1] = ' + COINS[1] + '</code> are ready.',
        'ولّدنا عملات جديدة <code>C = [' + COINS.slice(1).join(', ') + ']</code>! حالات البداية <code>F[0] = 0</code> و <code>F[1] = ' + COINS[1] + '</code> جاهزة.',
        'ok'
      );
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.crMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', () => { if (!done) commitStep(); });
    btnPlay.addEventListener('click', () => {
      if (playTimer) { clearInterval(playTimer); playTimer = null; return; }
      playTimer = setInterval(() => {
        if (done) { clearInterval(playTimer); playTimer = null; return; }
        commitStep();
      }, 950);
    });
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeCoins);
    reset();
  })();

  /* ==================== 2. LCS DP MATRIX STAGE ==================== */
  (function initLCSStage() {
    let X = 'ABCBDAB';
    let Y = 'BDCABA';
    let M = X.length; // 7
    let N = Y.length; // 6

    const gridEl = document.getElementById('lcs-grid');
    const statusEl = document.getElementById('lcs-status');
    const btnStep = document.getElementById('lcs-btn-step');
    const btnRow = document.getElementById('lcs-btn-row');
    const btnPlay = document.getElementById('lcs-btn-play');
    const btnTrace = document.getElementById('lcs-btn-trace');
    const btnReset = document.getElementById('lcs-btn-reset');
    const btnRand = document.getElementById('lcs-btn-rand');
    const modeBtns = document.querySelectorAll('[data-lcs-mode]');

    if (!gridEl) return;

    let mode = 'demo';
    let curI = 1, curJ = 1;
    let table = [];
    let dirs = [];
    let filledDone = false;
    let traceSet = new Set();
    let matchSet = new Set();
    let playTimer = null;

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    function initArrays() {
      table = Array.from({ length: M + 1 }, () => new Array(N + 1).fill(null));
      dirs = Array.from({ length: M + 1 }, () => new Array(N + 1).fill(''));
      for (let i = 0; i <= M; i++) table[i][0] = 0;
      for (let j = 0; j <= N; j++) table[0][j] = 0;
    }

    function render() {
      gridEl.style.gridTemplateColumns = 'repeat(' + (N + 2) + ', 46px)';
      gridEl.innerHTML = '';

      // Top header row: corner, j=0 (ε), then Y chars
      const corner = document.createElement('div');
      corner.className = 'lcs-hdr';
      corner.innerHTML = '<span>X\\Y</span>';
      gridEl.appendChild(corner);

      for (let j = 0; j <= N; j++) {
        const h = document.createElement('div');
        h.className = 'lcs-hdr';
        h.innerHTML = '<span>' + (j === 0 ? 'ε' : Y[j - 1]) + '</span><span class="sub">j=' + j + '</span>';
        gridEl.appendChild(h);
      }

      const isMatchCur = !filledDone && X[curI - 1] === Y[curJ - 1];

      for (let i = 0; i <= M; i++) {
        const rh = document.createElement('div');
        rh.className = 'lcs-hdr';
        rh.innerHTML = '<span>' + (i === 0 ? 'ε' : X[i - 1]) + '</span><span class="sub">i=' + i + '</span>';
        gridEl.appendChild(rh);

        for (let j = 0; j <= N; j++) {
          const cell = document.createElement('div');
          let cls = 'lcs-cell';
          if (i === 0 || j === 0) cls += ' is-base';

          const key = i + ',' + j;
          if (matchSet.has(key)) cls += ' is-trace-match';
          else if (traceSet.has(key)) cls += ' is-trace';
          else if (!filledDone && i === curI && j === curJ) cls += ' is-active';
          else if (!filledDone) {
            if (isMatchCur && i === curI - 1 && j === curJ - 1) cls += ' is-dep-diag clickable';
            else if (!isMatchCur && ((i === curI - 1 && j === curJ) || (i === curI && j === curJ - 1))) {
              cls += ' is-dep-side clickable';
            }
          }

          if (mode === 'diy' && !filledDone && ((i === curI - 1 && j === curJ - 1) || (i === curI - 1 && j === curJ) || (i === curI && j === curJ - 1))) {
            cls += ' clickable';
            cell.addEventListener('click', () => handleDIYClick(i, j, cell));
          }

          cell.className = cls;
          const val = table[i][j] === null ? '' : table[i][j];
          const arrow = dirs[i][j] ? '<span class="dir-arrow">' + dirs[i][j] + '</span>' : '';
          cell.innerHTML = arrow + '<span>' + val + '</span>';
          gridEl.appendChild(cell);
        }
      }
    }

    function computeCell(i, j) {
      if (X[i - 1] === Y[j - 1]) {
        table[i][j] = table[i - 1][j - 1] + 1;
        dirs[i][j] = '↖';
        return { matched: true, val: table[i][j], dir: '↖' };
      } else if (table[i - 1][j] >= table[i][j - 1]) {
        table[i][j] = table[i - 1][j];
        dirs[i][j] = '↑';
        return { matched: false, val: table[i][j], dir: '↑' };
      } else {
        table[i][j] = table[i][j - 1];
        dirs[i][j] = '←';
        return { matched: false, val: table[i][j], dir: '←' };
      }
    }

    function advanceCursor() {
      curJ++;
      if (curJ > N) {
        curJ = 1;
        curI++;
      }
      if (curI > M) {
        filledDone = true;
        clearInterval(playTimer); playTimer = null;
      }
    }

    function stepOne() {
      if (filledDone) return;
      const i = curI, j = curJ;
      const res = computeCell(i, j);
      advanceCursor();
      render();
      if (filledDone) {
        setStatus(
          'Table complete! <code>c[' + M + ', ' + N + '] = ' + table[M][N] + '</code>. Press <strong>Trace LCS Back</strong> to highlight the exact subsequence.',
          'الجدول اكتمل! طول الـ <bdi dir="ltr">LCS</bdi> هو <code>c[' + M + ', ' + N + '] = ' + table[M][N] + '</code>. اضغط <strong>تتبع الـ LCS بالعكس</strong> عشان تشوف حروف التسلسل.',
          'ok'
        );
      } else if (res.matched) {
        setStatus(
          'Match <code>X[' + i + '] = Y[' + j + '] = ' + X[i - 1] + '</code>! Diagonal <code>↖</code> + 1 → <code>c[' + i + ',' + j + '] = ' + res.val + '</code>.',
          'تطابق <code>' + X[i - 1] + ' == ' + Y[j - 1] + '</code>! أخذنا القطر <code>↖</code> وزدنا 1 → <code>c[' + i + ',' + j + '] = ' + res.val + '</code>.',
          'ok'
        );
      } else {
        setStatus(
          'Mismatch <code>' + X[i - 1] + ' ≠ ' + Y[j - 1] + '</code>: took <code>max(↑, ←)</code> = <code>' + res.val + '</code> (' + res.dir + ').',
          'اختلاف <code>' + X[i - 1] + ' ≠ ' + Y[j - 1] + '</code>: أخذنا الأكبر بين فوق ويسار = <code>' + res.val + '</code> (' + res.dir + ').'
        );
      }
    }

    function handleDIYClick(ci, cj, cellEl) {
      if (filledDone) return;
      const isMatch = X[curI - 1] === Y[curJ - 1];
      let valid = false;
      if (isMatch) {
        valid = (ci === curI - 1 && cj === curJ - 1);
      } else {
        const up = table[curI - 1][curJ];
        const left = table[curI][curJ - 1];
        if (up > left) valid = (ci === curI - 1 && cj === curJ);
        else if (left > up) valid = (ci === curI && cj === curJ - 1);
        else valid = ((ci === curI - 1 && cj === curJ) || (ci === curI && cj === curJ - 1));
      }

      if (valid) {
        stepOne();
      } else {
        cellEl.classList.add('is-err');
        setTimeout(() => cellEl.classList.remove('is-err'), 420);
        if (isMatch) {
          setStatus(
            'Look closer: <code>X[' + curI + '] = ' + X[curI - 1] + '</code> MATCHES <code>Y[' + curJ + '] = ' + Y[curJ - 1] + '</code>! Click the glowing <strong>diagonal</strong> cell <code>(' + (curI - 1) + ', ' + (curJ - 1) + ')</code> to add +1.',
            'ركز شوي: الحرفين <code>' + X[curI - 1] + '</code> و <code>' + Y[curJ - 1] + '</code> متطابقين! اضغط على خلية <strong>القطر</strong> المنوّرة بالأخضر <code>(' + (curI - 1) + ', ' + (curJ - 1) + ')</code> عشان تزيد 1.',
            'err'
          );
        } else {
          setStatus(
            'Mismatch (<code>' + X[curI - 1] + ' ≠ ' + Y[curJ - 1] + '</code>): click the <strong>larger</strong> of top <code>c[' + (curI - 1) + ',' + curJ + '] = ' + table[curI - 1][curJ] + '</code> or left <code>c[' + curI + ',' + (curJ - 1) + '] = ' + table[curI][curJ - 1] + '</code>!',
            'اختلاف (<code>' + X[curI - 1] + ' ≠ ' + Y[curJ - 1] + '</code>): اضغط على الخلية <strong>الأكبر</strong> بين اللي فوق (<code>' + table[curI - 1][curJ] + '</code>) أو اللي يسار (<code>' + table[curI][curJ - 1] + '</code>)!',
            'err'
          );
        }
      }
    }

    function completeRow() {
      if (filledDone) return;
      const targetRow = curI;
      while (!filledDone && curI === targetRow) {
        computeCell(curI, curJ);
        advanceCursor();
      }
      render();
      if (filledDone) {
        setStatus(
          'All rows filled! <code>c[' + M + ', ' + N + '] = ' + table[M][N] + '</code>. Press <strong>Trace LCS Back</strong> to extract the exact LCS.',
          'كل الصفوف تعبت! <code>c[' + M + ', ' + N + '] = ' + table[M][N] + '</code>. اضغط <strong>تتبع الـ LCS بالعكس</strong> عشان نطلع أطول تسلسل مشترك.',
          'ok'
        );
      } else {
        setStatus(
          'Completed row <code>' + targetRow + '</code> (<code>X[' + targetRow + '] = ' + X[targetRow - 1] + '</code>). Now on row <code>' + curI + '</code>.',
          'كمّلنا صف <code>' + targetRow + '</code> (<code>' + X[targetRow - 1] + '</code>). الحين انتقلنا لصف <code>' + curI + '</code>.'
        );
      }
    }

    function runTraceback() {
      // Fill any remaining cells first if user jumps straight to trace
      while (!filledDone) {
        computeCell(curI, curJ);
        advanceCursor();
      }
      traceSet.clear();
      matchSet.clear();
      let i = M, j = N;
      const chars = [];
      while (i > 0 && j > 0) {
        traceSet.add(i + ',' + j);
        if (dirs[i][j] === '↖') {
          matchSet.add(i + ',' + j);
          chars.push(X[i - 1]);
          i--; j--;
        } else if (dirs[i][j] === '↑') {
          i--;
        } else {
          j--;
        }
      }
      chars.reverse();
      render();
      setStatus(
        'Traceback complete! Following <code>↖</code> arrows from <code>(' + M + ',' + N + ')</code> recovers LCS = <strong><code>' + chars.join('') + '</code></strong> (length <code>' + chars.length + '</code>).',
        'التتبع خلص! مشينا ورا أسهم <code>↖</code> من <code>(' + M + ',' + N + ')</code> وطلع معنا أطول تسلسل مشترك: <strong><code>' + chars.join('') + '</code></strong> (طوله <code>' + chars.length + '</code>).',
        'ok'
      );
    }

    function computeLcsLen(a, b) {
      const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
      return dp[a.length][b.length];
    }

    function randomizeStrings() {
      const ALPHA = ['A', 'B', 'C', 'D'];
      const mkStr = len => Array.from({ length: len }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
      let a = '', b = '', tries = 0;
      do {
        a = mkStr(6 + Math.floor(Math.random() * 2));
        b = mkStr(6 + Math.floor(Math.random() * 2));
        tries++;
      } while ((a === b || computeLcsLen(a, b) < 3) && tries < 200);
      X = a;
      Y = b;
      M = X.length;
      N = Y.length;
      reset();
      setStatus(
        'Generated fresh strings <code>X = ' + X + '</code> (m=' + M + ') and <code>Y = ' + Y + '</code> (n=' + N + ')! Ready to compute the LCS matrix.',
        'ولّدنا سلسلتين جديدتين <code>X = ' + X + '</code> و <code>Y = ' + Y + '</code>! جاهزين نعبّي مصفوفة <bdi dir="ltr">LCS</bdi>.',
        'ok'
      );
    }

    function reset() {
      clearInterval(playTimer); playTimer = null;
      curI = 1; curJ = 1;
      filledDone = false;
      traceSet.clear();
      matchSet.clear();
      initArrays();
      render();
      btnStep.disabled = mode === 'diy';
      btnPlay.disabled = mode === 'diy';
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Next Cell</strong>, <strong>Complete Row</strong>, or <strong>Auto-Play</strong> to fill the LCS matrix for <code>X = ' + X + '</code> vs <code>Y = ' + Y + '</code>.',
          'وضع العرض: اضغط <strong>الخلية الجاية</strong> أو <strong>كمّل الصف</strong> أو <strong>تشغيل</strong> عشان تشوف تعبئة مصفوفة <bdi dir="ltr">LCS</bdi> لـ <code>' + X + '</code> و <code>' + Y + '</code>.'
        );
      } else {
        setStatus(
          'Do It Yourself Mode: For the glowing brass cell <code>(1, 1)</code> (<code>' + X[0] + '</code> vs <code>' + Y[0] + '</code>), click its winning source cell (diagonal on match, or max of top/left on mismatch). Use <strong>Complete Current Row</strong> anytime to fast-forward!',
          'وضع التجربة بيدك: للخلية المنوّرة <code>(1, 1)</code> (<code>' + X[0] + '</code> مقابل <code>' + Y[0] + '</code>)، اضغط على الخلية المصدر الصح (القطر عند التطابق، أو الأكبر بين فوق ويسار عند الاختلاف). وتقدر تضغط <strong>كمّل الصف</strong> بأي وقت!'
        );
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.lcsMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', stepOne);
    btnRow.addEventListener('click', completeRow);
    btnTrace.addEventListener('click', runTraceback);
    btnPlay.addEventListener('click', () => {
      if (playTimer) { clearInterval(playTimer); playTimer = null; return; }
      playTimer = setInterval(() => {
        if (filledDone) { clearInterval(playTimer); playTimer = null; runTraceback(); return; }
        stepOne();
      }, 280);
    });
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeStrings);
    reset();
  })();

  /* ==================== 3. WARSHALL TRANSITIVE CLOSURE STAGE ==================== */
  (function initWarshallStage() {
    const LABELS = ['a', 'b', 'c', 'd'];
    const NODE_POS = [
      { x: 44,  y: 42 },
      { x: 152, y: 42 },
      { x: 44,  y: 148 },
      { x: 152, y: 148 }
    ];
    // Exact Levitin / Deck 14 4-vertex digraph: a->b, b->d, d->a, d->c
    let R0 = [
      [0, 1, 0, 0],
      [0, 0, 0, 1],
      [0, 0, 0, 0],
      [1, 0, 1, 0]
    ];

    const matEl = document.getElementById('w-matrix');
    const lblEl = document.getElementById('w-matrix-label');
    const svgEl = document.getElementById('w-svg');
    const capEl = document.getElementById('w-graph-caption');
    const statusEl = document.getElementById('w-status');
    const btnStep = document.getElementById('w-btn-step');
    const btnNoFlip = document.getElementById('w-btn-noflip');
    const btnReset = document.getElementById('w-btn-reset');
    const btnRand = document.getElementById('war-btn-rand');
    const modeBtns = document.querySelectorAll('[data-w-mode]');

    if (!matEl) return;

    let mode = 'demo';
    let kStep = 0; // 0 = R^(0), 1..4 = R^(k)
    let mat = [];
    let flippedSet = new Set();
    let pendingDIYFlips = new Set();

    function cloneMat(m) { return m.map(r => r.slice()); }

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    function getFlipsForPivot(m, p) {
      const s = new Set();
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          if (m[i][j] === 0 && m[i][p] === 1 && m[p][j] === 1) {
            s.add(i + ',' + j);
          }
        }
      }
      return s;
    }

    function renderDigraphSVG() {
      if (!svgEl) return;
      let html = '<defs><marker id="wArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#d8a642"/></marker></defs>';
      const edgeLabels = [];
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          if (i === j || R0[i][j] !== 1) continue;
          edgeLabels.push(LABELS[i] + '→' + LABELS[j]);
          const p1 = NODE_POS[i], p2 = NODE_POS[j];
          const dx = p2.x - p1.x, dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy);
          const ux = dx / len, uy = dy / len;
          const hasReverse = R0[j][i] === 1;
          if (hasReverse) {
            // Offset perpendicular curve so bidirectional arrows stay separated
            const nx = -uy, ny = ux;
            const curve = 16;
            const x1 = p1.x + ux * 18 + nx * 5;
            const y1 = p1.y + uy * 18 + ny * 5;
            const x2 = p2.x - ux * 23 + nx * 5;
            const y2 = p2.y - uy * 23 + ny * 5;
            const cx = (p1.x + p2.x) / 2 + nx * curve;
            const cy = (p1.y + p2.y) / 2 + ny * curve;
            html += '<path d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" fill="none" stroke="#d8a642" stroke-width="2" marker-end="url(#wArrow)"/>';
          } else {
            const x1 = p1.x + ux * 18;
            const y1 = p1.y + uy * 18;
            const x2 = p2.x - ux * 23;
            const y2 = p2.y - uy * 23;
            html += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#d8a642" stroke-width="2" marker-end="url(#wArrow)"/>';
          }
        }
      }
      html += '<g font-family="IBM Plex Mono, monospace" font-size="13" font-weight="600" text-anchor="middle" dominant-baseline="central">';
      for (let i = 0; i < 4; i++) {
        const p = NODE_POS[i];
        html += '<circle id="wn-' + i + '" cx="' + p.x + '" cy="' + p.y + '" r="18" fill="#25201c" stroke="#c9bfb0" stroke-width="2"/>';
        html += '<text x="' + p.x + '" y="' + p.y + '" fill="#f4efe6">' + LABELS[i] + ' (' + (i + 1) + ')</text>';
      }
      html += '</g>';
      svgEl.innerHTML = html;
      if (capEl) {
        const listStr = edgeLabels.join(', ');
        capEl.innerHTML = '<span data-en-only>Edges: ' + listStr + '</span><span data-ar-only>الحواف: <bdi dir="ltr">' + listStr + '</bdi></span>';
      }
    }

    function updateGraphNodes(pivotIdx) {
      for (let i = 0; i < 4; i++) {
        const c = document.getElementById('wn-' + i);
        if (!c) continue;
        if (i === pivotIdx) {
          c.setAttribute('stroke', '#d8a642');
          c.setAttribute('fill', '#3b2e16');
        } else {
          c.setAttribute('stroke', '#c9bfb0');
          c.setAttribute('fill', '#25201c');
        }
      }
    }

    function render() {
      const activePivot = (mode === 'diy' && kStep < 4) ? kStep : (kStep > 0 ? kStep - 1 : -1);
      updateGraphNodes(activePivot);

      const sup = ['⁰', '¹', '²', '³', '⁴'][kStep];
      if (mode === 'diy' && kStep < 4) {
        lblEl.textContent = 'Building R' + ['¹', '²', '³', '⁴'][kStep] + ' (Pivot k = ' + (kStep + 1) + ': ' + LABELS[kStep] + ')';
      } else {
        lblEl.textContent = 'Matrix R' + sup + (kStep === 0 ? ' (Initial Adjacency)' : kStep === 4 ? ' (Transitive Closure T)' : ' (Pivot k = ' + kStep + ': ' + LABELS[kStep - 1] + ')');
      }

      matEl.innerHTML = '';
      const corner = document.createElement('div');
      corner.className = 'w-hdr';
      corner.textContent = '';
      matEl.appendChild(corner);

      for (let j = 0; j < 4; j++) {
        const h = document.createElement('div');
        h.className = 'w-hdr' + (j === activePivot ? ' is-pivot-k' : '');
        h.textContent = LABELS[j];
        matEl.appendChild(h);
      }

      for (let i = 0; i < 4; i++) {
        const rh = document.createElement('div');
        rh.className = 'w-hdr' + (i === activePivot ? ' is-pivot-k' : '');
        rh.textContent = LABELS[i];
        matEl.appendChild(rh);

        for (let j = 0; j < 4; j++) {
          const cell = document.createElement('div');
          let cls = 'w-cell';
          if (mat[i][j] === 1) cls += ' is-one';
          if (activePivot >= 0) {
            if (i === activePivot && j === activePivot) cls += ' is-pivot-cross';
            else if (i === activePivot) cls += ' is-pivot-row';
            else if (j === activePivot) cls += ' is-pivot-col';
          }
          if (flippedSet.has(i + ',' + j)) cls += ' is-flipped';
          if (mode === 'diy' && kStep < 4 && mat[i][j] === 0) {
            cls += ' clickable';
            cell.addEventListener('click', () => handleDIYClick(i, j, cell));
          }
          cell.className = cls;
          cell.textContent = mat[i][j];
          matEl.appendChild(cell);
        }
      }
    }

    function demoAdvance() {
      if (kStep >= 4) return;
      const p = kStep;
      const flips = getFlipsForPivot(mat, p);
      flippedSet = new Set(flips);
      flips.forEach(key => {
        const [i, j] = key.split(',').map(Number);
        mat[i][j] = 1;
      });
      kStep++;
      render();

      const names = Array.from(flips).map(key => {
        const [i, j] = key.split(',').map(Number);
        return '(' + LABELS[i] + ',' + LABELS[j] + ')';
      });
      if (flips.size === 0) {
        setStatus(
          '<strong>R⁽' + kStep + '⁾</strong> (pivot <code>' + LABELS[p] + '</code>): Zero new flips — no new <code>0 → 1</code> paths through <code>' + LABELS[p] + '</code>.',
          '<strong>R⁽' + kStep + '⁾</strong> (الوسيط <code>' + LABELS[p] + '</code>): ما انقلب ولا صفر — ما في مسارات جديدة عن طريق <code>' + LABELS[p] + '</code>.'
        );
      } else {
        setStatus(
          '<strong>R⁽' + kStep + '⁾</strong> (pivot <code>' + LABELS[p] + '</code>): Flipped <strong>' + flips.size + '</strong> cell(s) <code>0 → 1</code>: <code>' + names.join(', ') + '</code>.' + (kStep === 4 ? ' Transitive Closure complete!' : ''),
          '<strong>R⁽' + kStep + '⁾</strong> (الوسيط <code>' + LABELS[p] + '</code>): قلبنا <strong>' + flips.size + '</strong> خانة من <code>0 → 1</code>: <code>' + names.join(', ') + '</code>.' + (kStep === 4 ? ' خلصنا الإغلاق المتعدي!' : ''),
          'ok'
        );
      }
    }

    function setupDIYStage() {
      flippedSet.clear();
      if (kStep >= 4) {
        btnNoFlip.hidden = true;
        render();
        setStatus(
          'All 4 pivots done! You constructed the exact Transitive Closure <code>R⁽⁴⁾</code>.',
          'برافو عليك! خلصت الـ 4 رؤوس وبنيت مصفوفة <bdi dir="ltr">Transitive Closure</bdi> <code>R⁽⁴⁾</code> بالكامل.',
          'ok'
        );
        return;
      }
      pendingDIYFlips = getFlipsForPivot(mat, kStep);
      btnNoFlip.hidden = pendingDIYFlips.size > 0;
      render();
      if (pendingDIYFlips.size === 0) {
        setStatus(
          'Pivot <code>k = ' + (kStep + 1) + ' (' + LABELS[kStep] + ')</code>: Look at row <code>' + LABELS[kStep] + '</code> — can anything flip? Click <strong>Confirm No Flips</strong>!',
          'الوسيط <code>k = ' + (kStep + 1) + ' (' + LABELS[kStep] + ')</code>: طالع صف <code>' + LABELS[kStep] + '</code> — هل في أي خانة تنقلب؟ اضغط <strong>ما في أي قلبة</strong>!'
        );
      } else {
        setStatus(
          'Pivot <code>k = ' + (kStep + 1) + ' (' + LABELS[kStep] + ')</code>: Click the <strong>' + pendingDIYFlips.size + '</strong> zero cell(s) where both col <code>' + LABELS[kStep] + '</code> and row <code>' + LABELS[kStep] + '</code> are <code>1</code>.',
          'الوسيط <code>k = ' + (kStep + 1) + ' (' + LABELS[kStep] + ')</code>: اضغط على الـ <strong>' + pendingDIYFlips.size + '</strong> صفر اللي عمود <code>' + LABELS[kStep] + '</code> وصف <code>' + LABELS[kStep] + '</code> عندهم يساوي <code>1</code>.'
        );
      }
    }

    function handleDIYClick(i, j, cellEl) {
      const key = i + ',' + j;
      if (pendingDIYFlips.has(key)) {
        mat[i][j] = 1;
        flippedSet.add(key);
        pendingDIYFlips.delete(key);
        if (pendingDIYFlips.size === 0) {
          kStep++;
          setupDIYStage();
        } else {
          render();
          setStatus(
            'Nice! Flipped <code>(' + LABELS[i] + ',' + LABELS[j] + ') → 1</code>. <strong>' + pendingDIYFlips.size + '</strong> more flip(s) left for pivot <code>' + LABELS[kStep] + '</code>.',
            'ممتاز! قلبنا <code>(' + LABELS[i] + ',' + LABELS[j] + ') → 1</code>. باقي <strong>' + pendingDIYFlips.size + '</strong> خانة للوسيط <code>' + LABELS[kStep] + '</code>.',
            'ok'
          );
        }
      } else {
        cellEl.classList.add('is-err');
        setTimeout(() => cellEl.classList.remove('is-err'), 420);
        setStatus(
          'No flip at <code>(' + LABELS[i] + ',' + LABELS[j] + ')</code>! Check <code>R[' + LABELS[i] + ',' + LABELS[kStep] + '] = ' + mat[i][kStep] + '</code> AND <code>R[' + LABELS[kStep] + ',' + LABELS[j] + '] = ' + mat[kStep][j] + '</code> — both must be <code>1</code>.',
          'ما تنقلب خانة <code>(' + LABELS[i] + ',' + LABELS[j] + ')</code>! شيك <code>R[' + LABELS[i] + ',' + LABELS[kStep] + '] = ' + mat[i][kStep] + '</code> و <code>R[' + LABELS[kStep] + ',' + LABELS[j] + '] = ' + mat[kStep][j] + '</code> — لازم الاثنين يكونون <code>1</code>.',
          'err'
        );
      }
    }

    function countTotalWarshallFlips(m0) {
      const m = cloneMat(m0);
      let total = 0;
      for (let p = 0; p < 4; p++) {
        const flips = getFlipsForPivot(m, p);
        total += flips.size;
        flips.forEach(key => {
          const [i, j] = key.split(',').map(Number);
          m[i][j] = 1;
        });
      }
      return total;
    }

    function randomizeDigraph() {
      const allPairs = [];
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          if (i !== j) allPairs.push([i, j]);
        }
      }
      let cand = null, tries = 0;
      do {
        cand = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
        const pool = allPairs.slice();
        for (let i = pool.length - 1; i > 0; i--) {
          const r = Math.floor(Math.random() * (i + 1));
          const tmp = pool[i]; pool[i] = pool[r]; pool[r] = tmp;
        }
        const edgeCount = 4 + Math.floor(Math.random() * 3); // 4..6 edges
        for (let e = 0; e < edgeCount; e++) {
          const [u, v] = pool[e];
          cand[u][v] = 1;
        }
        tries++;
      } while (countTotalWarshallFlips(cand) < 2 && tries < 200);
      R0 = cand;
      renderDigraphSVG();
      reset();
      setStatus(
        'Generated a fresh 4-vertex digraph! Starting at new <code>R⁽⁰⁾</code> — advance pivots <code>a, b, c, d</code> to see every <code>0 → 1</code> flip.',
        'ولّدنا رسم بياني موجه جديد من 4 رؤوس! بدينا من <code>R⁽⁰⁾</code> الجديدة — امش على الرؤوس <code>a, b, c, d</code> وشوف كيف تنقلب الأصفار.',
        'ok'
      );
    }

    function reset() {
      kStep = 0;
      mat = cloneMat(R0);
      flippedSet.clear();
      pendingDIYFlips.clear();
      btnStep.disabled = mode === 'diy';
      btnNoFlip.hidden = true;
      renderDigraphSVG();
      if (mode === 'demo') {
        render();
        setStatus(
          'Watch Mode: Starting at adjacency matrix <code>R⁽⁰⁾</code>. Press <strong>Advance to Next R⁽ᵏ⁾</strong> to unlock vertices <code>a, b, c, d</code> one by one.',
          'وضع العرض: بدينا من مصفوفة التجاور <code>R⁽⁰⁾</code>. اضغط <strong>انتقل لـ R⁽ᵏ⁾ الجاية</strong> عشان نفتح الرؤوس <code>a, b, c, d</code> واحد ورا الثاني.'
        );
      } else {
        setupDIYStage();
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.wMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoAdvance);
    btnNoFlip.addEventListener('click', () => {
      if (mode === 'diy' && pendingDIYFlips.size === 0 && kStep < 4) {
        kStep++;
        setupDIYStage();
      }
    });
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeDigraph);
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
