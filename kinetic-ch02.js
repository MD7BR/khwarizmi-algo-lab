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
    const formulaBar = document.getElementById('cr-formula-bar');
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
    let phase = 'fill'; // 'fill' | 'traceback' | 'done'
    let playTimer = null;
    let tbTimer = null;
    let tbCursor = N;
    let demoPicked = new Set();
    let userPicked = new Set();
    let diyBranchChoice = null; // null | 'take' | 'skip'
    let lastDemoCalc = null;

    function clearTimers() {
      if (playTimer) { clearInterval(playTimer); playTimer = null; }
      if (tbTimer) { clearTimeout(tbTimer); tbTimer = null; }
    }

    function setStatus(en, ar, cls) {
      statusEl.className = 'stage-status' + (cls ? ' ' + cls : '');
      statusEl.dataset.en = en;
      statusEl.dataset.ar = ar;
      statusEl.innerHTML = t(en, ar);
    }
    window.addEventListener('workshop:lang', () => {
      if (statusEl.dataset.en) statusEl.innerHTML = t(statusEl.dataset.en, statusEl.dataset.ar);
      renderFormulaBar();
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

    function positionCaliper(idx, customLbl) {
      const x = ROW_TAG_W + idx * CELL_PITCH;
      caliper.style.transform = 'translateX(' + x + 'px)';
      caliperLbl.textContent = customLbl || (idx <= N ? ('i = ' + idx) : 'done');
    }

    function renderFormulaBar() {
      if (!formulaBar) return;
      if (phase === 'fill') {
        if (mode === 'demo') {
          if (lastDemoCalc) {
            const c = lastDemoCalc;
            formulaBar.innerHTML =
              '<span style="color:var(--brass-bright);font-weight:700;">F[' + c.i + '] = max(C[' + c.i + '] + F[' + (c.i - 2) + '], F[' + (c.i - 1) + '])</span>' +
              '<span>= max(' + c.ci + ' + ' + c.fi2 + ', ' + c.fi1 + ') = max(' + c.take + ', ' + c.skip + ') = <strong style="color:var(--verdigris-bright);">' + c.best + '</strong></span>';
          } else {
            const takeVal = COINS[curI] + F[curI - 2];
            const skipVal = F[curI - 1];
            formulaBar.innerHTML =
              '<span style="color:var(--brass-bright);font-weight:700;">' + t('Next:', 'الخطوة الجاية:') + ' F[' + curI + '] = max(C[' + curI + '] + F[' + (curI - 2) + '], F[' + (curI - 1) + '])</span>' +
              '<span>= max(' + COINS[curI] + ' + ' + F[curI - 2] + ', ' + skipVal + ') = max(' + takeVal + ', ' + skipVal + ')</span>';
          }
        } else {
          formulaBar.innerHTML =
            '<span style="color:var(--brass-bright);font-weight:700;">F[' + curI + '] = max(C[' + curI + '] + F[' + (curI - 2) + '], F[' + (curI - 1) + '])</span>' +
            '<span style="color:var(--chalk-secondary);">' + t('Compute F[' + curI + '] from the highlighted cells above.', 'احسب F[' + curI + '] من الخانات المظللة فوق.') + '</span>';
        }
      } else if (phase === 'traceback') {
        if (mode === 'demo') {
          const pickedArr = Array.from(demoPicked).sort((a, b) => a - b);
          const listStr = pickedArr.length ? pickedArr.map(idx => 'C[' + idx + ']=' + COINS[idx]).join(' + ') : '…';
          formulaBar.innerHTML =
            '<span style="color:var(--verdigris-bright);font-weight:700;">' + t('Traceback (i = ' + tbCursor + '):', 'التتبع العكسي (i = ' + tbCursor + '):') + '</span>' +
            '<span>' + t('Picked so far:', 'المختارة للآن:') + ' <strong>' + listStr + '</strong></span>';
        } else {
          const arr = Array.from(userPicked).sort((a, b) => a - b);
          const sum = arr.reduce((acc, idx) => acc + COINS[idx], 0);
          const listStr = arr.length ? arr.map(idx => 'C[' + idx + '](' + COINS[idx] + ')').join(' + ') : t('none', 'ولا عملة');
          formulaBar.innerHTML =
            '<span style="color:var(--brass-bright);font-weight:700;">' + t('Traceback Phase:', 'مرحلة استخراج العملات (Traceback):') + '</span>' +
            '<span>' + t('Selected:', 'المختارة:') + ' <strong>' + listStr + '</strong> · ' + t('Sum =', 'المجموع =') + ' <strong>' + sum + '</strong> / ' + F[N] + '</span>';
        }
      } else {
        const pickedSet = mode === 'diy' ? userPicked : demoPicked;
        const pickedArr = Array.from(pickedSet).sort((a, b) => a - b);
        const expr = pickedArr.map(idx => 'C[' + idx + ']').join(' + ');
        const nums = pickedArr.map(idx => COINS[idx]).join(' + ');
        formulaBar.innerHTML =
          '<span style="color:var(--verdigris-bright);font-weight:700;">' + t('Optimal Subset:', 'المجموعة المثلى:') + '</span>' +
          '<span>' + expr + ' = ' + nums + ' = <strong style="color:var(--verdigris-bright);">' + F[N] + '</strong> = F[' + N + '] ✓</span>';
      }
    }

    function renderDIYChoices(preserveFocus) {
      if (mode !== 'diy' || phase === 'done') {
        diyChoices.hidden = true;
        diyChoices.innerHTML = '';
        return;
      }
      diyChoices.hidden = false;
      diyChoices.innerHTML = '';

      if (phase === 'fill') {
        const lbl = document.createElement('label');
        lbl.setAttribute('for', 'cr-diy-input');
        lbl.style.fontFamily = 'var(--font-mono)';
        lbl.style.fontWeight = '700';
        lbl.style.color = 'var(--brass-bright)';
        lbl.textContent = 'F[' + curI + '] =';

        const inp = document.createElement('input');
        inp.type = 'number';
        inp.id = 'cr-diy-input';
        inp.className = 'dp-diy-input';
        inp.placeholder = '?';
        inp.setAttribute('inputmode', 'numeric');
        inp.setAttribute('autocomplete', 'off');
        inp.addEventListener('keydown', e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submitDIYValue(inp);
          }
        });

        const bTake = document.createElement('button');
        bTake.type = 'button';
        bTake.className = 'dp-choice-btn' + (diyBranchChoice === 'take' ? ' is-active' : '');
        bTake.textContent = t('Take C[' + curI + ']', 'خذ C[' + curI + ']');
        bTake.addEventListener('click', () => {
          diyBranchChoice = diyBranchChoice === 'take' ? null : 'take';
          bTake.classList.toggle('is-active', diyBranchChoice === 'take');
          bSkip.classList.remove('is-active');
        });

        const bSkip = document.createElement('button');
        bSkip.type = 'button';
        bSkip.className = 'dp-choice-btn' + (diyBranchChoice === 'skip' ? ' is-active' : '');
        bSkip.textContent = t('Skip C[' + curI + ']', 'اترك C[' + curI + ']');
        bSkip.addEventListener('click', () => {
          diyBranchChoice = diyBranchChoice === 'skip' ? null : 'skip';
          bSkip.classList.toggle('is-active', diyBranchChoice === 'skip');
          bTake.classList.remove('is-active');
        });

        const bCheck = document.createElement('button');
        bCheck.type = 'button';
        bCheck.className = 'dp-choice-btn is-primary';
        bCheck.textContent = t('Check F[' + curI + ']', 'تحقق من F[' + curI + ']');
        bCheck.addEventListener('click', () => submitDIYValue(inp));

        diyChoices.appendChild(lbl);
        diyChoices.appendChild(inp);
        diyChoices.appendChild(bTake);
        diyChoices.appendChild(bSkip);
        diyChoices.appendChild(bCheck);

        if (preserveFocus) {
          setTimeout(() => { inp.focus(); }, 0);
        }
      } else if (phase === 'traceback') {
        const bVerify = document.createElement('button');
        bVerify.type = 'button';
        bVerify.className = 'dp-choice-btn is-primary';
        bVerify.textContent = t('Verify Selected Coins', 'تحقق من العملات المختارة');
        bVerify.addEventListener('click', verifyDIYTraceback);

        const bClear = document.createElement('button');
        bClear.type = 'button';
        bClear.className = 'dp-choice-btn';
        bClear.textContent = t('Clear Selection', 'مسح الاختيار');
        bClear.addEventListener('click', () => {
          userPicked.clear();
          render();
        });

        diyChoices.appendChild(bVerify);
        diyChoices.appendChild(bClear);
      }
    }

    function toggleDIYCoin(idx) {
      if (mode !== 'diy' || phase !== 'traceback' || idx < 1 || idx > N) return;
      if (userPicked.has(idx)) userPicked.delete(idx);
      else userPicked.add(idx);
      render();
    }

    function verifyDIYTraceback() {
      const arr = Array.from(userPicked).sort((a, b) => a - b);
      if (arr.length === 0) {
        setStatus(
          'Click the coins in row <code>C[i]</code> above that form the optimal subset summing to <code>' + F[N] + '</code>!',
          'اضغط على العملات بصف <code>C[i]</code> فوق عشان تختار المجموعة اللي مجموعها <code>' + F[N] + '</code>!',
          'err'
        );
        return;
      }
      for (let k = 1; k < arr.length; k++) {
        if (arr[k] - arr[k - 1] === 1) {
          setStatus(
            'Adjacent coins forbidden! You selected both <code>C[' + arr[k - 1] + ']</code> and <code>C[' + arr[k] + ']</code>. Remove one of them!',
            'ممنوع تاخذ عملتين جنب بعض! إنت اخترت <code>C[' + arr[k - 1] + ']</code> و <code>C[' + arr[k] + ']</code>. شيل وحدة منهم!',
            'err'
          );
          return;
        }
      }
      const sum = arr.reduce((acc, idx) => acc + COINS[idx], 0);
      if (sum !== F[N]) {
        setStatus(
          'Your selected coins sum to <code>' + sum + '</code>, but the optimal total is <code>F[' + N + '] = ' + F[N] + '</code>. Trace backwards from <code>F[' + N + ']</code>!',
          'مجموع عملاتك طلع <code>' + sum + '</code>، بس الحل الأمثل هو <code>F[' + N + '] = ' + F[N] + '</code>. ارجع بالعكس من <code>F[' + N + ']</code>!',
          'err'
        );
        return;
      }
      phase = 'done';
      render();
      const expr = arr.map(idx => '<code>C[' + idx + ']=' + COINS[idx] + '</code>').join(' + ');
      setStatus(
        'Spot on! Optimal non-adjacent subset verified: ' + expr + ' = <strong>' + F[N] + '</strong>.',
        'كفو عليك! استخرجت العملات الصح بدون تجاور: ' + expr + ' = <strong>' + F[N] + '</strong>.',
        'ok'
      );
    }

    function render(focusDIY) {
      coinsRow.innerHTML = '<div class="dp-row-tag">C[i]</div>';
      for (let i = 0; i <= N; i++) {
        const el = document.createElement('div');
        let cls = 'dp-cell';
        if (i === 0) cls += ' is-base';
        if (phase === 'fill' && i === curI) cls += ' is-src-take';
        if (mode === 'demo' && (phase === 'traceback' || phase === 'done') && demoPicked.has(i)) cls += ' is-picked';
        if (mode === 'diy' && phase === 'traceback' && i >= 1) {
          cls += ' clickable';
          if (userPicked.has(i)) cls += ' is-tb-user';
          el.addEventListener('click', () => toggleDIYCoin(i));
        }
        if (mode === 'diy' && phase === 'done' && userPicked.has(i)) cls += ' is-picked';
        el.className = cls;
        el.innerHTML = '<span>' + (i === 0 ? '—' : COINS[i]) + '</span><span class="sub">c' + i + '</span>';
        coinsRow.appendChild(el);
      }

      dpRow.innerHTML = '<div class="dp-row-tag">F[i]</div>';
      for (let i = 0; i <= N; i++) {
        const el = document.createElement('div');
        let cls = 'dp-cell';
        if (phase === 'fill' && i === curI) cls += ' is-target';
        else if (phase === 'fill' && i === curI - 2) cls += ' is-src-take';
        else if (phase === 'fill' && i === curI - 1) cls += ' is-src-skip';
        else if (F[i] !== null) cls += ' is-filled';
        if (phase === 'traceback' && mode === 'demo' && i === tbCursor) cls += ' is-target';
        if (phase === 'done' && i === N) cls += ' is-picked';
        el.className = cls;
        el.innerHTML = '<span>' + (F[i] === null ? '?' : F[i]) + '</span><span class="sub">F[' + i + ']</span>';
        dpRow.appendChild(el);
      }

      if (phase === 'fill') positionCaliper(curI, 'i = ' + curI);
      else if (phase === 'traceback' && mode === 'demo') positionCaliper(Math.max(1, tbCursor), 'tb = ' + tbCursor);
      else positionCaliper(N, phase === 'done' ? 'done ✓' : 'pick C[]');

      renderFormulaBar();
      renderDIYChoices(Boolean(focusDIY));
    }

    function runDemoTracebackStep() {
      if (mode !== 'demo' || phase !== 'traceback') return;
      if (tbCursor < 1) {
        phase = 'done';
        render();
        const pickedArr = Array.from(demoPicked).sort((a, b) => a - b);
        const enList = pickedArr.map(idx => '<code>C[' + idx + ']=' + COINS[idx] + '</code>').join(', ');
        const arSum = pickedArr.map(idx => 'C[' + idx + '](' + COINS[idx] + ')').join(' + ') + ' = ' + F[N];
        setStatus(
          'Traceback complete! <code>F[' + N + '] = ' + F[N] + '</code>. Selected coins: ' + enList + ' (sum = <strong>' + F[N] + '</strong>).',
          'خلصنا التتبع العكسي! أكبر مجموع <code>F[' + N + '] = ' + F[N] + '</code>. العملات المختارة: <code>' + arSum + '</code>.',
          'ok'
        );
        return;
      }

      const i = tbCursor;
      if (i === 1) {
        demoPicked.add(1);
        tbCursor = 0;
        render();
        setStatus(
          'Traceback at <code>i = 1</code>: reached base coin <code>C[1] = ' + COINS[1] + '</code> → <strong>Pick C[1]</strong>!',
          'التتبع عند <code>i = 1</code>: وصلنا للعملة الأولى <code>C[1] = ' + COINS[1] + '</code> ← <strong>نختار C[1]</strong>!',
          'ok'
        );
      } else if (F[i] === COINS[i] + F[i - 2]) {
        demoPicked.add(i);
        tbCursor = i - 2;
        render();
        setStatus(
          'Traceback at <code>i = ' + i + '</code>: <code>F[' + i + '] = C[' + i + '] + F[' + (i - 2) + ']</code> (' + COINS[i] + ' + ' + F[i - 2] + ' = ' + F[i] + ') → <strong>Pick C[' + i + ']</strong> and jump to <code>i − 2 = ' + tbCursor + '</code>.',
          'التتبع عند <code>i = ' + i + '</code>: <code>F[' + i + '] = C[' + i + '] + F[' + (i - 2) + ']</code> ← <strong>نختار C[' + i + ']</strong> ونقفز إلى <code>i − 2 = ' + tbCursor + '</code>.',
          'ok'
        );
      } else {
        tbCursor = i - 1;
        render();
        setStatus(
          'Traceback at <code>i = ' + i + '</code>: <code>F[' + i + '] = F[' + (i - 1) + ']</code> (' + F[i] + ') → <strong>Skip C[' + i + ']</strong> and step to <code>i − 1 = ' + tbCursor + '</code>.',
          'التتبع عند <code>i = ' + i + '</code>: <code>F[' + i + '] = F[' + (i - 1) + ']</code> ← <strong>نترك C[' + i + ']</strong> ونمشي إلى <code>i − 1 = ' + tbCursor + '</code>.',
          'ok'
        );
      }

      tbTimer = setTimeout(runDemoTracebackStep, 750);
    }

    function commitStep(fromDIY) {
      const takeVal = F[curI - 2] + COINS[curI];
      const skipVal = F[curI - 1];
      const best = Math.max(takeVal, skipVal);
      const took = takeVal >= skipVal;
      lastDemoCalc = { i: curI, ci: COINS[curI], fi2: F[curI - 2], fi1: skipVal, take: takeVal, skip: skipVal, best };
      F[curI] = best;

      const prevI = curI;
      curI++;
      diyBranchChoice = null;

      if (curI > N) {
        clearTimers();
        phase = 'traceback';
        tbCursor = N;
        demoPicked.clear();
        userPicked.clear();
        render();
        if (mode === 'demo' && !fromDIY) {
          setStatus(
            'Table complete: <code>F[' + N + '] = ' + F[N] + '</code>! Now animating <strong>Traceback</strong> from <code>i = ' + N + '</code> down to <code>1</code>…',
            'اكتمل الجدول: <code>F[' + N + '] = ' + F[N] + '</code>! الحين نبدأ <strong>التتبع العكسي (Traceback)</strong> من <code>i = ' + N + '</code> لتحت…',
            'ok'
          );
          tbTimer = setTimeout(runDemoTracebackStep, 650);
        } else {
          setStatus(
            'Table complete! <code>F[' + N + '] = ' + F[N] + '</code>. <strong>Traceback Phase:</strong> Click the exact non-adjacent coins in row <code>C[i]</code> that sum to <code>' + F[N] + '</code>, then press <strong>Verify Selected Coins</strong>!',
            'كفو! اكتمل الجدول <code>F[' + N + '] = ' + F[N] + '</code>. <strong>مرحلة التتبع (Traceback):</strong> اضغط على العملات غير المتجاورة بصف <code>C[i]</code> اللي مجموعها <code>' + F[N] + '</code>، وبعدها اضغط <strong>تحقق من العملات</strong>!',
            'ok'
          );
        }
      } else {
        render(Boolean(fromDIY));
        setStatus(
          'At <code>i = ' + prevI + '</code>: <code>max(C[' + prevI + ']+F[' + (prevI - 2) + '] = ' + takeVal + ', F[' + (prevI - 1) + '] = ' + skipVal + ') = ' + best + '</code> (' + (took ? 'took coin' : 'skipped coin') + '). Ready for <code>i = ' + curI + '</code>.',
          'عند <code>i = ' + prevI + '</code>: <code>max(' + takeVal + ', ' + skipVal + ') = ' + best + '</code> (' + (took ? 'أخذنا العملة' : 'تركنا العملة') + '). الحين جاهزين لـ <code>i = ' + curI + '</code>.',
          'ok'
        );
      }
    }

    function submitDIYValue(inputEl) {
      if (phase !== 'fill') return;
      const raw = inputEl.value.trim();
      if (raw === '' || isNaN(Number(raw))) {
        inputEl.classList.add('is-err');
        setTimeout(() => inputEl.classList.remove('is-err'), 420);
        setStatus(
          'Enter a number for <code>F[' + curI + ']</code> first!',
          'اكتب رقم لقيمة <code>F[' + curI + ']</code> أول!',
          'err'
        );
        return;
      }
      const val = Number(raw);
      const takeVal = F[curI - 2] + COINS[curI];
      const skipVal = F[curI - 1];
      const best = Math.max(takeVal, skipVal);

      if (val !== best) {
        inputEl.classList.add('is-err');
        setTimeout(() => inputEl.classList.remove('is-err'), 450);
        setStatus(
          'Not quite! Compute <code>max(C[' + curI + '] + F[' + (curI - 2) + '], F[' + (curI - 1) + '])</code> = <code>max(' + COINS[curI] + ' + ' + F[curI - 2] + ', ' + skipVal + ')</code>.',
          'جرب مرة ثانية! احسب <code>max(C[' + curI + '] + F[' + (curI - 2) + '], F[' + (curI - 1) + '])</code> = <code>max(' + COINS[curI] + ' + ' + F[curI - 2] + ', ' + skipVal + ')</code>.',
          'err'
        );
        return;
      }

      // If student also toggled Take/Skip, validate their branch choice (allow either on ties)
      if (diyBranchChoice === 'take' && takeVal < skipVal) {
        setStatus(
          'Your value <code>' + best + '</code> is right, but it comes from <strong>Skip</strong> (<code>F[' + (curI - 1) + '] = ' + skipVal + '</code>), not Take!',
          'الرقم <code>' + best + '</code> صح، بس جاي من <strong>الترك (Skip)</strong> مو الأخذ!',
          'err'
        );
        return;
      }
      if (diyBranchChoice === 'skip' && skipVal < takeVal) {
        setStatus(
          'Your value <code>' + best + '</code> is right, but it comes from <strong>Take</strong> (<code>C[' + curI + '] + F[' + (curI - 2) + '] = ' + takeVal + '</code>), not Skip!',
          'الرقم <code>' + best + '</code> صح، بس جاي من <strong>الأخذ (Take)</strong> مو الترك!',
          'err'
        );
        return;
      }

      commitStep(true);
    }

    function reset() {
      clearTimers();
      curI = 2;
      F = [0, COINS[1], null, null, null, null, null];
      phase = 'fill';
      tbCursor = N;
      demoPicked.clear();
      userPicked.clear();
      diyBranchChoice = null;
      lastDemoCalc = null;
      render(mode === 'diy');
      btnStep.disabled = mode === 'diy';
      btnPlay.disabled = mode === 'diy';
      if (mode === 'demo') {
        setStatus(
          'Watch Mode: Base cases <code>F[0] = 0</code> and <code>F[1] = ' + COINS[1] + '</code> are set. Press <strong>Compute Next F[i]</strong> to glide across the coins and animate Traceback.',
          'وضع العرض: حالات البداية <code>F[0] = 0</code> و <code>F[1] = ' + COINS[1] + '</code> جاهزة. اضغط <strong>احسب F[i] الجاي</strong> وشوف المؤشر والتتبع العكسي.'
        );
      } else {
        setStatus(
          'Do It Yourself Mode: Type the exact value of <code>F[2]</code> below (and press Enter or Check), then trace back the optimal coins!',
          'وضع التجربة بيدك: اكتب قيمة <code>F[2]</code> بالضبط تحت (واضغط Enter أو تحقق)، وبعد ما يكتمل الجدول استخرج العملات المختارة!'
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
    btnStep.addEventListener('click', () => {
      if (phase === 'fill') commitStep(false);
    });
    btnPlay.addEventListener('click', () => {
      if (playTimer) { clearInterval(playTimer); playTimer = null; return; }
      playTimer = setInterval(() => {
        if (phase !== 'fill') { clearInterval(playTimer); playTimer = null; return; }
        commitStep(false);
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
    const formulaBar = document.getElementById('w-formula-bar');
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
      renderWarshallFormula();
    });

    function renderWarshallFormula() {
      if (!formulaBar) return;
      const activePivot = (mode === 'diy' && kStep < 4) ? kStep : (kStep > 0 ? kStep - 1 : -1);
      const kNum = activePivot >= 0 ? (activePivot + 1) : 'k';
      const kPrev = activePivot >= 0 ? activePivot : 'k−1';
      const formulaHtml =
        '<div style="font-weight:700; color:var(--chalk-primary);">' +
        'r[i,j]<sup>(' + kNum + ')</sup> = r[i,j]<sup>(' + kPrev + ')</sup> ∨ (r[i,' + kNum + ']<sup>(' + kPrev + ')</sup> ∧ r[' + kNum + ',j]<sup>(' + kPrev + ')</sup>)' +
        '</div>';

      if (activePivot < 0) {
        formulaBar.innerHTML = formulaHtml +
          '<div class="w-trick-row"><span class="w-badge col-k">' + t('Paper Trick: Rows with 1 in Col k × Cols with 1 in Row k', 'حيلة الورقة: الصفوف اللي فيها 1 بعمود k × الأعمدة اللي فيها 1 بصف k') + '</span></div>';
        return;
      }

      const p = activePivot;
      const pName = LABELS[p];
      const rowsInColK = [];
      const colsInRowK = [];
      for (let i = 0; i < 4; i++) {
        if (mat[i][p] === 1) rowsInColK.push(LABELS[i]);
        if (mat[p][i] === 1) colsInRowK.push(LABELS[i]);
      }
      const rowsStr = rowsInColK.length ? '{' + rowsInColK.join(', ') + '}' : '∅';
      const colsStr = colsInRowK.length ? '{' + colsInRowK.join(', ') + '}' : '∅';

      let trickHtml =
        '<div class="w-trick-row">' +
        '<span class="w-badge col-k">' + t('Col ' + pName + ' (1s in rows):', 'عمود ' + pName + ' (صفوف الـ 1):') + ' ' + rowsStr + '</span>' +
        '<span style="color:var(--chalk-muted);font-weight:700;">×</span>' +
        '<span class="w-badge row-k">' + t('Row ' + pName + ' (1s in cols):', 'صف ' + pName + ' (أعمدة الـ 1):') + ' ' + colsStr + '</span>';

      if (mode === 'demo') {
        const flippedNames = Array.from(flippedSet).map(key => {
          const [r, c] = key.split(',').map(Number);
          return '(' + LABELS[r] + ',' + LABELS[c] + ')';
        });
        trickHtml += '<span class="w-badge pairs-k">' + t('New 1s:', 'القلبات الجديدة:') + ' ' + (flippedNames.length ? flippedNames.join(', ') : t('None', 'ما في')) + '</span>';
      }
      trickHtml += '</div>';
      formulaBar.innerHTML = formulaHtml + trickHtml;
    }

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
      renderWarshallFormula();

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
