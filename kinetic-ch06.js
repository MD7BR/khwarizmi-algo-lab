/* ==========================================================================
   CPCS 324 — Kinetic Stage Engine (Ch 06: P / NP / NPC / NP-Hard + Final Exam)
   Dual-Mode: Watch Demo Animation + Direct Drag-and-Drop / Click Classifier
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
    'P': {
      en: ['Class P (Polynomial Time)', 'Decision problems solved in O(n^c) time by a deterministic algorithm (e.g., Sorting, Shortest Path, MST).'],
      ar: ['فئة P (الوقت متعدد الحدود)', 'مسائل قرار تنحل بوقت O(n^c) بخوارزمية حتمية مثل الترتيب وأقصر مسار و MST.']
    },
    'NP': {
      en: ['Class NP (Nondeterministic Polynomial)', 'Decision problems whose candidate solutions can be verified in polynomial time. Includes all of P (P ⊆ NP).'],
      ar: ['فئة NP (التحقق السريع)', 'مسائل قرار نقدر نتحقق من صحة حلها بوقت Polynomial، وتشمل كل مسائل P.']
    },
    'NPC': {
      en: ['NP-Complete (NPC)', 'The hardest problems in NP: both in NP AND every NP problem polynomially reduces to them (e.g., SAT, 3-SAT, Clique, TSP-Decision).'],
      ar: ['فئة NP-Complete', 'أصعب مسائل NP: داخل NP وكل مسألة بـ NP نقدر نختزلها لها بوقت سريع (مثل SAT و 3-SAT و TSP-Decision).']
    },
    'NPHard': {
      en: ['NP-Hard', 'At least as hard as NP-Complete problems, but NOT required to be in NP (e.g., Halting Problem, TSP Optimization).'],
      ar: ['فئة NP-Hard', 'بنفس صعوبة NP-Complete أو أصعب، ومو شرط تكون داخل NP (مثل Halting Problem).']
    },
    'polyred': {
      en: ['Polynomial-Time Reduction (≤_p)', 'D₁ ≤_p D₂ means instances of D₁ transform into D₂ in polynomial time preserving yes/no answers.'],
      ar: ['الاختزال السريع (≤_p)', 'معناها نقدر نحول أي حالة من D₁ إلى D₂ بوقت متعدد الحدود مع الحفاظ على جواب نعم/لا.']
    },
    'fx': {
      en: ['Reduction Function f(x)', 'Polynomial-time computable function such that x ∈ D₁ ⟺ f(x) ∈ D₂.'],
      ar: ['دالة التحويل f(x)', 'دالة تنحسب بوقت سريع وتضمن إن جواب x في D₁ نفس جواب f(x) في D₂.']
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

  /* ==================== 1. P / NP / NPC / NP-HARD VENN CLASSIFIER ==================== */
  (function initVennClassifier() {
    const PROBLEM_POOL = [
      // 4 problems in P
      {
        id: 'sorting',
        label: 'Sorting',
        shortLabel: 'Sorting',
        zone: 'p',
        whyEn: '<strong>Sorting</strong> runs in <code>O(n log n)</code> deterministic polynomial time → belongs to <strong>P</strong> (and therefore also <code>NP</code>).',
        whyAr: '<strong>الترتيب <bdi dir="ltr">Sorting</bdi></strong> ينحل بوقت <bdi dir="ltr">O(n log n)</bdi> حتمي وسريع → مكانه داخل <strong><bdi dir="ltr">P</bdi></strong>.'
      },
      {
        id: 'dijkstra',
        label: 'Dijkstra Shortest Path',
        shortLabel: 'Dijkstra Path',
        zone: 'p',
        whyEn: '<strong>Dijkstra Shortest Path</strong> runs in polynomial time <code>O(|E| log |V|)</code> → belongs to <strong>P</strong>.',
        whyAr: '<strong>أقصر مسار <bdi dir="ltr">Dijkstra</bdi></strong> ينحل بوقت <bdi dir="ltr">O(|E| log |V|)</bdi> متعدد الحدود → داخل <strong><bdi dir="ltr">P</bdi></strong>.'
      },
      {
        id: 'mst',
        label: 'Kruskal MST',
        shortLabel: 'Kruskal MST',
        zone: 'p',
        whyEn: '<strong>Kruskal MST</strong> runs in <code>O(|E| log |E|)</code> polynomial time → belongs to <strong>P</strong>.',
        whyAr: '<strong>الشجرة الممتدة <bdi dir="ltr">Kruskal MST</bdi></strong> تنحل بوقت <bdi dir="ltr">O(|E| log |E|)</bdi> → داخل <strong><bdi dir="ltr">P</bdi></strong>.'
      },
      {
        id: 'eulerian',
        label: 'Eulerian Circuit',
        shortLabel: 'Eulerian Circuit',
        zone: 'p',
        whyEn: '<strong>Eulerian Circuit</strong> checks connectivity and even vertex degrees in <code>O(|V| + |E|)</code> polynomial time → belongs to <strong>P</strong>.',
        whyAr: '<strong>دورة أويلر <bdi dir="ltr">Eulerian Circuit</bdi></strong> تنفحص بسرعة بالتأكد من الاتصال وإن كل درجة زوجية → داخل <strong><bdi dir="ltr">P</bdi></strong>.'
      },
      // 5 problems in NP-Complete
      {
        id: 'sat',
        label: 'SAT / 3-SAT',
        shortLabel: 'SAT / 3-SAT',
        zone: 'npc',
        whyEn: '<strong>SAT / 3-SAT</strong> is the foundational Cook-Levin problem: verifiable in linear time (in <code>NP</code>) and every NP problem reduces to it → <strong>NP-Complete</strong>.',
        whyAr: '<strong><bdi dir="ltr">SAT / 3-SAT</bdi></strong> أول مسألة أثبتت بنظرية <bdi dir="ltr">Cook-Levin</bdi>: تتحقق منها بسرعة وكل مسائل <bdi dir="ltr">NP</bdi> تختزل لها → <strong><bdi dir="ltr">NP-Complete</bdi></strong>.'
      },
      {
        id: 'tsp-dec',
        label: 'TSP (Decision)',
        shortLabel: 'TSP (Decision)',
        zone: 'npc',
        whyEn: '<strong>TSP-Decision</strong> ("Is there a tour of length ≤ K?") can be verified in <code>O(n)</code> and reduces from Hamiltonian Circuit → <strong>NP-Complete</strong>.',
        whyAr: '<strong><bdi dir="ltr">TSP (Decision)</bdi></strong> (هل فيه رحلة طولها ≤ K؟) نتحقق منها بسرعة وهي من أصعب مسائل <bdi dir="ltr">NP</bdi> → <strong><bdi dir="ltr">NP-Complete</bdi></strong>.'
      },
      {
        id: 'ham',
        label: 'Hamiltonian Circuit',
        shortLabel: 'Hamiltonian',
        zone: 'npc',
        whyEn: '<strong>Hamiltonian Circuit</strong> visits every vertex once: checking a proposed cycle takes polynomial time, but no poly-time solver is known → <strong>NP-Complete</strong>.',
        whyAr: '<strong><bdi dir="ltr">Hamiltonian Circuit</bdi></strong> التحقق من أي مسار مقترح سهل وسريع، بس إيجادها ما له حل سريع → <strong><bdi dir="ltr">NP-Complete</bdi></strong>.'
      },
      {
        id: 'coloring',
        label: 'Graph Coloring',
        shortLabel: 'Graph Coloring',
        zone: 'npc',
        whyEn: '<strong>Graph Coloring (Decision: ≤ m colors?)</strong> is easily verified by checking every edge, and reduces from 3-SAT → <strong>NP-Complete</strong>.',
        whyAr: '<strong>تلوين الرسم <bdi dir="ltr">Graph Coloring</bdi></strong> تقدر تتأكد منه بتشييك الأضلاع بسرعة، بس حله صعب → <strong><bdi dir="ltr">NP-Complete</bdi></strong>.'
      },
      {
        id: 'subset-sum',
        label: 'Subset-Sum',
        shortLabel: 'Subset-Sum',
        zone: 'npc',
        whyEn: '<strong>Subset-Sum</strong> ("Does a subset sum to target T?") is verified by summing in <code>O(n)</code>, yet finding the subset is classic <strong>NP-Complete</strong>.',
        whyAr: '<strong>مسألة <bdi dir="ltr">Subset-Sum</bdi></strong> (هل فيه مجموعة فرعية مجموعها T؟) التحقق منها بجمع سريع، بس إيجادها <strong><bdi dir="ltr">NP-Complete</bdi></strong>.'
      },
      // 3 problems in NP-Hard outside NP
      {
        id: 'halting',
        label: 'Halting Problem',
        shortLabel: 'Halting Problem',
        zone: 'nphard',
        whyEn: '<strong>The Halting Problem</strong> is <strong>Undecidable</strong>—no algorithm can even decide or verify it in general, so it is <strong>NP-Hard (Outside NP)</strong>!',
        whyAr: '<strong>مسألة التوقف <bdi dir="ltr">Halting Problem</bdi></strong> هي <strong><bdi dir="ltr">Undecidable</bdi></strong> أصلا مو داخل <bdi dir="ltr">NP</bdi>، فمكانها <strong><bdi dir="ltr">NP-Hard</bdi> برا <bdi dir="ltr">NP</bdi></strong>!'
      },
      {
        id: 'tsp-opt',
        label: 'TSP (Optimization)',
        shortLabel: 'TSP (Opt.)',
        zone: 'nphard',
        whyEn: '<strong>TSP Optimization</strong> ("Find the absolute shortest tour") is an optimization problem, not a yes/no decision problem in <code>NP</code> → <strong>NP-Hard (Outside NP)</strong>!',
        whyAr: '<strong><bdi dir="ltr">TSP (Optimization)</bdi></strong> (أوجد أقصر رحلة ممكنة) مسألة تحسين مو سؤال نعم/لا داخل <bdi dir="ltr">NP</bdi> → <strong><bdi dir="ltr">NP-Hard</bdi> برا <bdi dir="ltr">NP</bdi></strong>!'
      },
      {
        id: 'pcp',
        label: 'Post Correspondence / Generalized Chess',
        shortLabel: 'Post Corresp.',
        zone: 'nphard',
        whyEn: '<strong>Post Correspondence Problem (Undecidable) &amp; Generalized Chess (EXPTIME-Complete)</strong> lie outside <code>NP</code> → <strong>NP-Hard (Outside NP)</strong>!',
        whyAr: '<strong><bdi dir="ltr">Post Correspondence / Generalized Chess</bdi></strong> أصعب من <bdi dir="ltr">NP</bdi> وبراها أصلا → <strong><bdi dir="ltr">NP-Hard</bdi> برا <bdi dir="ltr">NP</bdi></strong>!'
      }
    ];

    const ZONE_SLOTS = {
      p: [
        { x: 114, y: 222 },
        { x: 218, y: 222 },
        { x: 166, y: 264 },
        { x: 166, y: 294 }
      ],
      npc: [
        { x: 248, y: 118 },
        { x: 344, y: 118 },
        { x: 296, y: 156 },
        { x: 296, y: 182 }
      ],
      nphard: [
        { x: 472, y: 122 },
        { x: 472, y: 168 },
        { x: 472, y: 214 }
      ]
    };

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

    function hasThreeInARow(cards) {
      for (let i = 2; i < cards.length; i++) {
        if (cards[i].zone === cards[i - 1].zone && cards[i].zone === cards[i - 2].zone) {
          return true;
        }
      }
      return false;
    }

    function dealShuffledRound() {
      const pPool = fisherYates(PROBLEM_POOL.filter(x => x.zone === 'p')).slice(0, 3);
      const npcPool = fisherYates(PROBLEM_POOL.filter(x => x.zone === 'npc')).slice(0, 3);
      const nphPool = fisherYates(PROBLEM_POOL.filter(x => x.zone === 'nphard')).slice(0, 2);
      let round = fisherYates(pPool.concat(npcPool, nphPool));
      for (let tries = 0; tries < 12 && hasThreeInARow(round); tries++) {
        round = fisherYates(round);
      }
      return round;
    }

    const listEl = document.getElementById('venn-prob-list');
    const placedLayer = document.getElementById('venn-placed-layer');
    const scoreEl = document.getElementById('venn-score');
    const statusEl = document.getElementById('venn-status');
    const btnStep = document.getElementById('venn-btn-step');
    const btnPlay = document.getElementById('venn-btn-play');
    const btnShuffle = document.getElementById('vn-btn-shuffle');
    const btnReset = document.getElementById('venn-btn-reset');
    const modeBtns = document.querySelectorAll('[data-cls-mode]');
    const svgZones = document.querySelectorAll('.venn-zone');
    const dropBtns = document.querySelectorAll('[data-drop-zone]');

    if (!listEl || !placedLayer) return;

    let activeRound = [];
    let mode = 'demo';
    let placed = new Set();
    let placedOrder = { p: [], npc: [], nphard: [] };
    let selectedId = null;
    let draggedId = null;
    let demoIdx = 0;
    let playTimer = null;

    const ZONE_STYLE = {
      p: { fill: '#1c6b4e', stroke: '#49b388', label: 'P' },
      npc: { fill: '#7d5612', stroke: '#d8a642', label: 'NPC' },
      nphard: { fill: '#7d241a', stroke: '#e06353', label: 'NP-Hard' }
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

    function switchToDiySilently() {
      if (mode === 'diy') return;
      clearInterval(playTimer);
      playTimer = null;
      mode = 'diy';
      modeBtns.forEach(x => x.classList.toggle('active', x.dataset.clsMode === 'diy'));
      btnStep.disabled = true;
      btnPlay.disabled = true;
    }

    function flashZone(zoneKey, ok) {
      const el = document.getElementById('zone-' + zoneKey);
      if (!el) return;
      const cls = ok ? 'zone-flash-ok' : 'zone-flash-err';
      el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), 450);
    }

    function renderPlacedSVG() {
      placedLayer.innerHTML = '';
      ['p', 'npc', 'nphard'].forEach(zk => {
        const ids = placedOrder[zk];
        const slots = ZONE_SLOTS[zk];
        const st = ZONE_STYLE[zk];
        ids.forEach((pid, idx) => {
          const p = activeRound.find(x => x.id === pid);
          if (!p) return;
          const slot = slots[idx] || slots[slots.length - 1];
          const textVal = p.shortLabel || p.label;
          const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          const w = Math.max(82, textVal.length * 6.2 + 14);
          const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          rect.setAttribute('x', String(slot.x - w / 2));
          rect.setAttribute('y', String(slot.y - 12));
          rect.setAttribute('width', String(w));
          rect.setAttribute('height', '24');
          rect.setAttribute('rx', '6');
          rect.setAttribute('fill', st.fill);
          rect.setAttribute('stroke', st.stroke);
          rect.setAttribute('stroke-width', '1.4');

          const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
          txt.setAttribute('x', String(slot.x));
          txt.setAttribute('y', String(slot.y + 4));
          txt.setAttribute('text-anchor', 'middle');
          txt.setAttribute('fill', '#f4efe6');
          txt.setAttribute('font-family', 'IBM Plex Mono, monospace');
          txt.setAttribute('font-size', '10.2');
          txt.setAttribute('font-weight', '600');
          txt.textContent = textVal;

          g.appendChild(rect);
          g.appendChild(txt);
          placedLayer.appendChild(g);
        });
      });
    }

    function updateSelectedVisuals() {
      listEl.querySelectorAll('.prob-card').forEach(el => {
        el.classList.toggle('is-selected', el.dataset.probId === selectedId);
      });
    }

    function renderTray() {
      listEl.innerHTML = '';
      scoreEl.textContent = placed.size + ' / ' + activeRound.length;
      activeRound.forEach(p => {
        const isDone = placed.has(p.id);
        const card = document.createElement('div');
        card.dataset.probId = p.id;
        card.className = 'prob-card'
          + (!isDone ? ' is-draggable' : '')
          + (selectedId === p.id ? ' is-selected' : '')
          + (isDone ? ' is-placed' : '');
        const badgeText = isDone ? ZONE_STYLE[p.zone].label : '?';
        card.innerHTML = '<span>' + p.label + '</span><span class="prob-badge">' + badgeText + '</span>';

        if (!isDone) {
          card.setAttribute('draggable', 'true');
          card.addEventListener('dragstart', e => {
            switchToDiySilently();
            draggedId = p.id;
            selectedId = p.id;
            if (e.dataTransfer) {
              e.dataTransfer.setData('text/plain', p.id);
              e.dataTransfer.effectAllowed = 'move';
            }
            card.classList.add('is-dragging');
            updateSelectedVisuals();
          });
          card.addEventListener('dragend', () => {
            card.classList.remove('is-dragging');
            draggedId = null;
          });
          card.addEventListener('click', () => {
            switchToDiySilently();
            selectedId = (selectedId === p.id) ? null : p.id;
            updateSelectedVisuals();
            if (selectedId) {
              setStatus(
                'Selected <strong>' + p.label + '</strong>. Now click (or drag it onto) its region on the Venn diagram or one of the 3 buttons below!',
                'اخترت <strong>' + p.label + '</strong>. الحين اضغط على منطقتها الصح بمخطط <bdi dir="ltr">Venn</bdi> أو أحد الأزرار تحت (أو اسحبها مباشرة)!'
              );
            }
          });
        }
        listEl.appendChild(card);
      });
    }

    function attemptPlace(probId, targetZone) {
      const p = activeRound.find(x => x.id === probId);
      if (!p || placed.has(p.id)) return;
      if (p.zone === targetZone) {
        placed.add(p.id);
        placedOrder[p.zone].push(p.id);
        selectedId = null;
        draggedId = null;
        flashZone(targetZone, true);
        renderPlacedSVG();
        renderTray();
        if (placed.size === activeRound.length) {
          clearInterval(playTimer); playTimer = null;
          setStatus(
            p.whyEn + ' <strong>All 8 problems classified perfectly! Hit 🎲 New Shuffled Round for a fresh mix.</strong>',
            p.whyAr + ' <strong>برافو عليك! صنفت كل الـ 8 مسائل صح! اضغط 🎲 جولة جديدة مخلوطة عشان تتدرب على تشكيلة جديدة.</strong>',
            'ok'
          );
        } else {
          setStatus(p.whyEn, p.whyAr, 'ok');
        }
      } else {
        flashZone(targetZone, false);
        setStatus(
          'Not quite! Think about <strong>' + p.label + '</strong>: can we solve it in polynomial time (<code>P</code>), only verify it in polynomial time as one of the hardest NP problems (<code>NP-Complete</code>), or is it outside <code>NP</code> (<code>NP-Hard</code>)?',
          'مو هنا! فكر بمسألة <strong>' + p.label + '</strong>: هل تنحل بوقت <bdi dir="ltr">Polynomial</bdi> (<bdi dir="ltr">P</bdi>)، ولا بس نتحقق منها بسرعة وهي من أصعب مسائل <bdi dir="ltr">NP</bdi> (<bdi dir="ltr">NP-Complete</bdi>)، ولا برا <bdi dir="ltr">NP</bdi> أصلا (<bdi dir="ltr">NP-Hard</bdi>)؟',
          'err'
        );
      }
    }

    function demoStep() {
      while (demoIdx < activeRound.length && placed.has(activeRound[demoIdx].id)) demoIdx++;
      if (demoIdx >= activeRound.length) {
        clearInterval(playTimer); playTimer = null;
        return;
      }
      const p = activeRound[demoIdx++];
      attemptPlace(p.id, p.zone);
    }

    function reset() {
      clearInterval(playTimer); playTimer = null;
      activeRound = dealShuffledRound();
      placed.clear();
      placedOrder = { p: [], npc: [], nphard: [] };
      selectedId = null;
      draggedId = null;
      demoIdx = 0;
      renderPlacedSVG();
      renderTray();
      btnStep.disabled = mode === 'diy';
      btnPlay.disabled = mode === 'diy';
      if (mode === 'demo') {
        setStatus(
          'Watch Mode (Shuffled Round of 8 from 12): Press <strong>Place Next Problem</strong> or <strong>Auto-Play</strong>, or drag any card directly onto the Venn diagram.',
          'وضع العرض (جولة مخلوطة من 8 مسائل من أصل 12): اضغط <strong>صنف المسألة الجاية</strong> أو <strong>تشغيل</strong>، أو اسحب أي بطاقة مباشرة على مخطط <bdi dir="ltr">Venn</bdi>.'
        );
      } else {
        setStatus(
          'Do It Yourself Mode (Shuffled Round): <strong>Drag</strong> any problem card directly onto a Venn region (or click a card, then click <code>P</code>, <code>NP-Complete</code>, or <code>NP-Hard</code>).',
          'وضع التجربة بيدك (بطاقات مخلوطة): <strong>اسحب</strong> أي بطاقة وأفلتها على منطقتها بالمخطط (أو اضغط على البطاقة وبعدها اضغط على <bdi dir="ltr">P</bdi> أو <bdi dir="ltr">NP-Complete</bdi> أو <bdi dir="ltr">NP-Hard</bdi>).'
        );
      }
    }

    // Drop & click handlers on SVG zones and buttons
    svgZones.forEach(z => {
      const zk = z.dataset.zone;
      z.addEventListener('click', () => {
        if (selectedId) {
          switchToDiySilently();
          attemptPlace(selectedId, zk);
        }
      });
      z.addEventListener('dragover', e => {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        z.classList.add('zone-hover');
      });
      z.addEventListener('dragleave', () => z.classList.remove('zone-hover'));
      z.addEventListener('drop', e => {
        e.preventDefault();
        z.classList.remove('zone-hover');
        switchToDiySilently();
        const id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || draggedId || selectedId;
        if (id) attemptPlace(id, zk);
      });
    });

    dropBtns.forEach(b => {
      const zk = b.dataset.dropZone;
      b.addEventListener('click', () => {
        if (selectedId) {
          switchToDiySilently();
          attemptPlace(selectedId, zk);
        }
      });
      b.addEventListener('dragover', e => {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        b.classList.add('drop-hover');
      });
      b.addEventListener('dragleave', () => b.classList.remove('drop-hover'));
      b.addEventListener('drop', e => {
        e.preventDefault();
        b.classList.remove('drop-hover');
        switchToDiySilently();
        const id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || draggedId || selectedId;
        if (id) attemptPlace(id, zk);
      });
    });

    modeBtns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.clsMode;
      modeBtns.forEach(x => x.classList.toggle('active', x === b));
      reset();
    }));
    btnStep.addEventListener('click', demoStep);
    btnPlay.addEventListener('click', () => {
      if (playTimer) { clearInterval(playTimer); playTimer = null; return; }
      demoStep();
      playTimer = setInterval(demoStep, 1300);
    });
    if (btnShuffle) btnShuffle.addEventListener('click', reset);
    btnReset.addEventListener('click', reset);
    reset();
  })();

  /* ==================== 2. EXPAND / COLLAPSE ALL EXAM SOLUTIONS ==================== */
  const btnExpand = document.getElementById('btn-expand-all');
  const btnCollapse = document.getElementById('btn-collapse-all');
  const examSolutions = document.querySelectorAll('.exam-sol');
  if (btnExpand) btnExpand.addEventListener('click', () => examSolutions.forEach(d => { d.open = true; }));
  if (btnCollapse) btnCollapse.addEventListener('click', () => examSolutions.forEach(d => { d.open = false; }));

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
