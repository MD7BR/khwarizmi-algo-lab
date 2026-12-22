/* ==========================================================================
   CPCS 324 — Kinetic Algorithm Stage Engine (Ch 04: Iterative Improvement)
   Dual-Mode: Watch Demo vs. Run Yourself
   1. Ford-Fulkerson Max-Flow Network (Levitin 6-Node Network 1..6 + Backward Edge)
   2. Gale-Shapley Stable Marriage Arena (Deck 24 Exact Preference Table)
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
    },
    'gs_n2': {
      en: ['At Most n² Proposals', 'There are n men and n women; no man proposes to the same woman twice, so the loop finishes in ≤ n² iterations.'],
      ar: ['بحد أقصى n² عرض زواج', 'عندنا n رجال و n نساء وما في رجل يتقدم لنفس المرأة مرتين، فالخوارزمية تخلص بـ n² خطوة بالكثير.']
    },
    'man_opt': {
      en: ['Man-Optimal Stable Matching', 'When men propose, every man gets the highest-ranked woman he could ever get in ANY stable matching; women get their worst stable partner.'],
      ar: ['الأفضل للرجال (Man-Optimal)', 'لما الرجال هم اللي يتقدمون، كل رجل ياخذ أعلى خيار ممكن له بأي زواج مستقر، والنساء ياخذون أقل خيار مستقر.']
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
        en: 'Iteration 1 (BFS): Found shortest augmenting path <code>1 → 2 → 3 → 6</code> (all forward edges). Bottleneck <code>r = min(2, 5, 2) = 2</code>. Press <strong>Next Step</strong> to push +2 flow!',
        ar: 'الدورة 1 (<bdi dir="ltr">BFS</bdi>): لقينا أقصر مسار تعزيزي <code>1 → 2 → 3 → 6</code> (كلها أسهم أمامية). عنق الزجاجة <code>r = min(2, 5, 2) = 2</code>. اضغط <strong>الخطوة الجاية</strong> عشان ندفع +2!'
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
        en: 'Iteration 2 (Backward Edge!): No forward-only path exists, so BFS traverses <code>3 ← 2</code> <strong>backward</strong> (label <code>1, 3−</code>) along <code>1 → 4 → 3 ← 2 → 5 → 6</code>! Bottleneck <code>r = min(3, 1, 2, 3, 4) = 1</code>.',
        ar: 'الدورة 2 (سهم عكسي!): ما في مسار أمامي فاضي، فـ <bdi dir="ltr">BFS</bdi> يمشي عكس السهم <code>3 ← 2</code> (تسمية <code>1, 3−</code>) بالمسار <code>1 → 4 → 3 ← 2 → 5 → 6</code>! عنق الزجاجة <code>r = 1</code>.'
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

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
      updatePills();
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
        const canClick = mode === 'diy' && !cutSet && id !== lastDiy && !diyNodes.includes(id) && !!findResidualStep(lastDiy, id);

        let fill = '#25201c';
        let stroke = '#c9bfb0';
        if (id === 1 || id === 6) stroke = '#d8a642';
        if (inCut) { fill = 'rgba(91, 155, 213, 0.25)'; stroke = '#5b9bd5'; }
        if (inDiy) { fill = 'rgba(216, 166, 66, 0.25)'; stroke = '#d8a642'; }
        if (canClick) { stroke = '#49b388'; }

        out += '<g class="flow-node' + (mode === 'diy' && !cutSet ? ' clickable' : '') + '" data-node="' + id + '">';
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
    }

    function handleDiyClick(nodeId) {
      if (cutSet) return;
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
        activePath.forEach(s => {
          flows[s.id] += (s.dir === 'fwd' ? bottleneck : -bottleneck);
        });
        const usedBwd = activePath.some(s => s.dir === 'bwd');
        const pathDesc = activePath.map((s, i) => (i === 0 ? s.u : '') + (s.dir === 'bwd' ? ' ← ' : ' → ') + s.v).join('');
        diyNodes = [1];
        if (!hasAnyAugmentingPath()) {
          cutSet = getReachableFromSource();
          const finalFlow = totalFlow();
          activePath = [];
          render();
          setStatus(
            'Awesome! You pushed <code>+' + bottleneck + '</code> along <code>' + pathDesc + '</code>' + (usedBwd ? ' (using a backward residual edge!)' : '') + '. No augmenting paths remain — <strong>Max Flow = ' + finalFlow + ' = Min-Cut!</strong>',
            'كفو عليك! دفعت <code>+' + bottleneck + '</code> عبر <code>' + pathDesc + '</code>' + (usedBwd ? ' (باستخدام سهم عكسي!)' : '') + '. ما عاد في مسارات تعزيزية — <strong>أقصى تدفق = ' + finalFlow + ' = Min-Cut!</strong>',
            'ok'
          );
        } else {
          render();
          setStatus(
            'Pushed <code>+' + bottleneck + '</code> along <code>' + pathDesc + '</code>! Current flow = <strong>' + totalFlow() + '</strong>. Can you find another augmenting path from <code>1</code> to <code>6</code>? (Hint: look for a backward edge!)',
            'دفعت <code>+' + bottleneck + '</code> عبر <code>' + pathDesc + '</code>! التدفق الحالي = <strong>' + totalFlow() + '</strong>. تقدر تلاقي مسار تعزيزي ثاني من <code>1</code> لـ <code>6</code>؟ (تلميح: جرّب تمشي عكس سهم فيه تدفق!)',
            'ok'
          );
          activePath = [];
        }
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
        const usedBwd = path.some(s => s.dir === 'bwd');
        const pathStr = path.map((s, i) => (i === 0 ? s.u : '') + (s.dir === 'bwd' ? ' ← ' : ' → ') + s.v).join('');
        steps.push({
          action: 'highlight',
          path: path.map(s => ({ u: s.u, v: s.v, dir: s.dir, id: s.id })),
          r,
          labels,
          en: 'Iteration ' + iter + (usedBwd ? ' (Backward Edge!)' : ' (BFS)') + ': Found shortest augmenting path <code>' + pathStr + '</code>. Bottleneck <code>r = ' + r + '</code>. Press <strong>Next Step</strong> to push +' + r + ' flow!',
          ar: 'الدورة ' + iter + (usedBwd ? ' (سهم عكسي!)' : ' (<bdi dir="ltr">BFS</bdi>)') + ': لقينا أقصر مسار تعزيزي <code>' + pathStr + '</code>. عنق الزجاجة <code>r = ' + r + '</code>. اضغط <strong>الخطوة الجاية</strong> عشان ندفع +' + r + '!'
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
    btnClear.addEventListener('click', () => {
      diyNodes = [1];
      activePath = [];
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

  /* ==================== 2. GALE-SHAPLEY STABLE MARRIAGE ARENA (Deck 24) ==================== */
  (function initGaleShapleyStage() {
    const MEN = ['Bob', 'Jim', 'Tom'];
    const WOMEN = ['Ann', 'Lea', 'Sue'];
    let MEN_PREF = {
      Bob: ['Lea', 'Ann', 'Sue'],
      Jim: ['Lea', 'Sue', 'Ann'],
      Tom: ['Sue', 'Lea', 'Ann']
    };
    let WOMEN_PREF = {
      Ann: ['Jim', 'Tom', 'Bob'],
      Lea: ['Tom', 'Bob', 'Jim'],
      Sue: ['Jim', 'Tom', 'Bob']
    };

    const menCol = document.getElementById('gs-men-col');
    const womenCol = document.getElementById('gs-women-col');
    const svg = document.getElementById('gs-svg');
    const statusEl = document.getElementById('gs-status');
    const btnStep = document.getElementById('gs-btn-step');
    const btnReset = document.getElementById('gs-btn-reset');
    const btnRand = document.getElementById('gs-btn-rand');
    const modeBtns = document.querySelectorAll('[data-gs-mode]');

    if (!menCol || !womenCol || !svg) return;

    let mode = 'demo';
    let nextIdx = { Bob: 0, Jim: 0, Tom: 0 };
    let engagedTo = { Ann: null, Lea: null, Sue: null }; // woman -> man
    let manMate = { Bob: null, Jim: null, Tom: null };
    let lastProposal = null; // { man, woman, outcome: 'accept'|'reject'|'upgrade', dumped?: man }
    let done = false;

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
    });

    function nextFreeMan() {
      return MEN.find(m => manMate[m] === null) || null;
    }

    function render() {
      const freeMan = nextFreeMan();

      menCol.innerHTML = '<div class="gs-col-head">' + t('MEN (Proposers)', 'الرجال (المتقدمون)') + '</div>';
      MEN.forEach(m => {
        const card = document.createElement('div');
        const isActive = m === freeMan && !done;
        const isMatched = manMate[m] !== null;
        const isDumped = lastProposal && lastProposal.dumped === m;
        card.className = 'gs-card' + (isActive ? ' active-man' : '') + (isMatched ? ' matched' : '') + (isDumped ? ' rejected-flash' : '');
        let prefsHtml = MEN_PREF[m].map((w, idx) => {
          let cls = 'gs-pref';
          if (manMate[m] === w) cls += ' current-mate';
          else if (idx < nextIdx[m]) cls += ' used';
          else if (isActive && idx === nextIdx[m]) cls += ' next-pick';
          return '<span class="' + cls + '">' + (idx + 1) + '.' + w + '</span>';
        }).join('');
        card.innerHTML =
          '<div class="gs-name-row"><span class="gs-name">' + m + '</span>' +
          '<span class="gs-badge' + (isMatched ? ' engaged' : '') + '">' + (isMatched ? '♥ ' + manMate[m] : t('Free', 'حر')) + '</span></div>' +
          '<div class="gs-prefs">' + prefsHtml + '</div>';
        menCol.appendChild(card);
      });

      womenCol.innerHTML = '<div class="gs-col-head">' + t('WOMEN (Receivers)', 'النساء (الاختيار)') + '</div>';
      WOMEN.forEach(w => {
        const card = document.createElement('div');
        const isMatched = engagedTo[w] !== null;
        const isTarget = lastProposal && lastProposal.woman === w;
        const isRejected = isTarget && lastProposal.outcome === 'reject';
        card.className = 'gs-card' + (isMatched ? ' matched' : '') + (isRejected ? ' rejected-flash' : '') + (mode === 'diy' && !done ? ' clickable' : '');
        let prefsHtml = WOMEN_PREF[w].map((m, idx) => {
          let cls = 'gs-pref';
          if (engagedTo[w] === m) cls += ' current-mate';
          return '<span class="' + cls + '">' + (idx + 1) + '.' + m + '</span>';
        }).join('');
        card.innerHTML =
          '<div class="gs-name-row"><span class="gs-name">' + w + '</span>' +
          '<span class="gs-badge' + (isMatched ? ' engaged' : '') + '">' + (isMatched ? '♥ ' + engagedTo[w] : t('Free', 'حرة')) + '</span></div>' +
          '<div class="gs-prefs">' + prefsHtml + '</div>';
        if (mode === 'diy' && !done) {
          card.addEventListener('click', () => handleDiyWomanClick(w));
        }
        womenCol.appendChild(card);
      });

      // Center SVG links
      const yMap = { Bob: 52, Jim: 132, Tom: 212, Ann: 52, Lea: 132, Sue: 212 };
      let out = '<defs>';
      out += '<marker id="gs-arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 L9 5 L1 9 z" fill="#49b388"/></marker>';
      out += '<marker id="gs-arr-bad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 L9 5 L1 9 z" fill="#e06353"/></marker>';
      out += '</defs>';

      // Draw current engagements
      WOMEN.forEach(w => {
        const m = engagedTo[w];
        if (m) {
          out += '<line x1="14" y1="' + yMap[m] + '" x2="206" y2="' + yMap[w] + '" stroke="#49b388" stroke-width="3.5" marker-end="url(#gs-arr-ok)"/>';
        }
      });

      // Draw rejected proposal flash
      if (lastProposal && lastProposal.outcome === 'reject') {
        const m = lastProposal.man, w = lastProposal.woman;
        out += '<line x1="14" y1="' + yMap[m] + '" x2="206" y2="' + yMap[w] + '" stroke="#e06353" stroke-width="2.5" stroke-dasharray="6 5" marker-end="url(#gs-arr-bad)"/>';
        out += '<text x="110" y="' + ((yMap[m] + yMap[w]) / 2 - 6) + '" text-anchor="middle" fill="#e06353" font-family="monospace" font-size="11" font-weight="700">REJECTED</text>';
      }
      if (lastProposal && lastProposal.outcome === 'upgrade') {
        const m = lastProposal.man, w = lastProposal.woman;
        out += '<text x="110" y="' + ((yMap[m] + yMap[w]) / 2 - 8) + '" text-anchor="middle" fill="#d8a642" font-family="monospace" font-size="11" font-weight="700">UPGRADE!</text>';
      }

      svg.innerHTML = out;
    }

    function executeProposal(man, woman) {
      nextIdx[man]++;
      const current = engagedTo[woman];
      if (!current) {
        engagedTo[woman] = man;
        manMate[man] = woman;
        lastProposal = { man, woman, outcome: 'accept' };
        const finished = nextFreeMan() === null;
        if (finished) done = true;
        render();
        if (finished) {
          const pairsStr = MEN.map(m => '(' + m + ', ' + manMate[m] + ')').join(', ');
          setStatus(
            '<code>' + man + '</code> proposes to <code>' + woman + '</code> (free) → Accepted! All matched: <strong>{' + pairsStr + '}</strong> — 100% Stable &amp; Man-Optimal!',
            '<code>' + man + '</code> تقدم لـ <code>' + woman + '</code> (حرة) → قبلت! الكل ارتبط: <strong>{' + pairsStr + '}</strong> — زواج مستقر 100% وأفضل للرجال!',
            'ok'
          );
        } else {
          setStatus(
            '<code>' + man + '</code> proposes to <code>' + woman + '</code> (free) → Accepted! Engaged <code>(' + man + ', ' + woman + ')</code>.',
            '<code>' + man + '</code> تقدم لـ <code>' + woman + '</code> (حرة) → قبلت! صاروا مخطوبين <code>(' + man + ', ' + woman + ')</code>.',
            'ok'
          );
        }
      } else {
        const prefList = WOMEN_PREF[woman];
        if (prefList.indexOf(man) < prefList.indexOf(current)) {
          // Woman upgrades!
          manMate[current] = null;
          engagedTo[woman] = man;
          manMate[man] = woman;
          lastProposal = { man, woman, outcome: 'upgrade', dumped: current };
          render();
          setStatus(
            '<code>' + man + '</code> proposes to <code>' + woman + '</code> (engaged to <code>' + current + '</code>). Since <code>' + woman + '</code> ranks <code>' + man + ' &gt; ' + current + '</code>, she <strong>dumps ' + current + '</strong> and engages <code>' + man + '</code>!',
            '<code>' + man + '</code> تقدم لـ <code>' + woman + '</code> (مخطوبة لـ <code>' + current + '</code>). لأن <code>' + woman + '</code> تفضل <code>' + man + '</code> على <code>' + current + '</code>، <strong>تركت ' + current + '</strong> وارتبطت بـ <code>' + man + '</code>!',
            'ok'
          );
        } else {
          lastProposal = { man, woman, outcome: 'reject' };
          render();
          setStatus(
            '<code>' + man + '</code> proposes to <code>' + woman + '</code> (engaged to <code>' + current + '</code>). Since <code>' + woman + '</code> prefers <code>' + current + ' &gt; ' + man + '</code>, she <strong>rejects ' + man + '</strong>!',
            '<code>' + man + '</code> تقدم لـ <code>' + woman + '</code> (مخطوبة لـ <code>' + current + '</code>). لأن <code>' + woman + '</code> تفضل <code>' + current + '</code> على <code>' + man + '</code>، <strong>رفضت ' + man + '</strong>!',
            'err'
          );
        }
      }
    }

    function handleDiyWomanClick(woman) {
      const m = nextFreeMan();
      if (!m || done) return;
      const expectedWoman = MEN_PREF[m][nextIdx[m]];
      if (woman === expectedWoman) {
        executeProposal(m, woman);
      } else {
        setStatus(
          'Not <code>' + woman + '</code>! Look at free proposer <code>' + m + '</code>: the highest-ranked woman he has NOT proposed to yet is <code>' + expectedWoman + '</code>. Click <strong>' + expectedWoman + '</strong>!',
          'مو <code>' + woman + '</code>! طالع قائمة المتقدم الحر <code>' + m + '</code>: أعلى امرأة ما تقدم لها الحين هي <code>' + expectedWoman + '</code>. اضغط على <strong>' + expectedWoman + '</strong>!',
          'err'
        );
      }
    }

    function demoStep() {
      const m = nextFreeMan();
      if (!m || done) return;
      const w = MEN_PREF[m][nextIdx[m]];
      executeProposal(m, w);
    }

    function reset() {
      nextIdx = { Bob: 0, Jim: 0, Tom: 0 };
      engagedTo = { Ann: null, Lea: null, Sue: null };
      manMate = { Bob: null, Jim: null, Tom: null };
      lastProposal = null;
      done = false;
      btnStep.disabled = mode === 'diy';
      render();
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Press <strong>Next Proposal</strong> to trace Gale-Shapley step by step on the preference matrix.',
          'وضع العرض: اضغط <strong>العرض الجاي</strong> عشان تشوف تتبع خوارزمية <bdi dir="ltr">Gale-Shapley</bdi> خطوة بخطوة على جدول التفضيلات.'
        );
      } else {
        setStatus(
          'Run Yourself Mode: Free man <strong>Bob</strong> is up! Click his top unproposed choice (<strong>' + MEN_PREF.Bob[0] + '</strong>) on the right.',
          'وضع التجربة بيدك: الدور على <strong>Bob</strong>! اضغط على أول اختيار بقائمته (<strong>' + MEN_PREF.Bob[0] + '</strong>) على اليمين.'
        );
      }
    }

    function fisherYates(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const r = Math.floor(Math.random() * (i + 1));
        const tmp = a[i]; a[i] = a[r]; a[r] = tmp;
      }
      return a;
    }

    function hasConflictInGS(mp, wp) {
      const idx = { Bob: 0, Jim: 0, Tom: 0 };
      const wMate = { Ann: null, Lea: null, Sue: null };
      const mMate = { Bob: null, Jim: null, Tom: null };
      let events = 0;
      let guard = 0;
      while (guard++ < 30) {
        const m = MEN.find(x => mMate[x] === null);
        if (!m) break;
        const w = mp[m][idx[m]++];
        const cur = wMate[w];
        if (!cur) {
          wMate[w] = m;
          mMate[m] = w;
        } else {
          events++;
          if (wp[w].indexOf(m) < wp[w].indexOf(cur)) {
            mMate[cur] = null;
            wMate[w] = m;
            mMate[m] = w;
          }
        }
      }
      return events >= 1;
    }

    function randomizePreferences() {
      let mp, wp, tries = 0;
      do {
        mp = {};
        wp = {};
        MEN.forEach(m => { mp[m] = fisherYates(WOMEN); });
        WOMEN.forEach(w => { wp[w] = fisherYates(MEN); });
        tries++;
      } while (!hasConflictInGS(mp, wp) && tries < 100);
      MEN_PREF = mp;
      WOMEN_PREF = wp;
      reset();
      setStatus(
        'Shuffled all preference lists (guaranteed rejection or upgrade)! Press <strong>Next Proposal</strong> or play in DIY mode.',
        'خلطنا كل قوائم التفضيلات عشوائيا (مضمون فيها رفض أو تبديل)! اضغط <strong>العرض الجاي</strong> أو جرّب بيدك.',
        'ok'
      );
    }

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.gsMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnReset.addEventListener('click', reset);
    if (btnRand) btnRand.addEventListener('click', randomizePreferences);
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
