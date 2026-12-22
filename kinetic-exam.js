/* ==========================================================================
   CPCS 324 — Pure Makali & Applied Final Exam Simulator Engine
   Default Language: Saudi Arabic (عربي) + English Toggle
   120:00 Countdown · 6 Applied Trace Inputs (30pt) · 5 Written Makali (30pt)
   Zero MCQs · Native HTML5 MathML Formulas & Proofs
   ========================================================================== */
(function () {
  'use strict';

  const TOTAL_SECONDS = 120 * 60; // 120:00 (2 hours)
  const TRACE_PTS = 5;            // 6 Applied problems × 5 pts = 30 pts
  const MAKALI_PTS = 6;           // 5 Written Makali × 6 pts = 30 pts

  const CHAPTERS = {
    ch00: {
      href: 'ch00-algorithm-analysis.html',
      ar: 'الفصل 00: تحليل الخوارزميات',
      en: 'Ch 00: Algorithm Analysis'
    },
    ch01: {
      href: 'ch01-time-space-tradeoffs.html',
      ar: 'الفصل 01: الوقت والمساحة',
      en: 'Ch 01: Time-Space Tradeoffs'
    },
    ch02: {
      href: 'ch02-dynamic-programming.html',
      ar: 'الفصل 02: البرمجة الديناميكية',
      en: 'Ch 02: Dynamic Programming'
    },
    ch03: {
      href: 'ch03-greedy.html',
      ar: 'الفصل 03: الخوارزميات الجشعة',
      en: 'Ch 03: Greedy Algorithms'
    },
    ch04: {
      href: 'ch04-iterative-improvement.html',
      ar: 'الفصل 04: التحسين التكراري',
      en: 'Ch 04: Iterative Improvement'
    },
    ch05: {
      href: 'ch05-backtracking-bnb.html',
      ar: 'الفصل 05: التتبع الخلفي والتفرع',
      en: 'Ch 05: Backtracking & B&B'
    },
    ch06: {
      href: 'ch06-p-np-final-exam.html',
      ar: 'الفصل 06: P و NP',
      en: 'Ch 06: P & NP'
    }
  };

  /* ==================== RANDOMIZATION HELPERS ==================== */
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

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /* ==================== MATHML BUILDER HELPERS ==================== */
  function mathInline(inner) {
    return '<math>' + inner + '</math>';
  }

  function mathBlock(inner) {
    return '<math display="block">' + inner + '</math>';
  }

  function polyTermMml(d) {
    return d === 1 ? '<mi>n</mi>' : '<msup><mi>n</mi><mn>' + d + '</mn></msup>';
  }

  /* ==================== PART 1 PROCEDURAL GENERATOR: 6 APPLIED PROBLEMS (30 MARKS) ==================== */
  const MASTER_POOL = [
    { a: 2, b: 2, d: 2, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mn>2</mn></msup><mo>)</mo>' },
    { a: 3, b: 2, d: 2, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mn>2</mn></msup><mo>)</mo>' },
    { a: 4, b: 3, d: 2, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mn>2</mn></msup><mo>)</mo>' },
    { a: 2, b: 4, d: 1, thetaMml: '<mi>Θ</mi><mo>(</mo><mi>n</mi><mo>)</mo>' },
    { a: 2, b: 2, d: 1, thetaMml: '<mi>Θ</mi><mo>(</mo><mi>n</mi><mo>log</mo><mi>n</mi><mo>)</mo>' },
    { a: 4, b: 2, d: 2, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mn>2</mn></msup><mo>log</mo><mi>n</mi><mo>)</mo>' },
    { a: 3, b: 3, d: 1, thetaMml: '<mi>Θ</mi><mo>(</mo><mi>n</mi><mo>log</mo><mi>n</mi><mo>)</mo>' },
    { a: 9, b: 3, d: 2, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mn>2</mn></msup><mo>log</mo><mi>n</mi><mo>)</mo>' },
    { a: 4, b: 2, d: 1, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mn>2</mn></msup><mo>)</mo>' },
    { a: 8, b: 2, d: 2, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mn>3</mn></msup><mo>)</mo>' },
    { a: 9, b: 3, d: 1, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mn>2</mn></msup><mo>)</mo>' },
    { a: 3, b: 2, d: 1, thetaMml: '<mi>Θ</mi><mo>(</mo><msup><mi>n</mi><mrow><msub><mo>log</mo><mn>2</mn></msub><mn>3</mn></mrow></msup><mo>)</mo>' }
  ];

  const HORSPOOL_POOL = [
    { pat: 'BAOBAB', ch: 'B' },
    { pat: 'BAOBAB', ch: 'A' },
    { pat: 'BARBER', ch: 'B' },
    { pat: 'BARBER', ch: 'R' },
    { pat: 'LEADER', ch: 'E' },
    { pat: 'LEADER', ch: 'A' },
    { pat: 'REORDER', ch: 'R' },
    { pat: 'BANANA', ch: 'A' },
    { pat: 'BANANA', ch: 'N' },
    { pat: 'ALGORITHM', ch: 'O' }
  ];

  let lastT1N = null;

  function generateAppliedTraces() {
    // 1) Nested Loop Summation: n in [8..15]
    let n = randInt(8, 15);
    if (n === lastT1N) n = n < 15 ? n + 1 : 8;
    lastT1N = n;
    const t1Ans = String((n * (n + 1)) / 2);

    // 2) Master Theorem Case (Levitin: Case 1: a < b^d, Case 2: a = b^d, Case 3: a > b^d)
    const mt = pickRandom(MASTER_POOL);
    const bd = Math.pow(mt.b, mt.d);
    const mtCase = mt.a < bd ? 1 : mt.a === bd ? 2 : 3;
    const cmpSym = mt.a < bd ? '&lt;' : mt.a === bd ? '=' : '&gt;';
    const t2Ans = String(mtCase);
    const mtRecMml =
      '<mi>T</mi><mo>(</mo><mi>n</mi><mo>)</mo><mo>=</mo><mn>' + mt.a + '</mn>' +
      '<mi>T</mi><mo>(</mo><mfrac><mi>n</mi><mn>' + mt.b + '</mn></mfrac><mo>)</mo><mo>+</mo>' +
      polyTermMml(mt.d);

    // 3) Horspool Shift Table t(c)
    const hp = pickRandom(HORSPOOL_POOL);
    const hpM = hp.pat.length;
    const hpSub = hp.pat.slice(0, hpM - 1);
    const lastIdx = hpSub.lastIndexOf(hp.ch);
    const hpShift = lastIdx === -1 ? hpM : (hpM - 1 - lastIdx);
    const hpIdxLine = hp.pat.split('').map((c, idx) => idx + ':' + c).join('  ');
    const t3Ans = String(hpShift);

    // 4) Quadratic Probing Bucket
    const qm = pickRandom([10, 11]);
    const qBase = randInt(1, qm - 1);
    const qCount = pickRandom([3, 4]);
    const qKeys = [];
    for (let k = 0; k < qCount; k++) qKeys.push(qBase + k * qm);
    const table = new Array(qm).fill(null);
    const stepsMml = [];
    let targetBucket = 0;
    qKeys.forEach((key, ki) => {
      const h = key % qm;
      let i = 0;
      let slot = (h + i * i) % qm;
      while (table[slot] !== null) {
        i++;
        slot = (h + i * i) % qm;
      }
      table[slot] = key;
      if (ki === qKeys.length - 1) targetBucket = slot;
      if (i === 0) {
        stepsMml.push(
          '<mi>h</mi><mo>(</mo><mn>' + key + '</mn><mo>)</mo><mo>=</mo><mn>' + slot + '</mn>'
        );
      } else {
        stepsMml.push(
          '<mn>' + key + '</mn><mo>→</mo><mo>(</mo><mn>' + h + '</mn><mo>+</mo><msup><mn>' + i + '</mn><mn>2</mn></msup><mo>)</mo><mo>mod</mo><mn>' + qm + '</mn><mo>=</mo><mn>' + slot + '</mn>'
        );
      }
    });
    const priorKeys = qKeys.slice(0, -1);
    const lastKey = qKeys[qKeys.length - 1];
    const t4Ans = String(targetBucket);

    // 5) 5-coin Coin-Row DP
    const coins = [];
    for (let c = 0; c < 5; c++) coins.push(randInt(2, 12));
    const F = [0, coins[0]];
    for (let i = 2; i <= 5; i++) {
      F[i] = Math.max(coins[i - 1] + F[i - 2], F[i - 1]);
    }
    const pickedCoins = [];
    let bi = 5;
    while (bi >= 1) {
      if (bi === 1) {
        pickedCoins.push(coins[0]);
        break;
      }
      if (coins[bi - 1] + F[bi - 2] >= F[bi - 1]) {
        pickedCoins.push(coins[bi - 1]);
        bi -= 2;
      } else {
        bi -= 1;
      }
    }
    pickedCoins.reverse();
    const t5Ans = String(F[5]);
    const fSeqMml = [1, 2, 3, 4, 5]
      .map(i => '<mi>F</mi><mo>(</mo><mn>' + i + '</mn><mo>)</mo><mo>=</mo><mn>' + F[i] + '</mn>')
      .join('<mo>,</mo><mspace width="0.5em"/>');
    const pickedSumMml = pickedCoins.map(v => '<mn>' + v + '</mn>').join('<mo>+</mo>') + '<mo>=</mo><mn>' + t5Ans + '</mn>';

    // 6) 4-symbol Huffman Total Weighted Bits
    const freqs = fisherYates([5, 10, 15, 20, 25, 30, 35, 40, 45, 50]).slice(0, 4).sort((a, b) => b - a);
    let nodes = freqs.map((w, idx) => ({ w, leaves: [{ w, idx }] }));
    const merges = [];
    let totalBits = 0;
    const depths = new Array(4).fill(0);
    while (nodes.length > 1) {
      nodes.sort((a, b) => a.w - b.w);
      const left = nodes.shift();
      const right = nodes.shift();
      const mergedW = left.w + right.w;
      merges.push(left.w + '+' + right.w + '=' + mergedW);
      totalBits += mergedW;
      const combinedLeaves = left.leaves.concat(right.leaves);
      combinedLeaves.forEach(lf => { depths[lf.idx] += 1; });
      nodes.push({ w: mergedW, leaves: combinedLeaves });
    }
    const t6Ans = String(totalBits);
    const huffSumMml = freqs
      .map((w, idx) => '<mn>' + w + '</mn><mo>⋅</mo><mn>' + depths[idx] + '</mn>')
      .join('<mo>+</mo>') + '<mo>=</mo><mn>' + t6Ans + '</mn>';

    return [
      {
        id: 't1',
        ch: 'ch00',
        titleAr: 'التطبيق 1 · مجموع الحلقات المتداخلة',
        titleEn: 'Applied 1 · Nested Loop Summation',
        promptAr: 'كم مرة تتنفذ العملية الأساسية <code>count++</code> داخل الحلقة التالية عندما ' + mathInline('<mi>n</mi><mo>=</mo><mn>' + n + '</mn>') + '؟',
        promptEn: 'How many times does the basic operation <code>count++</code> execute when ' + mathInline('<mi>n</mi><mo>=</mo><mn>' + n + '</mn>') + '?',
        specHtml:
          '<pre>for (i = 1; i &lt;= n; i++)\n  for (j = 1; j &lt;= i; j++)\n    count++;</pre>' +
          mathBlock(
            '<mi>C</mi><mo>(</mo><mi>n</mi><mo>)</mo><mo>=</mo>' +
            '<munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover>' +
            '<munderover><mo>∑</mo><mrow><mi>j</mi><mo>=</mo><mn>1</mn></mrow><mi>i</mi></munderover><mn>1</mn>' +
            '<mo>,</mo><mspace width="1em"/><mi>n</mi><mo>=</mo><mn>' + n + '</mn>'
          ),
        ans: t1Ans,
        expAr: 'نحسب المجموع الحسابي مباشرة:' +
          mathBlock(
            '<mi>C</mi><mo>(</mo><mn>' + n + '</mn><mo>)</mo><mo>=</mo>' +
            '<munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mn>' + n + '</mn></munderover><mi>i</mi><mo>=</mo>' +
            '<mfrac><mrow><mi>n</mi><mo>(</mo><mi>n</mi><mo>+</mo><mn>1</mn><mo>)</mo></mrow><mn>2</mn></mfrac><mo>=</mo>' +
            '<mfrac><mrow><mn>' + n + '</mn><mo>⋅</mo><mn>' + (n + 1) + '</mn></mrow><mn>2</mn></mfrac><mo>=</mo><mn>' + t1Ans + '</mn>'
          ),
        expEn: 'Evaluate the closed-form arithmetic sum:' +
          mathBlock(
            '<mi>C</mi><mo>(</mo><mn>' + n + '</mn><mo>)</mo><mo>=</mo>' +
            '<munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mn>' + n + '</mn></munderover><mi>i</mi><mo>=</mo>' +
            '<mfrac><mrow><mi>n</mi><mo>(</mo><mi>n</mi><mo>+</mo><mn>1</mn><mo>)</mo></mrow><mn>2</mn></mfrac><mo>=</mo>' +
            '<mfrac><mrow><mn>' + n + '</mn><mo>⋅</mo><mn>' + (n + 1) + '</mn></mrow><mn>2</mn></mfrac><mo>=</mo><mn>' + t1Ans + '</mn>'
          )
      },
      {
        id: 't2',
        ch: 'ch00',
        titleAr: 'التطبيق 2 · حالة Master Theorem',
        titleEn: 'Applied 2 · Master Theorem Case',
        promptAr: 'للمعادلة التكرارية التالية، أي حالة من حالات <bdi dir="ltr">Master Theorem</bdi> تنطبق؟ اكتب رقم الحالة فقط (<code>1</code> أو <code>2</code> أو <code>3</code>).',
        promptEn: 'For the recurrence below, which Master Theorem case applies? Enter only the case number (<code>1</code>, <code>2</code>, or <code>3</code>).',
        specHtml:
          mathBlock(mtRecMml) +
          '<div class="math-note">Case 1: a &lt; bᵈ · Case 2: a = bᵈ · Case 3: a &gt; bᵈ</div>',
        ans: t2Ans,
        expAr: 'نقارن ' + mathInline('<mi>a</mi>') + ' مع ' + mathInline('<msup><mi>b</mi><mi>d</mi></msup>') + ':' +
          mathBlock(
            '<mi>a</mi><mo>=</mo><mn>' + mt.a + '</mn><mo>,</mo><mspace width="0.8em"/>' +
            '<msup><mi>b</mi><mi>d</mi></msup><mo>=</mo><msup><mn>' + mt.b + '</mn><mn>' + mt.d + '</mn></msup><mo>=</mo><mn>' + bd + '</mn>' +
            '<mspace width="0.8em"/><mo>⇒</mo><mspace width="0.8em"/>' +
            '<mi>a</mi><mo>' + cmpSym + '</mo><msup><mi>b</mi><mi>d</mi></msup>' +
            '<mspace width="0.8em"/><mo>⇒</mo><mspace width="0.8em"/>' +
            '<mtext>Case </mtext><mn>' + t2Ans + '</mn><mo>:</mo><mspace width="0.4em"/>' + mt.thetaMml
          ),
        expEn: 'Compare ' + mathInline('<mi>a</mi>') + ' against ' + mathInline('<msup><mi>b</mi><mi>d</mi></msup>') + ':' +
          mathBlock(
            '<mi>a</mi><mo>=</mo><mn>' + mt.a + '</mn><mo>,</mo><mspace width="0.8em"/>' +
            '<msup><mi>b</mi><mi>d</mi></msup><mo>=</mo><msup><mn>' + mt.b + '</mn><mn>' + mt.d + '</mn></msup><mo>=</mo><mn>' + bd + '</mn>' +
            '<mspace width="0.8em"/><mo>⇒</mo><mspace width="0.8em"/>' +
            '<mi>a</mi><mo>' + cmpSym + '</mo><msup><mi>b</mi><mi>d</mi></msup>' +
            '<mspace width="0.8em"/><mo>⇒</mo><mspace width="0.8em"/>' +
            '<mtext>Case </mtext><mn>' + t2Ans + '</mn><mo>:</mo><mspace width="0.4em"/>' + mt.thetaMml
          )
      },
      {
        id: 't3',
        ch: 'ch01',
        titleAr: 'التطبيق 3 · إزاحة Horspool',
        titleEn: 'Applied 3 · Horspool Shift t(c)',
        promptAr: 'للنمط <code>' + hp.pat + '</code>، كم قيمة الإزاحة ' + mathInline('<mi>t</mi><mo>(</mo><mtext>\'' + hp.ch + '\'</mtext><mo>)</mo>') + ' في جدول <bdi dir="ltr">Horspool</bdi>؟',
        promptEn: 'For pattern <code>' + hp.pat + '</code>, what is the Horspool shift value ' + mathInline('<mi>t</mi><mo>(</mo><mtext>\'' + hp.ch + '\'</mtext><mo>)</mo>') + '?',
        specHtml:
          '<pre>P = "' + hp.pat + '"   (m = ' + hpM + ')\nIdx: ' + hpIdxLine + '</pre>' +
          mathBlock('<mi>t</mi><mo>(</mo><mi>c</mi><mo>)</mo><mo>=</mo><mo>(</mo><mi>m</mi><mo>−</mo><mn>1</mn><mo>)</mo><mo>−</mo><mi>i</mi><mspace width="0.8em"/><mtext>for rightmost </mtext><mi>i</mi><mo>≤</mo><mi>m</mi><mo>−</mo><mn>2</mn>'),
        ans: t3Ans,
        expAr: lastIdx === -1
          ? 'نتجاهل آخر حرف ' + mathInline('<mi>P</mi><mo>[</mo><mn>' + (hpM - 1) + '</mn><mo>]</mo>') + '. الحرف غير موجود في ' + mathInline('<mi>P</mi><mo>[</mo><mn>0</mn><mo>…</mo><mn>' + (hpM - 2) + '</mn><mo>]</mo>') + ':' +
            mathBlock('<mi>t</mi><mo>(</mo><mtext>\'' + hp.ch + '\'</mtext><mo>)</mo><mo>=</mo><mi>m</mi><mo>=</mo><mn>' + t3Ans + '</mn>')
          : 'نتجاهل آخر حرف ' + mathInline('<mi>P</mi><mo>[</mo><mn>' + (hpM - 1) + '</mn><mo>]</mo>') + '. آخر ظهور لـ <code>' + hp.ch + '</code> في ' + mathInline('<mi>P</mi><mo>[</mo><mn>0</mn><mo>…</mo><mn>' + (hpM - 2) + '</mn><mo>]</mo>') + ' عند ' + mathInline('<mi>i</mi><mo>=</mo><mn>' + lastIdx + '</mn>') + ':' +
            mathBlock('<mi>t</mi><mo>(</mo><mtext>\'' + hp.ch + '\'</mtext><mo>)</mo><mo>=</mo><mo>(</mo><mn>' + hpM + '</mn><mo>−</mo><mn>1</mn><mo>)</mo><mo>−</mo><mn>' + lastIdx + '</mn><mo>=</mo><mn>' + (hpM - 1) + '</mn><mo>−</mo><mn>' + lastIdx + '</mn><mo>=</mo><mn>' + t3Ans + '</mn>'),
        expEn: lastIdx === -1
          ? 'Ignore ' + mathInline('<mi>P</mi><mo>[</mo><mn>' + (hpM - 1) + '</mn><mo>]</mo>') + '. Character does not appear in ' + mathInline('<mi>P</mi><mo>[</mo><mn>0</mn><mo>…</mo><mn>' + (hpM - 2) + '</mn><mo>]</mo>') + ':' +
            mathBlock('<mi>t</mi><mo>(</mo><mtext>\'' + hp.ch + '\'</mtext><mo>)</mo><mo>=</mo><mi>m</mi><mo>=</mo><mn>' + t3Ans + '</mn>')
          : 'Ignore ' + mathInline('<mi>P</mi><mo>[</mo><mn>' + (hpM - 1) + '</mn><mo>]</mo>') + '. Rightmost "' + hp.ch + '" in ' + mathInline('<mi>P</mi><mo>[</mo><mn>0</mn><mo>…</mo><mn>' + (hpM - 2) + '</mn><mo>]</mo>') + ' is at ' + mathInline('<mi>i</mi><mo>=</mo><mn>' + lastIdx + '</mn>') + ':' +
            mathBlock('<mi>t</mi><mo>(</mo><mtext>\'' + hp.ch + '\'</mtext><mo>)</mo><mo>=</mo><mo>(</mo><mn>' + hpM + '</mn><mo>−</mo><mn>1</mn><mo>)</mo><mo>−</mo><mn>' + lastIdx + '</mn><mo>=</mo><mn>' + (hpM - 1) + '</mn><mo>−</mo><mn>' + lastIdx + '</mn><mo>=</mo><mn>' + t3Ans + '</mn>')
      },
      {
        id: 't4',
        ch: 'ch01',
        titleAr: 'التطبيق 4 · خانة Quadratic Probing',
        titleEn: 'Applied 4 · Quadratic Probing Bucket',
        promptAr: 'في جدول هاش حجمه ' + mathInline('<mi>m</mi><mo>=</mo><mn>' + qm + '</mn>') + '، أدخلنا <code>' + priorKeys.join('</code> ثم <code>') + '</code>. في أي خانة (<code>0..' + (qm - 1) + '</code>) ينحفظ المفتاح <code>' + lastKey + '</code>؟',
        promptEn: 'In a hash table of size ' + mathInline('<mi>m</mi><mo>=</mo><mn>' + qm + '</mn>') + ', keys <code>' + priorKeys.join(', ') + '</code> are inserted first. Which bucket (<code>0..' + (qm - 1) + '</code>) does key <code>' + lastKey + '</code> land in?',
        specHtml:
          mathBlock(
            '<mi>h</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo><mi>x</mi><mo>mod</mo><mn>' + qm + '</mn>' +
            '<mo>,</mo><mspace width="1em"/>' +
            '<msub><mi>h</mi><mi>i</mi></msub><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo>' +
            '<mo>(</mo><mi>h</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>+</mo><msup><mi>i</mi><mn>2</mn></msup><mo>)</mo><mo>mod</mo><mn>' + qm + '</mn>'
          ) +
          '<div class="math-note">Insert order: ' + qKeys.join(' → ') + '</div>',
        ans: t4Ans,
        expAr: 'تتبع الخانات خطوة بخطوة:' + mathBlock(stepsMml.join('<mo>,</mo><mspace width="0.8em"/>')),
        expEn: 'Probe sequence trace:' + mathBlock(stepsMml.join('<mo>,</mo><mspace width="0.8em"/>'))
      },
      {
        id: 't5',
        ch: 'ch02',
        titleAr: 'التطبيق 5 · مسألة Coin-Row',
        titleEn: 'Applied 5 · Coin-Row Optimal Value',
        promptAr: 'وش أكبر مجموع في مسألة <bdi dir="ltr">Coin-Row</bdi> للمصفوفة <code>[' + coins.join(', ') + ']</code> بدون أخذ عملتين متجاورتين؟',
        promptEn: 'What is the maximum sum in the Coin-Row problem for <code>[' + coins.join(', ') + ']</code> with no two adjacent coins picked?',
        specHtml:
          mathBlock(
            '<mi>F</mi><mo>(</mo><mi>i</mi><mo>)</mo><mo>=</mo><mo>max</mo><mo>(</mo>' +
            '<msub><mi>c</mi><mi>i</mi></msub><mo>+</mo><mi>F</mi><mo>(</mo><mi>i</mi><mo>−</mo><mn>2</mn><mo>)</mo><mo>,</mo>' +
            '<mi>F</mi><mo>(</mo><mi>i</mi><mo>−</mo><mn>1</mn><mo>)</mo><mo>)</mo>'
          ) +
          '<div class="math-note">C = [' + coins.join(', ') + '],  F(0) = 0,  F(1) = ' + coins[0] + '</div>',
        ans: t5Ans,
        expAr: 'جدول البرمجة الديناميكية والعملات المختارة:' +
          mathBlock(fSeqMml) +
          mathBlock('<mtext>Optimal</mtext><mo>=</mo>' + pickedSumMml),
        expEn: 'DP table values and optimal coins:' +
          mathBlock(fSeqMml) +
          mathBlock('<mtext>Optimal</mtext><mo>=</mo>' + pickedSumMml)
      },
      {
        id: 't6',
        ch: 'ch03',
        titleAr: 'التطبيق 6 · مجموع بتات Huffman',
        titleEn: 'Applied 6 · Huffman Total Weighted Bits',
        promptAr: 'للتكرارات <code>[' + freqs.join(', ') + ']</code>، كم مجموع البتات الموزونة (<bdi dir="ltr">Total Weighted Bits</bdi>) في شجرة <bdi dir="ltr">Huffman</bdi> المثلى؟',
        promptEn: 'For symbol frequencies <code>[' + freqs.join(', ') + ']</code>, what is the total weighted bit length in an optimal Huffman tree?',
        specHtml:
          mathBlock(
            '<mi>L</mi><mo>=</mo>' +
            '<munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mn>4</mn></munderover>' +
            '<msub><mi>f</mi><mi>i</mi></msub><mo>⋅</mo><msub><mi>d</mi><mi>i</mi></msub>'
          ) +
          '<div class="math-note">Frequencies: [' + freqs.join(', ') + ']</div>',
        ans: t6Ans,
        expAr: 'خطوات الدمج (<code>' + merges.join('</code>، <code>') + '</code>):' +
          mathBlock('<mi>L</mi><mo>=</mo>' + huffSumMml),
        expEn: 'Greedy merges (<code>' + merges.join(', ') + '</code>):' +
          mathBlock('<mi>L</mi><mo>=</mo>' + huffSumMml)
      }
    ];
  }

  let TRACES = generateAppliedTraces();

  const MAKALI_MAP = [
    { id: 'm1', ch: 'ch00', max: MAKALI_PTS },
    { id: 'm2', ch: 'ch01', max: MAKALI_PTS },
    { id: 'm3', ch: 'ch02', max: MAKALI_PTS },
    { id: 'm4', ch: 'ch03', max: MAKALI_PTS },
    { id: 'm5', ch: 'ch06', max: MAKALI_PTS }
  ];

  const TOTAL_QUESTIONS = TRACES.length + MAKALI_MAP.length; // 6 + 5 = 11

  /* ==================== STATE ==================== */
  const state = {
    lang: document.documentElement.getAttribute('data-lang') || 'ar',
    traceVals: {},    // { t1: '55', ... }
    makaliScores: {}, // { m1: 6, ... }
    graded: false,
    remainingSec: TOTAL_SECONDS,
    timerId: null
  };

  const getLang = () => document.documentElement.getAttribute('data-lang') || 'ar';
  const t = (ar, en) => (getLang() === 'ar' ? ar : en);

  function normalizeDigits(str) {
    const arNums = '٠١٢٣٤٥٦٧٨٩';
    return String(str || '')
      .trim()
      .replace(/[٠-٩]/g, d => String(arNums.indexOf(d)))
      .replace(/\s+/g, '');
  }

  /* ==================== LANGUAGE ENGINE ==================== */
  const langBtns = document.querySelectorAll('.lang-btn');
  function setLang(lang) {
    state.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('lang', lang === 'ar' ? 'ar' : 'en');
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    langBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)));
    updatePlaceholders();
    updateRevealLabels();
    if (state.graded) renderReport();
  }

  langBtns.forEach(b => b.addEventListener('click', () => setLang(b.dataset.setLang)));
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'l' || e.key === 'L') setLang(getLang() === 'ar' ? 'en' : 'ar');
  });

  function updatePlaceholders() {
    const isAr = getLang() === 'ar';
    document.querySelectorAll('.trace-input').forEach(inp => {
      inp.placeholder = isAr ? 'أدخل الرقم' : 'Enter value';
    });
    document.querySelectorAll('.makali-pad').forEach(pad => {
      pad.placeholder = isAr ? pad.dataset.phAr : pad.dataset.phEn;
    });
  }

  /* ==================== TIMER ENGINE ==================== */
  const timerEl = document.getElementById('exam-timer');
  const btnStart = document.getElementById('btn-timer-start');
  const btnPause = document.getElementById('btn-timer-pause');
  const btnResetTimer = document.getElementById('btn-timer-reset');

  function formatMMSS(sec) {
    const s = Math.max(0, sec);
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return String(mins).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
  }

  function renderTimer() {
    if (!timerEl) return;
    timerEl.textContent = formatMMSS(state.remainingSec);
    timerEl.classList.toggle('is-warn', state.remainingSec <= 15 * 60);
  }

  function startTimer() {
    if (state.timerId || state.remainingSec <= 0) return;
    btnStart.disabled = true;
    btnPause.disabled = false;
    state.timerId = setInterval(() => {
      state.remainingSec -= 1;
      renderTimer();
      if (state.remainingSec <= 0) {
        pauseTimer();
        gradeExam();
      }
    }, 1000);
  }

  function pauseTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    btnStart.disabled = state.remainingSec <= 0;
    btnPause.disabled = true;
  }

  function resetTimer() {
    pauseTimer();
    state.remainingSec = TOTAL_SECONDS;
    btnStart.disabled = false;
    btnPause.disabled = true;
    renderTimer();
  }

  if (btnStart) btnStart.addEventListener('click', startTimer);
  if (btnPause) btnPause.addEventListener('click', pauseTimer);
  if (btnResetTimer) btnResetTimer.addEventListener('click', resetTimer);

  /* ==================== HUD ANSWERED COUNTER ==================== */
  const hudAnswered = document.getElementById('hud-answered');
  function updateAnsweredCount() {
    const traceDone = TRACES.filter(tr => normalizeDigits(state.traceVals[tr.id]).length > 0).length;
    const makaliDone = Object.keys(state.makaliScores).length;
    const totalDone = traceDone + makaliDone;
    if (hudAnswered) hudAnswered.textContent = totalDone + ' / ' + TOTAL_QUESTIONS;
  }

  /* ==================== RENDER PART 1: 6 APPLIED TRACE INPUTS ==================== */
  const traceContainer = document.getElementById('trace-container');
  function renderTraces() {
    if (!traceContainer) return;
    traceContainer.innerHTML = TRACES.map(tr => {
      const chInfo = CHAPTERS[tr.ch];
      return `
        <article class="trace-card" id="card-${tr.id}">
          <div>
            <div class="q-meta">
              <span class="q-badge">
                <span data-ar-only>${tr.titleAr} · ${chInfo.ar}</span>
                <span data-en-only>${tr.titleEn} · ${chInfo.en}</span>
              </span>
              <span class="q-pts">${TRACE_PTS} pts</span>
            </div>
            <p style="margin:0 0 8px; font-size:0.93rem; color:var(--ink-primary); line-height:1.65;">
              <span data-ar-only>${tr.promptAr}</span>
              <span data-en-only>${tr.promptEn}</span>
            </p>
            <div class="trace-math-box">${tr.specHtml}</div>
          </div>
          <div>
            <div class="trace-input-row">
              <input
                type="text"
                inputmode="numeric"
                autocomplete="off"
                class="trace-input"
                id="inp-${tr.id}"
                data-trace="${tr.id}"
                aria-label="${tr.titleEn}"
              />
            </div>
            <div class="trace-fb" id="fb-${tr.id}">
              <span data-ar-only><strong>الإجابة الصحيحة: ${tr.ans}</strong> — ${tr.expAr}</span>
              <span data-en-only><strong>Correct answer: ${tr.ans}</strong> — ${tr.expEn}</span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    traceContainer.querySelectorAll('.trace-input').forEach(inp => {
      inp.addEventListener('input', () => {
        if (inp.readOnly) return;
        state.traceVals[inp.dataset.trace] = inp.value;
        updateAnsweredCount();
      });
    });
  }

  /* ==================== PART 2: MAKALI RUBRIC & REVEAL ==================== */
  function initMakali() {
    document.querySelectorAll('[data-toggle-sol]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sol = document.getElementById(btn.dataset.toggleSol);
        if (!sol) return;
        sol.hidden = !sol.hidden;
        updateRevealLabels();
      });
    });

    document.querySelectorAll('.rubric-picker').forEach(picker => {
      const mid = picker.dataset.rubric;
      for (let score = 0; score <= MAKALI_PTS; score++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'score-pill';
        b.textContent = String(score);
        b.dataset.score = String(score);
        b.addEventListener('click', () => {
          state.makaliScores[mid] = score;
          picker.querySelectorAll('.score-pill').forEach(p => {
            p.classList.toggle('active', Number(p.dataset.score) === score);
          });
          updateAnsweredCount();
          if (state.graded) renderReport();
        });
        picker.appendChild(b);
      }
    });
  }

  function updateRevealLabels() {
    document.querySelectorAll('[data-toggle-sol]').forEach(btn => {
      const sol = document.getElementById(btn.dataset.toggleSol);
      if (!sol) return;
      const arSpan = btn.querySelector('[data-ar-only]');
      const enSpan = btn.querySelector('[data-en-only]');
      if (arSpan) arSpan.textContent = sol.hidden ? 'أظهر الحل النموذجي' : 'أخف الحل النموذجي';
      if (enSpan) enSpan.textContent = sol.hidden ? 'Reveal Model Solution' : 'Hide Model Solution';
    });
  }

  /* ==================== GRADING & REPORT CARD ==================== */
  function letterGrade(pct) {
    if (pct >= 95) return 'A+';
    if (pct >= 90) return 'A';
    if (pct >= 85) return 'B+';
    if (pct >= 80) return 'B';
    if (pct >= 75) return 'C+';
    if (pct >= 70) return 'C';
    if (pct >= 65) return 'D+';
    if (pct >= 60) return 'D';
    return 'F';
  }

  function computeScores() {
    const byChap = {};
    Object.keys(CHAPTERS).forEach(ch => { byChap[ch] = { earned: 0, max: 0 }; });

    let p1 = 0;
    TRACES.forEach(tr => {
      byChap[tr.ch].max += TRACE_PTS;
      const val = normalizeDigits(state.traceVals[tr.id]);
      if (val === tr.ans) {
        p1 += TRACE_PTS;
        byChap[tr.ch].earned += TRACE_PTS;
      }
    });

    let p2 = 0;
    MAKALI_MAP.forEach(m => {
      byChap[m.ch].max += m.max;
      const s = typeof state.makaliScores[m.id] === 'number' ? state.makaliScores[m.id] : 0;
      p2 += s;
      byChap[m.ch].earned += s;
    });

    return { p1, p2, total: p1 + p2, byChap };
  }

  function gradeExam() {
    pauseTimer();
    state.graded = true;

    TRACES.forEach(tr => {
      const inp = document.getElementById('inp-' + tr.id);
      const fb = document.getElementById('fb-' + tr.id);
      const val = normalizeDigits(state.traceVals[tr.id]);
      const ok = val === tr.ans;

      inp.readOnly = true;
      inp.classList.remove('is-ok', 'is-bad');
      inp.classList.add(ok ? 'is-ok' : 'is-bad');

      fb.classList.add('show', ok ? 'ok' : 'bad');
      fb.classList.remove(ok ? 'bad' : 'ok');
    });

    renderReport();
    const reportEl = document.getElementById('exam-report');
    if (reportEl) {
      reportEl.hidden = false;
      reportEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderReport() {
    const { p1, p2, total, byChap } = computeScores();
    const pct = Math.round((total / 60) * 100);
    const elapsed = TOTAL_SECONDS - state.remainingSec;

    document.getElementById('rep-total').textContent = total + ' / 60 (' + pct + '%)';
    document.getElementById('rep-grade').textContent = letterGrade(pct);
    document.getElementById('rep-p1').textContent = p1 + ' / 30';
    document.getElementById('rep-p2').textContent = p2 + ' / 30';
    document.getElementById('rep-time').textContent = formatMMSS(elapsed);

    const topicsEl = document.getElementById('rep-topics');
    const weakList = [];

    topicsEl.innerHTML = Object.keys(CHAPTERS)
      .filter(ch => byChap[ch].max > 0)
      .map(ch => {
        const info = CHAPTERS[ch];
        const stats = byChap[ch];
        const cpct = Math.round((stats.earned / stats.max) * 100);
        const color = cpct >= 80 ? 'var(--verdigris-bright)' : cpct >= 60 ? 'var(--brass-bright)' : 'var(--vermilion-bright)';
        if (cpct < 80) weakList.push({ ch, info, cpct });
        return `
          <div class="topic-row">
            <div class="topic-head">
              <a href="${info.href}">${t(info.ar, info.en)}</a>
              <span style="font-family:var(--font-mono); color:${color};">${stats.earned}/${stats.max} (${cpct}%)</span>
            </div>
            <div class="topic-bar-bg">
              <div class="topic-bar-fill" style="width:${cpct}%; background:${color};"></div>
            </div>
          </div>
        `;
      }).join('');

    const weakEl = document.getElementById('rep-weak');
    const ungradedMakali = MAKALI_MAP.filter(m => typeof state.makaliScores[m.id] !== 'number').length;
    const makaliNote = ungradedMakali > 0
      ? t(
          ' (ملاحظة: باقي ' + ungradedMakali + ' سؤال مقالي ما اخترت درجته الذاتية تحت — تقدر تختارها الحين وراح تتحدث النتيجة مباشرة!)',
          ' (Note: ' + ungradedMakali + ' Makali problem(s) still have no self-score selected below — pick them anytime to live-update your score!)'
        )
      : '';

    if (weakList.length === 0) {
      weakEl.className = 'weak-box is-strong';
      weakEl.innerHTML = t(
        '<strong>ممتاز!</strong> مستواك قوي في كل الفصول (80% أو أكثر في كل فصل).' + makaliNote,
        '<strong>Strong readiness!</strong> You scored 80%+ across every single chapter.' + makaliNote
      );
    } else {
      weakEl.className = 'weak-box';
      const links = weakList
        .map(w => `<a class="weak-link" href="${w.info.href}">${t(w.info.ar, w.info.en)} (${w.cpct}%)</a>`)
        .join('');
      weakEl.innerHTML =
        t(
          '<strong>نقاط تحتاج مراجعة قبل الفاينل:</strong> ركز على الفصول اللي جبت فيها أقل من 80%:' + makaliNote,
          '<strong>Recommended Review Before the Final:</strong> Focus on chapters below 80%:' + makaliNote
        ) +
        `<div class="weak-links">${links}</div>`;
    }
  }

  /* ==================== RANDOMIZE APPLIED PART 1 ==================== */
  function randomizeAppliedTraces() {
    TRACES = generateAppliedTraces();
    state.traceVals = {};
    renderTraces();
    updatePlaceholders();
    updateAnsweredCount();
    if (state.graded) renderReport();
  }

  /* ==================== RESET EXAM ==================== */
  function resetExam() {
    resetTimer();
    TRACES = generateAppliedTraces();
    state.traceVals = {};
    state.makaliScores = {};
    state.graded = false;

    document.getElementById('exam-report').hidden = true;
    renderTraces();

    document.querySelectorAll('.makali-pad').forEach(p => { p.value = ''; });
    document.querySelectorAll('.model-solution').forEach(s => { s.hidden = true; });
    document.querySelectorAll('.score-pill').forEach(p => p.classList.remove('active'));

    updatePlaceholders();
    updateRevealLabels();
    updateAnsweredCount();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const btnGrade = document.getElementById('btn-grade-exam');
  const btnResetExam = document.getElementById('btn-reset-exam');
  const btnRandApplied = document.getElementById('btn-rand-applied');
  if (btnGrade) btnGrade.addEventListener('click', gradeExam);
  if (btnResetExam) btnResetExam.addEventListener('click', resetExam);
  if (btnRandApplied) btnRandApplied.addEventListener('click', randomizeAppliedTraces);

  /* ==================== BOOTSTRAP ==================== */
  renderTraces();
  initMakali();
  setLang('ar');
  renderTimer();
  updateAnsweredCount();
})();
