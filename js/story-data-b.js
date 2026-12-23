/* 《变化与对应》第二版 · 情景剧场脚本（第 5–7 窗）。 */
(function () {
  'use strict';
  const F = window.FMStory;

  /* ============================== 第 5 窗 ============================== */
  F.EPISODES.w5 = {
    title: '当温度不肯服从一条公式',
    tagline: '把“函数”从解析式的束缚里松出来。',
    place: '巴黎 · 科学院的热学研究',
    time: '1807 年',
    cast: [
      { id: 'narrator', name: '旁白', role: '画外音', seal: '幕', tone: 'ink' },
      { id: 'fourier', name: '约瑟夫·傅里叶', role: '数学家、物理学家 · 历史人物', seal: '傅', tone: 'teal' },
      { id: 'camille', name: '卡米耶', role: '青年助手 · 虚构人物', seal: '卡', tone: 'gold' },
      { id: 'dirichlet', name: '彼得·狄利克雷', role: '数学家 · 历史人物', seal: '狄', tone: 'purple' }
    ],
    beats: [
      { type: 'line', who: 'narrator', visual: 'w5-heat', text: '1807 年，巴黎。傅里叶把一篇关于热传导的长文摆到科学院面前。他关心的温度分布很普通：一块物体各处的初温高高低低，未必追得上一条统一的公式。' },
      { type: 'line', who: 'camille', visual: 'w5-heat', text: '傅里叶先生，您真的要让“任意的温度”都当作函数吗？从前的人习惯说，函数得由一个解析式统一管辖；一块区域分几段给温度，这像好几条规则拼在一起。' },
      { type: 'line', who: 'fourier', visual: 'w5-heat', text: '可热不会在人为的分段处停下。先测出区间内每一点 x 的温度 y；只要每一点都有唯一确定的温度，它就是一个依赖关系。至于用什么式子去写它，是另一回事。' },
      { type: 'line', who: 'narrator', visual: 'w5-arrows', place: '柏林 · 狄利克雷的讲义', time: '1837 年', text: '三十年后，柏林。狄利克雷在讲义里把这场争论收束成更清楚的表述。请看右侧的箭头：左边每个输入都只出发一支箭，但几支箭可以落在同一个输出上。' },
      { type: 'line', who: 'dirichlet', visual: 'w5-arrows', text: '若对区间内每一个 x，都有唯一的 y 与它对应，那么 y 就是 x 的函数。至于这种对应能否用一个统一的解析式贯穿，或者是否画成连续曲线，并不改变这一点。' },
      { type: 'demo', id: 'w5-demo', demo: 'w5-square', visual: 'w5-arrows',
        title: '随讲动画 · 多支箭落在同一处',
        prompt: '先看输入 x 自动从 −2 走到 2，观察平方对应的箭头怎样出发、在哪里会合；再拖滑块重看。哪两个不同的输入会落到同一个输出？这违反“函数”的要求吗？' },
      { type: 'choice', id: 'w5-b1', kind: 'branch', visual: 'w5-arrows',
        title: '没有统一式子的表，算不算函数？',
        prompt: '狄利克雷的讲席上，有一张写不出统一式子的表：每个允许的 x 旁，都只列了一个 y。你会怎样判断？',
        options: [
          { text: '只要每个允许的输入恰有一个输出，它就可以是函数；有没有统一公式不是门槛。', correct: true, replyWho: 'dirichlet', reply: '对。“任意对应”不是随便乱来，唯一输出仍是底线。' },
          { text: '没有一条贯穿始终的公式，就不能算函数。', replyWho: 'fourier', reply: '我也曾为表达方式苦恼；但表、图、分段式都可以表达一个确定的依赖。解析式不是函数的身份证。' },
          { text: '必须画成一条连续曲线，才算函数。', replyWho: 'dirichlet', reply: '不连续也不排除函数。函数的资格在对应，不在曲线的模样。' },
          { text: '只要不同的 x 能给出不同的 y 就行，允不允许重复不重要。', replyWho: 'camille', reply: '容我再想：函数允许多对一，但不许一对多；更不能有某个输入找不到输出。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w5-arrows', text: '“任意”常被误解成“随便”。其实规则很硬：同一个输入，不可以派出两个输出；允许的输入，也不能没有输出。' },
      { type: 'line', who: 'narrator', visual: 'w5-arrows', only: 'h1', text: '函数不一定是一条光滑的线。它可以是孤立的点、分段的两截，甚至只有一句“按某个规则对应”。判断时只问：允许的每个 x，是不是恰有一个 y？' },
      { type: 'line', who: 'dirichlet', visual: 'w5-piecewise', only: 'review', text: '复习分段函数时，要把各分支放在一起看。比如 f(x) 在 x＜0 时取 x²，在 x≥0 时取 x＋1：f(−2)＝4，f(2)＝3；值域要并起两段，单调性也要分段说明。' },
      { type: 'line', who: 'dirichlet', visual: 'w5-dirichlet', only: 'uni', text: '还可以更极端：D(x) 在 x 为有理数时取 1，在 x 为无理数时取 0。每个实数 x 都有唯一输出，所以它是函数；但它处处不连续，也画不成一条通常的连续曲线。' },
      { type: 'choice', id: 'w5-check', kind: 'check', visual: 'w5-arrows',
        title: '只留“唯一输出”这条底线',
        prompt: '下面哪一个对应仍然是一个函数？',
        options: [
          { text: '对每个实数 x，规定 y＝x²。', correct: true, replyWho: 'dirichlet', reply: '对。每个实数 x 都有唯一的平方；不同的 x 共享同一个 y，不妨碍它是函数。' },
          { text: '对每个 x≥0，把满足 y²＝x 的所有实数 y 都列出来。', replyWho: 'dirichlet', reply: 'x＞0 时会有两个 y（一正一负），一个输入派出了两个输出。它不是一个以 x 为自变量的函数。' },
          { text: '对每个正整数 x，把它的所有正因数都列出来。', replyWho: 'camille', reply: '多数正整数不止一个正因数。一个输入列出了多个输出，不是“唯一对应”。' },
          { text: '只对 x＝1 和 x＝4，规定 y＝±√x。', replyWho: 'fourier', reply: 'x＝1 时就会得到 y＝1 与 y＝−1 两个输出；只给两个输入也不行。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w5-arrows', text: '从“一个式子”到“一种对应”，函数没有被削弱，反而被看得更清楚：重要的不只有规则长什么样，还有输入、输出，以及那份唯一性。' }
    ],
    debrief: {
      title: '函数不必长成一条公式',
      closing: '任意对应不等于随便对应：每个输入恰有一个输出，这是不能松的底线。',
      points: ['表、图、分段式、文字规则都可以是函数的表示。', '多对一可以；一对多不可以；有输入没输出也不可以。', '连续、光滑是额外的性质，不是函数的入场条件。'],
      bridge: '下一幕，数学家用 ε 和 δ 把“无限接近”说得更严谨。'
    }
  };

  /* ============================== 第 6 窗 ============================== */
  F.EPISODES.w6 = {
    title: '把“无限接近”写成一句话',
    tagline: '极限只看趋向，连续要求接上；可导还要求变化率有一致的去向。',
    place: '柏林大学 · 分析学讲堂',
    time: '19 世纪 70 年代',
    cast: [
      { id: 'narrator', name: '旁白', role: '画外音', seal: '幕', tone: 'ink' },
      { id: 'weierstrass', name: '卡尔·魏尔斯特拉斯', role: '数学家 · 历史人物', seal: '魏', tone: 'teal' },
      { id: 'anna', name: '安娜', role: '听课的学生 · 虚构人物', seal: '安', tone: 'gold' }
    ],
    beats: [
      { type: 'line', who: 'narrator', visual: 'w6-hole', text: '柏林大学，19 世纪 70 年代。魏尔斯特拉斯的分析课没有炫目的图画，黑板上只有一条直线和一个被挖去的空洞。函数写作 f(x)＝(x²−1)/(x−1)。' },
      { type: 'line', who: 'anna', visual: 'w6-hole', text: '老师，x＝1 时式子没有意义，这里根本没有点。可 x 从两边靠近 1 时，y 却越来越靠近 2。一个“到不了”的地方，也能谈它趋向哪里吗？' },
      { type: 'line', who: 'weierstrass', visual: 'w6-hole', text: '可以。极限只问：当 x 从两边任意靠近 a（但不等于 a）时，f(x) 能否任意靠近同一个数 L。它不要求函数在 a 处有定义，更不要求函数值等于 L。' },
      { type: 'demo', id: 'w6-demo', demo: 'w6-hole', visual: 'w6-hole',
        title: '随讲动画 · 从两侧靠近',
        prompt: '先看 h 自动从 1.1 缩到 0.1，左右探针与虚线怎样同时靠近空心点；再拖滑块重看。x＝1−h 与 x＝1＋h 处的函数值离 2 还有多远？哪一边也不能“掉队”。' },
      { type: 'line', who: 'narrator', visual: 'w6-hole', text: '当 h 越来越小时，两边的 y 都向 2 聚拢。写下来：x→1 时 f(x)→2；但 f(1) 仍然不存在。' },
      { type: 'line', who: 'weierstrass', visual: 'w6-epsilon', text: '把“靠近”说严格，就不靠眼睛了：任意给我一个误差预算 ε＞0，我总能找出一个 δ＞0。只要 x 离 a 的距离小于 δ 且不等于 0，函数值就离 L 小于 ε。' },
      { type: 'line', who: 'anna', visual: 'w6-corner', text: '那如果图象不断开，是不是就一定光滑、一定有切线呢？' },
      { type: 'line', who: 'weierstrass', visual: 'w6-corner', text: '不一定。看 f(x)＝|x|：在 x＝0 处两边确实连在一起，但左边的斜率是 −1，右边是 ＋1，没有唯一的切线。连续只说不该有断口；可导还要求两边变化率协调。' },
      { type: 'line', who: 'narrator', visual: 'w6-area', text: '黎曼从极限转向面积：把曲线下方切成越来越窄的竖直条，求面积和的极限，得到定积分。这一步让“累积”不再只是粗略估算。' },
      { type: 'line', who: 'weierstrass', visual: 'w6-area', text: '而累积与变化在这里握手：若 F(x)＝∫ₐˣ f(t)dt，在合适的条件下，F′(x)＝f(x)。面积函数每长一点，它在 x 处的增长率，正是曲线的高度。' },
      { type: 'line', who: 'anna', visual: 'w6-hole', only: 'h1', text: '我明白了：空心点不影响极限；连续要先看有没有断口；至于可导，那是更细的问题。' },
      { type: 'line', who: 'weierstrass', visual: 'w6-area', only: 'review', text: '把三件事分清：极限只看靠近，不要求在那里有定义；连续要求极限等于函数值；可导要求左右导数相等。再比如 F(x)＝∫₀ˣ(t²＋1)dt，由微积分基本定理，F′(x)＝x²＋1。' },
      { type: 'line', who: 'weierstrass', visual: 'w6-epsilon', only: 'uni', text: '把量词顺序记牢：∀ε＞0，∃δ＞0，使 0＜|x−a|＜δ 时总有 |f(x)−L|＜ε。ε 是挑战者提出的误差预算，δ 是我们必须找出的邻域半径；先给 ε，后找 δ。' },
      { type: 'line', who: 'weierstrass', visual: 'w6-corner', only: 'uni', text: '由此可导必连续，连续未必可导。罗尔定理还要三个前提：闭区间上连续、开区间内可导、两端函数值相等；满足后，才保证区间内至少有一点的导数为 0。' },
      { type: 'choice', id: 'w6-check-h1', kind: 'check', visual: 'w6-hole', only: 'h1',
        title: '空心点不挡极限',
        prompt: '图中 f(x) 在 x＝1 处是空心点。关于 x→1 时的极限，哪一句正确？',
        options: [
          { text: '极限是 0，因为 x＝1 处没有函数值。', replyWho: 'anna', reply: '没有函数值不等于没有极限。再看两侧的 y：它们都在靠近 2。' },
          { text: '极限是 2，因为 x 从两侧靠近 1 时，y 都任意靠近 2。', correct: true, replyWho: 'weierstrass', reply: '对。极限看的是“靠近时趋向哪里”，并不要求到达，也不要求在该点有定义。' },
          { text: '极限不存在，因为左、右两侧的点没有连到 x＝1。', replyWho: 'weierstrass', reply: '两侧都趋向同一个数 2，极限就存在。那个空洞只影响函数在该点是否有定义。' }
        ] },
      { type: 'choice', id: 'w6-check-review', kind: 'check', visual: 'w6-corner', only: 'review',
        title: '连续与可导之间',
        prompt: '关于 f(x)＝|x| 在 x＝0 处，哪一句正确？',
        options: [
          { text: '连续但不可导，因为左、右两侧的变化率不同。', correct: true, replyWho: 'weierstrass', reply: '对。图象在 0 处不断开，所以连续；但左侧斜率为 −1，右侧为 ＋1，没有一致的切线斜率，所以不可导。' },
          { text: '可导但不连续。', replyWho: 'weierstrass', reply: '可导一定推出连续，这个说法本身就不可能。这里的尖角说明它不可导。' },
          { text: '既连续又可导，因为图象不断开。', replyWho: 'anna', reply: '不断开只说明连续。还要看这一点的变化率能不能统一：左右斜率不同，就没有导数。' }
        ] },
      { type: 'choice', id: 'w6-check-uni', kind: 'check', visual: 'w6-epsilon', only: 'uni',
        title: '量词的先后不能乱',
        prompt: '下列哪一句正确写出了 lim(x→a) f(x)＝L 的 ε–δ 定义？',
        options: [
          { text: '∀ε＞0，∃δ＞0，使 0＜|x−a|＜δ 时，|f(x)−L|＜ε。', correct: true, replyWho: 'weierstrass', reply: '对。先由挑战者给 ε，再找 δ；而且 0＜|x−a| 排除了 x＝a 这一点。' },
          { text: '∃δ＞0，∀ε＞0，使 0＜|x−a|＜δ 时，|f(x)−L|＜ε。', replyWho: 'weierstrass', reply: '量词顺序反了：若先固定 δ 再让 ε 任意小，通常做不到。必须是“任给 ε，存在 δ”。' },
          { text: '∀ε＞0，∃δ＞0，使 |x−a|＜δ 时，|f(x)−L|＜ε。', replyWho: 'anna', reply: '少了 0＜|x−a|。极限故意不关心 x＝a 这一点，即使那里没定义也不影响。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w6-area', text: '魏尔斯特拉斯给出的“连续却处处不可导”的例子，曾震动了“连续曲线应当大体光滑”的直觉。极限、连续、可导、积分，终于各有了清楚的边界，又彼此相连。' }
    ],
    debrief: {
      title: '靠近、接上、变化率一致，是三件事',
      closing: '极限不要求到达；连续要求接上；可导要求变化率有统一的去向。',
      points: ['空心点不阻止极限存在；极限值也不必等于函数值。', '连续不一定可导，|x| 在 0 处就是经典例子。', '定积分是面积和的极限；微积分基本定理把累积与变化连起来。'],
      bridge: '最后一幕，把七扇窗里的眼光带到现实问题面前。'
    }
  };

  /* ============================== 第 7 窗 ============================== */
  F.EPISODES.w7 = {
    title: '给现实装上一根函数的骨架',
    tagline: '选变量、写定义域、建模型、做检验，最后还要回到现实。',
    place: '市立数学史馆 · 闭馆前的展区',
    time: '今天 · 暑假的一个傍晚',
    cast: [
      { id: 'narrator', name: '旁白', role: '画外音', seal: '幕', tone: 'ink' },
      { id: 'xiaoman', name: '小满', role: '志愿讲解员 · 虚构人物', seal: '满', tone: 'gold' },
      { id: 'chen', name: '陈工', role: '来访工程师 · 虚构人物', seal: '陈', tone: 'teal' },
      { id: 'gu', name: '顾老师', role: '史馆策展人 · 虚构人物', seal: '顾', tone: 'purple' }
    ],
    beats: [
      { type: 'line', who: 'narrator', visual: 'w7-garden', text: '暑假的傍晚，市立数学史馆即将闭馆。新布好的“函数与我们”展区前，志愿讲解员小满和来访的工程师陈工，正对着一块空白展板发愁。' },
      { type: 'line', who: 'gu', visual: 'w7-garden', text: '展览最后一块展板，不如把今天遇到的真问题留下来。函数不是从天上掉下来的公式，它得替我们回答现实里的提问。' },
      { type: 'line', who: 'xiaoman', visual: 'w7-garden', text: '可是现实从不直接递给我 y＝f(x)。先有现象，还是一片散点；该从哪里下手？' },
      { type: 'line', who: 'chen', visual: 'w7-garden', text: '别急着写式子。先选“谁随谁变”，说清变量和它能取的范围；再猜一个能解释数据的模型；最后还得回到问题里，看看它算得准不准、能用到哪里。' },

      /* —— 高一新学：靠墙苗圃的二次模型 —— */
      { type: 'line', who: 'xiaoman', visual: 'w7-garden', only: 'h1', text: '社区正在改造屋顶花园。靠墙围一块矩形苗圃，只有 12 米栅栏；靠墙的一边不用栅栏。陈工，该怎样围，面积最大？' },
      { type: 'line', who: 'chen', visual: 'w7-garden', only: 'h1', text: '先设与墙垂直的边长为 x 米。画个草图：栅栏要围几条边？平行于墙的那条边，该怎样用 x 表示？' },
      { type: 'choice', id: 'w7-b1-h1', kind: 'branch', visual: 'w7-garden', only: 'h1',
        title: '把现实先翻译成变量',
        prompt: '用 12 米栅栏靠墙围矩形，与墙垂直的每条边为 x 米。平行于墙的那条边是？',
        options: [
          { text: '12−x', replyWho: 'chen', reply: '只用掉一条垂直于墙的边？栅栏要围两条垂直于墙的边，所以要从 12 里减去 2x。' },
          { text: '12−2x', correct: true, replyWho: 'chen', reply: '对。两条垂直于墙的边各用 x 米，余下的 12−2x 米就是平行于墙的那条边。' },
          { text: '6−x', replyWho: 'xiaoman', reply: '6 是把 12 平分给两条边了，可两条边各长 x，合起来是 2x。再画一遍草图看看。' },
          { text: '12/x', replyWho: 'chen', reply: '12 米是三条边的总长，不是面积。用除法会变成“另一边占总长的几分之几”，量纲也不对。' }
        ] },
      { type: 'line', who: 'xiaoman', visual: 'w7-garden', only: 'h1', text: '所以面积 A＝x(12−2x)。两条边都得是正数：x＞0，12−2x＞0，于是 0＜x＜6。' },
      { type: 'line', who: 'chen', visual: 'w7-garden', only: 'h1', text: '这就是从现实里长出来的函数。接下来不必猜，让小满拖动 x，看面积随它怎样变。' },
      { type: 'demo', id: 'w7-demo-h1', demo: 'w7-garden', visual: 'w7-garden', only: 'h1',
        title: '随讲动画 · 把苗圃围到最大',
        prompt: '先看 x 自动从 0.5 走到 5.5，金色柱和“平面俯视图”同时变化；到 x＝3 时按暂停，再拖滑块重看。A(x)＝x(12−2x) 的最大面积在哪儿取到？' },
      { type: 'line', who: 'chen', visual: 'w7-garden', only: 'h1', text: '配方得 A＝−2(x−3)²＋18。顶点 (3，18) 落在允许的范围里：与墙垂直的边 3 米，平行于墙的边 6 米，最大面积 18 平方米。' },
      { type: 'choice', id: 'w7-check-h1', kind: 'check', visual: 'w7-garden', only: 'h1',
        title: '模型给出答案，也要回到现实',
        prompt: '这块靠墙花圃的最大面积是多少平方米？',
        options: [
          { text: '12 平方米', replyWho: 'xiaoman', reply: '12 米是栅栏总长，不是面积。把 x＝3 代进 A＝x(12−2x) 再算一次。' },
          { text: '18 平方米', correct: true, replyWho: 'chen', reply: '对。x＝3 时，A＝3×(12−6)＝18。此时平行于墙的边为 6 米，三条边正好用完全部栅栏。' },
          { text: '24 平方米', replyWho: 'chen', reply: '24 是两个数相乘前没有减去 2x 的结果。注意平行于墙的边是 12−2x，不是 12。' },
          { text: '36 平方米', replyWho: 'xiaoman', reply: '36 看起来像 6×6，但 x＝6 时另一条边为 0，苗圃已经不存在了；x 必须小于 6。' }
        ] },

      /* —— 高二高三复习：热茶的指数冷却模型 —— */
      { type: 'line', who: 'xiaoman', visual: 'w7-tea', only: 'review', text: '陈工，您那杯热茶呢？刚倒出来是 85°C，室温 25°C；十分钟后降到约 52°C——温度下降得越来越慢。' },
      { type: 'line', who: 'chen', visual: 'w7-tea', only: 'review', text: '这类冷却常用指数模型 T(t)＝25＋60e^(−kt)。T 是时间 t 分钟后的温度；室温 25 是它最终趋近的底，60 是初始温差。先用 (10，52.0) 估 k。' },
      { type: 'choice', id: 'w7-b1-review', kind: 'branch', visual: 'w7-tea', only: 'review',
        title: '从一组数据估算参数',
        prompt: '由 52.0≈25＋60e^(−10k)，怎样估出 k（保留两位小数）？',
        options: [
          { text: 'k≈0.45，因为 e^(−10k) 的系数就是 k。', replyWho: 'xiaoman', reply: '52−25＝27，除以 60 得约 0.45 的是 e^(−10k)，还得取自然对数再除以 −10，才能得到 k。' },
          { text: 'e^(−10k)≈0.45，所以 k≈0.08。', correct: true, replyWho: 'chen', reply: '对。52−25＝27，27÷60＝0.45；取自然对数得 −10k≈−0.799，所以 k≈0.08（每分钟）。' },
          { text: 'k≈0.8，因为 27÷60＝0.45，再乘 2。', replyWho: 'chen', reply: '这是凑数，不是解方程。要从 e^(−10k)＝0.45 出发，两边取自然对数。' },
          { text: 'k≈52，因为温度降到 52°C。', replyWho: 'xiaoman', reply: '52 是十分钟后的温度，不是冷却速率参数。先把它代回模型里解方程。' }
        ] },
      { type: 'line', who: 'xiaoman', visual: 'w7-tea', only: 'review', text: '模型有了。可“冷却得多快”在每个时刻都不同，平均变化率还说不清第 10 分钟这一瞬间。' },
      { type: 'line', who: 'chen', visual: 'w7-tea', only: 'review', text: '那就对它求导。T′(t)＝−60k·e^(−kt)。t＝10 时，T′(10)≈−2.16 °C/分钟。负号说温度在降，绝对值说此刻大约每分钟降 2.16°C。越到后面指数越小，冷却越慢，正好和观察对上。' },
      { type: 'demo', id: 'w7-demo-review', demo: 'w7-tea', visual: 'w7-tea', only: 'review',
        title: '随讲动画 · 看冷却速度怎样变',
        prompt: '先看时间 t 自动走向 30，切线贴着曲线转平、黄金三角形逐步变样；再拖滑块重看。到 t＝10 时，瞬时冷却速度是多少？' },
      { type: 'line', who: 'xiaoman', visual: 'w7-tea', only: 'review', text: '我拖动时看到，切线越来越平。温度在下降，但降温的“劲”在变小。' },
      { type: 'choice', id: 'w7-check-review', kind: 'check', visual: 'w7-tea', only: 'review',
        title: '用模型回答“如果当时更热”',
        prompt: '若仍用 T(t)＝25＋A e^(−0.08t)，希望恰好经过 15 分钟时降到 50°C，初始温度 T(0)＝25＋A 约为？',
        options: [
          { text: '约 50°C', replyWho: 'xiaoman', reply: '50°C 是 15 分钟时的目标温度。此刻 T(15)＝25＋A·e^(−1.2)＝50，还要反解 A。' },
          { text: '约 75°C', replyWho: 'chen', reply: '把 15 分钟直接当成初始温差了。要先把 50−25＝25 除以 e^(−1.2)≈0.301，得到 A≈83。' },
          { text: '约 108°C', correct: true, replyWho: 'chen', reply: '对。25＝A e^(−1.2)，所以 A≈83.0，T(0)＝25＋A≈108°C。这里“恰好 15 分钟”很关键。' },
          { text: '约 150°C', replyWho: 'chen', reply: '再按模型算一次：A≈25×e^1.2≈83，初始温度 25＋A≈108°C；150°C 会把初始温差算得过大。' }
        ] },

      /* —— 大学衔接：药物浓度的导数与积分 —— */
      { type: 'line', who: 'xiaoman', visual: 'w7-drug', only: 'uni', text: '陈工，您带来的药物浓度检测报告上，只有一串采样点和一条拟合曲线。C(t)＝80(e^(−0.2t)−e^(−0.5t)) mg/L；这条曲线先升后降。' },
      { type: 'line', who: 'chen', visual: 'w7-drug', only: 'uni', text: '药进身体后先吸收再排出。我们关心两件事：什么时候达到峰值浓度？还有一整段时间里，身体总共暴露在多少药量下？' },
      { type: 'line', who: 'xiaoman', visual: 'w7-drug', only: 'uni', text: '前者要找变化从“升”转“降”的时刻，后者要累积曲线下的面积。' },
      { type: 'choice', id: 'w7-b1-uni', kind: 'branch', visual: 'w7-drug', only: 'uni',
        title: '峰值在哪里出现？',
        prompt: '要从模型 C(t) 求峰值时刻，最直接的方程或做法是？',
        options: [
          { text: '解 C′(t)＝0，并看导数在两侧是否由正变负。', correct: true, replyWho: 'chen', reply: '对。令 C′(t)＝0 得 e^(−0.3t)＝0.4，解得 t＝ln2.5÷0.3≈3.05 小时；两侧导数变号，才是峰值。' },
          { text: '求 ∫₀∞ C(t)dt，积分最大的地方就是峰值。', replyWho: 'chen', reply: '积分累加的是下一问的总暴露量，不是某一时刻的浓度，无法给出峰值时刻。' },
          { text: '直接解 C(t)＝0。', replyWho: 'xiaoman', reply: 'C(t)＝0 只在 t＝0 出现，而且极端时间下浓度趋于 0；峰值处浓度显然不是 0。' },
          { text: '让 t 取定义域的最大值。', replyWho: 'chen', reply: '模型的时间范围是 [0，＋∞)，峰值在中间出现。要看导数符号在何处由正转负，而不是看区间端点。' }
        ] },
      { type: 'line', who: 'chen', visual: 'w7-drug', only: 'uni', text: '而总暴露量用曲线下的面积 AUC＝∫₀∞C(t)dt 来量。把两项分别积分：∫₀∞e^(−at)dt＝1/a，得到 80(1/0.2−1/0.5)＝80×3＝240 mg·h/L。' },
      { type: 'line', who: 'xiaoman', visual: 'w7-drug', only: 'uni', text: '一个靠导数找瞬时变化和峰值，一个靠积分累积整段暴露量。它们在这个模型里连在一起。' },
      { type: 'line', who: 'chen', visual: 'w7-drug', only: 'uni', text: '但别把拟合当真理。模型假设药代过程稳定；若实测点偏离、个体有差异，预测就要打折扣。我们可以报告残差、适用范围和不确定性，也要用新数据继续检验。' },
      { type: 'demo', id: 'w7-demo-uni', demo: 'w7-drug', visual: 'w7-drug', only: 'uni',
        title: '随讲动画 · 沿浓度曲线走一遍',
        prompt: '先看时间 t 自动走向 12，金色阴影逐步累积，点走过峰值时切线由升转平再转降；再拖滑块重看。浓度 C(t) 与导数 C′(t) 的正负怎样变？峰值大约在什么时候？' },
      { type: 'choice', id: 'w7-check-uni', kind: 'check', visual: 'w7-drug', only: 'uni',
        title: '导数和积分，各回答什么？',
        prompt: '同一模型 C(t)＝80(e^(−0.2t)−e^(−0.5t)) 的曲线下面积 AUC＝∫₀∞C(t)dt 等于多少？',
        options: [
          { text: '240 mg·h/L', correct: true, replyWho: 'chen', reply: '对，是 240 mg·h/L。它累积的是浓度对时间的暴露量，不是峰值浓度。' },
          { text: '3.05 mg·h/L', replyWho: 'xiaoman', reply: '3.05 小时是峰值时刻，是导数为 0 的地方；不是曲线下面积。' },
          { text: '80 mg·h/L', replyWho: 'chen', reply: '80 只是模型前面的系数。把两项分别积分，得到 80×(1/0.2−1/0.5)＝240。' },
          { text: '160 mg·h/L', replyWho: 'chen', reply: '再检查积分：∫₀∞e^(−0.2t)dt＝5，∫₀∞e^(−0.5t)dt＝2，两者之差为 3，再乘 80 得 240。' }
        ] },

      /* —— 三档共同的落幕对话 —— */
      { type: 'line', who: 'xiaoman', visual: 'w7-garden', text: '原来列一个式子，不只是在做代数。先选变量、写定义域，模型才有现实的意思。' },
      { type: 'line', who: 'chen', visual: 'w7-garden', text: '而模型也不是现实本身。条件一变，式子就要修改；还要用数据检验，看看它能用到哪里。' },
      { type: 'line', who: 'gu', visual: 'w7-garden', text: '这一页可以上展板了：函数是我们理解世界的一种方式，也别忘了在结果旁边写清它的边界。' }
    ],
    debrief: {
      title: '从现实出发，再回到现实',
      closing: '选变量、写定义域、建模、求解、检验——每一步都在现实与数学之间往返。',
      points: ['模型先要交代变量含义与定义域，式子才有现实解释。', '导数能找瞬时变化率与峰值；定积分能累积总量。', '拟合不是证明。要报告假设、适用范围与不确定性。'],
      bridge: '七幕走完。回到证据册，看看你留下的判断与反思。'
    }
  };
})();
