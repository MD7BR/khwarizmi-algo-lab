/* ==========================================================================
   CPCS 324 — Kinetic Algorithm Stage Engine (Ch 05: Backtracking & B&B)
   Dual-Mode: Watch Demo vs. Run Yourself
   1. 4-Queens Backtracking Board + Synced State-Space Tree (Deck 25)
   2. Branch & Bound Assignment Problem (Deck 26 Exact 4x4 Cost Matrix)
   3. Branch & Bound 0/1 Knapsack (Deck 26 Slides 66-98 + Dynamic Random Items)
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
    'col_check': {
      en: ['Column Constraint (cᵢ ≠ cⱼ)', 'No two queens may share the same column. Since each queen is placed in its own row i, we only track column indices.'],
      ar: ['شرط العمود (cᵢ ≠ cⱼ)', 'ممنوع ملكتين يكونون بنفس العمود، وبما إن كل ملكة بصف لحالها فنشيك العمود والقطر بس.']
    },
    'diag_check': {
      en: ['Diagonal Constraint (|cᵢ − cⱼ| ≠ |i − j|)', 'Two squares lie on the same diagonal iff their horizontal distance equals their vertical distance.'],
      ar: ['شرط القطر (|cᵢ − cⱼ| ≠ |i − j|)', 'مربعين يكونون على نفس القطر لو فرق الأعمدة يساوي فرق الصفوف.']
    },
    'sprime': {
      en: ['Current Subset Sum (s\')', 'Sum of all elements included so far along the path from the root to the current node.'],
      ar: ['المجموع الحالي (s\')', 'مجموع الأرقام اللي اخترناها لين الحين من الجذر للعقدة الحالية.']
    },
    'lb': {
      en: ['Assignment Lower Bound (lb)', 'Sum of already assigned costs plus the minimum available entry in each remaining person\'s row (excluding used job columns).'],
      ar: ['الحد الأدنى للتعيين (lb)', 'مجموع تكلفة الوظائف الموزعة زائد أصغر تكلفة متاحة بصف كل شخص باقي (بعد استبعاد الأعمدة المحجوزة).']
    },
    'ub': {
      en: ['Knapsack Upper Bound (ub)', 'v + (W − w) × (vᵢ₊₁ / wᵢ₊₁): optimistic ceiling assuming remaining space is filled continuously at the best remaining ratio.'],
      ar: ['الحد الأعلى للحقيبة (ub)', 'القيمة الحالية زائد المساحة المتبقية مضروبة بأفضل نسبة ربح متبقية (تقدير متفائل).']
    },
    'ratio': {
      en: ['Value-to-Weight Ratio (vᵢ / wᵢ)', 'Items MUST be sorted in descending ratio order before Branch & Bound so item i+1 gives the best remaining per-unit payoff.'],
      ar: ['نسبة القيمة للوزن (vᵢ / wᵢ)', 'لازم نرتب الأغراض تنازليا حسب هذي النسبة عشان الحد الأعلى يكون صحيح.']
    },
    'tsp_lb': {
      en: ['TSP Lower Bound', 'Half the sum of the two smallest incident edges at every vertex (rounded up), since every tour enters and leaves each city once.'],
      ar: ['الحد الأدنى لـ TSP', 'نصف مجموع أقصر طريقين لكل مدينة (مقرب للأعلى)، لأن الجولة تدخل وتطلع من كل مدينة مرة وحدة.']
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

  /* ==================== 1. 4-QUEENS BACKTRACKING BOARD + STATE-SPACE TREE ==================== */
  (function initNQueensStage() {
    const boardEl = document.getElementById('nq-board');
    const tupleEl = document.getElementById('nq-tuple');
    const treeSvg = document.getElementById('nq-tree');
    const statusEl = document.getElementById('nq-status');
    const btnStep = document.getElementById('nq-btn-step');
    const btnBack = document.getElementById('nq-btn-back');
    const btnReset = document.getElementById('nq-btn-reset');
    const modeBtns = document.querySelectorAll('[data-nq-mode]');

    if (!boardEl || !treeSvg) return;

    // Levitin's exact DFS 4-Queens trace (Deck 25, Slides 66-86)
    const DEMO_TRACE = [
      {
        queens: [1], conflict: null, node: '1', dead: [],
        en: 'Place Queen 1 at <code>(1, 1)</code> — first column of Row 1.',
        ar: 'نحط الملكة 1 عند <code>(1, 1)</code> — أول عمود بالصف الأول.'
      },
      {
        queens: [1], conflict: { r: 2, c: 2 }, node: '1', dead: [],
        en: 'Row 2: Column 1 attacks vertically; Column 2 <code>(2, 2)</code> attacks diagonally! Skip both.',
        ar: 'الصف 2: عمود 1 فيه تعارض عمودي، وعمود 2 <code>(2, 2)</code> فيه تعارض قطري! نتجاوزهم.'
      },
      {
        queens: [1, 3], conflict: null, node: '1-3', dead: [],
        en: 'Place Queen 2 at <code>(2, 3)</code> — first safe square in Row 2.',
        ar: 'نحط الملكة 2 عند <code>(2, 3)</code> — أول مربع آمن بالصف الثاني.'
      },
      {
        queens: [1, 3], conflict: { r: 3, c: 2 }, node: '1-3', dead: ['1-3'],
        en: '<strong>Dead end for Queen 3!</strong> Every square in Row 3 is attacked by Q1=(1,1) or Q2=(2,3). Backtrack to Row 2!',
        ar: '<strong>طريق مسدود للملكة 3!</strong> كل مربعات الصف الثالث مهددة. نرجع (<bdi dir="ltr">Backtrack</bdi>) للصف الثاني!'
      },
      {
        queens: [1, 4], conflict: null, node: '1-4', dead: ['1-3'],
        en: 'Backtracked Q2 from <code>(2, 3)</code> to <code>(2, 4)</code>.',
        ar: 'تراجعنا وحركنا الملكة 2 من <code>(2, 3)</code> إلى <code>(2, 4)</code>.'
      },
      {
        queens: [1, 4, 2], conflict: null, node: '1-4-2', dead: ['1-3'],
        en: 'Place Queen 3 at <code>(3, 2)</code> — the only safe square in Row 3.',
        ar: 'نحط الملكة 3 عند <code>(3, 2)</code> — المربع الآمن الوحيد بالصف الثالث.'
      },
      {
        queens: [1, 4, 2], conflict: { r: 4, c: 3 }, node: '1-4-2', dead: ['1-3', '1-4-2', '1-4', '1'],
        en: '<strong>Dead end for Queen 4!</strong> All columns in Row 4 are attacked. Backtrack ALL the way up to Row 1!',
        ar: '<strong>طريق مسدود للملكة 4!</strong> كل مربعات الصف الرابع مهددة. نتراجع لين الصف الأول كامل!'
      },
      {
        queens: [2], conflict: null, node: '2', dead: ['1-3', '1-4-2', '1-4', '1'],
        en: 'Moved Queen 1 to <code>(1, 2)</code> — starting a fresh branch in the State-Space Tree.',
        ar: 'حركنا الملكة 1 إلى <code>(1, 2)</code> — نبدأ فرع جديد بشجرة الحالات.'
      },
      {
        queens: [2, 4], conflict: null, node: '2-4', dead: ['1-3', '1-4-2', '1-4', '1'],
        en: 'Row 2: Columns 1, 2, 3 are all attacked → place Queen 2 at <code>(2, 4)</code>.',
        ar: 'الصف 2: الأعمدة 1 و 2 و 3 مهددة → نحط الملكة 2 عند <code>(2, 4)</code>.'
      },
      {
        queens: [2, 4, 1], conflict: null, node: '2-4-1', dead: ['1-3', '1-4-2', '1-4', '1'],
        en: 'Place Queen 3 at <code>(3, 1)</code> — safe from both Q1 and Q2!',
        ar: 'نحط الملكة 3 عند <code>(3, 1)</code> — آمنة من الملكة 1 و 2!'
      },
      {
        queens: [2, 4, 1, 3], conflict: null, node: '2-4-1-3', dead: ['1-3', '1-4-2', '1-4', '1'], solved: true,
        en: 'Place Queen 4 at <code>(4, 3)</code> → <strong>Solution Found: (2, 4, 1, 3)!</strong> Zero conflicts!',
        ar: 'نحط الملكة 4 عند <code>(4, 3)</code> → <strong>لقينا الحل الصحيح: (2, 4, 1, 3)!</strong> بدون أي تعارض!'
      }
    ];

    // Tree layout for Demo nodes
    const TREE_NODES = [
      { id: 'root',    parent: null,    x: 230, y: 24,  label: 'Start' },
      { id: '1',       parent: 'root',  x: 115, y: 78,  label: 'Q1=1' },
      { id: '2',       parent: 'root',  x: 345, y: 78,  label: 'Q1=2' },
      { id: '1-3',     parent: '1',     x: 62,  y: 136, label: 'Q2=3' },
      { id: '1-4',     parent: '1',     x: 168, y: 136, label: 'Q2=4' },
      { id: '1-4-2',   parent: '1-4',   x: 168, y: 194, label: 'Q3=2' },
      { id: '2-4',     parent: '2',     x: 345, y: 136, label: 'Q2=4' },
      { id: '2-4-1',   parent: '2-4',   x: 345, y: 194, label: 'Q3=1' },
      { id: '2-4-1-3', parent: '2-4-1', x: 345, y: 242, label: 'Q4=3 ★' }
    ];

    let mode = 'demo';
    let demoIdx = -1;
    let queens = []; // 1-based column per row
    let conflictCell = null; // { r, c }
    let deadNodes = new Set();
    let visitedNodes = new Set(['root']);
    let currentTreeId = 'root';
    let solved = false;

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    function conflictsWith(row1, col1, existing) {
      for (let i = 0; i < existing.length; i++) {
        const r0 = i + 1, c0 = existing[i];
        if (c0 === col1) return { r: r0, c: c0, type: 'col' };
        if (Math.abs(c0 - col1) === Math.abs(r0 - row1)) return { r: r0, c: c0, type: 'diag' };
      }
      return null;
    }

    function hasAnyValidMoveInRow(row1, existing) {
      for (let c = 1; c <= 4; c++) {
        if (!conflictsWith(row1, c, existing)) return true;
      }
      return false;
    }

    function renderBoard() {
      boardEl.innerHTML = '';
      const activeRow = queens.length + 1;
      for (let r = 1; r <= 4; r++) {
        for (let c = 1; c <= 4; c++) {
          const cell = document.createElement('div');
          const isLight = (r + c) % 2 === 0;
          const hasQ = queens[r - 1] === c;
          const isConf = conflictCell && conflictCell.r === r && conflictCell.c === c;
          const isActiveRow = mode === 'diy' && !solved && r === activeRow;

          cell.className = 'nq-cell ' + (isLight ? 'light' : 'dark') +
            (hasQ ? ' has-queen' : '') +
            (solved && hasQ ? ' solved' : '') +
            (isConf ? ' conflict' : '') +
            (isActiveRow ? ' active-row' : '');

          cell.innerHTML = '<span class="nq-coord">' + r + ',' + c + '</span>' + (hasQ ? '♛' : isConf ? '✕' : '');
          if (isActiveRow) {
            cell.addEventListener('click', () => handleDiyPlace(r, c));
          }
          boardEl.appendChild(cell);
        }
      }
      const padded = [0, 1, 2, 3].map(i => (queens[i] !== undefined ? queens[i] : '—'));
      tupleEl.textContent = 'Tuple: [ ' + padded.join(', ') + ' ]';
    }

    function renderTree() {
      if (mode === 'diy') {
        // Dynamic linear branch view for DIY mode
        let out = '';
        const nodes = [{ x: 230, y: 28, label: 'Root', ok: true }];
        queens.forEach((col, i) => {
          nodes.push({ x: 230, y: 28 + (i + 1) * 52, label: 'Q' + (i + 1) + ' = col ' + col, ok: true });
        });
        for (let i = 1; i < nodes.length; i++) {
          out += '<line x1="' + nodes[i - 1].x + '" y1="' + nodes[i - 1].y + '" x2="' + nodes[i].x + '" y2="' + nodes[i].y + '" stroke="' + (solved ? '#49b388' : '#d8a642') + '" stroke-width="2.5"/>';
        }
        nodes.forEach((n, i) => {
          const stroke = solved && i === nodes.length - 1 ? '#49b388' : i === nodes.length - 1 ? '#d8a642' : '#c9bfb0';
          out += '<rect x="' + (n.x - 58) + '" y="' + (n.y - 14) + '" width="116" height="28" rx="6" fill="#25201c" stroke="' + stroke + '" stroke-width="2"/>';
          out += '<text x="' + n.x + '" y="' + (n.y + 4) + '" text-anchor="middle" fill="#f4efe6" font-family="monospace" font-size="12" font-weight="700">' + n.label + '</text>';
        });
        if (conflictCell) {
          const cy = 28 + nodes.length * 52;
          out += '<line x1="230" y1="' + nodes[nodes.length - 1].y + '" x2="340" y2="' + Math.min(242, cy) + '" stroke="#e06353" stroke-width="2" stroke-dasharray="5 4"/>';
          out += '<rect x="285" y="' + (Math.min(242, cy) - 13) + '" width="110" height="26" rx="6" fill="rgba(224,99,83,0.22)" stroke="#e06353" stroke-width="2"/>';
          out += '<text x="340" y="' + (Math.min(242, cy) + 4) + '" text-anchor="middle" fill="#e06353" font-family="monospace" font-size="11" font-weight="700">✕ (' + conflictCell.r + ',' + conflictCell.c + ')</text>';
        }
        treeSvg.innerHTML = out;
        return;
      }

      // Demo mode: full synced Levitin State-Space Tree
      const map = {};
      TREE_NODES.forEach(n => { map[n.id] = n; });
      let out = '';

      TREE_NODES.forEach(n => {
        if (!n.parent || !visitedNodes.has(n.id)) return;
        const p = map[n.parent];
        const isDead = deadNodes.has(n.id);
        const isSol = solved && n.id.startsWith('2');
        const stroke = isDead ? '#e06353' : isSol ? '#49b388' : '#d8a642';
        out += '<line x1="' + p.x + '" y1="' + p.y + '" x2="' + n.x + '" y2="' + n.y + '" stroke="' + stroke + '" stroke-width="2.2"' + (isDead ? ' stroke-dasharray="5 4"' : '') + '/>';
      });

      TREE_NODES.forEach(n => {
        if (!visitedNodes.has(n.id)) return;
        const isDead = deadNodes.has(n.id);
        const isCur = n.id === currentTreeId;
        const isGoal = n.id === '2-4-1-3';
        let fill = '#25201c', stroke = '#c9bfb0';
        if (isDead) { fill = 'rgba(224,99,83,0.18)'; stroke = '#e06353'; }
        if (isCur) { fill = 'rgba(216,166,66,0.22)'; stroke = '#d8a642'; }
        if (isGoal) { fill = 'rgba(73,179,136,0.28)'; stroke = '#49b388'; }

        out += '<rect x="' + (n.x - 36) + '" y="' + (n.y - 14) + '" width="72" height="28" rx="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (isCur || isGoal ? 2.6 : 1.8) + '"/>';
        out += '<text x="' + n.x + '" y="' + (n.y + 4) + '" text-anchor="middle" fill="' + (isDead ? '#e06353' : '#f4efe6') + '" font-family="monospace" font-size="11.5" font-weight="700">' + n.label + (isDead ? ' ✕' : '') + '</text>';
      });
      treeSvg.innerHTML = out;
    }

    function handleDiyPlace(r, c) {
      if (solved) return;
      const hit = conflictsWith(r, c, queens);
      if (hit) {
        conflictCell = { r, c };
        renderBoard();
        renderTree();
        const reasonEn = hit.type === 'col' ? 'same column' : 'same diagonal';
        const reasonAr = hit.type === 'col' ? 'نفس العمود' : 'نفس القطر';
        setStatus(
          'Conflict at <code>(' + r + ', ' + c + ')</code>! Attacked by Queen ' + hit.r + ' at <code>(' + hit.r + ', ' + hit.c + ')</code> (' + reasonEn + '). Pick another column or click <strong>Backtrack</strong>!',
          'تعارض عند <code>(' + r + ', ' + c + ')</code>! الملكة ' + hit.r + ' عند <code>(' + hit.r + ', ' + hit.c + ')</code> تهددها (' + reasonAr + '). اختر عمود ثاني أو اضغط <strong>تراجع خطوة</strong>!',
          'err'
        );
        return;
      }
      conflictCell = null;
      queens.push(c);
      if (queens.length === 4) {
        solved = true;
        renderBoard();
        renderTree();
        setStatus(
          'Solved! Valid 4-Queens placement <code>(' + queens.join(', ') + ')</code> — no two queens attack each other!',
          'كفو عليك! وصلت لحل صحيح <code>(' + queens.join(', ') + ')</code> — ما في ولا ملكتين يتعارضون!',
          'ok'
        );
      } else {
        const nextRow = queens.length + 1;
        const canContinue = hasAnyValidMoveInRow(nextRow, queens);
        renderBoard();
        renderTree();
        if (!canContinue) {
          setStatus(
            'Placed Q' + r + ' at <code>(' + r + ', ' + c + ')</code>, but Row ' + nextRow + ' now has a <strong>DEAD END</strong> (every square is attacked)! Click <strong>Backtrack</strong> to undo!',
            'حطينا الملكة ' + r + ' عند <code>(' + r + ', ' + c + ')</code>، بس الصف ' + nextRow + ' صار <strong>طريق مسدود</strong>! اضغط <strong>تراجع خطوة</strong> عشان تجرب عمود ثاني!',
            'err'
          );
        } else {
          setStatus(
            'Placed Q' + r + ' at <code>(' + r + ', ' + c + ')</code>! Now click a safe square in highlighted Row ' + nextRow + '.',
            'حطينا الملكة ' + r + ' عند <code>(' + r + ', ' + c + ')</code>! الحين اضغط على مربع آمن بالصف المحدد رقم ' + nextRow + '.',
            'ok'
          );
        }
      }
    }

    function demoStep() {
      if (demoIdx >= DEMO_TRACE.length - 1) return;
      demoIdx++;
      const st = DEMO_TRACE[demoIdx];
      queens = st.queens.slice();
      conflictCell = st.conflict;
      currentTreeId = st.node;
      visitedNodes.add(st.node);
      st.dead.forEach(d => deadNodes.add(d));
      solved = !!st.solved;
      renderBoard();
      renderTree();
      setStatus(st.en, st.ar, st.solved ? 'ok' : st.conflict ? 'err' : '');
    }

    function reset() {
      demoIdx = -1;
      queens = [];
      conflictCell = null;
      deadNodes = new Set();
      visitedNodes = new Set(['root']);
      currentTreeId = 'root';
      solved = false;
      btnStep.disabled = mode === 'diy';
      btnBack.hidden = mode !== 'diy';
      renderBoard();
      renderTree();
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Next Step</strong> to trace Levitin\'s exact 4-Queens backtracking search and watch the State-Space Tree prune dead ends.',
          'وضع العرض: اضغط <strong>الخطوة الجاية</strong> عشان تشوف التتبع الكامل لمسألة 4 ملكات مع شجرة الحالات والتراجع.'
        );
      } else {
        setStatus(
          'Run Yourself Mode: Click any square in highlighted <strong>Row 1</strong> to place Queen 1. If you hit a dead end, click <strong>Backtrack</strong>!',
          'وضع التجربة بيدك: اضغط على أي مربع بـ <strong>الصف 1</strong> عشان تحط الملكة الأولى، وإذا وصلت لطريق مسدود اضغط <strong>تراجع خطوة</strong>!'
        );
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.nqMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnBack.addEventListener('click', () => {
      if (!queens.length) return;
      const popped = queens.pop();
      conflictCell = null;
      solved = false;
      renderBoard();
      renderTree();
      setStatus(
        'Backtracked! Removed Queen from column <code>' + popped + '</code>. Try a different column in Row ' + (queens.length + 1) + '.',
        'تراجعنا! شلنا الملكة من عمود <code>' + popped + '</code>. جرّب عمود ثاني بالصف ' + (queens.length + 1) + '.'
      );
    });
    btnReset.addEventListener('click', reset);
    reset();
  })();

  /* ==================== 2. BRANCH & BOUND ASSIGNMENT PROBLEM (Deck 26 + Dynamic) ==================== */
  (function initBnbAssignmentStage() {
    let COST = [
      [9, 2, 7, 8], // a
      [6, 4, 3, 7], // b
      [5, 8, 1, 8], // c
      [7, 6, 9, 4]  // d
    ];
    const PEOPLE = ['a', 'b', 'c', 'd'];

    const matEl = document.getElementById('bnb-matrix');
    const treeSvg = document.getElementById('bnb-tree');
    const bestPill = document.getElementById('bnb-best-pill');
    const statusEl = document.getElementById('bnb-status');
    const btnStep = document.getElementById('bnb-btn-step');
    const btnReset = document.getElementById('bnb-btn-reset');
    const btnRand = document.getElementById('bb-btn-rand');
    const modeBtns = document.querySelectorAll('[data-bnb-mode]');

    if (!matEl || !treeSvg) return;

    let mode = 'demo';
    let ALL_NODES = {};
    let nextNodeId = 1;
    let visible = new Set([0]);
    let expanded = new Set();
    let pruned = new Set();
    let activeId = 0;
    let bestCost = Infinity;
    let optimalId = null;
    let done = false;

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
      updateBestPill();
    });

    function computeLB(mat, assign) {
      let sum = 0;
      const used = new Set(assign);
      for (let r = 0; r < assign.length; r++) {
        sum += mat[r][assign[r]];
      }
      for (let r = assign.length; r < 4; r++) {
        let rowMin = Infinity;
        for (let c = 0; c < 4; c++) {
          if (!used.has(c) && mat[r][c] < rowMin) rowMin = mat[r][c];
        }
        sum += rowMin;
      }
      return sum;
    }

    function createNode(parent, depth, title, assign, leaf) {
      const id = parent === null ? 0 : nextNodeId++;
      const node = {
        id,
        parent,
        depth,
        x: 260,
        y: 28,
        title,
        lb: computeLB(COST, assign),
        assign,
        leaf: !!leaf,
        children: []
      };
      ALL_NODES[id] = node;
      return node;
    }

    function layoutTree() {
      const levelYs = [28, 106, 186, 264];
      const byDepth = [[], [], [], []];
      visible.forEach(id => {
        const n = ALL_NODES[id];
        if (n && byDepth[n.depth]) byDepth[n.depth].push(n);
      });
      for (let d = 0; d < 4; d++) {
        const list = byDepth[d];
        if (!list.length) continue;
        list.sort((a, b) => {
          const pxA = a.parent !== null ? ALL_NODES[a.parent].x : 0;
          const pxB = b.parent !== null ? ALL_NODES[b.parent].x : 0;
          if (pxA !== pxB) return pxA - pxB;
          return a.id - b.id;
        });
        const count = list.length;
        const margin = count <= 2 ? 120 : count === 3 ? 86 : count === 4 ? 64 : 44;
        const span = 520 - 2 * margin;
        list.forEach((n, idx) => {
          n.x = count === 1 ? 260 : Math.round(margin + (span * idx) / (count - 1));
          n.y = levelYs[d];
        });
      }
    }

    function updateBestPill() {
      bestPill.textContent = t('Best Complete Cost: ', 'أفضل تكلفة كاملة: ') + (bestCost === Infinity ? '∞' : bestCost);
    }

    function getLiveNodes() {
      return Array.from(visible).filter(id => {
        const n = ALL_NODES[id];
        return n && !n.leaf && !expanded.has(id) && !pruned.has(id);
      });
    }

    function getBestLiveNode() {
      const live = getLiveNodes();
      if (!live.length) return null;
      return live.reduce((best, id) => (ALL_NODES[id].lb < ALL_NODES[best].lb ? id : best), live[0]);
    }

    function getOptimalPathSet() {
      const set = new Set();
      if (!done || optimalId === null) return set;
      let cur = optimalId;
      while (cur !== null && ALL_NODES[cur]) {
        set.add(cur);
        cur = ALL_NODES[cur].parent;
      }
      return set;
    }

    function renderMatrix() {
      const node = ALL_NODES[activeId];
      const usedCols = new Set(node.assign);
      let html = '<thead><tr><th></th><th>J1</th><th>J2</th><th>J3</th><th>J4</th></tr></thead><tbody>';
      for (let r = 0; r < 4; r++) {
        html += '<tr><th>' + PEOPLE[r] + '</th>';
        let rowMin = Infinity;
        if (r >= node.assign.length) {
          for (let c = 0; c < 4; c++) {
            if (!usedCols.has(c) && COST[r][c] < rowMin) rowMin = COST[r][c];
          }
        }
        let minMarked = false;
        for (let c = 0; c < 4; c++) {
          let cls = '';
          if (r < node.assign.length) {
            cls = node.assign[r] === c ? 'picked' : 'blocked';
          } else if (usedCols.has(c)) {
            cls = 'blocked';
          } else if (COST[r][c] === rowMin && !minMarked) {
            cls = 'row-min';
            minMarked = true;
          }
          html += '<td class="' + cls + '">' + COST[r][c] + '</td>';
        }
        html += '</tr>';
      }
      html += '</tbody>';
      matEl.innerHTML = html;
      updateBestPill();
    }

    function renderTree() {
      layoutTree();
      let out = '';
      const liveSet = new Set(getLiveNodes());
      const optPath = getOptimalPathSet();

      // Count visible nodes per depth for adaptive box width
      const depthCounts = [0, 0, 0, 0];
      visible.forEach(id => {
        const n = ALL_NODES[id];
        if (n) depthCounts[n.depth]++;
      });

      // Draw edges
      Object.values(ALL_NODES).forEach(n => {
        if (n.parent === null || !visible.has(n.id)) return;
        const p = ALL_NODES[n.parent];
        const isPruned = pruned.has(n.id);
        const isOptPath = optPath.has(n.id);
        const stroke = isPruned ? '#e06353' : isOptPath ? '#49b388' : '#d8a642';
        out += '<line x1="' + p.x + '" y1="' + (p.y + 18) + '" x2="' + n.x + '" y2="' + (n.y - 18) + '" stroke="' + stroke + '" stroke-width="' + (isOptPath ? 3 : 2) + '"' + (isPruned ? ' stroke-dasharray="5 4"' : '') + '/>';
      });

      // Draw nodes
      Object.values(ALL_NODES).forEach(n => {
        if (!visible.has(n.id)) return;
        const isLive = liveSet.has(n.id);
        const isPruned = pruned.has(n.id);
        const isOpt = n.id === optimalId && (done || bestCost === n.lb);
        const isExp = expanded.has(n.id);
        const lvlCnt = depthCounts[n.depth] || 1;
        const baseW = n.leaf ? 104 : 84;
        const w = lvlCnt > 4 ? Math.min(baseW, Math.max(60, Math.floor(475 / lvlCnt) - 6)) : baseW;

        let fill = '#25201c', stroke = '#938777';
        if (isLive) { fill = 'rgba(216,166,66,0.16)'; stroke = '#d8a642'; }
        if (isExp) { fill = '#2c251f'; stroke = '#5b9bd5'; }
        if (isPruned) { fill = 'rgba(224,99,83,0.16)'; stroke = '#e06353'; }
        if (isOpt) { fill = 'rgba(73,179,136,0.28)'; stroke = '#49b388'; }

        const clickable = mode === 'diy' && isLive && !done;
        out += '<g class="bnb-node' + (clickable ? ' clickable' : '') + '" data-bnb-id="' + n.id + '">';
        out += '<rect x="' + (n.x - w / 2) + '" y="' + (n.y - 18) + '" width="' + w + '" height="36" rx="7" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (n.id === activeId || isOpt ? 2.6 : 1.8) + '"/>';
        out += '<text x="' + n.x + '" y="' + (n.y - 3) + '" text-anchor="middle" fill="#f4efe6" font-family="monospace" font-size="' + (lvlCnt > 5 ? 9.5 : 11) + '" font-weight="700">' + n.title + '</text>';
        out += '<text x="' + n.x + '" y="' + (n.y + 12) + '" text-anchor="middle" fill="' + (isPruned ? '#e06353' : isOpt ? '#49b388' : '#d8a642') + '" font-family="monospace" font-size="' + (lvlCnt > 5 ? 9.5 : 11) + '" font-weight="700">' + (n.leaf ? 'cost=' : 'lb=') + n.lb + '</text>';
        if (isPruned) {
          out += '<text x="' + (n.x + w / 2 - 4) + '" y="' + (n.y - 10) + '" text-anchor="middle" fill="#e06353" font-family="monospace" font-size="15" font-weight="900">✕</text>';
        }
        out += '</g>';
      });

      treeSvg.innerHTML = out;
      if (mode === 'diy' && !done) {
        treeSvg.querySelectorAll('.bnb-node.clickable').forEach(g => {
          g.addEventListener('click', () => handleExpand(Number(g.dataset.bnbId)));
        });
      }
    }

    function expandNodeChildren(node) {
      if (node.children.length) return node.children;
      const used = new Set(node.assign);
      const remainingCols = [0, 1, 2, 3].filter(c => !used.has(c));
      if (node.assign.length === 0 || node.assign.length === 1) {
        const person = PEOPLE[node.assign.length];
        remainingCols.forEach(c => {
          const child = createNode(node.id, node.depth + 1, person + '→' + (c + 1), node.assign.concat([c]), false);
          node.children.push(child.id);
        });
      } else if (node.assign.length === 2) {
        const [c1, c2] = remainingCols;
        const leaf1 = createNode(node.id, 3, 'c→' + (c1 + 1) + ', d→' + (c2 + 1), node.assign.concat([c1, c2]), true);
        const leaf2 = createNode(node.id, 3, 'c→' + (c2 + 1) + ', d→' + (c1 + 1), node.assign.concat([c2, c1]), true);
        node.children.push(leaf1.id, leaf2.id);
      }
      return node.children;
    }

    function formatAssignment(assign) {
      return assign.map((c, r) => PEOPLE[r] + '→' + (c + 1)).join(', ');
    }

    function handleExpand(id) {
      if (done) return;
      const expected = getBestLiveNode();
      if (expected === null) return;
      if (mode === 'diy' && ALL_NODES[id].lb !== ALL_NODES[expected].lb) {
        const expNode = ALL_NODES[expected];
        setStatus(
          'Not <code>' + ALL_NODES[id].title + '</code> (<code>lb = ' + ALL_NODES[id].lb + '</code>)! Best-First ALWAYS expands the live node with the <strong>smallest lower bound</strong>: click <strong>' + expNode.title + ' (lb = ' + expNode.lb + ')</strong>!',
          'مو <code>' + ALL_NODES[id].title + '</code> (<bdi dir="ltr">lb = ' + ALL_NODES[id].lb + '</bdi>)! أسلوب <bdi dir="ltr">Best-First</bdi> دايما يفتح العقدة الحية بأصغر حد أدنى: اضغط على <strong>' + expNode.title + ' (lb = ' + expNode.lb + ')</strong>!',
          'err'
        );
        return;
      }

      const node = ALL_NODES[id];
      expanded.add(id);
      activeId = id;
      const kids = expandNodeChildren(node);
      kids.forEach(cid => visible.add(cid));

      // Check if any newly generated children are complete leaf solutions
      kids.forEach(cid => {
        const child = ALL_NODES[cid];
        if (child.leaf) {
          if (child.lb < bestCost) {
            if (optimalId !== null) pruned.add(optimalId);
            bestCost = child.lb;
            optimalId = child.id;
          } else {
            pruned.add(child.id);
          }
        }
      });

      // Prune any live internal node with lb >= bestCost
      if (bestCost < Infinity) {
        getLiveNodes().forEach(lid => {
          if (ALL_NODES[lid].lb >= bestCost) pruned.add(lid);
        });
      }

      const nextBest = getBestLiveNode();
      if (nextBest === null && optimalId !== null) {
        done = true;
        activeId = optimalId;
        renderMatrix();
        renderTree();
        const optNode = ALL_NODES[optimalId];
        setStatus(
          'Expanded <code>' + node.title + ' (lb=' + node.lb + ')</code> → Optimal solution <strong>' + formatAssignment(optNode.assign) + ' (Cost = ' + bestCost + ')</strong>! Every other live node has <code>lb ≥ ' + bestCost + '</code> → stamped <strong>✕ Pruned</strong>!',
          'فتحنا <code>' + node.title + ' (lb=' + node.lb + ')</code> → لقينا الحل الأمثل <strong>' + formatAssignment(optNode.assign) + ' (التكلفة = ' + bestCost + ')</strong>! كل العقد الباقية حدها <code>lb ≥ ' + bestCost + '</code> فختمناها بـ <strong>✕ مقصوصة</strong>!',
          'ok'
        );
      } else {
        renderMatrix();
        renderTree();
        const nb = ALL_NODES[nextBest];
        const kidList = kids.map(cid => '<code>' + ALL_NODES[cid].title + ' (' + (ALL_NODES[cid].leaf ? 'cost=' : 'lb=') + ALL_NODES[cid].lb + ')</code>').join(', ');
        setStatus(
          'Expanded <code>' + node.title + ' (lb=' + node.lb + ')</code> → ' + kidList + '. Lowest live bound is now <strong>' + nb.title + ' (lb = ' + nb.lb + ')</strong>!',
          'فتحنا <code>' + node.title + ' (lb=' + node.lb + ')</code>. أصغر حد أدنى حي الحين هو <strong>' + nb.title + ' (lb = ' + nb.lb + ')</strong>!',
          'ok'
        );
      }
    }

    function demoStep() {
      const nxt = getBestLiveNode();
      if (nxt !== null) handleExpand(nxt);
    }

    function dryRunTreeStats(mat) {
      let idSeq = 1;
      const nodes = { 0: { id: 0, lb: computeLB(mat, []), assign: [], leaf: false } };
      const live = new Set([0]);
      let best = Infinity;
      let prunedCnt = 0;
      let guard = 0;
      while (live.size && guard++ < 25) {
        let pick = null;
        live.forEach(id => {
          if (pick === null || nodes[id].lb < nodes[pick].lb) pick = id;
        });
        live.delete(pick);
        if (nodes[pick].lb >= best) { prunedCnt++; continue; }
        const n = nodes[pick];
        const used = new Set(n.assign);
        const rem = [0, 1, 2, 3].filter(c => !used.has(c));
        if (n.assign.length < 2) {
          rem.forEach(c => {
            const cid = idSeq++;
            const lb = computeLB(mat, n.assign.concat([c]));
            nodes[cid] = { id: cid, lb, assign: n.assign.concat([c]), leaf: false };
            if (lb >= best) prunedCnt++;
            else live.add(cid);
          });
        } else {
          const [c1, c2] = rem;
          [n.assign.concat([c1, c2]), n.assign.concat([c2, c1])].forEach(asgn => {
            const cid = idSeq++;
            const cost = computeLB(mat, asgn);
            nodes[cid] = { id: cid, lb: cost, assign: asgn, leaf: true };
            if (cost < best) best = cost;
            else prunedCnt++;
          });
          Array.from(live).forEach(lid => {
            if (nodes[lid].lb >= best) { live.delete(lid); prunedCnt++; }
          });
        }
      }
      return { totalNodes: idSeq, prunedCnt };
    }

    function randomizeMatrix() {
      let cand = null, tries = 0;
      do {
        cand = Array.from({ length: 4 }, () =>
          Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 12))
        );
        const st = dryRunTreeStats(cand);
        if (st.totalNodes >= 9 && st.totalNodes <= 15 && st.prunedCnt >= 3) break;
        tries++;
      } while (tries < 120);
      COST = cand;
      reset();
      const rootLb = ALL_NODES[0].lb;
      setStatus(
        'Generated a fresh 4×4 cost matrix (entries 1..12)! New root lower bound is <code>lb = ' + rootLb + '</code> — expand the lowest-lb node to find the optimal assignment.',
        'ولّدنا مصفوفة تكاليف 4×4 جديدة (أرقام من 1 إلى 12)! الحد الأدنى الجديد بالجذر هو <code>lb = ' + rootLb + '</code> — افتح العقدة بأصغر حد أدنى.',
        'ok'
      );
    }

    function reset() {
      ALL_NODES = {};
      nextNodeId = 1;
      createNode(null, 0, 'Start', [], false);
      visible = new Set([0]);
      expanded = new Set();
      pruned = new Set();
      activeId = 0;
      bestCost = Infinity;
      optimalId = null;
      done = false;
      btnStep.disabled = mode === 'diy';
      renderMatrix();
      renderTree();
      const mins = COST.map(row => Math.min(...row));
      const rootLb = ALL_NODES[0].lb;
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Root lower bound is <code>' + mins.join(' + ') + ' = ' + rootLb + '</code> (blue minimums in matrix). Press <strong>Expand Best Node</strong>!',
          'وضع العرض: الحد الأدنى بالجذر هو <code>' + mins.join(' + ') + ' = ' + rootLb + '</code> (الأرقام الزرقاء بالمصفوفة). اضغط <strong>افتح أفضل عقدة</strong>!'
        );
      } else {
        setStatus(
          'Run Yourself Mode: Click the live node with the <strong>smallest lb</strong> in the tree (start by clicking <strong>Start, lb=' + rootLb + '</strong>)!',
          'وضع التجربة بيدك: اضغط على العقدة الحية اللي لها <strong>أصغر lb</strong> بالشجرة (ابدأ بالضغط على <strong>Start, lb=' + rootLb + '</strong>)!'
        );
      }
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.bnbMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeMatrix);
    reset();
  })();

  /* ==================== 3. BRANCH & BOUND 0/1 KNAPSACK (Deck 26 Slides 66-98 + Dynamic) ==================== */
  (function initBnbKnapsackStage() {
    let CAP = 10;
    let ITEMS = [
      { id: 1, w: 4, v: 40, r: 10 },
      { id: 2, w: 7, v: 42, r: 6 },
      { id: 3, w: 5, v: 25, r: 5 },
      { id: 4, w: 3, v: 12, r: 4 }
    ];

    const tableEl = document.getElementById('kb-items-table');
    const treeSvg = document.getElementById('kb-tree');
    const capPill = document.getElementById('kb-cap-pill');
    const bestPill = document.getElementById('kb-best-pill');
    const subsetPill = document.getElementById('kb-subset-pill');
    const ubPrompt = document.getElementById('kb-ub-prompt');
    const ubLabel = document.getElementById('kb-ub-label');
    const ubInput = document.getElementById('kb-ub-input');
    const ubSubmit = document.getElementById('kb-ub-submit');
    const statusEl = document.getElementById('kb-status');
    const btnStep = document.getElementById('kb-btn-step');
    const btnReset = document.getElementById('kb-btn-reset');
    const btnRand = document.getElementById('kb-btn-rand');
    const modeBtns = document.querySelectorAll('[data-kb-mode]');

    if (!tableEl || !treeSvg) return;

    let mode = 'demo';
    let ALL_NODES = {};
    let nextNodeId = 1;
    let visible = new Set([0]);
    let expanded = new Set();
    let pruned = new Set();
    let activeId = 0;
    let bestVal = -1;
    let optimalId = null;
    let done = false;
    let ubQueue = []; // child node IDs awaiting student ub input in DIY mode

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }

    function computeUB(items, cap, depth, w, v) {
      if (w > cap) return null;
      if (depth >= items.length) return v;
      return v + (cap - w) * items[depth].r;
    }

    function formatUBFormula(items, cap, depth, w, v) {
      if (depth >= items.length) return v + ' (leaf)';
      const r = items[depth].r;
      const ans = v + (cap - w) * r;
      return v + ' + (' + cap + ' − ' + w + ') × ' + r + ' = ' + ans;
    }

    function createNode(parent, depth, branch, itemNum, w, v, taken, confirmed) {
      const id = parent === null ? 0 : nextNodeId++;
      const infeasible = w > CAP;
      const leaf = depth === ITEMS.length;
      const ub = computeUB(ITEMS, CAP, depth, w, v);
      const node = {
        id,
        parent,
        depth,
        branch, // 'root' | 'with' | 'wo'
        itemNum,
        w,
        v,
        ub,
        taken,
        infeasible,
        leaf,
        ubConfirmed: confirmed || infeasible || leaf,
        x: 280,
        y: 32,
        children: []
      };
      ALL_NODES[id] = node;
      return node;
    }

    function getLiveNodes() {
      return Array.from(visible).filter(id => {
        const n = ALL_NODES[id];
        return n && !n.leaf && !n.infeasible && !expanded.has(id) && !pruned.has(id);
      });
    }

    function getBestLiveNode() {
      const live = getLiveNodes();
      if (!live.length) return null;
      return live.reduce((best, id) => {
        const nb = ALL_NODES[best], nc = ALL_NODES[id];
        if (nc.ub > nb.ub) return id;
        if (nc.ub === nb.ub && nc.depth > nb.depth) return id;
        return best;
      }, live[0]);
    }

    function getOptimalPathSet() {
      const set = new Set();
      if (!done || optimalId === null) return set;
      let cur = optimalId;
      while (cur !== null && ALL_NODES[cur]) {
        set.add(cur);
        cur = ALL_NODES[cur].parent;
      }
      return set;
    }

    function layoutTree() {
      const levelYs = [32, 106, 180, 254, 328];
      const byDepth = [[], [], [], [], []];
      visible.forEach(id => {
        const n = ALL_NODES[id];
        if (n && byDepth[n.depth]) byDepth[n.depth].push(n);
      });
      for (let d = 0; d < 5; d++) {
        const list = byDepth[d];
        if (!list.length) continue;
        list.sort((a, b) => {
          const pxA = a.parent !== null ? ALL_NODES[a.parent].x : 0;
          const pxB = b.parent !== null ? ALL_NODES[b.parent].x : 0;
          if (pxA !== pxB) return pxA - pxB;
          if (a.branch !== b.branch) return a.branch === 'with' ? -1 : 1;
          return a.id - b.id;
        });
        const count = list.length;
        const margin = count <= 2 ? 140 : count <= 4 ? 72 : 48;
        const span = 560 - 2 * margin;
        list.forEach((n, idx) => {
          n.x = count === 1 ? 280 : Math.round(margin + (span * idx) / (count - 1));
          n.y = levelYs[d];
        });
      }
    }

    function updateMetrics() {
      capPill.innerHTML = t('Capacity: ', 'السعة القصوى: ') + '<strong>W = ' + CAP + '</strong>';
      bestPill.innerHTML = t('Best Complete Value: ', 'أفضل قيمة كاملة: ') + '<strong>' + (bestVal < 0 ? '—' : 'v* = ' + bestVal) + '</strong>';
      const curNode = ALL_NODES[done && optimalId !== null ? optimalId : activeId] || ALL_NODES[0];
      const subsetStr = curNode.taken.length ? '{' + curNode.taken.join(', ') + '}' : '∅';
      subsetPill.innerHTML = (done ? t('Optimal Subset: ', 'المجموعة المثلى: ') : t('Active Subset: ', 'الأغراض الحالية: ')) + '<strong>' + subsetStr + ' (w=' + curNode.w + '/' + CAP + ')</strong>';
    }

    function renderItemsTable() {
      const curNode = ALL_NODES[done && optimalId !== null ? optimalId : activeId] || ALL_NODES[0];
      const takenSet = new Set(curNode.taken);
      const nextIdx = !curNode.leaf && !curNode.infeasible ? curNode.depth : -1;

      let html = '<thead><tr><th>' + t('Item', 'الغرض') + '</th><th>wᵢ</th><th>vᵢ</th><th>vᵢ/wᵢ</th></tr></thead><tbody>';
      ITEMS.forEach((it, idx) => {
        const cls = takenSet.has(it.id) ? 'item-taken' : (idx === nextIdx && !done ? 'item-next' : '');
        html += '<tr class="' + cls + '"><th>' + it.id + '</th><td>' + it.w + '</td><td>$' + it.v + '</td><td><strong>' + it.r + '</strong></td></tr>';
      });
      html += '</tbody>';
      tableEl.innerHTML = html;
      updateMetrics();
    }

    function updateUbPromptLabel() {
      if (!ubPrompt || !ubLabel || !ubQueue.length) return;
      const node = ALL_NODES[ubQueue[0]];
      if (!node) return;
      const bEn = (node.branch === 'with' ? 'with Item ' : 'w/o Item ') + node.itemNum;
      const bAr = (node.branch === 'with' ? 'مع الغرض ' : 'بدون الغرض ') + node.itemNum;
      const nextIt = ITEMS[node.depth];
      const en = 'Compute <code>ub</code> for <strong>' + bEn + '</strong> (<code>w=' + node.w + ', v=' + node.v + '</code>, next ratio <code>v' + nextIt.id + '/w' + nextIt.id + '=' + nextIt.r + '</code>):';
      const ar = 'احسب الحد الأعلى <code>ub</code> للعقدة <strong>' + bAr + '</strong> (<bdi dir="ltr"><code>w=' + node.w + ', v=' + node.v + '</code></bdi>، النسبة الجاية <bdi dir="ltr"><code>' + nextIt.r + '</code></bdi>):';
      ubLabel.innerHTML = t(en, ar);
    }

    function hideUbPrompt() {
      ubQueue = [];
      if (ubPrompt) ubPrompt.hidden = true;
      if (ubInput) ubInput.value = '';
    }

    function promptNextUb() {
      if (!ubQueue.length) {
        hideUbPrompt();
        return;
      }
      activeId = ubQueue[0];
      updateUbPromptLabel();
      if (ubPrompt) ubPrompt.hidden = false;
      if (ubInput) {
        ubInput.value = '';
        setTimeout(() => ubInput.focus(), 20);
      }
      renderItemsTable();
      renderTree();
    }

    function renderTree() {
      layoutTree();
      let out = '';
      const liveSet = new Set(getLiveNodes());
      const optPath = getOptimalPathSet();
      const pendingId = ubQueue.length ? ubQueue[0] : null;

      const depthCounts = [0, 0, 0, 0, 0];
      visible.forEach(id => {
        const n = ALL_NODES[id];
        if (n) depthCounts[n.depth]++;
      });

      // Draw edges + branch labels
      Object.values(ALL_NODES).forEach(n => {
        if (n.parent === null || !visible.has(n.id)) return;
        const p = ALL_NODES[n.parent];
        const isPruned = pruned.has(n.id) || n.infeasible;
        const isOptPath = optPath.has(n.id);
        const stroke = isPruned ? '#e06353' : isOptPath ? '#49b388' : '#d8a642';
        out += '<line x1="' + p.x + '" y1="' + (p.y + 21) + '" x2="' + n.x + '" y2="' + (n.y - 21) + '" stroke="' + stroke + '" stroke-width="' + (isOptPath ? 3 : 2) + '"' + (isPruned ? ' stroke-dasharray="5 4"' : '') + '/>';

        const mx = Math.round((p.x + n.x) / 2) + (n.branch === 'with' ? -18 : 18);
        const my = Math.round((p.y + 21 + n.y - 21) / 2) + 3;
        const eTxt = (n.branch === 'with' ? 'with ' : 'w/o ') + n.itemNum;
        out += '<text x="' + mx + '" y="' + my + '" text-anchor="middle" fill="' + (isPruned ? '#e06353' : '#c9bfb0') + '" font-family="monospace" font-size="10" font-weight="700">' + eTxt + '</text>';
      });

      // Draw nodes
      Object.values(ALL_NODES).forEach(n => {
        if (!visible.has(n.id)) return;
        const isLive = liveSet.has(n.id);
        const isPruned = pruned.has(n.id) || n.infeasible;
        const isOpt = n.id === optimalId && (done || bestVal === n.v);
        const isExp = expanded.has(n.id);
        const isPending = n.id === pendingId;
        const lvlCnt = depthCounts[n.depth] || 1;
        const boxW = lvlCnt <= 2 ? 114 : lvlCnt <= 4 ? 102 : Math.max(76, Math.floor(525 / lvlCnt) - 6);
        const fSize = lvlCnt > 4 ? 9.5 : 10.5;

        let fill = '#25201c', stroke = '#938777';
        if (isLive) { fill = 'rgba(216,166,66,0.16)'; stroke = '#d8a642'; }
        if (isExp) { fill = '#2c251f'; stroke = '#5b9bd5'; }
        if (isPruned) { fill = 'rgba(224,99,83,0.16)'; stroke = '#e06353'; }
        if (isOpt) { fill = 'rgba(73,179,136,0.28)'; stroke = '#49b388'; }
        if (isPending) { fill = 'rgba(216,166,66,0.32)'; stroke = '#e8c36a'; }

        const clickable = mode === 'diy' && isLive && !done && ubQueue.length === 0;
        const line1 = n.infeasible ? ('w=' + n.w + ' > ' + CAP) : ('w=' + n.w + ', v=' + n.v);
        let line2 = '';
        let line2Color = '#d8a642';
        if (n.infeasible) {
          line2 = 'Infeasible';
          line2Color = '#e06353';
        } else if (!n.ubConfirmed) {
          line2 = 'ub = ?';
          line2Color = '#e8c36a';
        } else if (isOpt) {
          line2 = '★ v* = ' + n.v;
          line2Color = '#49b388';
        } else if (n.leaf) {
          line2 = 'v = ' + n.v;
          line2Color = isPruned ? '#e06353' : '#49b388';
        } else {
          line2 = 'ub = ' + n.ub;
          line2Color = isPruned ? '#e06353' : '#d8a642';
        }

        out += '<g class="bnb-node' + (clickable ? ' clickable' : '') + '" data-kb-id="' + n.id + '">';
        out += '<rect x="' + (n.x - boxW / 2) + '" y="' + (n.y - 21) + '" width="' + boxW + '" height="42" rx="7" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (n.id === activeId || isOpt || isPending ? 2.6 : 1.8) + '"/>';
        out += '<text x="' + n.x + '" y="' + (n.y - 4) + '" text-anchor="middle" fill="' + (n.infeasible ? '#e06353' : '#f4efe6') + '" font-family="monospace" font-size="' + fSize + '" font-weight="700">' + line1 + '</text>';
        out += '<text x="' + n.x + '" y="' + (n.y + 13) + '" text-anchor="middle" fill="' + line2Color + '" font-family="monospace" font-size="' + fSize + '" font-weight="700">' + line2 + '</text>';
        if (isPruned) {
          out += '<text x="' + (n.x + boxW / 2 - 4) + '" y="' + (n.y - 11) + '" text-anchor="middle" fill="#e06353" font-family="monospace" font-size="14" font-weight="900">✕</text>';
        }
        out += '</g>';
      });

      treeSvg.innerHTML = out;
      if (mode === 'diy' && !done) {
        treeSvg.querySelectorAll('.bnb-node').forEach(g => {
          g.addEventListener('click', () => handleDiyNodeClick(Number(g.dataset.kbId)));
        });
      }
    }

    function applyPruningAndCheckDone(lastExpandedNode, extraEn, extraAr) {
      if (bestVal >= 0) {
        getLiveNodes().forEach(lid => {
          if (ALL_NODES[lid].ub <= bestVal) pruned.add(lid);
        });
      }
      const nextBest = getBestLiveNode();
      if (nextBest === null && optimalId !== null) {
        done = true;
        activeId = optimalId;
        const opt = ALL_NODES[optimalId];
        const sub = opt.taken.length ? '{' + opt.taken.join(', ') + '}' : '∅';
        renderItemsTable();
        renderTree();
        setStatus(
          (extraEn ? extraEn + ' ' : '') + 'Optimal solution proven: <strong>Subset ' + sub + '</strong> (<code>w=' + opt.w + '/' + CAP + ', v*=' + opt.v + '</code>)! Every other live node has <code>ub ≤ ' + opt.v + '</code> → stamped <strong>✕ Pruned</strong>!',
          (extraAr ? extraAr + ' ' : '') + 'وصلنا للحل الأمثل المؤكد: <strong>المجموعة <bdi dir="ltr">' + sub + '</bdi></strong> (<bdi dir="ltr"><code>w=' + opt.w + '/' + CAP + ', v*=' + opt.v + '</code></bdi>)! كل العقد الحية الباقية حدها <code>ub ≤ ' + opt.v + '</code> فقصيناها بـ <strong>✕</strong>!',
          'ok'
        );
      } else if (nextBest !== null) {
        const nb = ALL_NODES[nextBest];
        renderItemsTable();
        renderTree();
        const nbTag = nb.parent === null ? 'Root' : ((nb.branch === 'with' ? 'with ' : 'w/o ') + nb.itemNum);
        setStatus(
          (extraEn ? extraEn + ' ' : '') + 'Next highest-ub live node: <strong>' + nbTag + ' (ub = ' + nb.ub + ')</strong>.',
          (extraAr ? extraAr + ' ' : '') + 'أعلى عقدة حية الحين هي: <strong><bdi dir="ltr">' + nbTag + ' (ub = ' + nb.ub + ')</bdi></strong>.',
          'ok'
        );
      } else {
        renderItemsTable();
        renderTree();
      }
    }

    function expandNode(id, isDiy) {
      const node = ALL_NODES[id];
      const item = ITEMS[node.depth];
      expanded.add(id);
      activeId = id;

      const left = createNode(
        node.id, node.depth + 1, 'with', item.id,
        node.w + item.w, node.v + item.v,
        node.taken.concat([item.id]), !isDiy
      );
      const right = createNode(
        node.id, node.depth + 1, 'wo', item.id,
        node.w, node.v,
        node.taken.slice(), !isDiy
      );
      node.children = [left.id, right.id];
      visible.add(left.id);
      visible.add(right.id);

      [left, right].forEach(ch => {
        if (ch.infeasible) {
          pruned.add(ch.id);
        } else if (ch.leaf) {
          if (ch.v > bestVal) {
            if (optimalId !== null) pruned.add(optimalId);
            bestVal = ch.v;
            optimalId = ch.id;
          } else {
            pruned.add(ch.id);
          }
        }
      });

      if (isDiy) {
        const toAsk = [left, right].filter(ch => !ch.infeasible && !ch.leaf && !ch.ubConfirmed);
        if (toAsk.length) {
          ubQueue = toAsk.map(ch => ch.id);
          promptNextUb();
          const infNoteEn = left.infeasible ? ' <code>with ' + item.id + '</code> has <code>w=' + left.w + ' &gt; ' + CAP + '</code> (Infeasible ✕).' : '';
          const infNoteAr = left.infeasible ? ' فرع <code>with ' + item.id + '</code> وزنه <code>' + left.w + ' &gt; ' + CAP + '</code> (غير مقبول ✕).' : '';
          setStatus(
            'Branched on Item <code>' + item.id + '</code>!' + infNoteEn + ' Now compute <code>ub = v + (W − w)·(vᵢ₊₁/wᵢ₊₁)</code> for the highlighted child above.',
            'تفرعنا على الغرض <code>' + item.id + '</code>!' + infNoteAr + ' الحين احسب <code>ub = v + (W − w)·(vᵢ₊₁/wᵢ₊₁)</code> للعقدة المحددة فوق.'
          );
          return;
        }
        applyPruningAndCheckDone(
          node,
          'Branched on Item <code>' + item.id + '</code> (reached leaf level).',
          'تفرعنا على الغرض <code>' + item.id + '</code> (وصلنا لمستوى الأوراق).'
        );
        return;
      }

      // Demo mode: show exact ub calculations for both children
      const leftDescEn = left.infeasible
        ? '<code>with ' + item.id + '</code>: w=' + left.w + ' &gt; ' + CAP + ' (<strong>Infeasible ✕</strong>)'
        : '<code>with ' + item.id + '</code>: ub = <code>' + formatUBFormula(ITEMS, CAP, left.depth, left.w, left.v) + '</code>';
      const rightDescEn = '<code>w/o ' + item.id + '</code>: ub = <code>' + formatUBFormula(ITEMS, CAP, right.depth, right.w, right.v) + '</code>';

      const leftDescAr = left.infeasible
        ? '<bdi dir="ltr"><code>with ' + item.id + '</code></bdi>: الوزن ' + left.w + ' &gt; ' + CAP + ' (<strong>غير مقبول ✕</strong>)'
        : '<bdi dir="ltr"><code>with ' + item.id + '</code>: ub = <code>' + formatUBFormula(ITEMS, CAP, left.depth, left.w, left.v) + '</code></bdi>';
      const rightDescAr = '<bdi dir="ltr"><code>w/o ' + item.id + '</code>: ub = <code>' + formatUBFormula(ITEMS, CAP, right.depth, right.w, right.v) + '</code></bdi>';

      applyPruningAndCheckDone(
        node,
        'Expanded on Item ' + item.id + ' → ' + leftDescEn + ' | ' + rightDescEn + '.',
        'فتحنا الغرض ' + item.id + ' → ' + leftDescAr + ' | ' + rightDescAr + '.'
      );
    }

    function handleDiyNodeClick(id) {
      if (done) return;
      if (ubQueue.length > 0) {
        setStatus(
          'Finish computing <code>ub</code> for the highlighted child node in the input box first!',
          'كمّل حساب <code>ub</code> للعقدة المحددة بالخانة فوق أول شي!',
          'err'
        );
        if (ubInput) ubInput.focus();
        return;
      }
      const n = ALL_NODES[id];
      if (!n || n.leaf || n.infeasible || expanded.has(id) || pruned.has(id)) return;
      const expected = getBestLiveNode();
      if (expected === null) return;
      if (n.ub !== ALL_NODES[expected].ub) {
        const expNode = ALL_NODES[expected];
        const expTag = expNode.parent === null ? 'Root' : ((expNode.branch === 'with' ? 'with ' : 'w/o ') + expNode.itemNum);
        setStatus(
          'Not <code>ub = ' + n.ub + '</code>! For maximization (0/1 Knapsack), Best-First ALWAYS expands the live node with the <strong>highest ub</strong>: click <strong>' + expTag + ' (ub = ' + expNode.ub + ')</strong>!',
          'مو <code>ub = ' + n.ub + '</code>! بمسائل التعظيم (الحقيبة)، أسلوب <bdi dir="ltr">Best-First</bdi> دايما يفتح العقدة الحية بـ <strong>أعلى ub</strong>: اضغط على <strong><bdi dir="ltr">' + expTag + ' (ub = ' + expNode.ub + ')</bdi></strong>!',
          'err'
        );
        return;
      }
      expandNode(id, true);
    }

    function submitDiyUb() {
      if (!ubQueue.length) return;
      const target = ALL_NODES[ubQueue[0]];
      const raw = ubInput ? ubInput.value.trim() : '';
      const val = Number(raw);
      if (!raw || Number.isNaN(val)) {
        setStatus(
          'Enter the upper bound <code>ub</code> value in the box above.',
          'اكتب قيمة الحد الأعلى <code>ub</code> بالخانة فوق.',
          'err'
        );
        if (ubInput) ubInput.focus();
        return;
      }
      if (val !== target.ub) {
        const nextIt = ITEMS[target.depth];
        setStatus(
          'Not <code>' + val + '</code>! Use <code>ub = v + (W − w) × (v' + nextIt.id + '/w' + nextIt.id + ')</code> with <code>v=' + target.v + '</code>, remaining space <code>W−w=' + (CAP - target.w) + '</code>, and ratio <code>' + nextIt.r + '</code>. Try again!',
          'مو <code>' + val + '</code>! طبّق <code>ub = v + (W − w) × (v' + nextIt.id + '/w' + nextIt.id + ')</code> حيث <bdi dir="ltr"><code>v=' + target.v + '</code></bdi> والمساحة الباقية <bdi dir="ltr"><code>W−w=' + (CAP - target.w) + '</code></bdi> والنسبة <bdi dir="ltr"><code>' + nextIt.r + '</code></bdi>. جرّب مرة ثانية!',
          'err'
        );
        if (ubInput) {
          ubInput.select();
          ubInput.focus();
        }
        return;
      }

      target.ubConfirmed = true;
      const formula = formatUBFormula(ITEMS, CAP, target.depth, target.w, target.v);
      ubQueue.shift();

      if (ubQueue.length > 0) {
        promptNextUb();
        setStatus(
          'Correct! <code>ub = ' + formula + '</code>. Now compute <code>ub</code> for the sibling node!',
          'صح عليك! <bdi dir="ltr"><code>ub = ' + formula + '</code></bdi>. الحين احسب <code>ub</code> للعقدة المجاورة!',
          'ok'
        );
      } else {
        hideUbPrompt();
        applyPruningAndCheckDone(
          ALL_NODES[target.parent],
          'Correct! <code>ub = ' + formula + '</code>.',
          'صح عليك! <bdi dir="ltr"><code>ub = ' + formula + '</code></bdi>.'
        );
      }
    }

    function demoStep() {
      if (done) return;
      const nxt = getBestLiveNode();
      if (nxt !== null) expandNode(nxt, false);
    }

    function dryRunKnapsack(items, cap) {
      let idSeq = 1;
      const nodes = { 0: { id: 0, depth: 0, w: 0, v: 0, ub: computeUB(items, cap, 0, 0, 0), leaf: false } };
      const live = new Set([0]);
      let best = -1;
      let infCnt = 0, pruneCnt = 0, guard = 0;
      while (live.size && guard++ < 30) {
        let pick = null;
        live.forEach(id => {
          if (pick === null || nodes[id].ub > nodes[pick].ub || (nodes[id].ub === nodes[pick].ub && nodes[id].depth > nodes[pick].depth)) pick = id;
        });
        live.delete(pick);
        const n = nodes[pick];
        if (n.ub <= best) { pruneCnt++; continue; }
        const it = items[n.depth];
        [
          { w: n.w + it.w, v: n.v + it.v },
          { w: n.w, v: n.v }
        ].forEach(c => {
          const cid = idSeq++;
          if (c.w > cap) { infCnt++; return; }
          const d = n.depth + 1;
          if (d === items.length) {
            if (c.v > best) best = c.v;
            else pruneCnt++;
            return;
          }
          const ub = computeUB(items, cap, d, c.w, c.v);
          nodes[cid] = { id: cid, depth: d, w: c.w, v: c.v, ub, leaf: false };
          if (ub <= best) pruneCnt++;
          else live.add(cid);
        });
        Array.from(live).forEach(lid => {
          if (nodes[lid].ub <= best) { live.delete(lid); pruneCnt++; }
        });
      }
      return { totalNodes: idSeq, infCnt, pruneCnt, best };
    }

    function randomizeItems() {
      let candItems = null, candCap = 10, tries = 0;
      const ratioPool = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
      do {
        candCap = 9 + Math.floor(Math.random() * 4); // 9..12
        const picked = ratioPool.slice().sort(() => Math.random() - 0.5).slice(0, 4).sort((a, b) => b - a);
        candItems = picked.map((r, idx) => {
          const w = 2 + Math.floor(Math.random() * (candCap - 4));
          return { id: idx + 1, w, v: w * r, r };
        });
        const st = dryRunKnapsack(candItems, candCap);
        if (st.totalNodes >= 7 && st.totalNodes <= 15 && st.infCnt >= 1 && st.pruneCnt >= 1 && st.best > 0) break;
        tries++;
      } while (tries < 150);
      ITEMS = candItems;
      CAP = candCap;
      reset();
      const rootFormula = formatUBFormula(ITEMS, CAP, 0, 0, 0);
      setStatus(
        'Generated 4 fresh items sorted by <code>v/w</code> descending (<code>W = ' + CAP + '</code>)! Root <code>ub = ' + rootFormula + '</code>.',
        'ولّدنا 4 أغراض جديدة مرتبة تنازليا حسب <code>v/w</code> (<bdi dir="ltr"><code>W = ' + CAP + '</code></bdi>)! الحد الأعلى بالجذر <bdi dir="ltr"><code>ub = ' + rootFormula + '</code></bdi>.',
        'ok'
      );
    }

    function reset() {
      ALL_NODES = {};
      nextNodeId = 1;
      createNode(null, 0, 'root', 0, 0, 0, [], true);
      visible = new Set([0]);
      expanded = new Set();
      pruned = new Set();
      activeId = 0;
      bestVal = -1;
      optimalId = null;
      done = false;
      hideUbPrompt();
      btnStep.disabled = mode === 'diy';
      renderItemsTable();
      renderTree();
      const rootFormula = formatUBFormula(ITEMS, CAP, 0, 0, 0);
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Root starts at <code>w=0, v=0</code> with <code>ub = ' + rootFormula + '</code>. Press <strong>Expand Highest ub</strong>!',
          'وضع العرض: الجذر يبدأ بـ <bdi dir="ltr"><code>w=0, v=0</code></bdi> والحد الأعلى <bdi dir="ltr"><code>ub = ' + rootFormula + '</code></bdi>. اضغط <strong>افتح أعلى ub</strong>!'
        );
      } else {
        setStatus(
          'Run Yourself Mode: Click the live node with the <strong>highest ub</strong> (start by clicking the Root <code>ub = ' + ALL_NODES[0].ub + '</code>), then compute <code>ub</code> for its children!',
          'وضع التجربة بيدك: اضغط على العقدة الحية اللي لها <strong>أعلى ub</strong> (ابدأ بالجذر <bdi dir="ltr"><code>ub = ' + ALL_NODES[0].ub + '</code></bdi>)، وبعدها احسب <code>ub</code> لأبنائها!'
        );
      }
    }

    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
      renderItemsTable();
      updateUbPromptLabel();
    });

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.kbMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeItems);
    if (ubSubmit) ubSubmit.addEventListener('click', submitDiyUb);
    if (ubInput) {
      ubInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitDiyUb();
        }
      });
    }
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
