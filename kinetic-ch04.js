/* ==========================================================================
   CPCS 324 — Kinetic Algorithm Stage Engine (Ch 04: Iterative Improvement)
   Dual-Mode: Watch Demo vs. Run Yourself
   1. Ford-Fulkerson Max-Flow Network (Levitin 6-Node Network 1..6 + Backward Edge)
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
    'xij': {
      en: ['Edge Flow (xᵢⱼ)', 'Current amount of flow sent through directed edge (i → j). Must satisfy 0 ≤ xᵢⱼ ≤ uᵢⱼ.'],
      ar: ['تدفق الحافة (xᵢⱼ)', 'مقدار التدفق الحالي اللي يمشي بالأنبوب (i → j)، ولازم يكون بين 0 و uᵢⱼ.']
    },
    'uij': {
      en: ['Edge Capacity (uᵢⱼ)', 'Maximum integer flow that directed pipe (i → j) can carry.'],
      ar: ['سعة الحافة (uᵢⱼ)', 'أقصى تدفق يقدر يتحمله الأنبوب (i → j).']
    },
    'rij': {
      en: ['Augmenting Bottleneck (r)', 'Minimum of unused forward capacities (uᵢⱼ − xᵢⱼ) and backward edge flows (xⱼᵢ) along the augmenting path.'],
      ar: ['عنق الزجاجة (r)', 'أصغر سعة متبقية بالأسهم الأمامية أو تدفق موجود بالأسهم العكسية على طول المسار التعزيزي.']
    },
    'mincut': {
      en: ['Max-Flow Min-Cut Theorem', 'The maximum flow value from Source to Sink ALWAYS equals the minimum total capacity of edges crossing any S–T cut.'],
      ar: ['نظرية Max-Flow Min-Cut', 'قيمة أقصى تدفق دايما تساوي سعة أصغر قطع (Min-Cut) يفصل المصدر عن المصب.']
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

  /* ==================== 1. FORD-FULKERSON MAX-FLOW NETWORK (Levitin 1..6) ==================== */
  (function initMaxFlowStage() {
    const svg = document.getElementById('mf-svg');
    const statusEl = document.getElementById('mf-status');
    const flowPill = document.getElementById('mf-flow-pill');
    const pathPill = document.getElementById('mf-path-pill');
    const cutPill = document.getElementById('mf-cut-pill');
    const btnStep = document.getElementById('mf-btn-step');
    const btnClear = document.getElementById('mf-btn-clear');
    const btnReset = document.getElementById('mf-btn-reset');
    const btnRand = document.getElementById('ff-btn-rand');
    const deltaPrompt = document.getElementById('mf-delta-prompt');
    const deltaInput = document.getElementById('mf-delta-input');
    const deltaSubmit = document.getElementById('mf-delta-submit');
    const minCutBox = document.getElementById('mf-mincut-box');
    const modeBtns = document.querySelectorAll('[data-mf-mode]');

    if (!svg) return;

    const NODES = {
      1: { x: 74,  y: 155, tag: 'S' },
      2: { x: 255, y: 74,  tag: '' },
      4: { x: 255, y: 236, tag: '' },
      3: { x: 475, y: 236, tag: '' },
      5: { x: 475, y: 74,  tag: '' },
      6: { x: 666, y: 155, tag: 'T' }
    };

    let INIT_EDGES = [
      { id: '1-2', u: 1, v: 2, cap: 2, lx: 150, ly: 96 },
      { id: '1-4', u: 1, v: 4, cap: 3, lx: 150, ly: 218 },
      { id: '2-5', u: 2, v: 5, cap: 3, lx: 365, ly: 56 },
      { id: '2-3', u: 2, v: 3, cap: 5, lx: 382, ly: 146 },
      { id: '4-3', u: 4, v: 3, cap: 1, lx: 365, ly: 262 },
      { id: '5-6', u: 5, v: 6, cap: 4, lx: 586, ly: 96 },
      { id: '3-6', u: 3, v: 6, cap: 2, lx: 586, ly: 218 }
    ];

    // Exact Deck 22 Demo script (default)
    let DEMO_STEPS = [
      {
        action: 'highlight',
        path: [{ u: 1, v: 2, dir: 'fwd', id: '1-2' }, { u: 2, v: 3, dir: 'fwd', id: '2-3' }, { u: 3, v: 6, dir: 'fwd', id: '3-6' }],
        r: 2,
        labels: { 1: '∞, −', 2: '2, 1+', 4: '3, 1+', 3: '2, 2+', 5: '2, 2+', 6: '2, 3+' },
        en: 'Iteration 1 (BFS): Found shortest augmenting path <code>1 → 2 → 3 → 6</code> (all forward edges). Bottleneck <code>Δ = min(2, 5, 2) = 2</code>. Press <strong>Next Step</strong> to push +2 flow!',
        ar: 'الدورة 1 (<bdi dir="ltr">BFS</bdi>): لقينا أقصر مسار تعزيزي <code>1 → 2 → 3 → 6</code> (كلها أسهم أمامية). عنق الزجاجة <code>Δ = min(2, 5, 2) = 2</code>. اضغط <strong>الخطوة الجاية</strong> عشان ندفع +2!'
      },
      {
        action: 'push',
        deltas: { '1-2': 2, '2-3': 2, '3-6': 2 },
        en: 'Pushed <code>+2</code> along <code>1 → 2 → 3 → 6</code>! Pipes <code>(1,2)</code> and <code>(3,6)</code> are now saturated (<code>2/2</code>). Total flow = <strong>2</strong>.',
        ar: 'دفعنا <code>+2</code> على المسار <code>1 → 2 → 3 → 6</code>! الأنبوبين <code>(1,2)</code> و <code>(3,6)</code> امتلوا (<code>2/2</code>). التدفق الحالي = <strong>2</strong>.'
      },
      {
        action: 'highlight',
        path: [
          { u: 1, v: 4, dir: 'fwd', id: '1-4' },
          { u: 4, v: 3, dir: 'fwd', id: '4-3' },
          { u: 3, v: 2, dir: 'bwd', id: '2-3' },
          { u: 2, v: 5, dir: 'fwd', id: '2-5' },
          { u: 5, v: 6, dir: 'fwd', id: '5-6' }
        ],
        r: 1,
        labels: { 1: '∞, −', 4: '3, 1+', 3: '1, 4+', 2: '1, 3−', 5: '1, 2+', 6: '1, 5+' },
        en: 'Iteration 2 (Backward Edge!): No forward-only path exists, so BFS traverses <code>3 ← 2</code> <strong>backward</strong> (label <code>1, 3−</code>) along <code>1 → 4 → 3 ← 2 → 5 → 6</code>! Bottleneck <code>Δ = min(3, 1, 2, 3, 4) = 1</code>.',
        ar: 'الدورة 2 (سهم عكسي!): ما في مسار أمامي فاضي، فـ <bdi dir="ltr">BFS</bdi> يمشي عكس السهم <code>3 ← 2</code> (تسمية <code>1, 3−</code>) بالمسار <code>1 → 4 → 3 ← 2 → 5 → 6</code>! عنق الزجاجة <code>Δ = min(3, 1, 2, 3, 4) = 1</code>.'
      },
      {
        action: 'push',
        deltas: { '1-4': 1, '4-3': 1, '2-3': -1, '2-5': 1, '5-6': 1 },
        en: 'Augmented by <code>+1</code>! Notice pipe <code>(2,3)</code> DECREASED from <code>2/5</code> to <code>1/5</code> while total flow rose to <strong>3</strong>!',
        ar: 'زودنا التدفق بـ <code>+1</code>! لاحظ الأنبوب <code>(2,3)</code> نقص من <code>2/5</code> إلى <code>1/5</code>، والتدفق الكلي ارتفع إلى <strong>3</strong>!'
      },
      {
        action: 'cut',
        labels: { 1: '∞, −', 4: '2, 1+' },
        cutSet: [1, 4],
        en: 'Iteration 3 (Optimal!): From Source <code>1</code>, BFS only reaches <code>S = {1, 4}</code>; Sink <code>6</code> is unreachable. Min-Cut edges <code>(1→2)</code> + <code>(4→3)</code> = <code>2 + 1 = 3 = Max Flow</code>!',
        ar: 'الدورة 3 (وصلنا للأقصى!): من المصدر <code>1</code> ما نقدر نوصل إلا لـ <code>S = {1, 4}</code> والمصب <code>6</code> مقطوع. سعة القطع الأدنى <bdi dir="ltr">Min-Cut</bdi>: <code>(1→2) + (4→3) = 2 + 1 = 3 = Max Flow</code>!'
      }
    ];

    let mode = 'demo';
    let demoIdx = 0;
    let exactMaxFlow = 3;
    let flows = {};
    let activePath = []; // array of { u, v, dir, id }
    let activeLabels = {};
    let cutSet = null;
    let diyNodes = [1]; // nodes clicked so far in DIY mode
    let pendingBottleneck = null; // awaiting student Δ input in DIY mode

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }

    function renderMinCutBox() {
      if (!minCutBox) return;
      if (!cutSet) {
        minCutBox.hidden = true;
        minCutBox.innerHTML = '';
        return;
      }
      const tSet = [1, 2, 3, 4, 5, 6].filter(id => !cutSet.includes(id));
      const cutEdges = INIT_EDGES.filter(e => cutSet.includes(e.u) && !cutSet.includes(e.v));
      const cutCap = cutEdges.reduce((a, e) => a + e.cap, 0);
      const edgesDesc = cutEdges.map(e => '<code>(' + e.u + '→' + e.v + '): ' + e.cap + '</code>').join(' + ');
      const capSum = cutEdges.map(e => e.cap).join(' + ');
      const enHtml =
        '<div class="mc-title">Max-Flow = Min-Cut Breakdown (Optimal Convergence)</div>' +
        '<div><strong>Reachable Set S:</strong> <code>{' + cutSet.join(', ') + '}</code> &nbsp;|&nbsp; <strong>Unreachable Set T:</strong> <code>{' + tSet.join(', ') + '}</code></div>' +
        '<div><strong>Cut Edges (S → T):</strong> ' + edgesDesc + ' → <code>' + capSum + ' = ' + cutCap + '</code></div>' +
        '<div><strong>Verified:</strong> <code>Max-Flow (' + totalFlow() + ') = Min-Cut Capacity (' + cutCap + ')</code></div>';
      const arHtml =
        '<div class="mc-title">ملخص نظرية Max-Flow = Min-Cut (وصلنا للحل الأمثل)</div>' +
        '<div><strong>المجموعة الموصلة <bdi dir="ltr">S</bdi>:</strong> <bdi dir="ltr"><code>{' + cutSet.join(', ') + '}</code></bdi> &nbsp;|&nbsp; <strong>المجموعة المقطوعة <bdi dir="ltr">T</bdi>:</strong> <bdi dir="ltr"><code>{' + tSet.join(', ') + '}</code></bdi></div>' +
        '<div><strong>حواف القطع (<bdi dir="ltr">S → T</bdi>):</strong> <bdi dir="ltr">' + edgesDesc + ' → <code>' + capSum + ' = ' + cutCap + '</code></bdi></div>' +
        '<div><strong>النتيجة المؤكدة:</strong> <bdi dir="ltr"><code>Max-Flow (' + totalFlow() + ') = Min-Cut (' + cutCap + ')</code></bdi></div>';
      minCutBox.innerHTML = t(enHtml, arHtml);
      minCutBox.hidden = false;
    }

    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
      updatePills();
      renderMinCutBox();
    });

    function totalFlow() {
      return (flows['1-2'] || 0) + (flows['1-4'] || 0);
    }

    function updatePills() {
      const tf = totalFlow();
      flowPill.innerHTML = t('Max Flow: ', 'التدفق الحالي: ') + '<strong>' + tf + ' / ' + exactMaxFlow + '</strong>';
      if (activePath.length) {
        const str = activePath.map((s, i) => (i === 0 ? s.u : '') + (s.dir === 'bwd' ? ' ← ' : ' → ') + s.v).join('');
        pathPill.innerHTML = t('Path: ', 'المسار: ') + '<strong>' + str + '</strong>';
      } else if (mode === 'diy' && diyNodes.length > 1) {
        pathPill.innerHTML = t('Your Path: ', 'مسارك: ') + '<strong>' + diyNodes.join(' → ') + '</strong>';
      } else {
        pathPill.innerHTML = t('Path: ', 'المسار: ') + '<strong>—</strong>';
      }
      if (cutSet) {
        const tSet = [1, 2, 3, 4, 5, 6].filter(id => !cutSet.includes(id));
        const cutCap = INIT_EDGES.filter(e => cutSet.includes(e.u) && !cutSet.includes(e.v)).reduce((a, e) => a + e.cap, 0);
        cutPill.className = 'metric-pill ok';
        cutPill.innerHTML = 'Min-Cut: <strong>S={' + cutSet.join(',') + '} | T={' + tSet.join(',') + '} (Cap ' + cutCap + ')</strong>';
      } else {
        cutPill.className = 'metric-pill';
        cutPill.innerHTML = t('Min-Cut: <strong>Pending</strong>', 'القطع الأدنى: <strong>قيد البحث</strong>');
      }
    }

    function findResidualStep(from, to) {
      for (const e of INIT_EDGES) {
        if (e.u === from && e.v === to && flows[e.id] < e.cap) {
          return { u: from, v: to, dir: 'fwd', id: e.id, res: e.cap - flows[e.id] };
        }
        if (e.v === from && e.u === to && flows[e.id] > 0) {
          return { u: from, v: to, dir: 'bwd', id: e.id, res: flows[e.id] };
        }
      }
      return null;
    }

    function getReachableFromSource() {
      const seen = new Set([1]);
      const q = [1];
      while (q.length) {
        const cur = q.shift();
        for (let nxt = 1; nxt <= 6; nxt++) {
          if (!seen.has(nxt) && findResidualStep(cur, nxt)) {
            seen.add(nxt);
            q.push(nxt);
          }
        }
      }
      return Array.from(seen).sort((a, b) => a - b);
    }

    function hasAnyAugmentingPath() {
      return getReachableFromSource().includes(6);
    }

    function render() {
      const pathMap = {};
      activePath.forEach(s => { pathMap[s.id] = s.dir; });

      let out = '<defs>';
      out += '<marker id="arr-def" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9 z" fill="#938777"/></marker>';
      out += '<marker id="arr-fwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9 z" fill="#d8a642"/></marker>';
      out += '<marker id="arr-bwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9 z" fill="#e06353"/></marker>';
      out += '<marker id="arr-sat" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9 z" fill="#49b388"/></marker>';
      out += '</defs>';

      // Min-cut visual indicator when finished
      if (cutSet) {
        const cutCap = INIT_EDGES.filter(e => cutSet.includes(e.u) && !cutSet.includes(e.v)).reduce((a, e) => a + e.cap, 0);
        if (cutSet.join(',') === '1,4') {
          out += '<path d="M168 30 Q218 155 365 292" fill="none" stroke="#5b9bd5" stroke-width="2.5" stroke-dasharray="7 6"/>';
          out += '<text x="176" y="34" fill="#5b9bd5" font-family="monospace" font-size="12" font-weight="700">Min-Cut (Cap = ' + cutCap + ')</text>';
        } else {
          out += '<text x="370" y="24" text-anchor="middle" fill="#5b9bd5" font-family="monospace" font-size="12.5" font-weight="700">Min-Cut: S={' + cutSet.join(',') + '} (Cap = ' + cutCap + ')</text>';
        }
      }

      // Draw edges
      INIT_EDGES.forEach(e => {
        const n1 = NODES[e.u], n2 = NODES[e.v];
        const dx = n2.x - n1.x, dy = n2.y - n1.y;
        const len = Math.hypot(dx, dy);
        const rOff = 26;
        const x1 = n1.x + (dx / len) * rOff;
        const y1 = n1.y + (dy / len) * rOff;
        const x2 = n2.x - (dx / len) * (rOff + 4);
        const y2 = n2.y - (dy / len) * (rOff + 4);

        const f = flows[e.id] || 0;
        const sat = f === e.cap;
        const pDir = pathMap[e.id];
        const isCutEdge = cutSet && cutSet.includes(e.u) && !cutSet.includes(e.v);

        let stroke = sat ? '#49b388' : '#786c5e';
        let width = sat ? 3.5 : 2.5;
        let dash = '';
        let marker = sat ? 'url(#arr-sat)' : 'url(#arr-def)';

        if (isCutEdge) {
          stroke = '#5b9bd5'; width = 4; dash = '6 4';
        }
        if (pDir === 'fwd') {
          stroke = '#d8a642'; width = 4.5; dash = ''; marker = 'url(#arr-fwd)';
        } else if (pDir === 'bwd') {
          stroke = '#e06353'; width = 4.5; dash = '7 5'; marker = 'url(#arr-bwd)';
        }

        out += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + stroke + '" stroke-width="' + width + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' marker-end="' + marker + '"/>';

        // Flow/Capacity pill
        out += '<rect x="' + (e.lx - 24) + '" y="' + (e.ly - 12) + '" width="48" height="22" rx="6" fill="#1b1714" stroke="' + stroke + '" stroke-width="1.3"/>';
        out += '<text x="' + e.lx + '" y="' + (e.ly + 4) + '" text-anchor="middle" fill="' + (pDir === 'bwd' ? '#e06353' : pDir === 'fwd' ? '#d8a642' : sat ? '#49b388' : '#f4efe6') + '" font-family="monospace" font-size="13" font-weight="700">' + f + '/' + e.cap + '</text>';
      });

      // Draw nodes
      const lastDiy = diyNodes[diyNodes.length - 1];
      for (let id = 1; id <= 6; id++) {
        const n = NODES[id];
        const inCut = cutSet && cutSet.includes(id);
        const inDiy = mode === 'diy' && diyNodes.includes(id);
        const canClick = mode === 'diy' && !cutSet && pendingBottleneck === null && id !== lastDiy && !diyNodes.includes(id) && !!findResidualStep(lastDiy, id);

        let fill = '#25201c';
        let stroke = '#c9bfb0';
        if (id === 1 || id === 6) stroke = '#d8a642';
        if (inCut) { fill = 'rgba(91, 155, 213, 0.25)'; stroke = '#5b9bd5'; }
        if (inDiy) { fill = 'rgba(216, 166, 66, 0.25)'; stroke = '#d8a642'; }
        if (canClick) { stroke = '#49b388'; }

        out += '<g class="flow-node' + (mode === 'diy' && !cutSet && pendingBottleneck === null ? ' clickable' : '') + '" data-node="' + id + '">';
        out += '<circle cx="' + n.x + '" cy="' + n.y + '" r="23" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (canClick || inDiy ? 3 : 2.2) + '"/>';
        out += '<text x="' + n.x + '" y="' + (n.y + 5) + '" text-anchor="middle" fill="#f4efe6" font-family="monospace" font-size="15" font-weight="700">' + id + '</text>';
        if (n.tag) {
          out += '<text x="' + n.x + '" y="' + (n.y + 39) + '" text-anchor="middle" fill="#d8a642" font-family="monospace" font-size="11" font-weight="700">' + (n.tag === 'S' ? 'SOURCE' : 'SINK') + '</text>';
        }
        if (activeLabels[id]) {
          const ly = n.y < 155 ? n.y - 31 : n.y + 42;
          out += '<text x="' + n.x + '" y="' + ly + '" text-anchor="middle" fill="#5b9bd5" font-family="monospace" font-size="11.5" font-weight="700">[' + activeLabels[id] + ']</text>';
        }
        out += '</g>';
      }

      svg.innerHTML = out;
      if (mode === 'diy' && !cutSet) {
        svg.querySelectorAll('.flow-node').forEach(g => {
          g.addEventListener('click', () => handleDiyClick(Number(g.dataset.node)));
        });
      }
      updatePills();
      renderMinCutBox();
    }

    function hideDeltaPrompt() {
      pendingBottleneck = null;
      if (deltaPrompt) deltaPrompt.hidden = true;
      if (deltaInput) deltaInput.value = '';
    }

    function showDeltaPrompt(expected) {
      pendingBottleneck = expected;
      if (deltaPrompt) deltaPrompt.hidden = false;
      if (deltaInput) {
        deltaInput.value = '';
        setTimeout(() => deltaInput.focus(), 20);
      }
    }

    function submitDiyDelta() {
      if (pendingBottleneck === null || !activePath.length) return;
      const raw = deltaInput ? deltaInput.value.trim() : '';
      const val = Number(raw);
      if (!raw || !Number.isInteger(val) || val <= 0) {
        setStatus(
          'Enter a positive integer for bottleneck <code>Δ</code> (the minimum residual capacity along your path).',
          'اكتب رقم صحيح موجب لقيمة عنق الزجاجة <code>Δ</code> (أصغر سعة متبقية على طول مسارك).',
          'err'
        );
        if (deltaInput) deltaInput.focus();
        return;
      }
      if (val !== pendingBottleneck) {
        setStatus(
          'Not <code>' + val + '</code>! Recheck every pipe on your path: forward edges allow <code>cap − flow</code>, backward edges allow <code>flow</code>. Bottleneck <code>Δ</code> is the <strong>minimum</strong> among them — try again!',
          'مو <code>' + val + '</code>! راجع كل أنبوب بمسارك: السهم الأمامي يسمح بـ <code>السعة − التدفق</code>، والسهم العكسي يسمح بـ <code>التدفق الحالي</code>. عنق الزجاجة <code>Δ</code> هو <strong>أصغر رقم</strong> بينهم — جرّب مرة ثانية!',
          'err'
        );
        if (deltaInput) {
          deltaInput.select();
          deltaInput.focus();
        }
        return;
      }

      const bottleneck = pendingBottleneck;
      const resList = activePath.map(s => s.res).join(', ');
      activePath.forEach(s => {
        flows[s.id] += (s.dir === 'fwd' ? bottleneck : -bottleneck);
      });
      const usedBwd = activePath.some(s => s.dir === 'bwd');
      const pathDesc = activePath.map((s, i) => (i === 0 ? s.u : '') + (s.dir === 'bwd' ? ' ← ' : ' → ') + s.v).join('');
      hideDeltaPrompt();
      diyNodes = [1];

      if (!hasAnyAugmentingPath()) {
        cutSet = getReachableFromSource();
        const finalFlow = totalFlow();
        activePath = [];
        render();
        setStatus(
          'Spot on! <code>Δ = min(' + resList + ') = ' + bottleneck + '</code> pushed along <code>' + pathDesc + '</code>' + (usedBwd ? ' (using a backward residual edge!)' : '') + '. No augmenting paths remain — <strong>Max Flow = ' + finalFlow + ' = Min-Cut!</strong>',
          'كفو عليك! <code>Δ = min(' + resList + ') = ' + bottleneck + '</code> اندفع عبر <code>' + pathDesc + '</code>' + (usedBwd ? ' (باستخدام سهم عكسي!)' : '') + '. ما عاد في مسارات تعزيزية — <strong>أقصى تدفق = ' + finalFlow + ' = Min-Cut!</strong>',
          'ok'
        );
      } else {
        activePath = [];
        render();
        setStatus(
          'Correct! <code>Δ = min(' + resList + ') = ' + bottleneck + '</code> pushed along <code>' + pathDesc + '</code>. Current flow = <strong>' + totalFlow() + '</strong>. Now find another augmenting path from <code>1</code> to <code>6</code>!',
          'صح عليك! <code>Δ = min(' + resList + ') = ' + bottleneck + '</code> اندفع عبر <code>' + pathDesc + '</code>. التدفق الحالي = <strong>' + totalFlow() + '</strong>. الحين دوّر مسار تعزيزي ثاني من <code>1</code> لـ <code>6</code>!',
          'ok'
        );
      }
    }

    function handleDiyClick(nodeId) {
      if (cutSet) return;
      if (pendingBottleneck !== null) {
        setStatus(
          'Path complete! Enter the bottleneck <code>Δ</code> in the box above and press <strong>Push Δ</strong> (or click <strong>Clear Path</strong> to pick a different path).',
          'المسار اكتمل! اكتب قيمة عنق الزجاجة <code>Δ</code> بالخانة فوق واضغط <strong>تأكيد Δ</strong> (أو اضغط <strong>مسح المسار</strong> لو تبي تختار مسار ثاني).',
          'err'
        );
        if (deltaInput) deltaInput.focus();
        return;
      }
      const prev = diyNodes[diyNodes.length - 1];
      if (diyNodes.includes(nodeId)) {
        setStatus(
          'Node <code>' + nodeId + '</code> is already in your current path. Pick a new reachable neighbor or press <strong>Clear Path</strong>.',
          'العقدة <code>' + nodeId + '</code> موجودة بمسارك الحين. اختر عقدة ثانية متصلة أو اضغط <strong>مسح المسار</strong>.',
          'err'
        );
        return;
      }
      const step = findResidualStep(prev, nodeId);
      if (!step) {
        setStatus(
          'No residual capacity from <code>' + prev + '</code> to <code>' + nodeId + '</code>! Remember: you can take a forward edge with <code>flow &lt; cap</code> OR a backward edge with <code>flow &gt; 0</code>.',
          'ما في سعة متبقية من <code>' + prev + '</code> إلى <code>' + nodeId + '</code>! تذكر: تقدر تمشي بسهم أمامي فيه فراغ أو سهم عكسي فيه تدفق موجب.',
          'err'
        );
        return;
      }
      diyNodes.push(nodeId);
      activePath.push(step);
      if (nodeId === 6) {
        const bottleneck = Math.min(...activePath.map(s => s.res));
        const pathDesc = activePath.map((s, i) => (i === 0 ? s.u : '') + (s.dir === 'bwd' ? ' ← ' : ' → ') + s.v).join('');
        showDeltaPrompt(bottleneck);
        render();
        setStatus(
          'Reached Sink <code>6</code> via <code>' + pathDesc + '</code>! Before pushing flow, compute the bottleneck <code>Δ = min(residual capacities)</code> and enter it above.',
          'وصلت للمصب <code>6</code> عبر <code>' + pathDesc + '</code>! قبل ما ندفع التدفق، احسب عنق الزجاجة <code>Δ = min(السعات المتبقية)</code> واكتبه بالخانة فوق.'
        );
      } else {
        render();
        setStatus(
          'Added <code>' + prev + (step.dir === 'bwd' ? ' ← ' : ' → ') + nodeId + '</code> (' + (step.dir === 'bwd' ? 'backward, flow=' : 'forward, unused=') + step.res + '). Keep clicking toward Sink <code>6</code>!',
          'أضفت <code>' + prev + (step.dir === 'bwd' ? ' ← ' : ' → ') + nodeId + '</code> (' + (step.dir === 'bwd' ? 'سهم عكسي، تدفق=' : 'سهم أمامي، متبقي=') + step.res + '). كمل لين توصل للمصب <code>6</code>!'
        );
      }
    }

    function demoStep() {
      if (demoIdx >= DEMO_STEPS.length) return;
      const st = DEMO_STEPS[demoIdx++];
      if (st.action === 'highlight') {
        activePath = st.path;
        activeLabels = st.labels || {};
        render();
        setStatus(st.en, st.ar);
      } else if (st.action === 'push') {
        Object.keys(st.deltas).forEach(k => { flows[k] += st.deltas[k]; });
        activePath = [];
        activeLabels = {};
        render();
        setStatus(st.en, st.ar, 'ok');
      } else if (st.action === 'cut') {
        activePath = [];
        activeLabels = st.labels || {};
        cutSet = st.cutSet;
        render();
        setStatus(st.en, st.ar, 'ok');
      }
    }

    function reset() {
      flows = {};
      INIT_EDGES.forEach(e => { flows[e.id] = 0; });
      demoIdx = 0;
      activePath = [];
      activeLabels = {};
      cutSet = null;
      diyNodes = [1];
      hideDeltaPrompt();
      btnStep.disabled = mode === 'diy';
      btnClear.hidden = mode !== 'diy';
      render();
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Next Step</strong> to trace Levitin\'s exact Shortest-Augmenting-Path algorithm, including the backward edge <code>3 ← 2</code> and final Min-Cut.',
          'وضع العرض: اضغط <strong>الخطوة الجاية</strong> عشان تشوف تتبع خوارزمية <bdi dir="ltr">Ford-Fulkerson</bdi> مع السهم العكسي <code>3 ← 2</code> والـ <bdi dir="ltr">Min-Cut</bdi>.'
        );
      } else {
        setStatus(
          'Run Yourself Mode: Starting at Source <code>1</code>, click connected nodes (highlighted green) to build an augmenting path to Sink <code>6</code>!',
          'وضع التجربة بيدك: إنت الحين واقف عند المصدر <code>1</code>، اضغط على العقد المتاحة (بإطار أخضر) عشان تبني مسار تعزيزي لين المصب <code>6</code>!'
        );
      }
    }

    function buildEdmondsKarpSteps(edges) {
      const simFlows = {};
      edges.forEach(e => { simFlows[e.id] = 0; });
      const steps = [];
      let iter = 0;

      function simStep(from, to) {
        for (const e of edges) {
          if (e.u === from && e.v === to && simFlows[e.id] < e.cap) {
            return { u: from, v: to, dir: 'fwd', id: e.id, res: e.cap - simFlows[e.id] };
          }
          if (e.v === from && e.u === to && simFlows[e.id] > 0) {
            return { u: from, v: to, dir: 'bwd', id: e.id, res: simFlows[e.id] };
          }
        }
        return null;
      }

      while (iter < 20) {
        iter++;
        const seen = new Set([1]);
        const q = [1];
        const prevMap = {};
        const bot = { 1: Infinity };
        const labels = { 1: '∞, −' };

        while (q.length && !seen.has(6)) {
          const cur = q.shift();
          for (let nxt = 1; nxt <= 6; nxt++) {
            if (seen.has(nxt)) continue;
            const st = simStep(cur, nxt);
            if (st) {
              seen.add(nxt);
              prevMap[nxt] = { prev: cur, step: st };
              bot[nxt] = Math.min(bot[cur], st.res);
              labels[nxt] = bot[nxt] + ', ' + cur + (st.dir === 'fwd' ? '+' : '−');
              q.push(nxt);
            }
          }
        }

        if (!seen.has(6)) {
          const sArr = Array.from(seen).sort((a, b) => a - b);
          const cutEdges = edges.filter(e => seen.has(e.u) && !seen.has(e.v));
          const maxF = (simFlows['1-2'] || 0) + (simFlows['1-4'] || 0);
          const cutDesc = cutEdges.map(e => '(' + e.u + '→' + e.v + ')').join(' + ');
          const cutCaps = cutEdges.map(e => e.cap).join(' + ');
          steps.push({
            action: 'cut',
            labels,
            cutSet: sArr,
            en: 'Iteration ' + iter + ' (Optimal!): From Source <code>1</code>, BFS only reaches <code>S = {' + sArr.join(', ') + '}</code>; Sink <code>6</code> is unreachable. Min-Cut edges <code>' + cutDesc + '</code> = <code>' + cutCaps + ' = ' + maxF + ' = Max Flow</code>!',
            ar: 'الدورة ' + iter + ' (وصلنا للأقصى!): من المصدر <code>1</code> ما نقدر نوصل إلا لـ <code>S = {' + sArr.join(', ') + '}</code> والمصب <code>6</code> مقطوع. سعة القطع الأدنى <bdi dir="ltr">Min-Cut</bdi>: <code>' + cutDesc + ' = ' + cutCaps + ' = ' + maxF + ' = Max Flow</code>!'
          });
          return { steps, maxFlow: maxF };
        }

        // Reconstruct shortest augmenting path
        const path = [];
        let cur = 6;
        while (cur !== 1) {
          path.unshift(prevMap[cur].step);
          cur = prevMap[cur].prev;
        }
        const r = Math.min(...path.map(s => s.res));
        const resList = path.map(s => s.res).join(', ');
        const usedBwd = path.some(s => s.dir === 'bwd');
        const pathStr = path.map((s, i) => (i === 0 ? s.u : '') + (s.dir === 'bwd' ? ' ← ' : ' → ') + s.v).join('');
        steps.push({
          action: 'highlight',
          path: path.map(s => ({ u: s.u, v: s.v, dir: s.dir, id: s.id })),
          r,
          labels,
          en: 'Iteration ' + iter + (usedBwd ? ' (Backward Edge!)' : ' (BFS)') + ': Found shortest augmenting path <code>' + pathStr + '</code>. Bottleneck <code>Δ = min(' + resList + ') = ' + r + '</code>. Press <strong>Next Step</strong> to push +' + r + ' flow!',
          ar: 'الدورة ' + iter + (usedBwd ? ' (سهم عكسي!)' : ' (<bdi dir="ltr">BFS</bdi>)') + ': لقينا أقصر مسار تعزيزي <code>' + pathStr + '</code>. عنق الزجاجة <code>Δ = min(' + resList + ') = ' + r + '</code>. اضغط <strong>الخطوة الجاية</strong> عشان ندفع +' + r + '!'
        });

        const deltas = {};
        path.forEach(s => {
          deltas[s.id] = (deltas[s.id] || 0) + (s.dir === 'fwd' ? r : -r);
          simFlows[s.id] += (s.dir === 'fwd' ? r : -r);
        });
        const newTotal = (simFlows['1-2'] || 0) + (simFlows['1-4'] || 0);
        steps.push({
          action: 'push',
          deltas,
          en: 'Pushed <code>+' + r + '</code> along <code>' + pathStr + '</code>! Total flow is now <strong>' + newTotal + '</strong>.',
          ar: 'دفعنا <code>+' + r + '</code> عبر <code>' + pathStr + '</code>! التدفق الكلي صار <strong>' + newTotal + '</strong>.'
        });
      }
      return { steps, maxFlow: (simFlows['1-2'] || 0) + (simFlows['1-4'] || 0) };
    }

    function randomizeCapacities() {
      INIT_EDGES = INIT_EDGES.map(e => Object.assign({}, e, { cap: 2 + Math.floor(Math.random() * 8) }));
      const solved = buildEdmondsKarpSteps(INIT_EDGES);
      DEMO_STEPS = solved.steps;
      exactMaxFlow = solved.maxFlow;
      reset();
      setStatus(
        'Generated fresh random pipe capacities (2..9)! Exact Max-Flow = <code>' + exactMaxFlow + '</code> — step through BFS augmenting paths or build them yourself.',
        'ولّدنا سعات عشوائية جديدة للأنابيب (من 2 إلى 9)! أقصى تدفق جديد هو <code>' + exactMaxFlow + '</code> — جرّب تتبع المسارات التعزيزية أو تبنيها بيدك.',
        'ok'
      );
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mfMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    if (deltaSubmit) deltaSubmit.addEventListener('click', submitDiyDelta);
    if (deltaInput) {
      deltaInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitDiyDelta();
        }
      });
    }
    btnClear.addEventListener('click', () => {
      diyNodes = [1];
      activePath = [];
      hideDeltaPrompt();
      render();
      setStatus(
        'Cleared current path back to Source <code>1</code>. Click the next node!',
        'مسحنا المسار ورجعنا للمصدر <code>1</code>. اضغط على العقدة الجاية!'
      );
    });
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeCapacities);
    reset();
  })();

  /* ==================== 1b. MAXIMUM BIPARTITE MATCHING SIMULATOR (Deck 23) ==================== */
  (function initBipartiteMatchingStage() {
    const svg = document.getElementById('bm-svg');
    const sizeVal = document.getElementById('bm-size-val');
    const pathVal = document.getElementById('bm-path-val');
    const edgesVal = document.getElementById('bm-edges-val');
    const statusEl = document.getElementById('bm-status');
    const btnStep = document.getElementById('bm-btn-step');
    const btnFlip = document.getElementById('bm-btn-flip');
    const btnClear = document.getElementById('bm-btn-clear');
    const btnReset = document.getElementById('bm-btn-reset');
    const btnRand = document.getElementById('bm-btn-rand');
    const modeBtns = document.querySelectorAll('[data-bm-mode]');

    if (!svg) return;

    const V_NODES = [1, 2, 3, 4, 5];
    const U_NODES = [6, 7, 8, 9, 10];
    const POS = {
      1: { x: 130, y: 42 },  6: { x: 510, y: 42 },
      2: { x: 130, y: 102 }, 7: { x: 510, y: 102 },
      3: { x: 130, y: 162 }, 8: { x: 510, y: 162 },
      4: { x: 130, y: 222 }, 9: { x: 510, y: 222 },
      5: { x: 130, y: 282 }, 10: { x: 510, y: 282 }
    };

    const DEFAULT_EDGES = [
      [1, 6], [1, 7], [2, 6], [3, 6], [3, 8],
      [4, 8], [4, 9], [5, 9], [5, 10]
    ];
    const DEFAULT_INIT_MATCH = ['4-8', '5-9'];

    let allEdges = DEFAULT_EDGES.map(e => e.slice());
    let initMatch = DEFAULT_INIT_MATCH.slice();
    let matched = new Set(initMatch);
    let mode = 'demo';
    let demoPhase = 'find'; // 'find' | 'flip' | 'done'
    let activePathNodes = []; // e.g., [2, 6, 1, 7]
    let diyNodes = [];
    let diyReadyToFlip = false;

    const edgeKey = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
    const hasEdge = (a, b) => allEdges.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
    const isMatchedVertex = v => {
      for (const k of matched) {
        const [a, b] = k.split('-').map(Number);
        if (a === v || b === v) return true;
      }
      return false;
    };
    const mateOf = v => {
      for (const k of matched) {
        const [a, b] = k.split('-').map(Number);
        if (a === v) return b;
        if (b === v) return a;
      }
      return null;
    };

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    // Real BFS Shortest Augmenting Path Finder (works on Deck 23 AND any random graph!)
    function findAugmentingPathBFS() {
      const q = [];
      const parent = {};
      const visited = new Set();
      for (const v of V_NODES) {
        if (!isMatchedVertex(v)) {
          q.push(v);
          visited.add(v);
        }
      }
      while (q.length) {
        const cur = q.shift();
        if (cur <= 5) {
          // From V -> explore unmatched edges to U
          const nbrs = allEdges.filter(e => e[0] === cur).map(e => e[1]).sort((a, b) => a - b);
          for (const u of nbrs) {
            if (visited.has(u) || matched.has(edgeKey(cur, u))) continue;
            parent[u] = cur;
            if (!isMatchedVertex(u)) {
              // Found free vertex in U! Reconstruct path
              const path = [];
              let x = u;
              while (x !== undefined) {
                path.unshift(x);
                x = parent[x];
              }
              return path;
            }
            visited.add(u);
            q.push(u);
          }
        } else {
          // From matched U -> MUST follow its single matched edge back to V
          const mv = mateOf(cur);
          if (mv !== null && !visited.has(mv)) {
            parent[mv] = cur;
            visited.add(mv);
            q.push(mv);
          }
        }
      }
      return null;
    }

    function formatPathStr(nodes) {
      if (!nodes.length) return '—';
      let out = String(nodes[0]);
      for (let i = 0; i < nodes.length - 1; i++) {
        const k = edgeKey(nodes[i], nodes[i + 1]);
        out += (matched.has(k) ? ' = ' : ' − ') + nodes[i + 1];
      }
      return out;
    }

    function flipPath(nodes) {
      for (let i = 0; i < nodes.length - 1; i++) {
        const k = edgeKey(nodes[i], nodes[i + 1]);
        if (matched.has(k)) matched.delete(k);
        else matched.add(k);
      }
    }

    function render() {
      sizeVal.textContent = String(matched.size);
      const curNodes = mode === 'demo' ? activePathNodes : diyNodes;
      pathVal.textContent = formatPathStr(curNodes);
      const sortedM = Array.from(matched).sort((a, b) => Number(a.split('-')[0]) - Number(b.split('-')[0]));
      edgesVal.textContent = sortedM.length ? '{' + sortedM.map(k => '(' + k.replace('-', ',') + ')').join(', ') + '}' : '∅';

      const activeEdgeSet = new Set();
      for (let i = 0; i < curNodes.length - 1; i++) {
        activeEdgeSet.add(edgeKey(curNodes[i], curNodes[i + 1]));
      }

      let html = '';
      // Column headers
      html += '<text x="130" y="16" text-anchor="middle" fill="#d8a642" font-size="13" font-weight="700" font-family="ui-monospace, monospace">V (Left)</text>';
      html += '<text x="510" y="16" text-anchor="middle" fill="#5b9bd5" font-size="13" font-weight="700" font-family="ui-monospace, monospace">U (Right)</text>';

      // Draw edges
      allEdges.forEach(([v, u]) => {
        const k = edgeKey(v, u);
        const isM = matched.has(k);
        const isAct = activeEdgeSet.has(k);
        const p1 = POS[v], p2 = POS[u];
        let stroke = isM ? '#49b388' : 'rgba(244,239,230,0.28)';
        let sw = isM ? 4.2 : 1.8;
        let dash = isM ? '' : 'stroke-dasharray="6,5"';
        if (isAct) {
          stroke = isM ? '#e06353' : '#5b9bd5';
          sw = 4.8;
          dash = isM ? 'stroke-dasharray="4,3"' : '';
        }
        html += '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="' + stroke + '" stroke-width="' + sw + '" ' + dash + ' stroke-linecap="round" />';
      });

      // Draw vertices
      V_NODES.concat(U_NODES).forEach(node => {
        const p = POS[node];
        const isM = isMatchedVertex(node);
        const inPath = curNodes.includes(node);
        const isLast = curNodes.length > 0 && curNodes[curNodes.length - 1] === node;
        const fill = isLast ? '#245580' : (isM ? '#16382b' : '#25201c');
        const stroke = inPath ? '#5b9bd5' : (isM ? '#49b388' : '#d8a642');
        const sw = isLast ? 3.5 : (inPath ? 3 : 2.2);
        const cursor = mode === 'diy' ? ' style="cursor:pointer;"' : '';
        html += '<g class="bm-node" data-v="' + node + '"' + cursor + '>';
        html += '<circle cx="' + p.x + '" cy="' + p.y + '" r="20" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" />';
        html += '<text x="' + p.x + '" y="' + (p.y + 5) + '" text-anchor="middle" fill="#f4efe6" font-size="14" font-weight="700" font-family="ui-monospace, monospace" pointer-events="none">' + node + '</text>';
        if (!isM) {
          const lx = node <= 5 ? p.x - 38 : p.x + 38;
          html += '<text x="' + lx + '" y="' + (p.y + 4) + '" text-anchor="middle" fill="#d8a642" font-size="10" font-family="ui-monospace, monospace" pointer-events="none">free</text>';
        }
        html += '</g>';
      });

      svg.innerHTML = html;

      if (mode === 'diy') {
        svg.querySelectorAll('.bm-node').forEach(g => {
          g.addEventListener('click', () => handleDIYClick(Number(g.dataset.v)));
        });
      }
    }

    function handleDIYClick(v) {
      if (diyReadyToFlip) return;
      if (diyNodes.length === 0) {
        if (v > 5) {
          setStatus(
            'Start from a <strong>free vertex in V (left: 1–5)</strong>!',
            'ابدأ من <strong>عقدة فاضية بـ V (اليسار: 1–5)</strong>!',
            'err'
          );
          return;
        }
        if (isMatchedVertex(v)) {
          setStatus(
            'Vertex <code>' + v + '</code> is already matched! Pick a <strong>free (gold-ringed) vertex</strong> in <code>V</code>.',
            'العقدة <code>' + v + '</code> مرتبطة أصلا! اختر <strong>عقدة فاضية (إطار ذهبي)</strong> من <code>V</code>.',
            'err'
          );
          return;
        }
        diyNodes = [v];
        render();
        setStatus(
          'Started at free vertex <code>' + v + '</code>! Now click a neighbor in <code>U</code> along a dashed <strong>unmatched edge (E − M)</strong>.',
          'بدأت من العقدة الفاضية <code>' + v + '</code>! الحين اضغط على جارتها بـ <code>U</code> عبر حافة <strong>غير مطابقة (متقطعة)</strong>.'
        );
        return;
      }

      const last = diyNodes[diyNodes.length - 1];
      if (diyNodes.includes(v)) {
        setStatus(
          'Vertex <code>' + v + '</code> is already in your path — no cycles allowed!',
          'العقدة <code>' + v + '</code> موجودة بالمسار أصلا — ما ينفع نرجع لها!',
          'err'
        );
        return;
      }
      if (!hasEdge(last, v)) {
        setStatus(
          'No edge connects <code>' + last + '</code> and <code>' + v + '</code>!',
          'ما في حافة تربط بين <code>' + last + '</code> و <code>' + v + '</code>!',
          'err'
        );
        return;
      }

      const k = edgeKey(last, v);
      const isM = matched.has(k);
      if (last <= 5) {
        // Must take an UNMATCHED edge from V -> U
        if (isM) {
          setStatus(
            'From <code>V</code> you MUST take an <strong>unmatched edge (E − M)</strong>! Edge <code>(' + last + ',' + v + ')</code> is already in <code>M</code>.',
            'من <code>V</code> لازم تمشي على حافة <strong>غير مطابقة (متقطعة)</strong>! الحافة <code>(' + last + ',' + v + ')</code> أصلا داخل <code>M</code>.',
            'err'
          );
          return;
        }
        diyNodes.push(v);
        if (!isMatchedVertex(v)) {
          diyReadyToFlip = true;
          btnFlip.hidden = false;
          render();
          setStatus(
            'Augmenting path complete: <code>' + formatPathStr(diyNodes) + '</code> (odd length ' + (diyNodes.length - 1) + ')! Click <strong>Flip Augmenting Path (+1)</strong> to invert matched ↔ unmatched edges!',
            'اكتمل المسار التعزيزي: <code>' + formatPathStr(diyNodes) + '</code> (طوله الفردي ' + (diyNodes.length - 1) + ')! اضغط <strong>اعكس المسار (+1)</strong> عشان نقلب الحواف ونزيد المطابقة!',
            'ok'
          );
        } else {
          render();
          setStatus(
            'Reached matched vertex <code>' + v + '</code> in <code>U</code>! Now you MUST follow its green <strong>matched edge (∈ M)</strong> back to <code>V</code> (vertex <code>' + mateOf(v) + '</code>).',
            'وصلنا لعقدة مرتبطة <code>' + v + '</code> بـ <code>U</code>! الحين لازم ترجع عبر حافتها الخضراء <strong>المطابقة (∈ M)</strong> لـ <code>V</code> (عقدة <code>' + mateOf(v) + '</code>).'
          );
        }
      } else {
        // Must take the MATCHED edge from U -> V
        if (!isM) {
          setStatus(
            'From a matched vertex in <code>U</code>, you MUST follow its green <strong>matched edge (∈ M)</strong> back to <code>V</code> (vertex <code>' + mateOf(last) + '</code>)!',
            'من عقدة مرتبطة بـ <code>U</code> لازم تمشي على حافتها الخضراء <strong>المطابقة</strong> وترجع لـ <code>' + mateOf(last) + '</code>!',
            'err'
          );
          return;
        }
        diyNodes.push(v);
        render();
        setStatus(
          'Returned to <code>' + v + '</code> in <code>V</code>! Now pick an <strong>unmatched edge (E − M)</strong> to <code>U</code>.',
          'رجعنا لـ <code>' + v + '</code> بـ <code>V</code>! الحين اختر حافة <strong>غير مطابقة (متقطعة)</strong> إلى <code>U</code>.'
        );
      }
    }

    function demoStep() {
      if (demoPhase === 'done') return;
      if (demoPhase === 'find') {
        const p = findAugmentingPathBFS();
        if (!p) {
          demoPhase = 'done';
          activePathNodes = [];
          render();
          setStatus(
            'BFS found NO augmenting path from any free vertex in <code>V</code> → <strong>Maximum Matching reached! |M| = ' + matched.size + '</strong>.',
            'البحث <bdi dir="ltr">BFS</bdi> ما لقى أي مسار تعزيزي جديد → <strong>وصلنا للمطابقة القصوى! |M| = ' + matched.size + '</strong>.',
            'ok'
          );
          return;
        }
        activePathNodes = p;
        demoPhase = 'flip';
        render();
        const edgesCount = p.length - 1;
        setStatus(
          'Found alternating augmenting path <code>' + formatPathStr(p) + '</code> (length ' + edgesCount + ': ' + ((edgesCount + 1) / 2) + ' unmatched, ' + ((edgesCount - 1) / 2) + ' matched). Press <strong>Next Step</strong> to flip edges (+1)!',
          'لقينا مسار تعزيزي متناوب <code>' + formatPathStr(p) + '</code> (طوله ' + edgesCount + '). اضغط <strong>الخطوة الجاية</strong> عشان نعكس الحواف ونزيد <bdi dir="ltr">|M|</bdi> بـ 1!'
        );
      } else if (demoPhase === 'flip') {
        const pStr = formatPathStr(activePathNodes);
        flipPath(activePathNodes);
        activePathNodes = [];
        const more = findAugmentingPathBFS();
        if (!more) {
          demoPhase = 'done';
          render();
          setStatus(
            'Flipped <code>' + pStr + '</code> → <strong>|M| = ' + matched.size + ' (Maximum Matching Reached!)</strong> No free augmenting path remains.',
            'عكسنا <code>' + pStr + '</code> → <strong>|M| = ' + matched.size + ' (وصلنا للمطابقة القصوى!)</strong> ما عاد في أي مسار تعزيزي.',
            'ok'
          );
        } else {
          demoPhase = 'find';
          render();
          setStatus(
            'Flipped <code>' + pStr + '</code>! Matching grew to <strong>|M| = ' + matched.size + '</strong>. Press <strong>Next Step</strong> to search for the next augmenting path.',
            'عكسنا <code>' + pStr + '</code>! حجم المطابقة زاد وصار <strong>|M| = ' + matched.size + '</strong>. اضغط <strong>الخطوة الجاية</strong> عشان نبحث عن المسار الجاي.',
            'ok'
          );
        }
      }
    }

    function randomizeGraph() {
      for (let attempt = 0; attempt < 40; attempt++) {
        const edges = [];
        const seen = new Set();
        // Ensure every vertex has at least 1 edge
        for (let v = 1; v <= 5; v++) {
          const deg = 1 + Math.floor(Math.random() * 2); // 1 or 2 edges
          for (let d = 0; d < deg; d++) {
            const u = 6 + Math.floor(Math.random() * 5);
            const k = v + '-' + u;
            if (!seen.has(k)) { seen.add(k); edges.push([v, u]); }
          }
        }
        // Add 2 extra cross edges for interesting alternating flips
        for (let extra = 0; extra < 3; extra++) {
          const v = 1 + Math.floor(Math.random() * 5);
          const u = 6 + Math.floor(Math.random() * 5);
          const k = v + '-' + u;
          if (!seen.has(k)) { seen.add(k); edges.push([v, u]); }
        }
        // Pick 2 disjoint initial matched edges
        const usedV = new Set(), usedU = new Set(), initM = [];
        for (const [v, u] of edges) {
          if (!usedV.has(v) && !usedU.has(u) && initM.length < 2) {
            usedV.add(v); usedU.add(u); initM.push(v + '-' + u);
          }
        }
        if (initM.length === 2 && edges.length >= 8) {
          allEdges = edges;
          initMatch = initM;
          reset();
          return;
        }
      }
    }

    function reset() {
      matched = new Set(initMatch);
      activePathNodes = [];
      diyNodes = [];
      diyReadyToFlip = false;
      demoPhase = 'find';
      btnStep.hidden = mode === 'diy';
      btnClear.hidden = mode === 'demo';
      btnFlip.hidden = true;
      render();
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Starting matching <code>|M| = ' + matched.size + '</code>. Press <strong>Next Step</strong> to find the shortest alternating augmenting path and flip it!',
          'وضع العرض: نبدأ بمطابقة <code>|M| = ' + matched.size + '</code>. اضغط <strong>الخطوة الجاية</strong> عشان نطلع أقصر مسار تعزيزي متناوب ونعكسه!'
        );
      } else {
        setStatus(
          'DIY Mode: Click a <strong>free vertex in V (gold ring, 1–5)</strong>, then alternate <em>unmatched (dashed) → matched (green) → unmatched</em> until you reach a free vertex in <code>U</code>!',
          'وضع التجربة بيدك: اضغط على <strong>عقدة فاضية بـ V (إطار ذهبي 1–5)</strong>، وبعدها تناوب: حافة متقطعة ← حافة خضراء ← متقطعة لين توصل لعقدة فاضية بـ <code>U</code>!'
        );
      }
    }

    btnFlip.addEventListener('click', () => {
      if (!diyReadyToFlip) return;
      const pStr = formatPathStr(diyNodes);
      flipPath(diyNodes);
      diyNodes = [];
      diyReadyToFlip = false;
      btnFlip.hidden = true;
      render();
      const more = findAugmentingPathBFS();
      if (!more) {
        setStatus(
          'Flipped <code>' + pStr + '</code> → <strong>Maximum Matching Reached! |M| = ' + matched.size + '</strong>. No more augmenting paths exist!',
          'عكست <code>' + pStr + '</code> → <strong>مبروك! وصلت للمطابقة القصوى |M| = ' + matched.size + '</strong> وما عاد في أي مسار تعزيزي!',
          'ok'
        );
      } else {
        setStatus(
          'Flipped <code>' + pStr + '</code> → <strong>|M| = ' + matched.size + '</strong>! Pick another free vertex in <code>V</code> to grow the matching again.',
          'عكست <code>' + pStr + '</code> → <strong>|M| = ' + matched.size + '</strong>! اختر عقدة فاضية ثانية من <code>V</code> عشان تكمل وتوصل للأقصى.',
          'ok'
        );
      }
    });

    btnClear.addEventListener('click', () => {
      diyNodes = [];
      diyReadyToFlip = false;
      btnFlip.hidden = true;
      render();
      setStatus(
        'Path cleared. Click any free vertex in <code>V</code> (1–5) to start a new augmenting path.',
        'مسحنا المسار. اضغط على أي عقدة فاضية من <code>V</code> (1–5) عشان تبدأ مسار جديد.'
      );
    });

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.bmMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizeGraph);
    reset();
  })();

  /* ==================== 2. BILINGUAL INSTANT-GRADED MCQs ==================== */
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
