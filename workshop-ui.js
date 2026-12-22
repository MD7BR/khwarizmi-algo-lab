/* ==========================================================================
   CPCS 324 — Shared Mobile/iPad UX, Persistent Language, Mastery Tracker,
   Tap-to-Inspect Tooltips & 1-Tap Pocket Formula Sheet (Offline)
   ========================================================================== */
(function () {
  'use strict';

  const LANG_KEY = 'khwarizmi_lang_v1';
  const MASTERY_KEY = 'khwarizmi_mastery_v1';
  const CHAPTER_IDS = ['ch00', 'ch01', 'ch02', 'ch03', 'ch04', 'ch05', 'ch06'];

  const getLang = () => document.documentElement.getAttribute('data-lang') || 'ar';
  const t = (en, ar) => (getLang() === 'ar' ? ar : en);

  /* Tag current chapter on <html> so CSS knows when on Ch 06 (P/NP exception) */
  const curPath = window.location.pathname;
  const curChMatch = curPath.match(/ch0[0-6]/);
  if (curChMatch) {
    document.documentElement.setAttribute('data-chapter', curChMatch[0]);
  } else if (curPath.includes('exam-simulator')) {
    document.documentElement.setAttribute('data-chapter', 'exam');
  } else {
    document.documentElement.setAttribute('data-chapter', 'index');
  }

  /* ==================== 1. LANGUAGE SWITCHER + BATTLE MODE (باتل) + PERSISTENCE ==================== */
  const langSwitch = document.querySelector('.lang-switch');
  let battleBtn = null;
  if (langSwitch && !langSwitch.querySelector('[data-set-lang="battle"]')) {
    battleBtn = document.createElement('button');
    battleBtn.type = 'button';
    battleBtn.className = 'lang-btn';
    battleBtn.setAttribute('data-set-lang', 'battle');
    battleBtn.setAttribute('aria-pressed', 'false');
    battleBtn.setAttribute('title', 'وضع الزبدة: الأجهزة التفاعلية وخطوات الخوارزمية فقط');
    battleBtn.textContent = 'الزبدة';
    langSwitch.appendChild(battleBtn);
  }

  function applyMode(mode) {
    const isBattle = mode === 'battle';
    const lang = mode === 'en' ? 'en' : 'ar';
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    if (isBattle) {
      document.documentElement.setAttribute('data-battle', '1');
    } else {
      document.documentElement.removeAttribute('data-battle');
    }
    document.querySelectorAll('.lang-btn').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.setLang === mode));
    });
    try { localStorage.setItem(LANG_KEY, mode); } catch {}
    window.dispatchEvent(new CustomEvent('workshop:lang', { detail: lang }));
  }

  // Capture clicks on ALL 3 buttons (عربي / English / باتل) before page listeners
  if (langSwitch) {
    langSwitch.addEventListener('click', e => {
      const btn = e.target.closest('.lang-btn');
      if (!btn) return;
      const mode = btn.dataset.setLang;
      if (mode === 'battle' || mode === 'ar' || mode === 'en') {
        e.stopImmediatePropagation();
        applyMode(mode);
      }
    }, true);
  }

  const savedLang = localStorage.getItem(LANG_KEY);
  if (savedLang === 'en' || savedLang === 'ar' || savedLang === 'battle') {
    applyMode(savedLang);
  }

  // Inject compact Battle Mode banner inside <main>
  const battleMain = document.querySelector('main.page-wrap');
  if (battleMain && !battleMain.querySelector('.battle-banner')) {
    const bb = document.createElement('div');
    bb.className = 'battle-banner';
    const isCh06 = document.documentElement.getAttribute('data-chapter') === 'ch06';
    bb.innerHTML = isCh06
      ? '<strong>وضع الزبدة (P / NP):</strong> هذا الفصل محتفظ بالنظري المطلوب للامتحان مع مصنف <bdi dir="ltr">Venn</bdi> التفاعلي وحل الفاينل.'
      : '<strong>وضع الزبدة نشط:</strong> تم إخفاء الشرح المطوّل وإبقاء القوانين وخطوات الخوارزمية والأجهزة التفاعلية فقط (فصل <bdi dir="ltr">P/NP</bdi> يحتفظ بالنظري المطلوب للامتحان).';
    battleMain.insertBefore(bb, battleMain.firstChild);
  }

  /* ==================== 1b. ANDROID / PHONE / TABLET TOUCH DRAG SHIM ==================== */
  (function initTouchDragShim() {
    let dragEl = null;
    let ghostEl = null;
    let lastHover = null;
    let startX = 0, startY = 0, moved = false;

    function findDropTarget(el) {
      if (!el) return null;
      return el.closest('.cs-tile.drop-slot, .hash-bucket, #zone-p, #zone-npc, #zone-nphard, [data-zone]');
    }

    document.addEventListener('touchstart', e => {
      const target = e.target.closest('[draggable="true"], .is-draggable');
      if (!target || e.touches.length !== 1) return;
      const touch = e.touches[0];
      dragEl = target;
      startX = touch.clientX;
      startY = touch.clientY;
      moved = false;
    }, { passive: true });

    document.addEventListener('touchmove', e => {
      if (!dragEl || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 8) {
        moved = true;
        // Select the item cleanly first (so click-to-place targets know what's selected)
        dragEl.click();
        ghostEl = document.createElement('div');
        ghostEl.className = 'touch-drag-ghost';
        ghostEl.textContent = (dragEl.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28);
        document.body.appendChild(ghostEl);
      }
      if (moved) {
        e.preventDefault(); // Stop Android/iPad page scrolling while dragging!
        if (ghostEl) {
          ghostEl.style.left = touch.clientX + 'px';
          ghostEl.style.top = touch.clientY + 'px';
        }
        const under = document.elementFromPoint(touch.clientX, touch.clientY);
        const drop = findDropTarget(under);
        if (lastHover && lastHover !== drop) lastHover.classList.remove('drop-hover');
        if (drop) {
          drop.classList.add('drop-hover');
          lastHover = drop;
        } else {
          lastHover = null;
        }
      }
    }, { passive: false });

    function endTouch(e) {
      if (!dragEl) return;
      if (lastHover) lastHover.classList.remove('drop-hover');
      if (ghostEl) { ghostEl.remove(); ghostEl = null; }
      if (moved && e.changedTouches && e.changedTouches.length) {
        const touch = e.changedTouches[0];
        const under = document.elementFromPoint(touch.clientX, touch.clientY);
        const drop = findDropTarget(under);
        if (drop) {
          // Dispatch click on the drop zone so Counting Sort / Hashing / Venn all place cleanly!
          drop.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        }
      }
      dragEl = null;
      lastHover = null;
      moved = false;
    }
    document.addEventListener('touchend', endTouch, { passive: true });
    document.addEventListener('touchcancel', endTouch, { passive: true });
  })();

  /* ==================== 2. MOBILE / iPAD TAP-TO-INSPECT TOOLTIPS ==================== */
  let activeTipTarget = null;
  document.addEventListener('click', e => {
    const tipTrigger = e.target.closest('.term-tip');
    const tipEl = document.getElementById('floating-tip');
    if (!tipEl) return;
    if (tipTrigger) {
      e.preventDefault();
      if (activeTipTarget === tipTrigger && !tipEl.hidden) {
        tipEl.hidden = true;
        activeTipTarget = null;
        return;
      }
      activeTipTarget = tipTrigger;
      tipTrigger.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    } else if (!tipEl.hidden) {
      tipEl.hidden = true;
      activeTipTarget = null;
    }
  });

  /* ==================== 3. WRAP WIDE TABLES FOR CLEAN MOBILE SCROLL ==================== */
  document.querySelectorAll('table.data-table').forEach(tbl => {
    if (tbl.parentElement && !tbl.parentElement.classList.contains('table-scroll')) {
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    }
  });

  /* ==================== 4. 1-TAP POCKET FORMULA SHEET DRAWER (Hotkey F) ==================== */
  const fab = document.createElement('button');
  fab.className = 'fab-formulas';
  fab.type = 'button';
  fab.setAttribute('aria-label', 'Pocket Formula Sheet');
  fab.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 2h10v12H3zM5.5 5.5h5M5.5 8.5h5M5.5 11.5h3"/></svg>' +
    '<span data-ar-only>ورقة القوانين</span><span data-en-only>Formula Sheet</span>';

  const backdrop = document.createElement('div');
  backdrop.className = 'formula-drawer-backdrop';
  backdrop.hidden = true;

  const drawer = document.createElement('aside');
  drawer.className = 'formula-drawer';
  drawer.hidden = true;
  drawer.setAttribute('aria-label', 'Pocket Formula Sheet');
  drawer.innerHTML = `
    <div class="drawer-head">
      <h3>
        <span data-ar-only>ورقة القوانين السريعة (كل المنهج)</span>
        <span data-en-only>Pocket Formula Sheet (All Chapters)</span>
      </h3>
      <button type="button" class="drawer-close" id="drawer-close-btn" aria-label="Close">✕</button>
    </div>

    <div class="drawer-group">
      <h4><span data-ar-only>00 · المجاميع و Master Theorem</span><span data-en-only>00 · Summations &amp; Master Theorem</span></h4>
      <math display="block"><munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mi>l</mi></mrow><mi>u</mi></munderover><mn>1</mn><mo>=</mo><mi>u</mi><mo>−</mo><mi>l</mi><mo>+</mo><mn>1</mn><mspace width="1.1em"/><munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover><mi>i</mi><mo>=</mo><mfrac><mrow><mi>n</mi><mo>(</mo><mi>n</mi><mo>+</mo><mn>1</mn><mo>)</mo></mrow><mn>2</mn></mfrac></math>
      <math display="block"><mi>T</mi><mo>(</mo><mi>n</mi><mo>)</mo><mo>=</mo><mi>a</mi><mi>T</mi><mo>(</mo><mfrac><mi>n</mi><mi>b</mi></mfrac><mo>)</mo><mo>+</mo><mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mi>d</mi></msup><mo>)</mo></math>
      <div style="font-size:0.8rem; color:var(--chalk-secondary); margin-top:4px;">
        <span data-ar-only>حالة 1 (<bdi dir="ltr">a &lt; b^d</bdi>): <bdi dir="ltr">Θ(n^d)</bdi> · حالة 2 (<bdi dir="ltr">a = b^d</bdi>): <bdi dir="ltr">Θ(n^d log n)</bdi> · حالة 3 (<bdi dir="ltr">a &gt; b^d</bdi>): <bdi dir="ltr">Θ(n^(log_b a))</bdi></span>
        <span data-en-only>Case 1 (a &lt; b^d): Θ(n^d) · Case 2 (a = b^d): Θ(n^d log n) · Case 3 (a &gt; b^d): Θ(n^(log_b a))</span>
      </div>
    </div>

    <div class="drawer-group">
      <h4><span data-ar-only>01 · Counting Sort و Horspool و Boyer-Moore و Hashing</span><span data-en-only>01 · Counting Sort, Horspool, Boyer-Moore &amp; Hashing</span></h4>
      <math display="block"><mi>S</mi><mo>[</mo><mi>D</mi><mo>[</mo><mi>A</mi><mo>[</mo><mi>i</mi><mo>]</mo><mo>−</mo><mi>l</mi><mo>]</mo><mo>−</mo><mn>1</mn><mo>]</mo><mo>=</mo><mi>A</mi><mo>[</mo><mi>i</mi><mo>]</mo><mspace width="1em"/><mi>t</mi><mo>(</mo><mi>c</mi><mo>)</mo><mo>=</mo><mi>m</mi><mo>−</mo><mn>1</mn><mo>−</mo><mi>j</mi></math>
      <math display="block"><msub><mi>d</mi><mn>1</mn></msub><mo>=</mo><mo>max</mo><mo>(</mo><msub><mi>t</mi><mn>1</mn></msub><mo>(</mo><mi>c</mi><mo>)</mo><mo>−</mo><mi>k</mi><mo>,</mo><mn>1</mn><mo>)</mo><mspace width="1em"/><mi>α</mi><mo>=</mo><mfrac><mi>n</mi><mi>m</mi></mfrac></math>
    </div>

    <div class="drawer-group">
      <h4><span data-ar-only>02 · البرمجة الديناميكية (Coin-Row و LCS و Warshall)</span><span data-en-only>02 · Dynamic Programming (Coin-Row, LCS &amp; Warshall)</span></h4>
      <math display="block"><mi>F</mi><mo>(</mo><mi>n</mi><mo>)</mo><mo>=</mo><mo>max</mo><mo>(</mo><msub><mi>c</mi><mi>n</mi></msub><mo>+</mo><mi>F</mi><mo>(</mo><mi>n</mi><mo>−</mo><mn>2</mn><mo>)</mo><mo>,</mo><mspace width="0.3em"/><mi>F</mi><mo>(</mo><mi>n</mi><mo>−</mo><mn>1</mn><mo>)</mo><mo>)</mo></math>
      <math display="block"><msubsup><mi>r</mi><mrow><mi>i</mi><mi>j</mi></mrow><mrow><mo>(</mo><mi>k</mi><mo>)</mo></mrow></msubsup><mo>=</mo><msubsup><mi>r</mi><mrow><mi>i</mi><mi>j</mi></mrow><mrow><mo>(</mo><mi>k</mi><mo>−</mo><mn>1</mn><mo>)</mo></mrow></msubsup><mo>∨</mo><mo>(</mo><msubsup><mi>r</mi><mrow><mi>i</mi><mi>k</mi></mrow><mrow><mo>(</mo><mi>k</mi><mo>−</mo><mn>1</mn><mo>)</mo></mrow></msubsup><mo>∧</mo><msubsup><mi>r</mi><mrow><mi>k</mi><mi>j</mi></mrow><mrow><mo>(</mo><mi>k</mi><mo>−</mo><mn>1</mn><mo>)</mo></mrow></msubsup><mo>)</mo></math>
    </div>

    <div class="drawer-group">
      <h4><span data-ar-only>03 · الجشعة (Kruskal و Dijkstra و Huffman)</span><span data-en-only>03 · Greedy (Kruskal, Dijkstra &amp; Huffman)</span></h4>
      <math display="block"><mtext>Kruskal:&nbsp;</mtext><mi>O</mi><mo>(</mo><mo>|</mo><mi>E</mi><mo>|</mo><mo>log</mo><mo>|</mo><mi>E</mi><mo>|</mo><mo>)</mo><mspace width="1em"/><mtext>Relax:&nbsp;</mtext><mi>d</mi><mo>[</mo><mi>v</mi><mo>]</mo><mo>=</mo><mo>min</mo><mo>(</mo><mi>d</mi><mo>[</mo><mi>v</mi><mo>]</mo><mo>,</mo><mi>d</mi><mo>[</mo><mi>u</mi><mo>]</mo><mo>+</mo><mi>w</mi><mo>(</mo><mi>u</mi><mo>,</mo><mi>v</mi><mo>)</mo><mo>)</mo></math>
    </div>

    <div class="drawer-group">
      <h4><span data-ar-only>04–06 · التدفق و Branch &amp; Bound و NP-Complete</span><span data-en-only>04–06 · Max-Flow, B&amp;B &amp; NP-Complete</span></h4>
      <div style="font-size:0.82rem; color:var(--chalk-secondary); line-height:1.65;">
        <span data-ar-only>• <bdi dir="ltr">Max-Flow = Min-Cut</bdi> · التوقف لما ما في مسار معزز.<br/>• <bdi dir="ltr">Gale-Shapley</bdi>: دائما ينتهي بزواج مستقر وأفضل للطرف المبادر.<br/>• <bdi dir="ltr">B&amp;B</bdi>: نقلم أي فرع <bdi dir="ltr">lb ≥ best</bdi>.<br/>• إثبات <bdi dir="ltr">NP-Complete</bdi>: (1) <bdi dir="ltr">X ∈ NP</bdi> و (2) <bdi dir="ltr">Known-NPC ≤_p X</bdi>.</span>
        <span data-en-only>• Max-Flow = Min-Cut; halt when no augmenting path exists.<br/>• Gale-Shapley: always stable, optimal for proposers.<br/>• B&amp;B Pruning: prune any node with lb ≥ best.<br/>• NP-Complete Proof: (1) X ∈ NP AND (2) Known-NPC ≤_p X.</span>
      </div>
    </div>
  `;

  document.body.appendChild(fab);
  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);

  function setDrawer(open) {
    backdrop.hidden = !open;
    drawer.hidden = !open;
  }
  fab.addEventListener('click', () => setDrawer(drawer.hidden));
  backdrop.addEventListener('click', () => setDrawer(false));
  drawer.querySelector('#drawer-close-btn').addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.key === 'f' || e.key === 'F') setDrawer(drawer.hidden);
    if (e.key === 'Escape' && !drawer.hidden) setDrawer(false);
  });

  /* ==================== 5. CHAPTER MASTERY TRACKER (localStorage) ==================== */
  function loadMastery() {
    try { return JSON.parse(localStorage.getItem(MASTERY_KEY) || '{}'); } catch { return {}; }
  }
  function saveMastery(m) {
    try { localStorage.setItem(MASTERY_KEY, JSON.stringify(m)); } catch {}
  }

  const path = window.location.pathname;
  const chMatch = path.match(/ch0[0-6]/);
  const mainEl = document.querySelector('main.page-wrap');

  if (chMatch && mainEl) {
    const cid = chMatch[0];
    const foot = document.createElement('section');
    foot.className = 'mastery-footer';
    foot.innerHTML =
      '<div><strong style="color:var(--chalk-primary); display:block;">' +
      '<span data-ar-only>تقدمك بالمنهج</span><span data-en-only>Your Exam Readiness</span></strong>' +
      '<span style="font-size:0.86rem; color:var(--chalk-secondary);" data-ar-only>علّم هذا الفصل كمكتمل عشان ينحسب بشريط التقدم في خريطة المقرر.</span>' +
      '<span style="font-size:0.86rem; color:var(--chalk-secondary);" data-en-only>Mark this chapter mastered to track your overall readiness on the Course Map.</span></div>' +
      '<button type="button" class="btn-mastery" id="btn-chapter-mastery"></button>';
    mainEl.appendChild(foot);

    const mBtn = foot.querySelector('#btn-chapter-mastery');
    function renderMasteryBtn() {
      const m = loadMastery();
      const done = !!m[cid];
      mBtn.classList.toggle('is-done', done);
      mBtn.innerHTML = done
        ? '<span data-ar-only>✓ تم إتقان هذا الفصل</span><span data-en-only>✓ Chapter Mastered</span>'
        : '<span data-ar-only>علّم الفصل كمكتمل</span><span data-en-only>Mark Chapter Mastered</span>';
    }
    mBtn.addEventListener('click', () => {
      const m = loadMastery();
      m[cid] = !m[cid];
      saveMastery(m);
      renderMasteryBtn();
    });
    renderMasteryBtn();
  }

  // On Course Map (index.html), inject overall Exam Readiness Bar + mastered badges
  const chapGrid = document.querySelector('.chapter-grid');
  if (chapGrid && mainEl) {
    const m = loadMastery();
    const doneCount = CHAPTER_IDS.filter(id => m[id]).length;
    const pct = Math.round((doneCount / CHAPTER_IDS.length) * 100);

    const bar = document.createElement('section');
    bar.className = 'mastery-bar-wrap';
    bar.innerHTML =
      '<div style="font-size:0.9rem; font-weight:600; color:var(--chalk-primary);">' +
      '<span data-ar-only>جاهزيتك للفاينل: ' + doneCount + ' / ' + CHAPTER_IDS.length + ' فصول (' + pct + '%)</span>' +
      '<span data-en-only>Exam Readiness: ' + doneCount + ' / ' + CHAPTER_IDS.length + ' chapters (' + pct + '%)</span></div>' +
      '<div class="mastery-track"><div class="mastery-fill" style="width:' + pct + '%;"></div></div>';
    chapGrid.parentNode.insertBefore(bar, chapGrid);

    chapGrid.querySelectorAll('a.chap-card').forEach(card => {
      const href = card.getAttribute('href') || '';
      const cm = href.match(/ch0[0-6]/);
      if (cm && m[cm[0]]) {
        card.classList.add('is-mastered');
        const numEl = card.querySelector('.chap-num');
        if (numEl) {
          const badge = document.createElement('span');
          badge.className = 'chap-done-badge';
          badge.innerHTML = '<span data-ar-only>✓ مكتمل</span><span data-en-only>✓ Mastered</span>';
          numEl.appendChild(badge);
        }
      }
    });
  }
})();
