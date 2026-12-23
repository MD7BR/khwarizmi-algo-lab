/* ==========================================================================
   CPCS 324 — Kinetic Algorithm Stage Engine (Ch 03: Greedy Techniques)
   Dual-Mode: Watch Demo + Run Yourself (Kruskal MST, Dijkstra, Huffman)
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
    'ET': {
      en: ['MST Edge Set (E_T)', 'Set of accepted edges forming the Minimum Spanning Tree; stops once |E_T| = |V| − 1.'],
      ar: ['أضلاع الشجرة (E_T)', 'مجموعة الأضلاع المقبولة داخل الـ MST، وتوقف أول ما نوصل لـ |V| − 1 ضلع.']
    },
    'V': {
      en: ['Vertices (V)', 'Total number of nodes in the connected weighted graph.'],
      ar: ['الرؤوس (V)', 'عدد العقد الكلي داخل الرسم المتصل.']
    },
    'E': {
      en: ['Edges (E)', 'Total number of weighted edges sorted in non-decreasing order by Kruskal.'],
      ar: ['الأضلاع (E)', 'عدد الأضلاع الكلي اللي ترتبها Kruskal من الأصغر للأكبر.']
    },
    'find': {
      en: ['Union-Find Check Find(u) ≠ Find(v)', 'Checks if vertices u and v are in different connected components (so adding edge (u, v) will NOT form a cycle).'],
      ar: ['فحص الدورات Find(u) ≠ Find(v)', 'يتأكد إن الرأسين u و v بمجموعتين مختلفتين عشان ما نسوي دورة (Cycle).']
    },
    'du': {
      en: ['Tentative Distance d[u]', 'Length of the shortest known path from source s to vertex u so far.'],
      ar: ['المسافة الحالية d[u]', 'طول أقصر مسار عرفناه لين الحين من المصدر s إلى الرأس u.']
    },
    'wuv': {
      en: ['Edge Weight w(u, v)', 'Non-negative cost of traversing the directed edge from u to v (must be ≥ 0).'],
      ar: ['وزن الضلع w(u, v)', 'تكلفة الانتقال من u إلى v، ولازم تكون صفر أو موجب.']
    },
    'pv': {
      en: ['Predecessor parent[v]', 'Previous vertex on the shortest path from source s to v (used to reconstruct the path).'],
      ar: ['الأب السابق parent[v]', 'الرأس اللي جينا منه بأقصر مسار عشان نقدر نرجع نرسم الطريق.']
    },
    'Lavg': {
      en: ['Expected Length L', 'Weighted average number of bits per character: sum of probability p_i × codeword bit length l_i.'],
      ar: ['متوسط الطول L', 'مجموع (احتمالية كل حرف × طول الكود حقه بالبت).']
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

  /* ==================== 1. KRUSKAL'S MST INTERACTIVE GRAPH ==================== */
  (function initKruskalStage() {
    // Exact Deck 17 Example 01 (Levitin Ch 9.2): 6 vertices a..f, 10 edges
    const NODES = {
      a: { x: 64,  y: 72 },
      b: { x: 210, y: 42 },
      c: { x: 356, y: 72 },
      d: { x: 356, y: 204 },
      e: { x: 64,  y: 204 },
      f: { x: 210, y: 170 }
    };
    let EDGES = [
      { id: 0, u: 'b', v: 'c', w: 1 },
      { id: 1, u: 'e', v: 'f', w: 2 },
      { id: 2, u: 'a', v: 'b', w: 3 },
      { id: 3, u: 'b', v: 'f', w: 4 },
      { id: 4, u: 'c', v: 'f', w: 4 },
      { id: 5, u: 'a', v: 'f', w: 5 },
      { id: 6, u: 'd', v: 'f', w: 5 },
      { id: 7, u: 'c', v: 'd', w: 6 },
      { id: 8, u: 'a', v: 'e', w: 6 },
      { id: 9, u: 'd', v: 'e', w: 8 }
    ];

    const svgEl = document.getElementById('kr-svg');
    const listEl = document.getElementById('kr-edge-list');
    const wtLbl = document.getElementById('kr-weight-lbl');
    const statusEl = document.getElementById('kr-status');
    const btnStep = document.getElementById('kr-btn-step');
    const btnPlay = document.getElementById('kr-btn-play');
    const btnReset = document.getElementById('kr-btn-reset');
    const btnRand = document.getElementById('kr-btn-rand');
    const modeBtns = document.querySelectorAll('[data-kr-mode]');

    if (!svgEl || !listEl) return;

    let mode = 'demo';
    let curIdx = 0;
    let edgeState = []; // 'pending' | 'accepted' | 'rejected'
    let parent = {};
    let totalW = 0;
    let acceptedCount = 0;
    let flashId = -1;
    let playTimer = null;

    function ufReset() {
      parent = {};
      Object.keys(NODES).forEach(k => { parent[k] = k; });
    }
    function ufFind(x) {
      while (parent[x] !== x) x = parent[x];
      return x;
    }
    function ufUnion(a, b) {
      const ra = ufFind(a), rb = ufFind(b);
      if (ra === rb) return false;
      parent[ra] = rb;
      return true;
    }

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    function renderSVG() {
      let html = '';
      EDGES.forEach((e, idx) => {
        const p1 = NODES[e.u], p2 = NODES[e.v];
        const st = edgeState[idx];
        let stroke = '#4d443b';
        let sw = 2.2;
        let dash = '';
        if (st === 'accepted') { stroke = '#49b388'; sw = 4.2; }
        else if (st === 'rejected') { stroke = '#b23728'; sw = 2; dash = '5 5'; }
        if (idx === flashId) { stroke = '#e06353'; sw = 4.2; }
        else if (mode === 'demo' && idx === curIdx && acceptedCount < 5 && st === 'pending') {
          stroke = '#d8a642'; sw = 3.2;
        }
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2;
        html += '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linecap="round"/>';
        html += '<rect x="' + (mx - 11) + '" y="' + (my - 10) + '" width="22" height="20" rx="5" fill="#181411" stroke="' + stroke + '" stroke-width="1.2"/>';
        html += '<text x="' + mx + '" y="' + (my + 1) + '" text-anchor="middle" dominant-baseline="central" fill="#f4efe6" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600">' + e.w + '</text>';
      });

      Object.keys(NODES).forEach(k => {
        const p = NODES[k];
        html += '<circle cx="' + p.x + '" cy="' + p.y + '" r="18" fill="#25201c" stroke="#d8a642" stroke-width="2.2"/>';
        html += '<text x="' + p.x + '" y="' + (p.y + 1) + '" text-anchor="middle" dominant-baseline="central" fill="#f4efe6" font-family="IBM Plex Mono, monospace" font-size="14" font-weight="700">' + k + '</text>';
      });
      svgEl.innerHTML = html;
    }

    function renderList() {
      wtLbl.textContent = 'MST = ' + totalW + ' (' + acceptedCount + '/5)';
      listEl.innerHTML = '';
      EDGES.forEach((e, idx) => {
        const row = document.createElement('div');
        const st = edgeState[idx];
        let cls = 'edge-item';
        if (st === 'accepted') cls += ' is-accepted';
        else if (st === 'rejected') cls += ' is-rejected';
        else if (mode === 'demo' && idx === curIdx && acceptedCount < 5) cls += ' is-cur';
        if (idx === flashId) cls += ' is-flash-err';
        if (mode === 'diy' && st === 'pending' && acceptedCount < 5) cls += ' clickable';

        row.className = cls;
        const badgeText = st === 'accepted' ? 'MST ✓' : st === 'rejected' ? 'Cycle ✕' : ('w = ' + e.w);
        row.innerHTML = '<span>(' + e.u + ', ' + e.v + ')</span><span class="edge-badge">' + badgeText + '</span>';
        if (mode === 'diy' && st === 'pending' && acceptedCount < 5) {
          row.addEventListener('click', () => handleDIYClick(idx));
        }
        listEl.appendChild(row);
      });
    }

    function render() {
      renderSVG();
      renderList();
    }

    function demoStep() {
      if (curIdx >= EDGES.length || acceptedCount >= 5) {
        clearInterval(playTimer); playTimer = null;
        return;
      }
      const e = EDGES[curIdx];
      if (ufUnion(e.u, e.v)) {
        edgeState[curIdx] = 'accepted';
        totalW += e.w;
        acceptedCount++;
        curIdx++;
        render();
        if (acceptedCount === 5) {
          clearInterval(playTimer); playTimer = null;
          setStatus(
            'Accepted <code>(' + e.u + ',' + e.v + ')</code> (w=' + e.w + ')! Reached <code>|V| − 1 = 5</code> edges → <strong>Minimum Spanning Tree complete</strong> with total weight <code>' + totalW + '</code>.',
            'قبلنا <code>(' + e.u + ',' + e.v + ')</code> (وزن ' + e.w + ')! وصلنا <code>|V| − 1 = 5</code> أضلاع → <strong>اكتملت الـ MST</strong> بمجموع أوزان <code>' + totalW + '</code>.',
            'ok'
          );
        } else {
          setStatus(
            'Accepted <code>(' + e.u + ',' + e.v + ')</code> (w=' + e.w + ') — connects two separate components (no cycle). MST weight = <code>' + totalW + '</code>.',
            'قبلنا <code>(' + e.u + ',' + e.v + ')</code> (وزن ' + e.w + ') — يربط مجموعتين مختلفتين بدون دورة. مجموع الأوزان = <code>' + totalW + '</code>.',
            'ok'
          );
        }
      } else {
        edgeState[curIdx] = 'rejected';
        flashId = curIdx;
        curIdx++;
        render();
        setTimeout(() => { flashId = -1; render(); }, 460);
        setStatus(
          'Rejected <code>(' + e.u + ',' + e.v + ')</code> (w=' + e.w + ') — both vertices are already in the same component, so adding it would create a <strong>cycle</strong>!',
          'رفضنا <code>(' + e.u + ',' + e.v + ')</code> (وزن ' + e.w + ') — الطرفين متصلين أصلا، فلو أضفناه راح يسوّي <strong>دورة (Cycle)</strong>!',
          'err'
        );
      }
    }

    function handleDIYClick(idx) {
      if (acceptedCount >= 5) return;
      const e = EDGES[idx];

      // Check if it creates a cycle via live Union-Find
      if (ufFind(e.u) === ufFind(e.v)) {
        edgeState[idx] = 'rejected';
        flashId = idx;
        render();
        setTimeout(() => { flashId = -1; render(); }, 500);
        setStatus(
          'Cycle detected on <code>(' + e.u + ',' + e.v + ')</code>! Union-Find shows <code>' + e.u + '</code> and <code>' + e.v + '</code> are already connected. Marked rejected — pick the next smallest acyclic edge!',
          'اكتشفنا دورة عند <code>(' + e.u + ',' + e.v + ')</code>! الرأسين <code>' + e.u + '</code> و <code>' + e.v + '</code> متصلين أصلا. علّمناه مرفوض — اختار أصغر ضلع ثاني بدون دورة!',
          'err'
        );
        return;
      }

      // Check if there is a strictly smaller weight pending valid edge
      const smallerValid = EDGES.find((other, oIdx) => edgeState[oIdx] === 'pending' && other.w < e.w && ufFind(other.u) !== ufFind(other.v));
      if (smallerValid) {
        flashId = idx;
        render();
        setTimeout(() => { flashId = -1; render(); }, 450);
        setStatus(
          'Not greedy! There is a smaller valid edge <code>(' + smallerValid.u + ',' + smallerValid.v + ')</code> with weight <code>' + smallerValid.w + '</code> &lt; <code>' + e.w + '</code>. Always pick the smallest weight acyclic edge first!',
          'مو أصغر ضلع! في ضلع أصغر وصالح <code>(' + smallerValid.u + ',' + smallerValid.v + ')</code> بوزن <code>' + smallerValid.w + '</code> أصغر من <code>' + e.w + '</code>. دايما اختار الأصغر أول!',
          'err'
        );
        return;
      }

      // Auto-mark any smaller cycle edges above it as rejected for visual cleanliness
      for (let k = 0; k < idx; k++) {
        if (edgeState[k] === 'pending' && ufFind(EDGES[k].u) === ufFind(EDGES[k].v)) {
          edgeState[k] = 'rejected';
        }
      }

      ufUnion(e.u, e.v);
      edgeState[idx] = 'accepted';
      totalW += e.w;
      acceptedCount++;
      render();
      if (acceptedCount === 5) {
        setStatus(
          'Perfect MST! You built all <code>5</code> acyclic edges with minimum total weight <code>' + totalW + '</code>.',
          'برافو عليك! بنيت الـ <code>5</code> أضلاع بدون ولا دورة بأقل مجموع أوزان <code>' + totalW + '</code>.',
          'ok'
        );
      } else {
        setStatus(
          'Added <code>(' + e.u + ',' + e.v + ')</code> (w=' + e.w + ') to the MST! Pick the next smallest edge that does NOT create a cycle.',
          'أضفنا <code>(' + e.u + ',' + e.v + ')</code> (وزن ' + e.w + ') للـ MST! الحين اختار أصغر ضلع جاي ما يسوّي دورة.',
          'ok'
        );
      }
    }

    function reset() {
      clearInterval(playTimer); playTimer = null;
      curIdx = 0;
      edgeState = EDGES.map(() => 'pending');
      ufReset();
      totalW = 0;
      acceptedCount = 0;
      flashId = -1;
      render();
      btnStep.disabled = mode === 'diy';
      btnPlay.disabled = mode === 'diy';
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Check Next Edge</strong> to inspect edges in ascending weight order.',
          'وضع العرض: اضغط <strong>افحص الضلع الجاي</strong> عشان تشوف الأضلاع تنفحص من الأصغر للأكبر.'
        );
      } else {
        setStatus(
          'Do It Yourself Mode: Click the next smallest valid (acyclic) edge from the sorted list on the right!',
          'وضع التجربة بيدك: اضغط على أصغر ضلع صالح (ما يسوّي دورة) من القائمة المرتبة على اليمين!'
        );
      }
    }

    function randomizeWeights() {
      // Pick 10 distinct weights from [1..15] via Fisher-Yates so the MST is unique
      const pool = Array.from({ length: 15 }, (_, i) => i + 1);
      for (let i = pool.length - 1; i > 0; i--) {
        const r = Math.floor(Math.random() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[r]; pool[r] = tmp;
      }
      EDGES = EDGES.map((e, idx) => ({ id: idx, u: e.u, v: e.v, w: pool[idx] }));
      EDGES.sort((a, b) => a.w - b.w);
      EDGES.forEach((e, idx) => { e.id = idx; });
      reset();
      setStatus(
        'Randomized all 10 edge weights (distinct in 1..15) and re-sorted ascending! Ready to build the unique MST.',
        'غيّرنا أوزان الـ 10 أضلاع بأرقام مختلفة (من 1 إلى 15) ورتبناها تصاعدي! جاهزين نبني الـ <bdi dir="ltr">MST</bdi> الوحيدة.',
        'ok'
      );
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.krMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnPlay.addEventListener('click', () => {
      if (playTimer) { clearInterval(playTimer); playTimer = null; return; }
      playTimer = setInterval(demoStep, 900);
    });
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeWeights);
    reset();
  })();

  /* ==================== 2. DIJKSTRA'S SHORTEST PATH RELAXER ==================== */
  (function initDijkstraStage() {
    // Exact Deck 18 Example 01 (Slides 15–35): s = a, vertices a, b, c, d, e
    const VERTS = ['a', 'b', 'c', 'd', 'e'];
    const POS = {
      a: { x: 56,  y: 130 },
      b: { x: 168, y: 54 },
      d: { x: 168, y: 206 },
      c: { x: 298, y: 54 },
      e: { x: 362, y: 158 }
    };
    let EDGES = [
      { u: 'a', v: 'b', w: 3 },
      { u: 'a', v: 'd', w: 7 },
      { u: 'b', v: 'c', w: 4 },
      { u: 'b', v: 'd', w: 2 },
      { u: 'd', v: 'e', w: 4 },
      { u: 'c', v: 'e', w: 6 }
    ];

    const svgEl = document.getElementById('dj-svg');
    const tbodyEl = document.getElementById('dj-tbody');
    const vtLbl = document.getElementById('dj-vt-lbl');
    const setsBar = document.getElementById('dj-sets-bar');
    const relaxLogEl = document.getElementById('dj-relax-log');
    const diyRelaxEl = document.getElementById('dj-diy-relax');
    const pathsBoxEl = document.getElementById('dj-paths-box');
    const statusEl = document.getElementById('dj-status');
    const btnStep = document.getElementById('dj-btn-step');
    const btnPlay = document.getElementById('dj-btn-play');
    const btnReset = document.getElementById('dj-btn-reset');
    const btnRand = document.getElementById('dj-btn-rand');
    const modeBtns = document.querySelectorAll('[data-dj-mode]');

    if (!svgEl || !tbodyEl) return;

    let mode = 'demo';
    let dist = {};
    let par = {};
    let locked = new Set();
    let activeU = null;
    let relaxedEdges = new Set();
    let relaxedNodes = new Set();
    let pendingRelaxes = [];
    let lastRelaxLines = [];
    let playTimer = null;

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
      renderSets();
      renderRelaxLog();
      renderDIYRelax(false);
      renderPaths();
    });

    function getNextMinVertex() {
      let best = null;
      let bestD = Infinity;
      VERTS.forEach(v => {
        if (!locked.has(v) && dist[v] < bestD) {
          bestD = dist[v];
          best = v;
        }
      });
      return best;
    }

    function reconstructPath(target) {
      if (dist[target] === Infinity) return [target];
      const path = [];
      let cur = target;
      let guard = 0;
      while (cur && guard < 10) {
        path.push(cur);
        cur = par[cur];
        guard++;
      }
      return path.reverse();
    }

    function renderSets() {
      if (!setsBar) return;
      const vtArr = Array.from(locked);
      const qArr = VERTS.filter(v => !locked.has(v)).map(v => v + '(' + (dist[v] === Infinity ? '∞' : dist[v]) + ')');
      setsBar.innerHTML =
        '<span class="dijk-set-badge vt">V_T (' + t('Tree', 'المقفلة') + ') = {' + (vtArr.length ? vtArr.join(', ') : '∅') + '}</span>' +
        '<span class="dijk-set-badge q">Q (' + t('Remaining', 'المتبقية') + ') = {' + (qArr.length ? qArr.join(', ') : '∅') + '}</span>';
    }

    function renderRelaxLog() {
      if (!relaxLogEl) return;
      if (!lastRelaxLines.length) {
        relaxLogEl.hidden = true;
        relaxLogEl.innerHTML = '';
        return;
      }
      relaxLogEl.hidden = false;
      relaxLogEl.innerHTML =
        '<div style="color:var(--brass-bright);font-weight:700;margin-bottom:3px;">' +
        t('Relaxation Arithmetic (u* = ' + activeU + '):', 'حساب التحديث (u* = ' + activeU + '):') +
        '</div>' +
        lastRelaxLines.map(line => '<div>' + line + '</div>').join('');
    }

    function renderPaths() {
      if (!pathsBoxEl) return;
      if (locked.size < VERTS.length || pendingRelaxes.length > 0) {
        pathsBoxEl.hidden = true;
        pathsBoxEl.innerHTML = '';
        return;
      }
      pathsBoxEl.hidden = false;
      pathsBoxEl.innerHTML = '';
      VERTS.forEach(v => {
        if (v === 'a') return;
        const pill = document.createElement('div');
        pill.className = 'dijk-path-pill';
        pill.textContent = reconstructPath(v).join(' → ') + ' (d=' + dist[v] + ')';
        pathsBoxEl.appendChild(pill);
      });
    }

    function renderDIYRelax(focusInput) {
      if (!diyRelaxEl) return;
      if (mode !== 'diy' || pendingRelaxes.length === 0) {
        diyRelaxEl.hidden = true;
        diyRelaxEl.innerHTML = '';
        return;
      }
      diyRelaxEl.hidden = false;
      diyRelaxEl.innerHTML = '';
      const item = pendingRelaxes[0];
      const oldTxt = item.oldD === Infinity ? '∞' : item.oldD;

      const header = document.createElement('div');
      header.style.color = 'var(--brass-bright)';
      header.style.fontWeight = '700';
      header.innerHTML = t(
        'Relax Neighbor ' + item.v + ' via ' + item.u + ' → ' + item.v + ' (' + pendingRelaxes.length + ' left):',
        'حدّث الجار ' + item.v + ' عبر ' + item.u + ' → ' + item.v + ' (باقي ' + pendingRelaxes.length + '):'
      );

      const row = document.createElement('div');
      row.className = 'diy-inline-row';

      const expr = document.createElement('span');
      expr.innerHTML = 'd[' + item.u + '] + w(' + item.u + ',' + item.v + ') &lt; ' + oldTxt + ' ⇒ <strong>d[' + item.v + '] =</strong>';

      const inp = document.createElement('input');
      inp.type = 'number';
      inp.className = 'diy-num-input';
      inp.placeholder = '?';
      inp.setAttribute('inputmode', 'numeric');
      inp.setAttribute('autocomplete', 'off');
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitDIYRelax(inp);
        }
      });

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'diy-check-btn';
      btn.textContent = t('Check d[' + item.v + ']', 'تحقق من d[' + item.v + ']');
      btn.addEventListener('click', () => submitDIYRelax(inp));

      row.appendChild(expr);
      row.appendChild(inp);
      row.appendChild(btn);
      diyRelaxEl.appendChild(header);
      diyRelaxEl.appendChild(row);

      if (focusInput) {
        setTimeout(() => inp.focus(), 0);
      }
    }

    function submitDIYRelax(inputEl) {
      if (!pendingRelaxes.length) return;
      const item = pendingRelaxes[0];
      const raw = inputEl.value.trim();
      if (raw === '' || isNaN(Number(raw))) {
        inputEl.classList.add('is-err');
        setTimeout(() => inputEl.classList.remove('is-err'), 420);
        setStatus(
          'Enter the new relaxed distance for <code>d[' + item.v + ']</code>!',
          'اكتب المسافة الجديدة للرأس <code>d[' + item.v + ']</code>!',
          'err'
        );
        return;
      }
      const val = Number(raw);
      if (val !== item.newD) {
        inputEl.classList.add('is-err');
        setTimeout(() => inputEl.classList.remove('is-err'), 450);
        setStatus(
          'Not quite! Compute <code>d[' + item.u + '] + w(' + item.u + ',' + item.v + ') = ' + dist[item.u] + ' + ' + item.w + '</code>.',
          'مو هذا الرقم! احسب <code>d[' + item.u + '] + w(' + item.u + ',' + item.v + ') = ' + dist[item.u] + ' + ' + item.w + '</code>.',
          'err'
        );
        return;
      }

      const oldTxt = item.oldD === Infinity ? '∞' : item.oldD;
      dist[item.v] = item.newD;
      par[item.v] = item.u;
      relaxedEdges.add(item.u + '->' + item.v);
      relaxedNodes.add(item.v);
      lastRelaxLines.push('d[' + item.u + '] + w(' + item.u + ',' + item.v + ') = ' + dist[item.u] + ' + ' + item.w + ' = ' + item.newD + ' < ' + oldTxt + ' ⇒ d[' + item.v + '] = ' + item.newD + ' ✓');
      pendingRelaxes.shift();

      render(pendingRelaxes.length > 0);
      if (pendingRelaxes.length > 0) {
        const nextItem = pendingRelaxes[0];
        setStatus(
          'Correct! Updated <code>d[' + item.v + '] = ' + item.newD + '</code> (parent <code>' + item.u + '</code>). Now relax edge <code>' + nextItem.u + ' → ' + nextItem.v + '</code>!',
          'صح عليك! حدّثنا <code>d[' + item.v + '] = ' + item.newD + '</code> (الأب <code>' + item.u + '</code>). الحين حدّث الضلع <code>' + nextItem.u + ' → ' + nextItem.v + '</code>!',
          'ok'
        );
      } else if (locked.size === VERTS.length) {
        const summary = VERTS.map(v => v + ':' + dist[v]).join(', ');
        setStatus(
          'All shortest paths locked! <code>' + summary + '</code>. Check the reconstructed shortest paths below!',
          'كفو! قفّلنا كل أقصر المسارات: <code>' + summary + '</code>. شوف المسارات الكاملة تحت!',
          'ok'
        );
      } else {
        setStatus(
          'Relaxation done for <code>' + item.u + '</code>! Now click the next minimum vertex from <code>Q</code>.',
          'خلصنا تحديث جيران <code>' + item.u + '</code>! الحين اضغط على أقرب رأس جاي من <code>Q</code>.',
          'ok'
        );
      }
    }

    function renderSVG() {
      let html = '<defs><marker id="djArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="#c9bfb0"/></marker>' +
        '<marker id="djArrBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="#5b9bd5"/></marker>' +
        '<marker id="djArrGreen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="#49b388"/></marker></defs>';

      const activePendingKey = pendingRelaxes.length ? (pendingRelaxes[0].u + '->' + pendingRelaxes[0].v) : null;

      EDGES.forEach(e => {
        const p1 = POS[e.u], p2 = POS[e.v];
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy);
        const r = 22;
        const x1 = p1.x + (dx / len) * r;
        const y1 = p1.y + (dy / len) * r;
        const x2 = p2.x - (dx / len) * (r + 4);
        const y2 = p2.y - (dy / len) * (r + 4);

        const key = e.u + '->' + e.v;
        const isTreeEdge = par[e.v] === e.u && locked.has(e.v);
        const isRel = relaxedEdges.has(key) || key === activePendingKey;
        let stroke = '#5a5046', sw = 2.2, mk = 'url(#djArr)';
        if (isRel) { stroke = '#5b9bd5'; sw = 3.6; mk = 'url(#djArrBlue)'; }
        else if (isTreeEdge) { stroke = '#49b388'; sw = 3.6; mk = 'url(#djArrGreen)'; }

        html += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + sw + '" marker-end="' + mk + '"/>';
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        html += '<rect x="' + (mx - 10) + '" y="' + (my - 10) + '" width="20" height="20" rx="5" fill="#181411" stroke="' + stroke + '" stroke-width="1.2"/>';
        html += '<text x="' + mx + '" y="' + (my + 1) + '" text-anchor="middle" dominant-baseline="central" fill="#f4efe6" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600">' + e.w + '</text>';
      });

      // Gliding brass ring around activeU
      const ringTarget = activeU ? POS[activeU] : POS.a;
      html += '<g class="dijk-brass-ring" style="transform:translate(' + ringTarget.x + 'px,' + ringTarget.y + 'px); opacity:' + (activeU ? '1' : '0.4') + ';">' +
        '<circle cx="0" cy="0" r="27" fill="none" stroke="#d8a642" stroke-width="2.5" stroke-dasharray="5 3"/></g>';

      VERTS.forEach(v => {
        const p = POS[v];
        const isLocked = locked.has(v);
        const isRel = relaxedNodes.has(v) || (pendingRelaxes.length && pendingRelaxes[0].v === v);
        let fill = '#25201c', stroke = '#c9bfb0';
        if (v === activeU) { fill = '#3b2e16'; stroke = '#d8a642'; }
        else if (isLocked) { fill = '#163b2d'; stroke = '#49b388'; }
        else if (isRel) { fill = '#1a354d'; stroke = '#5b9bd5'; }

        const clickable = mode === 'diy' && !isLocked && pendingRelaxes.length === 0;
        html += '<g class="dijk-node' + (clickable ? ' clickable' : '') + '" data-dj-v="' + v + '">';
        html += '<circle cx="' + p.x + '" cy="' + p.y + '" r="20" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.4"/>';
        html += '<text x="' + p.x + '" y="' + (p.y - 3) + '" text-anchor="middle" dominant-baseline="central" fill="#f4efe6" font-family="IBM Plex Mono, monospace" font-size="13" font-weight="700">' + v + '</text>';
        html += '<text x="' + p.x + '" y="' + (p.y + 10) + '" text-anchor="middle" dominant-baseline="central" fill="#d8a642" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="600">' + (dist[v] === Infinity ? '∞' : dist[v]) + '</text>';
        html += '</g>';
      });

      svgEl.innerHTML = html;
      if (mode === 'diy') {
        svgEl.querySelectorAll('[data-dj-v]').forEach(g => {
          g.addEventListener('click', () => handleDIYPick(g.dataset.djV));
        });
      }
    }

    function renderTable() {
      vtLbl.textContent = 'V_T = {' + Array.from(locked).join(', ') + '}';
      tbodyEl.innerHTML = '';
      VERTS.forEach(v => {
        const tr = document.createElement('tr');
        const isLocked = locked.has(v);
        if (v === activeU) tr.className = 'is-cur';
        else if (isLocked) tr.className = 'is-locked';
        else if (relaxedNodes.has(v) || (pendingRelaxes.length && pendingRelaxes[0].v === v)) tr.className = 'is-relaxed';
        if (mode === 'diy' && !isLocked && pendingRelaxes.length === 0) {
          tr.classList.add('clickable');
          tr.addEventListener('click', () => handleDIYPick(v));
        }
        const stateTxt = isLocked ? 'V_T ✓' : 'Q';
        tr.innerHTML = '<td><strong>' + v + '</strong></td><td>' + (dist[v] === Infinity ? '∞' : dist[v]) + '</td><td>' + (par[v] || '—') + '</td><td>' + stateTxt + '</td>';
        tbodyEl.appendChild(tr);
      });
    }

    function render(focusRelax) {
      renderSVG();
      renderSets();
      renderTable();
      renderRelaxLog();
      renderDIYRelax(Boolean(focusRelax));
      renderPaths();
    }

    function lockAndRelax(u) {
      locked.add(u);
      activeU = u;
      relaxedEdges.clear();
      relaxedNodes.clear();
      lastRelaxLines = [];

      const updates = [];
      EDGES.filter(e => e.u === u).forEach(e => {
        if (locked.has(e.v)) return;
        const cand = dist[u] + e.w;
        const oldD = dist[e.v] === Infinity ? '∞' : dist[e.v];
        if (cand < dist[e.v]) {
          dist[e.v] = cand;
          par[e.v] = u;
          relaxedEdges.add(u + '->' + e.v);
          relaxedNodes.add(e.v);
          updates.push('d[' + u + ']+w(' + u + ',' + e.v + ')=' + cand + '<' + oldD + ' ⇒ d[' + e.v + ']=' + cand);
          lastRelaxLines.push('d[' + u + '] + w(' + u + ',' + e.v + ') = ' + dist[u] + ' + ' + e.w + ' = ' + cand + ' < ' + oldD + ' ⇒ d[' + e.v + '] = ' + cand + ' ✓');
        } else {
          lastRelaxLines.push('d[' + u + '] + w(' + u + ',' + e.v + ') = ' + dist[u] + ' + ' + e.w + ' = ' + cand + ' ≥ ' + oldD + ' (no change)');
        }
      });

      render();
      if (locked.size === VERTS.length) {
        clearInterval(playTimer); playTimer = null;
        const summary = VERTS.map(v => v + ':' + dist[v]).join(', ');
        setStatus(
          'Locked final vertex <code>' + u + '</code> (d=' + dist[u] + ')! All shortest paths from <code>a</code> are locked: <code>' + summary + '</code>.',
          'قفّلنا آخر رأس <code>' + u + '</code> (المسافة ' + dist[u] + ')! كل أقصر المسارات من <code>a</code> جاهزة: <code>' + summary + '</code>.',
          'ok'
        );
      } else if (updates.length) {
        setStatus(
          'Locked min vertex <code>' + u + '</code> (d=' + dist[u] + ') and relaxed: <strong><code>' + updates.join(' ; ') + '</code></strong>.',
          'قفّلنا أقرب رأس <code>' + u + '</code> (مسافة ' + dist[u] + ') وحدّثنا: <strong><code>' + updates.join(' ; ') + '</code></strong>.',
          'ok'
        );
      } else {
        setStatus(
          'Locked min vertex <code>' + u + '</code> (d=' + dist[u] + '). No neighbor improved its distance.',
          'قفّلنا أقرب رأس <code>' + u + '</code> (مسافة ' + dist[u] + '). ما في أي جار تحسنت مسافته.'
        );
      }
    }

    function demoStep() {
      const u = getNextMinVertex();
      if (!u) { clearInterval(playTimer); playTimer = null; return; }
      lockAndRelax(u);
    }

    function handleDIYPick(v) {
      if (pendingRelaxes.length > 0) {
        setStatus(
          'Finish entering the relaxed distance for <code>d[' + pendingRelaxes[0].v + ']</code> first!',
          'كمّل إدخال المسافة الجديدة لـ <code>d[' + pendingRelaxes[0].v + ']</code> أول!',
          'err'
        );
        return;
      }
      if (locked.has(v)) return;
      const expected = getNextMinVertex();
      if (!expected) return;
      if (dist[v] === dist[expected]) {
        locked.add(v);
        activeU = v;
        relaxedEdges.clear();
        relaxedNodes.clear();
        lastRelaxLines = [];
        pendingRelaxes = [];

        EDGES.filter(e => e.u === v).forEach(e => {
          if (locked.has(e.v)) return;
          const cand = dist[v] + e.w;
          if (cand < dist[e.v]) {
            pendingRelaxes.push({ u: v, v: e.v, w: e.w, oldD: dist[e.v], newD: cand });
          } else {
            lastRelaxLines.push('d[' + v + '] + w(' + v + ',' + e.v + ') = ' + dist[v] + ' + ' + e.w + ' = ' + cand + ' ≥ ' + dist[e.v] + ' (no change)');
          }
        });

        render(pendingRelaxes.length > 0);
        if (pendingRelaxes.length > 0) {
          const first = pendingRelaxes[0];
          setStatus(
            'Locked min vertex <code>' + v + '</code> (d=' + dist[v] + ')! Edge <code>' + v + ' → ' + first.v + '</code> improves <code>d[' + first.v + ']</code> — enter the new value below!',
            'قفّلنا أقرب رأس <code>' + v + '</code> (مسافة ' + dist[v] + ')! الضلع <code>' + v + ' → ' + first.v + '</code> يحسّن <code>d[' + first.v + ']</code> — اكتب القيمة الجديدة تحت!',
            'ok'
          );
        } else if (locked.size === VERTS.length) {
          const summary = VERTS.map(x => x + ':' + dist[x]).join(', ');
          setStatus(
            'Locked final vertex <code>' + v + '</code>! All shortest paths from <code>a</code> are complete: <code>' + summary + '</code>.',
            'قفّلنا آخر رأس <code>' + v + '</code>! اكتملت كل أقصر المسارات من <code>a</code>: <code>' + summary + '</code>.',
            'ok'
          );
        } else {
          setStatus(
            'Locked min vertex <code>' + v + '</code> (d=' + dist[v] + '). No neighbor improved — pick the next minimum vertex from <code>Q</code>!',
            'قفّلنا أقرب رأس <code>' + v + '</code> (مسافة ' + dist[v] + '). ما في جار تحسّن — اختار أقرب رأس جاي من <code>Q</code>!',
            'ok'
          );
        }
      } else {
        setStatus(
          'Not the minimum! Vertex <code>' + v + '</code> has <code>d[' + v + '] = ' + (dist[v] === Infinity ? '∞' : dist[v]) + '</code>, but unvisited vertex <code>' + expected + '</code> has smaller <code>d[' + expected + '] = ' + dist[expected] + '</code>. Click <code>' + expected + '</code>!',
          'مو الأقرب! الرأس <code>' + v + '</code> مسافته <code>' + (dist[v] === Infinity ? '∞' : dist[v]) + '</code>، بس الرأس <code>' + expected + '</code> مسافته أصغر (<code>' + dist[expected] + '</code>). اضغط على <code>' + expected + '</code>!',
          'err'
        );
      }
    }

    function reset() {
      clearInterval(playTimer); playTimer = null;
      dist = { a: 0, b: Infinity, c: Infinity, d: Infinity, e: Infinity };
      par = { a: null, b: null, c: null, d: null, e: null };
      locked.clear();
      activeU = null;
      relaxedEdges.clear();
      relaxedNodes.clear();
      pendingRelaxes = [];
      lastRelaxLines = [];
      render();
      btnStep.disabled = mode === 'diy';
      btnPlay.disabled = mode === 'diy';
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Source <code>a</code> starts at <code>d[a] = 0</code>, all others <code>∞</code>. Press <strong>Lock Next Min Vertex</strong> to run Dijkstra.',
          'وضع العرض: المصدر <code>a</code> يبدأ بمسافة <code>0</code> والباقي <code>∞</code>. اضغط <strong>قفّل أقرب رأس وحدّث</strong> عشان تبدأ <bdi dir="ltr">Dijkstra</bdi>.'
        );
      } else {
        setStatus(
          'Do It Yourself Mode: Click the unvisited vertex with the smallest <code>d[v]</code> in <code>Q</code> (start with <code>a</code>!), then enter each relaxed distance!',
          'وضع التجربة بيدك: اضغط على الرأس اللي مسافته أصغر داخل <code>Q</code> (ابدأ بـ <code>a</code>!)، وبعدها اكتب المسافات المحدّثة!'
        );
      }
    }

    function randomizeWeights() {
      const randW = () => 1 + Math.floor(Math.random() * 12);
      let tries = 0;
      do {
        EDGES = EDGES.map(e => ({ u: e.u, v: e.v, w: randW() }));
        tries++;
      } while (EDGES[0].w + EDGES[3].w >= EDGES[1].w && tries < 60);
      reset();
      setStatus(
        'Generated fresh positive edge weights (1..12)! Source <code>a</code> starts at <code>0</code> — trace the new shortest paths.',
        'ولّدنا أوزان موجبة جديدة (من 1 إلى 12)! المصدر <code>a</code> يبدأ من <code>0</code> — جرّب تطلع أقصر المسارات الجديدة.',
        'ok'
      );
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.djMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnPlay.addEventListener('click', () => {
      if (playTimer) { clearInterval(playTimer); playTimer = null; return; }
      playTimer = setInterval(demoStep, 1000);
    });
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeWeights);
    reset();
  })();

  /* ==================== 3. HUFFMAN CODING TREE MERGER ==================== */
  (function initHuffmanStage() {
    // Exact Deck 18 Example 01 (Slides 85–106)
    let INITIAL = [
      { id: 'nA', label: 'A', w: 0.35, left: null, right: null },
      { id: 'nB', label: 'B', w: 0.10, left: null, right: null },
      { id: 'nC', label: 'C', w: 0.20, left: null, right: null },
      { id: 'nD', label: 'D', w: 0.20, left: null, right: null },
      { id: 'n_', label: '_', w: 0.15, left: null, right: null }
    ];

    const forestEl = document.getElementById('hf-forest');
    const svgEl = document.getElementById('hf-svg');
    const diyExamEl = document.getElementById('hf-diy-exam');
    const codesEl = document.getElementById('hf-codes');
    const cntLbl = document.getElementById('hf-count-lbl');
    const statusEl = document.getElementById('hf-status');
    const btnStep = document.getElementById('hf-btn-step');
    const btnPlay = document.getElementById('hf-btn-play');
    const btnReset = document.getElementById('hf-btn-reset');
    const btnRand = document.getElementById('hf-btn-rand');
    const modeBtns = document.querySelectorAll('[data-hf-mode]');

    if (!forestEl || !svgEl) return;

    let mode = 'demo';
    let forest = [];
    let selectedIds = [];
    let lastMergedId = null;
    let mergeCounter = 0;
    let playTimer = null;
    let diyExamActive = false;
    let diyTargetSym = null;
    let diyCodePassed = false;
    let diyAvgPassed = false;
    let diyRevealCodes = false;

    const fmtW = w => w.toFixed(2);

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
      renderDIYExam();
    });

    function cloneInitial() {
      return INITIAL.map(n => Object.assign({}, n));
    }

    function countLeaves(node) {
      if (!node.left && !node.right) return 1;
      return countLeaves(node.left) + countLeaves(node.right);
    }

    function assignPositions(node, xMin, xMax, depth, outNodes, outEdges) {
      const x = (xMin + xMax) / 2;
      const y = 32 + depth * 64;
      outNodes.push({ node, x, y });
      if (node.left && node.right) {
        const lLeaves = countLeaves(node.left);
        const rLeaves = countLeaves(node.right);
        const split = xMin + ((xMax - xMin) * lLeaves) / (lLeaves + rLeaves);
        const lx = (xMin + split) / 2;
        const rx = (split + xMax) / 2;
        const cy = 32 + (depth + 1) * 64;
        outEdges.push({ x1: x, y1: y, x2: lx, y2: cy, bit: '0' });
        outEdges.push({ x1: x, y1: y, x2: rx, y2: cy, bit: '1' });
        assignPositions(node.left, xMin, split, depth + 1, outNodes, outEdges);
        assignPositions(node.right, split, xMax, depth + 1, outNodes, outEdges);
      }
    }

    function extractCodes(node, prefix, map) {
      if (!node.left && !node.right) {
        map[node.label] = prefix || '0';
        return;
      }
      if (node.left) extractCodes(node.left, prefix + '0', map);
      if (node.right) extractCodes(node.right, prefix + '1', map);
    }

    function renderTree() {
      const totalLeaves = forest.reduce((acc, n) => acc + countLeaves(n), 0);
      const W = 560;
      let cursor = 16;
      const usableW = W - 32;
      const nodes = [], edges = [];

      forest.forEach(tree => {
        const span = (usableW * countLeaves(tree)) / totalLeaves;
        assignPositions(tree, cursor, cursor + span, 0, nodes, edges);
        cursor += span;
      });

      let html = '';
      edges.forEach(e => {
        html += '<line x1="' + e.x1.toFixed(1) + '" y1="' + e.y1 + '" x2="' + e.x2.toFixed(1) + '" y2="' + e.y2 + '" stroke="#b5801e" stroke-width="2.2"/>';
        const mx = (e.x1 + e.x2) / 2 + (e.bit === '0' ? -9 : 9);
        const my = (e.y1 + e.y2) / 2;
        html += '<text x="' + mx.toFixed(1) + '" y="' + my.toFixed(1) + '" text-anchor="middle" dominant-baseline="central" fill="#d8a642" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="700">' + e.bit + '</text>';
      });

      nodes.forEach(item => {
        const isLeaf = !item.node.left && !item.node.right;
        const isNew = item.node.id === lastMergedId;
        const fill = isNew ? '#163b2d' : isLeaf ? '#25201c' : '#1f364d';
        const stroke = isNew ? '#49b388' : isLeaf ? '#d8a642' : '#5b9bd5';
        html += '<rect x="' + (item.x - 24).toFixed(1) + '" y="' + (item.y - 16) + '" width="48" height="32" rx="7" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>';
        if (isLeaf) {
          html += '<text x="' + item.x.toFixed(1) + '" y="' + (item.y - 4) + '" text-anchor="middle" dominant-baseline="central" fill="#e8c36a" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="700">' + item.node.label + '</text>';
          html += '<text x="' + item.x.toFixed(1) + '" y="' + (item.y + 8) + '" text-anchor="middle" dominant-baseline="central" fill="#f4efe6" font-family="IBM Plex Mono, monospace" font-size="9.5">' + fmtW(item.node.w) + '</text>';
        } else {
          html += '<text x="' + item.x.toFixed(1) + '" y="' + (item.y + 1) + '" text-anchor="middle" dominant-baseline="central" fill="#f4efe6" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="700">' + fmtW(item.node.w) + '</text>';
        }
      });
      svgEl.innerHTML = html;
    }

    function renderCodes() {
      codesEl.innerHTML = '';
      if (forest.length !== 1) return;
      if (mode === 'diy' && !diyRevealCodes) return;
      const map = {};
      extractCodes(forest[0], '', map);
      let avg = 0;
      INITIAL.forEach(item => {
        const code = map[item.label];
        avg += item.w * code.length;
        const pill = document.createElement('div');
        pill.className = 'huff-code-pill';
        pill.textContent = item.label + ' : ' + code + ' (' + code.length + 'b)';
        codesEl.appendChild(pill);
      });
      const saved = Math.round(((3 - avg) / 3) * 100);
      const avgPill = document.createElement('div');
      avgPill.className = 'huff-code-pill';
      avgPill.style.borderColor = '#d8a642';
      avgPill.style.background = 'rgba(216,166,66,0.18)';
      avgPill.textContent = 'Avg L = ' + avg.toFixed(2) + ' bits/char (' + saved + '% saved)';
      codesEl.appendChild(avgPill);
    }

    function renderDIYExam() {
      if (!diyExamEl) return;
      if (mode !== 'diy' || !diyExamActive || forest.length !== 1) {
        diyExamEl.hidden = true;
        diyExamEl.innerHTML = '';
        return;
      }
      diyExamEl.hidden = false;
      diyExamEl.innerHTML = '';

      const map = {};
      extractCodes(forest[0], '', map);
      let expectedAvg = 0;
      INITIAL.forEach(item => { expectedAvg += item.w * map[item.label].length; });
      const expectedCode = map[diyTargetSym];

      const head = document.createElement('div');
      head.style.color = 'var(--brass-bright)';
      head.style.fontWeight = '700';
      head.textContent = t(
        'Phase 2 · Final Exam Check (Read 0 = left, 1 = right from the tree above)',
        'المرحلة 2 · اختبار الفاينل (اقرأ 0 يسار و 1 يمين من الشجرة فوق)'
      );
      diyExamEl.appendChild(head);

      // Check 1: Binary codeword for target symbol
      const row1 = document.createElement('div');
      row1.className = 'diy-inline-row';
      const lbl1 = document.createElement('span');
      lbl1.innerHTML = t(
        '1) Codeword for <strong>' + diyTargetSym + '</strong>:',
        '1) كود الرمز <strong>' + diyTargetSym + '</strong>:'
      );
      const inpCode = document.createElement('input');
      inpCode.type = 'text';
      inpCode.className = 'diy-num-input' + (diyCodePassed ? ' is-ok' : '');
      inpCode.placeholder = '?';
      inpCode.setAttribute('autocomplete', 'off');
      if (diyCodePassed) {
        inpCode.value = expectedCode;
        inpCode.disabled = true;
      }
      const btnCode = document.createElement('button');
      btnCode.type = 'button';
      btnCode.className = 'diy-check-btn';
      btnCode.textContent = diyCodePassed ? t('Verified ✓', 'صح ✓') : t('Check Code', 'تحقق');
      btnCode.disabled = diyCodePassed;

      function verifyCode() {
        const raw = inpCode.value.trim();
        if (raw === expectedCode) {
          diyCodePassed = true;
          if (diyAvgPassed) diyRevealCodes = true;
          render();
          setStatus(
            'Correct! Codeword for <code>' + diyTargetSym + '</code> is <code>' + expectedCode + '</code>!' + (diyAvgPassed ? ' Full code table unlocked below.' : ' Now try computing average bits <code>L = Σ pᵢ · lenᵢ</code> (or reveal all codes).'),
            'كفو عليك! كود الرمز <code>' + diyTargetSym + '</code> هو <code>' + expectedCode + '</code>!' + (diyAvgPassed ? ' انفتح جدول الأكواد بالكامل تحت.' : ' الحين جرب تحسب المتوسط <code>L = Σ pᵢ · lenᵢ</code> (أو أظهر كل الأكواد).'),
            'ok'
          );
        } else {
          inpCode.classList.add('is-err');
          setTimeout(() => inpCode.classList.remove('is-err'), 450);
          setStatus(
            'Not quite! Trace from the root down to leaf <code>' + diyTargetSym + '</code>: take <code>0</code> for every left branch and <code>1</code> for every right branch.',
            'مو هذا الكود! امشِ من الجذر لين ورقة <code>' + diyTargetSym + '</code>: كل فرع يسار <code>0</code> وكل فرع يمين <code>1</code>.',
            'err'
          );
        }
      }
      btnCode.addEventListener('click', verifyCode);
      inpCode.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verifyCode(); } });
      row1.appendChild(lbl1);
      row1.appendChild(inpCode);
      row1.appendChild(btnCode);
      diyExamEl.appendChild(row1);

      // Check 2: Average bits per symbol L = Σ p_i * len_i
      const row2 = document.createElement('div');
      row2.className = 'diy-inline-row';
      const lbl2 = document.createElement('span');
      lbl2.innerHTML = t(
        '2) Avg bits <strong>L = Σ pᵢ · lenᵢ</strong>:',
        '2) متوسط البتات <strong>L = Σ pᵢ · lenᵢ</strong>:'
      );
      const inpAvg = document.createElement('input');
      inpAvg.type = 'number';
      inpAvg.step = '0.01';
      inpAvg.className = 'diy-num-input' + (diyAvgPassed ? ' is-ok' : '');
      inpAvg.placeholder = '?';
      inpAvg.setAttribute('autocomplete', 'off');
      if (diyAvgPassed) {
        inpAvg.value = expectedAvg.toFixed(2);
        inpAvg.disabled = true;
      }
      const btnAvg = document.createElement('button');
      btnAvg.type = 'button';
      btnAvg.className = 'diy-check-btn';
      btnAvg.textContent = diyAvgPassed ? t('Verified ✓', 'صح ✓') : t('Check L', 'تحقق');
      btnAvg.disabled = diyAvgPassed;

      function verifyAvg() {
        const raw = inpAvg.value.trim();
        const val = parseFloat(raw);
        if (raw === '' || isNaN(val)) {
          inpAvg.classList.add('is-err');
          setTimeout(() => inpAvg.classList.remove('is-err'), 420);
          return;
        }
        if (Math.abs(val - expectedAvg) <= 0.006) {
          diyAvgPassed = true;
          if (diyCodePassed) diyRevealCodes = true;
          render();
          setStatus(
            'Spot on! Expected length <code>L = ' + expectedAvg.toFixed(2) + '</code> bits/symbol!' + (diyCodePassed ? ' Full code table unlocked below.' : ' You can also verify the codeword for <code>' + diyTargetSym + '</code> above (or reveal all codes).'),
            'ممتاز! متوسط البتات <code>L = ' + expectedAvg.toFixed(2) + '</code> بت لكل رمز!' + (diyCodePassed ? ' انفتح جدول الأكواد بالكامل تحت.' : ' تقدر بعد تتحقق من كود <code>' + diyTargetSym + '</code> فوق (أو تظهر كل الأكواد).'),
            'ok'
          );
        } else {
          inpAvg.classList.add('is-err');
          setTimeout(() => inpAvg.classList.remove('is-err'), 450);
          setStatus(
            'Not quite! Multiply each leaf probability <code>pᵢ</code> by its tree depth <code>lenᵢ</code> and sum them all up (2 decimal places).',
            'جرب مرة ثانية! اضرب احتمالية كل ورقة <code>pᵢ</code> في عمقها بالشجرة <code>lenᵢ</code> واجمعهم كلهم (رقمين بعد الفاصلة).',
            'err'
          );
        }
      }
      btnAvg.addEventListener('click', verifyAvg);
      inpAvg.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verifyAvg(); } });
      row2.appendChild(lbl2);
      row2.appendChild(inpAvg);
      row2.appendChild(btnAvg);

      if ((diyCodePassed || diyAvgPassed) && !diyRevealCodes) {
        const btnRev = document.createElement('button');
        btnRev.type = 'button';
        btnRev.className = 'diy-check-btn is-ghost';
        btnRev.textContent = t('Reveal Full Table', 'أظهر كل الأكواد');
        btnRev.addEventListener('click', () => {
          diyRevealCodes = true;
          render();
        });
        row2.appendChild(btnRev);
      }
      diyExamEl.appendChild(row2);
    }

    function renderForest() {
      cntLbl.textContent = forest.length === 1 ? '1 complete Huffman tree!' : (forest.length + ' trees left');
      forestEl.innerHTML = '';
      forest.forEach(node => {
        const card = document.createElement('div');
        let cls = 'huff-card';
        if (selectedIds.includes(node.id)) cls += ' is-selected';
        else if (node.id === lastMergedId) cls += ' is-merged';
        if (mode === 'diy' && forest.length > 1) cls += ' clickable';
        card.className = cls;
        card.innerHTML = '<span class="h-sym">' + node.label + '</span><span class="h-wt">' + fmtW(node.w) + '</span>';
        if (mode === 'diy' && forest.length > 1) {
          card.addEventListener('click', () => handleDIYCardClick(node.id, card));
        }
        forestEl.appendChild(card);
      });
    }

    function render() {
      renderForest();
      renderTree();
      renderDIYExam();
      renderCodes();
    }

    function mergePair(idA, idB) {
      const a = forest.find(n => n.id === idA);
      const b = forest.find(n => n.id === idB);
      const left = a.w <= b.w ? a : b;
      const right = a.w <= b.w ? b : a;
      mergeCounter++;
      const merged = {
        id: 'm' + mergeCounter,
        label: '(' + left.label + '+' + right.label + ')',
        w: Number((left.w + right.w).toFixed(2)),
        left,
        right
      };
      forest = forest.filter(n => n.id !== idA && n.id !== idB);
      forest.push(merged);
      lastMergedId = merged.id;
      selectedIds = [];

      if (forest.length === 1) {
        clearInterval(playTimer); playTimer = null;
        const map = {};
        extractCodes(forest[0], '', map);
        let avg = 0;
        INITIAL.forEach(item => { avg += item.w * map[item.label].length; });
        const saved = Math.round(((3 - avg) / 3) * 100);

        if (mode === 'diy') {
          diyExamActive = true;
          diyCodePassed = false;
          diyAvgPassed = false;
          diyRevealCodes = false;
          // Pick a deeper leaf symbol (highest codeword length) for a real exam check
          const sortedSyms = INITIAL.slice().sort((x, y) => map[y.label].length - map[x.label].length);
          diyTargetSym = sortedSyms[0].label;
          render();
          setStatus(
            'Tree complete (root = <strong>1.00</strong>)! <strong>Phase 2 Exam Check:</strong> Enter the binary codeword for <code>' + diyTargetSym + '</code> and/or the average length <code>L = Σ pᵢ · lenᵢ</code> below!',
            'اكتملت الشجرة (الجذر = <strong>1.00</strong>)! <strong>المرحلة 2 (اختبار الفاينل):</strong> اكتب الكود الثنائي للرمز <code>' + diyTargetSym + '</code> أو متوسط البتات <code>L = Σ pᵢ · lenᵢ</code> تحت!',
            'ok'
          );
        } else {
          diyExamActive = false;
          diyRevealCodes = true;
          render();
          setStatus(
            'Merged <code>' + left.label + ' (' + fmtW(left.w) + ')</code> + <code>' + right.label + ' (' + fmtW(right.w) + ')</code> = <strong>1.00</strong>! Full prefix-free Huffman Tree built — expected length <code>' + avg.toFixed(2) + '</code> bits/char (' + saved + '% smaller than 3-bit fixed length).',
            'دمجنا <code>' + left.label + ' (' + fmtW(left.w) + ')</code> + <code>' + right.label + ' (' + fmtW(right.w) + ')</code> = <strong>1.00</strong>! اكتملت شجرة <bdi dir="ltr">Huffman</bdi> بمتوسط <code>' + avg.toFixed(2) + '</code> بت للحرف (توفير ' + saved + '%).',
            'ok'
          );
        }
      } else {
        render();
        setStatus(
          'Merged two smallest: <code>' + left.label + ' (' + fmtW(left.w) + ')</code> + <code>' + right.label + ' (' + fmtW(right.w) + ')</code> → parent <code>' + fmtW(merged.w) + '</code>. <strong>' + forest.length + '</strong> trees remaining.',
          'دمجنا أصغر اثنين: <code>' + left.label + ' (' + fmtW(left.w) + ')</code> + <code>' + right.label + ' (' + fmtW(right.w) + ')</code> ← عقدة جديدة بوزن <code>' + fmtW(merged.w) + '</code>. باقي <strong>' + forest.length + '</strong> أشجار.',
          'ok'
        );
      }
    }

    function demoStep() {
      if (forest.length <= 1) { clearInterval(playTimer); playTimer = null; return; }
      const sorted = forest.slice().sort((a, b) => a.w - b.w);
      mergePair(sorted[0].id, sorted[1].id);
    }

    function handleDIYCardClick(id, cardEl) {
      if (forest.length <= 1) return;
      if (selectedIds.includes(id)) {
        selectedIds = selectedIds.filter(x => x !== id);
        renderForest();
        return;
      }
      selectedIds.push(id);
      if (selectedIds.length < 2) {
        renderForest();
        return;
      }

      // Verify selected 2 have the exact 2 smallest weights
      const sorted = forest.slice().sort((a, b) => a.w - b.w);
      const minSum = Number((sorted[0].w + sorted[1].w).toFixed(2));
      const a = forest.find(n => n.id === selectedIds[0]);
      const b = forest.find(n => n.id === selectedIds[1]);
      const chosenSum = Number((a.w + b.w).toFixed(2));

      if (chosenSum === minSum) {
        mergePair(a.id, b.id);
      } else {
        cardEl.classList.add('is-err');
        setTimeout(() => {
          selectedIds = [];
          renderForest();
        }, 460);
        setStatus(
          'Not the 2 smallest! You picked weights <code>' + fmtW(a.w) + '</code> and <code>' + fmtW(b.w) + '</code> (sum <code>' + fmtW(chosenSum) + '</code>), but the two smallest available are <code>' + fmtW(sorted[0].w) + '</code> and <code>' + fmtW(sorted[1].w) + '</code>!',
          'مو أصغر اثنين! إنت اخترت <code>' + fmtW(a.w) + '</code> و <code>' + fmtW(b.w) + '</code>، بس أصغر قيمتين موجودتين هم <code>' + fmtW(sorted[0].w) + '</code> و <code>' + fmtW(sorted[1].w) + '</code>!',
          'err'
        );
      }
    }

    function reset() {
      clearInterval(playTimer); playTimer = null;
      forest = cloneInitial();
      selectedIds = [];
      lastMergedId = null;
      mergeCounter = 0;
      diyExamActive = false;
      diyTargetSym = null;
      diyCodePassed = false;
      diyAvgPassed = false;
      diyRevealCodes = false;
      render();
      btnStep.disabled = mode === 'diy';
      btnPlay.disabled = mode === 'diy';
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Merge 2 Smallest</strong> to build the Deck 18 Huffman Tree bottom-up.',
          'وضع العرض: اضغط <strong>ادمج أصغر اثنين</strong> عشان تشوف شجرة <bdi dir="ltr">Huffman</bdi> تنبني من تحت لفوق.'
        );
      } else {
        setStatus(
          'Do It Yourself Mode: Click the <strong>2 smallest frequency cards</strong> above to merge them into a parent node!',
          'وضع التجربة بيدك: اضغط على <strong>أصغر بطاقتين</strong> فوق عشان تدمجهم بعقدة وحدة!'
        );
      }
    }

    function randomizeFrequencies() {
      // Generate 5 positive integer percentages summing to 100% (each >= 5%)
      let pcts = [];
      let tries = 0;
      do {
        const cuts = [];
        for (let i = 0; i < 4; i++) cuts.push(5 + Math.floor(Math.random() * 90));
        cuts.sort((a, b) => a - b);
        pcts = [cuts[0], cuts[1] - cuts[0], cuts[2] - cuts[1], cuts[3] - cuts[2], 100 - cuts[3]];
        tries++;
      } while ((pcts.some(p => p < 5 || p > 50)) && tries < 200);
      if (pcts.some(p => p < 5)) pcts = [30, 12, 18, 25, 15];
      const labels = ['A', 'B', 'C', 'D', '_'];
      const ids = ['nA', 'nB', 'nC', 'nD', 'n_'];
      INITIAL = labels.map((lbl, idx) => ({
        id: ids[idx],
        label: lbl,
        w: Number((pcts[idx] / 100).toFixed(2)),
        left: null,
        right: null
      }));
      reset();
      const summary = INITIAL.map(item => item.label + ':' + fmtW(item.w)).join(', ');
      setStatus(
        'Generated fresh frequencies (sum = 100%): <code>' + summary + '</code>! Merge the 2 smallest to build the new Huffman tree.',
        'ولّدنا تكرارات جديدة (المجموع 100%): <code>' + summary + '</code>! ادمج أصغر اثنين عشان تبني شجرة <bdi dir="ltr">Huffman</bdi> الجديدة.',
        'ok'
      );
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.hfMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnPlay.addEventListener('click', () => {
      if (playTimer) { clearInterval(playTimer); playTimer = null; return; }
      playTimer = setInterval(demoStep, 1000);
    });
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeFrequencies);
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
