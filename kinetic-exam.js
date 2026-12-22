/* ==========================================================================
   CPCS 324 — Timed Final Exam Simulator Engine
   Default Language: Saudi Arabic (عربي) + English Toggle
   120:00 Countdown · 12 MCQs (24pt) · 6 Trace Inputs (18pt) · 3 Makali (18pt)
   ========================================================================== */
(function () {
  'use strict';

  const TOTAL_SECONDS = 120 * 60; // 120:00 (2 hours)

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

  /* ==================== PART 1 DATA: 12 MCQs (24 MARKS) ==================== */
  const BASE_MCQS = [
    {
      id: 'q1',
      ch: 'ch00',
      qAr: 'عندك حلقة متداخلة مثلثية: <bdi dir="ltr">for (i = 0; i &lt; n; i++) for (j = i + 1; j &lt; n; j++)</bdi>. وش التعقيد الزمني الدقيق لمجموع التكرارات؟',
      qEn: 'Consider the triangular nested loop: <code>for (i = 0; i &lt; n; i++) for (j = i + 1; j &lt; n; j++)</code>. What is the tight asymptotic time complexity?',
      optsAr: [
        '<bdi dir="ltr">Θ(n log n)</bdi>',
        '<bdi dir="ltr">Θ(n²)</bdi>',
        '<bdi dir="ltr">Θ(n)</bdi>',
        '<bdi dir="ltr">Θ(n³)</bdi>'
      ],
      optsEn: ['Θ(n log n)', 'Θ(n²)', 'Θ(n)', 'Θ(n³)'],
      ans: 1,
      expAr: 'مجموع التكرارات هو <bdi dir="ltr">(n−1) + (n−2) + ... + 1 = n(n−1)/2</bdi>، والحد المسيطر هو <bdi dir="ltr">n²/2</bdi> يعني <bdi dir="ltr">Θ(n²)</bdi>.',
      expEn: 'The total iteration count is (n−1) + (n−2) + ... + 1 = n(n−1)/2, whose dominant term is n²/2, giving Θ(n²).'
    },
    {
      id: 'q2',
      ch: 'ch00',
      qAr: 'باستخدام <bdi dir="ltr">Master Theorem</bdi>، وش التعقيد الزمني للمعادلة <bdi dir="ltr">T(n) = 4T(n/2) + n</bdi>؟',
      qEn: 'Using the Master Theorem, what is the asymptotic solution to <code>T(n) = 4T(n/2) + n</code>?',
      optsAr: [
        '<bdi dir="ltr">Θ(n)</bdi>',
        '<bdi dir="ltr">Θ(n log n)</bdi>',
        '<bdi dir="ltr">Θ(n²)</bdi>',
        '<bdi dir="ltr">Θ(n² log n)</bdi>'
      ],
      optsEn: ['Θ(n)', 'Θ(n log n)', 'Θ(n²)', 'Θ(n² log n)'],
      ans: 2,
      expAr: 'هنا <bdi dir="ltr">a = 4</bdi> و <bdi dir="ltr">b = 2</bdi> و <bdi dir="ltr">d = 1</bdi>. بما إن <bdi dir="ltr">a = 4 &gt; b^d = 2</bdi>، نطبق الحالة الثالثة: <bdi dir="ltr">Θ(n^(log₂ 4)) = Θ(n²)</bdi>.',
      expEn: 'Here a = 4, b = 2, d = 1. Since a = 4 > b^d = 2, the recursion-heavy case applies: Θ(n^(log₂ 4)) = Θ(n²).'
    },
    {
      id: 'q3',
      ch: 'ch00',
      qAr: 'وش التعقيد الزمني للمعادلة التكرارية <bdi dir="ltr">T(n) = 2T(n−1) + 1</bdi> مع <bdi dir="ltr">T(0) = 0</bdi> (نفس برج هانوي)؟',
      qEn: 'What is the tight time complexity of the recurrence <code>T(n) = 2T(n−1) + 1</code> with <code>T(0) = 0</code>?',
      optsAr: [
        '<bdi dir="ltr">Θ(2ⁿ)</bdi>',
        '<bdi dir="ltr">Θ(n²)</bdi>',
        '<bdi dir="ltr">Θ(n log n)</bdi>',
        '<bdi dir="ltr">Θ(n!)</bdi>'
      ],
      optsEn: ['Θ(2ⁿ)', 'Θ(n²)', 'Θ(n log n)', 'Θ(n!)'],
      ans: 0,
      expAr: 'بالتعويض العكسي أو الاستقراء الرياضي تطلع الصيغة المغلقة <bdi dir="ltr">T(n) = 2ⁿ − 1</bdi>، وهذا يعني <bdi dir="ltr">Θ(2ⁿ)</bdi>.',
      expEn: 'By backward substitution and induction, the closed form is T(n) = 2ⁿ − 1, which is Θ(2ⁿ).'
    },
    {
      id: 'q4',
      ch: 'ch01',
      qAr: 'في خوارزمية <bdi dir="ltr">Distribution Counting Sort</bdi> لقيم بين <bdi dir="ltr">l</bdi> و <bdi dir="ltr">u</bdi>، وش تعقيدها الزمني وليش نمر على المصفوفة الأصلية من اليمين لليسار؟',
      qEn: 'For Distribution Counting Sort over keys in [l, u], what is its time complexity and why does the final placement pass scan right-to-left?',
      optsAr: [
        '<bdi dir="ltr">Θ(n log n)</bdi> لتقليل استهلاك الذاكرة',
        '<bdi dir="ltr">Θ(n + (u − l))</bdi> عشان نحافظ على الثبات (<bdi dir="ltr">Stability</bdi>)',
        '<bdi dir="ltr">Θ(n²)</bdi> عشان نتجنب المقارنات الزائدة',
        '<bdi dir="ltr">Θ(u − l)</bdi> عشان نرتب العناصر <bdi dir="ltr">In-Place</bdi>'
      ],
      optsEn: [
        'Θ(n log n), to reduce extra memory usage',
        'Θ(n + (u − l)), to preserve stability for duplicate keys',
        'Θ(n²), to avoid extra comparisons',
        'Θ(u − l), to make the sort in-place'
      ],
      ans: 1,
      expAr: 'التعقيد خطي <bdi dir="ltr">Θ(n + (u − l))</bdi>، والمرور من <bdi dir="ltr">n−1</bdi> إلى <bdi dir="ltr">0</bdi> يضمن إن العناصر المتساوية تبقى بنفس ترتيبها الأصلي (<bdi dir="ltr">Stable</bdi>).',
      expEn: 'Complexity is linear Θ(n + (u − l)), and scanning from n−1 down to 0 guarantees duplicate keys keep their original relative order (stability).'
    },
    {
      id: 'q5',
      ch: 'ch01',
      qAr: 'في جدول الإزاحة (<bdi dir="ltr">Shift Table t(c)</bdi>) لخوارزمية <bdi dir="ltr">Horspool</bdi>، ليش نتجاهل الحرف الأخير <bdi dir="ltr">P[m−1]</bdi> وقت بناء الجدول؟',
      qEn: 'When building Horspool’s Shift Table <code>t(c)</code>, why do we ignore the last pattern character <code>P[m−1]</code>?',
      optsAr: [
        'عشان نخلي حجم الجدول <bdi dir="ltr">m−1</bdi> بدل حجم الأبجدية',
        'لأن <bdi dir="ltr">Horspool</bdi> تقارن من اليسار لليمين',
        'عشان ما يصير <bdi dir="ltr">t(P[m−1]) = 0</bdi> وتعلق الخوارزمية بدون حركة (<bdi dir="ltr">Infinite Loop</bdi>)',
        'لأن الحرف الأخير ما يأثر على طول النمط'
      ],
      optsEn: [
        'To shrink the table size to m−1 instead of the alphabet size',
        'Because Horspool compares characters left-to-right',
        'So t(P[m−1]) is never 0, preventing zero-shift infinite loops',
        'Because the last character does not affect pattern length'
      ],
      ans: 2,
      expAr: 'لو حسبنا <bdi dir="ltr">P[m−1]</bdi> بتطلع إزاحته <bdi dir="ltr">0</bdi>، ووقت يصير عدم تطابق ما راح يتحرك النمط أبدا! فدايم نمسح بس <bdi dir="ltr">0 .. m−2</bdi>.',
      expEn: 'Including P[m−1] would assign it a shift of 0, causing the pattern to stall forever on a mismatch. We only scan indices 0..m−2.'
    },
    {
      id: 'q6',
      ch: 'ch01',
      qAr: 'في <bdi dir="ltr">Closed Hashing (Open Addressing)</bdi> مع <bdi dir="ltr">Lazy Deletion</bdi>، وش الحالات الثلاث اللي لازم تكون لكل خانة (<bdi dir="ltr">Bucket</bdi>)؟',
      qEn: 'In Closed Hashing (Open Addressing) with Lazy Deletion, what are the 3 states each table slot must support?',
      optsAr: [
        '<bdi dir="ltr">Empty</bdi>، <bdi dir="ltr">Occupied</bdi>، <bdi dir="ltr">Deleted (Tombstone)</bdi>',
        '<bdi dir="ltr">Head</bdi>، <bdi dir="ltr">Tail</bdi>، <bdi dir="ltr">Null</bdi>',
        '<bdi dir="ltr">Open</bdi>، <bdi dir="ltr">Closed</bdi>، <bdi dir="ltr">Overflow</bdi>',
        '<bdi dir="ltr">Active</bdi>، <bdi dir="ltr">Full</bdi>، <bdi dir="ltr">Locked</bdi>'
      ],
      optsEn: [
        'Empty, Occupied, Deleted (Tombstone)',
        'Head, Tail, Null',
        'Open, Closed, Overflow',
        'Active, Full, Locked'
      ],
      ans: 0,
      expAr: 'الحذف المباشر لـ <bdi dir="ltr">Empty</bdi> يكسر سلسلة البحث (<bdi dir="ltr">Probe Sequence</bdi>). علامة <bdi dir="ltr">Deleted (Tombstone)</bdi> تخلي البحث يكمل بينما الإدخال يقدر يعيد استخدام الخانة.',
      expEn: 'Clearing a slot directly to Empty breaks probe chains. A Deleted (Tombstone) state lets searches continue while allowing future insertions to reuse the slot.'
    },
    {
      id: 'q7',
      ch: 'ch02',
      qAr: 'وش علاقة التكرار (<bdi dir="ltr">Recurrence</bdi>) الصحيحة لمسألة <bdi dir="ltr">Coin-Row</bdi> بالبرمجة الديناميكية (أكبر مجموع بدون عملتين متجاورتين)؟',
      qEn: 'Which dynamic programming recurrence correctly solves the Coin-Row problem (maximum sum with no two adjacent coins)?',
      optsAr: [
        '<bdi dir="ltr">F(n) = c_n + F(n−1)</bdi>',
        '<bdi dir="ltr">F(n) = min(c_n + F(n−2), F(n−1))</bdi>',
        '<bdi dir="ltr">F(n) = max(c_n + F(n−1), F(n−2))</bdi>',
        '<bdi dir="ltr">F(n) = max(c_n + F(n−2), F(n−1))</bdi>'
      ],
      optsEn: [
        'F(n) = c_n + F(n−1)',
        'F(n) = min(c_n + F(n−2), F(n−1))',
        'F(n) = max(c_n + F(n−1), F(n−2))',
        'F(n) = max(c_n + F(n−2), F(n−1))'
      ],
      ans: 3,
      expAr: 'إما نأخذ العملة رقم <bdi dir="ltr">n</bdi> ونجمعها مع أفضل حل قبل اللي جنبها <bdi dir="ltr">F(n−2)</bdi>، أو نتركها ونأخذ <bdi dir="ltr">F(n−1)</bdi>، ونختار الأكبر.',
      expEn: 'Either pick coin n and add F(n−2) (skipping coin n−1), or skip coin n and keep F(n−1), taking the maximum.'
    },
    {
      id: 'q8',
      ch: 'ch02',
      qAr: 'وش الهدف من خوارزمية <bdi dir="ltr">Warshall’s Algorithm</bdi> وكم تعقيدها الزمني؟',
      qEn: 'What does Warshall’s Algorithm compute, and what is its time complexity?',
      optsAr: [
        'أقصر مسار بين كل زوج عقد، بتعقيد <bdi dir="ltr">Θ(n²)</bdi>',
        'الانتقال المغلق (<bdi dir="ltr">Transitive Closure</bdi>) لرسم بياني موجه، بتعقيد <bdi dir="ltr">Θ(n³)</bdi>',
        'الشجرة الممتدة الصغرى (<bdi dir="ltr">MST</bdi>)، بتعقيد <bdi dir="ltr">Θ(n³)</bdi>',
        'أقصى تدفق في شبكة، بتعقيد <bdi dir="ltr">Θ(n² log n)</bdi>'
      ],
      optsEn: [
        'All-pairs shortest paths in Θ(n²)',
        'Transitive Closure of a directed graph in Θ(n³)',
        'Minimum Spanning Tree (MST) in Θ(n³)',
        'Maximum flow in a network in Θ(n² log n)'
      ],
      ans: 1,
      expAr: 'خوارزمية <bdi dir="ltr">Warshall</bdi> تحسب مصفوفة <bdi dir="ltr">Transitive Closure</bdi> (هل فيه مسار موجه من <bdi dir="ltr">i</bdi> إلى <bdi dir="ltr">j</bdi>) بثلاث حلقات متداخلة، تعقيدها <bdi dir="ltr">Θ(n³)</bdi>.',
      expEn: 'Warshall’s Algorithm computes the boolean Transitive Closure (reachability matrix) of a directed graph using three nested loops in Θ(n³) time.'
    },
    {
      id: 'q9',
      ch: 'ch03',
      qAr: 'في خوارزمية <bdi dir="ltr">Kruskal’s MST</bdi>، وش بنية البيانات المستخدمة لاكتشاف الدورات (<bdi dir="ltr">Cycles</bdi>) بكفاءة، ووش التعقيد الزمني الإجمالي؟',
      qEn: 'In Kruskal’s MST algorithm, which data structure detects cycles efficiently, and what is the overall time complexity?',
      optsAr: [
        '<bdi dir="ltr">Union-Find (Disjoint Sets)</bdi> بتعقيد <bdi dir="ltr">O(|E| log |E|)</bdi>',
        '<bdi dir="ltr">Hash Table</bdi> بتعقيد <bdi dir="ltr">O(|V|²)</bdi>',
        '<bdi dir="ltr">Stack</bdi> بتعقيد <bdi dir="ltr">O(|V| + |E|)</bdi>',
        '<bdi dir="ltr">Adjacency Matrix</bdi> بتعقيد <bdi dir="ltr">O(|V|³)</bdi>'
      ],
      optsEn: [
        'Union-Find (Disjoint Sets), with overall time O(|E| log |E|)',
        'Hash Table, with overall time O(|V|²)',
        'Stack, with overall time O(|V| + |E|)',
        'Adjacency Matrix, with overall time O(|V|³)'
      ],
      ans: 0,
      expAr: 'نرتب الحواف بوقت <bdi dir="ltr">O(|E| log |E|)</bdi> ونستخدم <bdi dir="ltr">Union-Find</bdi> عشان نتأكد إن طرفي الحافة مو بنفس المجموعة قبل ما نضيفها.',
      expEn: 'Kruskal sorts all edges in O(|E| log |E|) time and uses Union-Find (Disjoint Sets) to reject any edge whose endpoints are already in the same component.'
    },
    {
      id: 'q10',
      ch: 'ch04',
      qAr: 'وش تنص عليه نظرية <bdi dir="ltr">Max-Flow Min-Cut Theorem</bdi> في خوارزمية <bdi dir="ltr">Ford-Fulkerson</bdi>؟',
      qEn: 'What does the Max-Flow Min-Cut Theorem state in the context of the Ford-Fulkerson method?',
      optsAr: [
        'قيمة أقصى تدفق تساوي مجموع سعات كل الحواف في الشبكة',
        'أقصى تدفق يمر دايم عبر أقصر مسار فقط',
        'قيمة أقصى تدفق تساوي سعة أصغر قطع (<bdi dir="ltr">Minimum s-t Cut</bdi>) يفصل المصدر عن المصب',
        'التدفق يتوقف أول ما تمتلئ حافة واحدة في الشبكة'
      ],
      optsEn: [
        'Maximum flow equals the sum of all edge capacities in the network',
        'Maximum flow always uses only the single shortest path',
        'The value of a maximum flow equals the capacity of a minimum s-t cut',
        'Flow terminates as soon as any single edge becomes saturated'
      ],
      ans: 2,
      expAr: 'لما ما يبقى أي مسار معزز (<bdi dir="ltr">Augmenting Path</bdi>) في الشبكة المتبقية، يكون التدفق وصل للحد الأقصى وتكون قيمته مساوية تماما لسعة <bdi dir="ltr">Minimum s-t Cut</bdi>.',
      expEn: 'When no augmenting path remains in the residual graph, the flow value is maximum and equals the capacity of the minimum s-t cut.'
    },
    {
      id: 'q11',
      ch: 'ch05',
      qAr: 'وش الفرق الجوهري في طريقة البحث داخل شجرة الحالات (<bdi dir="ltr">State-Space Tree</bdi>) بين <bdi dir="ltr">Backtracking</bdi> و <bdi dir="ltr">Branch &amp; Bound</bdi>؟',
      qEn: 'What is the core difference in how Backtracking vs. Branch &amp; Bound traverses the state-space tree?',
      optsAr: [
        '<bdi dir="ltr">Backtracking</bdi> يستخدم <bdi dir="ltr">BFS</bdi>، و <bdi dir="ltr">Branch &amp; Bound</bdi> يستخدم <bdi dir="ltr">DFS</bdi>',
        '<bdi dir="ltr">Backtracking</bdi> يستخدم <bdi dir="ltr">DFS</bdi> بدون حدود رقمية، بينما <bdi dir="ltr">Branch &amp; Bound</bdi> يستخدم <bdi dir="ltr">Best-First Search</bdi> مع حدود (<bdi dir="ltr">Bounds</bdi>) لمسائل التحسين',
        'كلاهما يستخدم <bdi dir="ltr">DFS</bdi> بس <bdi dir="ltr">Backtracking</bdi> للرسوم البيانية فقط',
        '<bdi dir="ltr">Branch &amp; Bound</bdi> ما يسوي <bdi dir="ltr">Pruning</bdi> أبدا'
      ],
      optsEn: [
        'Backtracking uses BFS, while Branch &amp; Bound uses DFS',
        'Backtracking uses DFS for feasibility, while Branch &amp; Bound uses Best-First Search with numeric bounds for optimization',
        'Both strictly use DFS, but Backtracking only applies to graphs',
        'Branch &amp; Bound never prunes non-promising branches'
      ],
      ans: 1,
      expAr: '<bdi dir="ltr">Backtracking</bdi> يمشي بالعمق (<bdi dir="ltr">DFS</bdi>) ويقص الفروع المخالفة للقيود، أما <bdi dir="ltr">Branch &amp; Bound</bdi> فيحسب حد (<bdi dir="ltr">Bound</bdi>) لكل عقدة ويوسع أفضل عقدة أولا (<bdi dir="ltr">Best-First</bdi>).',
      expEn: 'Backtracking uses DFS and prunes infeasible branches; Branch &amp; Bound computes numeric bounds and typically expands the most promising node via Best-First Search.'
    },
    {
      id: 'q12',
      ch: 'ch06',
      qAr: 'أي تصنيف من التالي صحيح 100% بالنسبة لفئات التعقيد <bdi dir="ltr">P</bdi> و <bdi dir="ltr">NP-Complete</bdi>؟',
      qEn: 'Which classification below is 100% accurate with respect to complexity classes P and NP-Complete?',
      optsAr: [
        '<bdi dir="ltr">Eulerian Circuit ∈ NP-Complete</bdi> و <bdi dir="ltr">Hamiltonian Circuit ∈ P</bdi>',
        'كلاهما داخل <bdi dir="ltr">P</bdi>',
        'كلاهما خارج <bdi dir="ltr">NP</bdi>',
        '<bdi dir="ltr">Eulerian Circuit ∈ P</bdi> و <bdi dir="ltr">Hamiltonian Circuit ∈ NP-Complete</bdi>'
      ],
      optsEn: [
        'Eulerian Circuit ∈ NP-Complete and Hamiltonian Circuit ∈ P',
        'Both Eulerian Circuit and Hamiltonian Circuit are in P',
        'Both problems lie outside NP',
        'Eulerian Circuit ∈ P and Hamiltonian Circuit ∈ NP-Complete'
      ],
      ans: 3,
      expAr: 'دورة أويلر (<bdi dir="ltr">Eulerian Circuit</bdi>) نفحصها بسهولة في <bdi dir="ltr">P</bdi> (كل عقدة درجتها زوجية والرسم متصل)، بينما دورة هاميلتون (<bdi dir="ltr">Hamiltonian Circuit</bdi>) مسألة <bdi dir="ltr">NP-Complete</bdi> كلاسيكية.',
      expEn: 'Eulerian Circuit is solvable in P (check connectivity + all vertices have even degree), whereas Hamiltonian Circuit is a classic NP-Complete problem.'
    }
  ];

  function buildShuffledMCQs() {
    return BASE_MCQS.map(item => {
      const order = fisherYates([0, 1, 2, 3]);
      return {
        ...item,
        optsAr: order.map(i => item.optsAr[i]),
        optsEn: order.map(i => item.optsEn[i]),
        ans: order.indexOf(item.ans)
      };
    });
  }

  let MCQS = buildShuffledMCQs();

  /* ==================== PART 2 PROCEDURAL GENERATOR: 6 TRACE INPUTS (18 MARKS) ==================== */
  const MASTER_POOL = [
    { a: 2, b: 2, d: 2, fStr: 'n²', bigTheta: 'Θ(n²)' },
    { a: 3, b: 2, d: 2, fStr: 'n²', bigTheta: 'Θ(n²)' },
    { a: 4, b: 3, d: 2, fStr: 'n²', bigTheta: 'Θ(n²)' },
    { a: 2, b: 4, d: 1, fStr: 'n', bigTheta: 'Θ(n)' },
    { a: 2, b: 2, d: 1, fStr: 'n', bigTheta: 'Θ(n log n)' },
    { a: 4, b: 2, d: 2, fStr: 'n²', bigTheta: 'Θ(n² log n)' },
    { a: 3, b: 3, d: 1, fStr: 'n', bigTheta: 'Θ(n log n)' },
    { a: 9, b: 3, d: 2, fStr: 'n²', bigTheta: 'Θ(n² log n)' },
    { a: 4, b: 2, d: 1, fStr: 'n', bigTheta: 'Θ(n²)' },
    { a: 8, b: 2, d: 2, fStr: 'n²', bigTheta: 'Θ(n³)' },
    { a: 9, b: 3, d: 1, fStr: 'n', bigTheta: 'Θ(n²)' },
    { a: 3, b: 2, d: 1, fStr: 'n', bigTheta: 'Θ(n^(log₂ 3))' }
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
    // 1) Triangular loop sum: n in [8..15]
    let n = randInt(8, 15);
    if (n === lastT1N) n = n < 15 ? n + 1 : 8;
    lastT1N = n;
    const t1Ans = String((n * (n + 1)) / 2);

    // 2) Master Theorem case (Levitin: Case 1: a < b^d, Case 2: a = b^d, Case 3: a > b^d)
    const mt = pickRandom(MASTER_POOL);
    const bd = Math.pow(mt.b, mt.d);
    const mtCase = mt.a < bd ? 1 : mt.a === bd ? 2 : 3;
    const cmpSym = mt.a < bd ? '<' : mt.a === bd ? '=' : '>';
    const t2Ans = String(mtCase);

    // 3) Horspool Shift Table t(ch)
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
    const stepsEn = [];
    const stepsAr = [];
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
        stepsEn.push(key + ' -> bucket ' + slot);
        stepsAr.push('<code>' + key + '</code> يروح للخانة <code>' + slot + '</code>');
      } else {
        stepsEn.push(key + ' lands at (' + h + ' + ' + i + '²) mod ' + qm + ' = ' + slot);
        stepsAr.push('<code>' + key + '</code> ينحفظ عند <bdi dir="ltr">(' + h + ' + ' + i + '²) mod ' + qm + ' = ' + slot + '</bdi>');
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
    const depthPairs = freqs.map((w, idx) => w + '→' + depths[idx]).join('، ');
    const depthPairsEn = freqs.map((w, idx) => w + '->' + depths[idx]).join(', ');
    const sumExpr = freqs.map((w, idx) => w + '×' + depths[idx]).join(' + ');
    const t6Ans = String(totalBits);

    return [
      {
        id: 't1',
        ch: 'ch00',
        titleAr: 'التتبع 1 · عد العمليات الأساسية',
        titleEn: 'Trace 1 · Basic Operation Count',
        promptAr: 'كم مرة تتنفذ العملية الأساسية داخل الحلقة التالية إذا كان <code>n = ' + n + '</code>؟',
        promptEn: 'How many times does the basic operation execute inside this loop when <code>n = ' + n + '</code>?',
        code: 'for (i = 1; i <= n; i++)\n  for (j = 1; j <= i; j++)\n    count++;\n// n = ' + n,
        ans: t1Ans,
        expAr: 'المجموع هو <bdi dir="ltr">1 + 2 + ... + ' + n + ' = ' + n + ' × ' + (n + 1) + ' / 2 = ' + t1Ans + '</bdi>.',
        expEn: 'The sum is 1 + 2 + ... + ' + n + ' = ' + n + ' × ' + (n + 1) + ' / 2 = ' + t1Ans + '.'
      },
      {
        id: 't2',
        ch: 'ch00',
        titleAr: 'التتبع 2 · حالة Master Theorem',
        titleEn: 'Trace 2 · Master Theorem Case',
        promptAr: 'للمعادلة <code>T(n) = ' + mt.a + 'T(n/' + mt.b + ') + ' + mt.fStr + '</code>، أي حالة من حالات <bdi dir="ltr">Master Theorem</bdi> تنطبق؟ اكتب رقم الحالة فقط (<code>1</code> أو <code>2</code> أو <code>3</code>).',
        promptEn: 'For <code>T(n) = ' + mt.a + 'T(n/' + mt.b + ') + ' + mt.fStr + '</code>, which Master Theorem case applies? Enter only the case number (<code>1</code>, <code>2</code>, or <code>3</code>).',
        code: 'T(n) = ' + mt.a + 'T(n/' + mt.b + ') + ' + mt.fStr + '\n// a = ' + mt.a + ', b = ' + mt.b + ', d = ' + mt.d + '\n// Compare a vs. b^d',
        ans: t2Ans,
        expAr: 'هنا <bdi dir="ltr">a = ' + mt.a + '</bdi> و <bdi dir="ltr">b^d = ' + mt.b + '^' + mt.d + ' = ' + bd + '</bdi>. بما إن <bdi dir="ltr">a ' + cmpSym + ' b^d</bdi> فهي الحالة <code>' + t2Ans + '</code> والنتيجة <bdi dir="ltr">' + mt.bigTheta + '</bdi>.',
        expEn: 'Here a = ' + mt.a + ' and b^d = ' + mt.b + '^' + mt.d + ' = ' + bd + '. Since a ' + cmpSym + ' b^d, Case ' + t2Ans + ' applies, yielding ' + mt.bigTheta + '.'
      },
      {
        id: 't3',
        ch: 'ch01',
        titleAr: 'التتبع 3 · جدول إزاحة Horspool',
        titleEn: 'Trace 3 · Horspool Shift Value',
        promptAr: 'للنمط <code>' + hp.pat + '</code>، كم قيمة الإزاحة <code>t(\'' + hp.ch + '\')</code> في جدول <bdi dir="ltr">Horspool</bdi>؟',
        promptEn: 'For the pattern <code>' + hp.pat + '</code>, what is the Horspool shift value <code>t(\'' + hp.ch + '\')</code>?',
        code: 'Pattern P = "' + hp.pat + '"  (m = ' + hpM + ')\nIndices:    ' + hpIdxLine,
        ans: t3Ans,
        expAr: lastIdx === -1
          ? 'نتجاهل آخر حرف <bdi dir="ltr">P[' + (hpM - 1) + ']</bdi>. الحرف <code>' + hp.ch + '</code> غير موجود في <code>P[0..' + (hpM - 2) + ']</code> فالإزاحة = <bdi dir="ltr">m = ' + t3Ans + '</bdi>.'
          : 'نتجاهل آخر حرف <bdi dir="ltr">P[' + (hpM - 1) + ']</bdi>. آخر ظهور لـ <code>' + hp.ch + '</code> في <code>P[0..' + (hpM - 2) + ']</code> هو عند الفهرس <code>' + lastIdx + '</code>. الإزاحة = <bdi dir="ltr">(m − 1) − ' + lastIdx + ' = ' + (hpM - 1) + ' − ' + lastIdx + ' = ' + t3Ans + '</bdi>.',
        expEn: lastIdx === -1
          ? 'Ignore P[' + (hpM - 1) + ']. "' + hp.ch + '" does not appear in P[0..' + (hpM - 2) + '], so shift = m = ' + t3Ans + '.'
          : 'Ignore P[' + (hpM - 1) + ']. The rightmost "' + hp.ch + '" in P[0..' + (hpM - 2) + '] is at index ' + lastIdx + '. Shift = (m − 1) − ' + lastIdx + ' = ' + (hpM - 1) + ' − ' + lastIdx + ' = ' + t3Ans + '.'
      },
      {
        id: 't4',
        ch: 'ch01',
        titleAr: 'التتبع 4 · Quadratic Probing',
        titleEn: 'Trace 4 · Quadratic Probing Bucket',
        promptAr: 'في جدول هاش حجمه <code>' + qm + '</code> بدالة <code>h(x) = x mod ' + qm + '</code>، أدخلنا <code>' + priorKeys.join('</code> ثم <code>') + '</code> باستخدام <bdi dir="ltr">Quadratic Probing</bdi>. في أي خانة (<code>0..' + (qm - 1) + '</code>) راح ينحفظ المفتاح <code>' + lastKey + '</code>؟',
        promptEn: 'In a hash table of size <code>' + qm + '</code> with <code>h(x) = x mod ' + qm + '</code>, keys <code>' + priorKeys.join(', ') + '</code> are inserted using Quadratic Probing. Which bucket (<code>0..' + (qm - 1) + '</code>) does key <code>' + lastKey + '</code> land in?',
        code: 'h(x) = x mod ' + qm + ',  m = ' + qm + '\nProbe sequence: (h(x) + i^2) mod ' + qm + '\nInsert order: ' + qKeys.join(', '),
        ans: t4Ans,
        expAr: stepsAr.join('. ') + '.',
        expEn: stepsEn.join('. ') + '.'
      },
      {
        id: 't5',
        ch: 'ch02',
        titleAr: 'التتبع 5 · مسألة Coin-Row',
        titleEn: 'Trace 5 · Coin-Row Optimal Value',
        promptAr: 'وش أكبر مجموع نقدر نجيبه في مسألة <bdi dir="ltr">Coin-Row</bdi> لمصفوفة العملات <code>[' + coins.join(', ') + ']</code> بدون أخذ عملتين متجاورتين؟',
        promptEn: 'What is the maximum sum in the Coin-Row problem for <code>[' + coins.join(', ') + ']</code> with no two adjacent coins picked?',
        code: 'C = [' + coins.join(', ') + ']\nF(0) = 0, F(1) = ' + coins[0] + '\nF(i) = max(C[i] + F(i-2), F(i-1))',
        ans: t5Ans,
        expAr: 'الجدول: <bdi dir="ltr">F(1)=' + F[1] + ', F(2)=' + F[2] + ', F(3)=' + F[3] + ', F(4)=' + F[4] + ', F(5)=' + F[5] + '</bdi>. نأخذ العملات <code>' + pickedCoins.join(' + ') + ' = ' + t5Ans + '</code>.',
        expEn: 'Table: F(1)=' + F[1] + ', F(2)=' + F[2] + ', F(3)=' + F[3] + ', F(4)=' + F[4] + ', F(5)=' + F[5] + '. Optimal coins: ' + pickedCoins.join(' + ') + ' = ' + t5Ans + '.'
      },
      {
        id: 't6',
        ch: 'ch03',
        titleAr: 'التتبع 6 · ترميز Huffman',
        titleEn: 'Trace 6 · Huffman Weighted Bits',
        promptAr: 'للتكرارات <code>[' + freqs.join(', ') + ']</code>، كم مجموع البتات الموزونة (<bdi dir="ltr">Total Weighted Bits</bdi>) في شجرة <bdi dir="ltr">Huffman</bdi> المثلى؟',
        promptEn: 'For symbol frequencies <code>[' + freqs.join(', ') + ']</code>, what is the total weighted bit length in an optimal Huffman tree?',
        code: 'Frequencies: [' + freqs.join(', ') + ']\nTotal bits = sum(freq_i * depth_i)',
        ans: t6Ans,
        expAr: 'الدمج: <bdi dir="ltr">' + merges.join('، ') + '</bdi>. الأعماق: <bdi dir="ltr">' + depthPairs + '</bdi>. المجموع = <bdi dir="ltr">' + sumExpr + ' = ' + t6Ans + '</bdi>.',
        expEn: 'Merges: ' + merges.join(', ') + '. Depths: ' + depthPairsEn + '. Total = ' + sumExpr + ' = ' + t6Ans + '.'
      }
    ];
  }

  let TRACES = generateAppliedTraces();

  const MAKALI_MAP = [
    { id: 'm1', ch: 'ch00', max: 6 },
    { id: 'm2', ch: 'ch03', max: 6 },
    { id: 'm3', ch: 'ch06', max: 6 }
  ];

  /* ==================== STATE ==================== */
  const state = {
    lang: document.documentElement.getAttribute('data-lang') || 'ar',
    mcqPicks: {},     // { q1: 1, ... }
    traceVals: {},    // { t1: '55', ... }
    makaliScores: {}, // { m1: 5, ... }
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
    const mcqDone = Object.keys(state.mcqPicks).length;
    const traceDone = TRACES.filter(tr => normalizeDigits(state.traceVals[tr.id]).length > 0).length;
    const makaliDone = Object.keys(state.makaliScores).length;
    const totalDone = mcqDone + traceDone + makaliDone;
    if (hudAnswered) hudAnswered.textContent = totalDone + ' / 21';
  }

  /* ==================== RENDER PART 1: 12 MCQs ==================== */
  const mcqContainer = document.getElementById('mcq-container');
  function renderMCQs() {
    if (!mcqContainer) return;
    const letters = ['A', 'B', 'C', 'D'];
    mcqContainer.innerHTML = MCQS.map((item, idx) => {
      const chInfo = CHAPTERS[item.ch];
      const optsHtml = item.optsAr.map((optAr, oi) => `
        <button type="button" class="mcq-opt" data-mcq="${item.id}" data-opt="${oi}">
          <bdi dir="ltr"><strong>${letters[oi]}.</strong></bdi>
          <span data-ar-only>${optAr}</span>
          <span data-en-only>${item.optsEn[oi]}</span>
        </button>
      `).join('');

      return `
        <article class="mcq-card" id="card-${item.id}">
          <div class="q-meta">
            <span class="q-badge">
              <span data-ar-only>سؤال ${idx + 1} · ${chInfo.ar}</span>
              <span data-en-only>Q${idx + 1} · ${chInfo.en}</span>
            </span>
            <span class="q-pts">2 pts</span>
          </div>
          <div class="mcq-q">
            <span data-ar-only>${item.qAr}</span>
            <span data-en-only>${item.qEn}</span>
          </div>
          <div class="mcq-opts">${optsHtml}</div>
          <div class="mcq-fb" id="fb-${item.id}">
            <span data-ar-only>${item.expAr}</span>
            <span data-en-only>${item.expEn}</span>
          </div>
        </article>
      `;
    }).join('');

    mcqContainer.querySelectorAll('.mcq-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.graded) return;
        const qid = btn.dataset.mcq;
        const oi = Number(btn.dataset.opt);
        state.mcqPicks[qid] = oi;
        const card = document.getElementById('card-' + qid);
        card.querySelectorAll('.mcq-opt').forEach(b => {
          b.classList.toggle('is-selected', Number(b.dataset.opt) === oi);
        });
        updateAnsweredCount();
      });
    });
  }

  /* ==================== RENDER PART 2: 6 TRACE INPUTS ==================== */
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
              <span class="q-pts">3 pts</span>
            </div>
            <p style="margin:0 0 8px; font-size:0.93rem; color:var(--ink-primary);">
              <span data-ar-only>${tr.promptAr}</span>
              <span data-en-only>${tr.promptEn}</span>
            </p>
            <pre class="trace-code">${tr.code}</pre>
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

  /* ==================== PART 3: MAKALI RUBRIC & REVEAL ==================== */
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
      for (let score = 0; score <= 6; score++) {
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
    MCQS.forEach(item => {
      byChap[item.ch].max += 2;
      if (state.mcqPicks[item.id] === item.ans) {
        p1 += 2;
        byChap[item.ch].earned += 2;
      }
    });

    let p2 = 0;
    TRACES.forEach(tr => {
      byChap[tr.ch].max += 3;
      const val = normalizeDigits(state.traceVals[tr.id]);
      if (val === tr.ans) {
        p2 += 3;
        byChap[tr.ch].earned += 3;
      }
    });

    let p3 = 0;
    MAKALI_MAP.forEach(m => {
      byChap[m.ch].max += m.max;
      const s = typeof state.makaliScores[m.id] === 'number' ? state.makaliScores[m.id] : 0;
      p3 += s;
      byChap[m.ch].earned += s;
    });

    return { p1, p2, p3, total: p1 + p2 + p3, byChap };
  }

  function gradeExam() {
    pauseTimer();
    state.graded = true;

    // 1. Mark MCQs
    MCQS.forEach(item => {
      const card = document.getElementById('card-' + item.id);
      const fb = document.getElementById('fb-' + item.id);
      const pick = state.mcqPicks[item.id];
      const ok = pick === item.ans;

      card.querySelectorAll('.mcq-opt').forEach(btn => {
        const oi = Number(btn.dataset.opt);
        btn.disabled = true;
        btn.classList.remove('is-selected');
        if (oi === item.ans) btn.classList.add('is-ok');
        else if (oi === pick && !ok) btn.classList.add('is-bad');
      });

      fb.classList.add('show', ok ? 'ok' : 'bad');
      fb.classList.remove(ok ? 'bad' : 'ok');
    });

    // 2. Mark Traces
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
    const { p1, p2, p3, total, byChap } = computeScores();
    const pct = Math.round((total / 60) * 100);
    const elapsed = TOTAL_SECONDS - state.remainingSec;

    document.getElementById('rep-total').textContent = total + ' / 60 (' + pct + '%)';
    document.getElementById('rep-grade').textContent = letterGrade(pct);
    document.getElementById('rep-p1').textContent = p1 + ' / 24';
    document.getElementById('rep-p2').textContent = p2 + ' / 18';
    document.getElementById('rep-p3').textContent = p3 + ' / 18';
    document.getElementById('rep-time').textContent = formatMMSS(elapsed);

    const topicsEl = document.getElementById('rep-topics');
    const weakList = [];

    topicsEl.innerHTML = Object.keys(CHAPTERS).map(ch => {
      const info = CHAPTERS[ch];
      const stats = byChap[ch];
      const cpct = stats.max > 0 ? Math.round((stats.earned / stats.max) * 100) : 100;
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

  /* ==================== RANDOMIZE APPLIED PART 2 ==================== */
  function randomizeAppliedTraces() {
    TRACES = generateAppliedTraces();
    state.traceVals = {};
    renderTraces();
    updatePlaceholders();
    updateAnsweredCount();
  }

  /* ==================== RESET EXAM ==================== */
  function resetExam() {
    resetTimer();
    MCQS = buildShuffledMCQs();
    TRACES = generateAppliedTraces();
    state.mcqPicks = {};
    state.traceVals = {};
    state.makaliScores = {};
    state.graded = false;

    document.getElementById('exam-report').hidden = true;
    renderMCQs();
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
  renderMCQs();
  renderTraces();
  initMakali();
  setLang('ar');
  renderTimer();
  updateAnsweredCount();
})();
