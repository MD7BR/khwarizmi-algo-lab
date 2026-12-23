/* ==========================================================================
   CPCS 324 — Kinetic Algorithm Stage Engine (Ch 02: Dynamic Programming)
   Dual-Mode: Watch Demo + Run Yourself (Coin-Row, Warshall)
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
    'Fn': {
      en: ['Coin-Row Value F(i)', 'Maximum total value obtainable from the first i coins without picking two adjacent coins.'],
      ar: ['قيمة صف العملات F(i)', 'أكبر مجموع تقدر تاخذه من أول i عملات بدون ما تاخذ عملتين جنب بعض.']
    },
    'Fchg': {
      en: ['Change-Making F(n)', 'Minimum number of coins needed to make exact change for amount n.'],
      ar: ['صرف العملات F(n)', 'أقل عدد عملات تحتاجه عشان تعطيك المبلغ n بالضبط.']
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

  /* ==================== 2. WARSHALL TRANSITIVE CLOSURE STAGE ==================== */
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

  /* ==================== 3. BILINGUAL INSTANT-GRADED MCQs ==================== */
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
