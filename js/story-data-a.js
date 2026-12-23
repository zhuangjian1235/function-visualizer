/* 《变化与对应》第二版 · 情景剧场脚本（第 1–4 窗）。
   对白是依据数学史与课程目标改编的教学情景，不是历史人物原话。
   史料引文、转述与读史边界保留在每幕的“史料依据”折叠页。 */
(function () {
  'use strict';
  const F = window.FMStory = { VERSION: '3.4.0', EPISODES: {} };

  /* ============================== 第 1 窗 ============================== */
  F.EPISODES.w1 = {
    title: '泥板上的第一问',
    tagline: '函数，最初是“查到一个数”的可靠办法。',
    place: '尼普尔的书吏学校 · 泥板室',
    time: '约公元前 1800 年',
    cast: [
      { id: 'narrator', name: '旁白', role: '画外音', seal: '幕', tone: 'ink' },
      { id: 'nidintu', name: '尼丁图', role: '书吏学徒 · 虚构人物', seal: '尼', tone: 'clay' },
      { id: 'kulani', name: '库拉尼', role: '粮仓管事 · 虚构人物', seal: '库', tone: 'gold' },
      { id: 'jeanne', name: '让娜', role: '抄写员 · 虚构人物', seal: '让', tone: 'clay' },
      { id: 'oresme', name: '尼古拉·奥雷姆', role: '自然哲学家 · 历史人物', seal: '奥', tone: 'teal' }
    ],
    beats: [
      { type: 'line', who: 'narrator', visual: 'w1-tablet', text: '两河流域，尼普尔。午后的泥板室里，一个新来的书吏学徒正对着一块写满数字的泥板出神。' },
      { type: 'line', who: 'nidintu', visual: 'w1-tablet', text: '管事，平方表抄好了。左边是边长 x，右边是平方数 x²。可您要的只是一块晒场，何必造一张表？' },
      { type: 'line', who: 'kulani', visual: 'w1-tablet', text: '晒场的边长可能是 1、2、3……每换一个边长，我就想立刻知道要摊多少谷物。你得让我一眼查到。' },
      { type: 'line', who: 'nidintu', visual: 'w1-tablet', text: '您看，x＝3 这一行，右边是 9。边长是 3 的方形晒场，面积就是 9。' },
      { type: 'choice', id: 'w1-b1', kind: 'branch', visual: 'w1-tablet',
        title: '替尼丁图报数',
        prompt: '库拉尼指着边长 3 的方形晒场问：“那我要摊多少？”替尼丁图从表里报一个数。',
        options: [
          { text: '报 6：3 的两倍。', replyWho: 'kulani', reply: '6 是 3 的两倍，可方形面积不是把边长翻倍。别把“跟着变”误当成“按倍数变”。' },
          { text: '报 9：查 x＝3 那一行，平方数是 9。', correct: true, replyWho: 'nidintu', reply: '对。泥板已经把答案递到手里：输入 3，输出 9。' },
          { text: '报 12：把 3 和 9 加起来。', replyWho: 'kulani', reply: '12 是把两个不同的数硬凑在一起。表里的一行只写一个输出。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w1-tablet', text: '尼丁图还不知道什么叫“函数”。但泥板已经养成一种习惯：给定一个输入，按确定的表去查，得到唯一的输出。' },
      { type: 'line', who: 'narrator', visual: 'w1-tablet', text: '当然，这张表只对表上写出的数负责；没写的输入，它并没有许诺答案。' },
      { type: 'line', who: 'narrator', visual: 'w1-oresme', place: '巴黎 · 那瓦尔学院的书房', time: '约 1350 年', text: '三千年后，巴黎。学者奥雷姆在讨论运动时遇到另一个问题：速度每一刻都在变，怎样把它“画”出来？' },
      { type: 'line', who: 'oresme', visual: 'w1-oresme', text: '我画一条横线代表时间。对每一个时刻，竖起一条线，它的高度就是那一时刻的强度——比如运动的速度。' },
      { type: 'line', who: 'jeanne', visual: 'w1-oresme', text: '可是老师，图上的高度怎么能表示速度？图难道不是一幅形状吗？' },
      { type: 'line', who: 'oresme', visual: 'w1-oresme', text: '若我告诉你每个时刻的高度，你就知道速度怎样变化：横线管“哪一个量”，竖高管“它此刻多大”。整条曲线把一段变化一并呈现。' },
      { type: 'line', who: 'narrator', visual: 'w1-oresme', only: 'h1', text: '先不用背符号。记住两件事：表或图里，每个被允许的输入只跟一个输出配对；换一张表，允许的输入也会换。' },
      { type: 'line', who: 'oresme', visual: 'w1-oresme', only: 'review', text: '把眼光放到图上：曲线从左往右一直升高，就说函数在这一段单调递增；一直降低，就单调递减。说增减，必须带上区间。' },
      { type: 'line', who: 'narrator', visual: 'w1-oresme', only: 'uni', text: '用集合语言：设 A 是非空实数集，对每个 x∈A，按对应法则 f 都有唯一确定的 y 与之对应。定义域是 A，值域是实际取到的 y 的集合。' },
      { type: 'line', who: 'narrator', visual: 'w1-oresme', text: '奥雷姆没有写出 y＝f(x)，也没有提出今天的函数定义。但“让一个量随另一个量变化，并把对应呈现出来”，已经发生了。' },
      { type: 'demo', id: 'w1-demo', demo: 'w1-square', visual: 'w1-tablet',
        title: '随讲动画 · 给泥板一个输入',
        prompt: '先看输入 x 自动从 1 走到 5，看平方表怎样回答；再拖滑块重看。注意：每一行左边只有一个 x，右边只有一个结果。' },
      { type: 'choice', id: 'w1-check', kind: 'check', visual: 'w1-tablet',
        title: '把线索收进一句话',
        prompt: '通过刚才的查表与图示，哪一个说法最接近我们今天对“函数”的理解？',
        options: [
          { text: '输入可以随便多，输出也可以不止一个。', replyWho: 'narrator', reply: '再看一眼泥板：一行只有一个输出。函数允许不同的输入共用输出，却不许一个输入派出两个输出。' },
          { text: '只有能写成一个统一公式的对应，才配叫函数。', replyWho: 'oresme', reply: '别被形式骗了。泥板是一张表，我的图也不是公式，可它们都在记录一种确定的对应。' },
          { text: '每个被允许的输入，都对应唯一确定的输出。', correct: true, replyWho: 'oresme', reply: '对。表、图、式都只是样子；抓住的是这个“唯一输出”的约定。' },
          { text: '不同的输入不能有相同的输出。', replyWho: 'narrator', reply: '函数允许多个输入共用一个输出；例如 −2 和 2 的平方都是 4。它真正禁止的是同一个输入对应多个输出。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w1-tablet', text: '从泥板到书房，人换了，记号也还没有出现；但一条线索留了下来——寻找变化背后的确定对应。' }
    ],
    debrief: {
      title: '表与图，都收在“对应”里',
      closing: '一个输入，唯一输出。这是函数最朴素、也最要紧的底线。',
      points: ['表、图、式都能表示对应，形式不同，不改变底线的要求。', '定义域说的是：哪些输入被允许。', '值域是实际取到的输出集合，不一定等于全部可能的输出。'],
      bridge: '下一幕，笛卡尔要让“式”和“形”彼此翻译。'
    }
  };

  /* ============================== 第 2 窗 ============================== */
  F.EPISODES.w2 = {
    title: '式与形，在同一张纸上',
    tagline: '方程能画出曲线，曲线也反过来泄露方程的秘密。',
    place: '莱顿 ·《几何学》刊行后的书房',
    time: '1637 年',
    cast: [
      { id: 'narrator', name: '旁白', role: '画外音', seal: '幕', tone: 'ink' },
      { id: 'rene', name: '勒内·笛卡尔', role: '数学家、哲学家 · 历史人物', seal: '笛', tone: 'teal' },
      { id: 'gerard', name: '赫拉德', role: '制图学徒 · 虚构人物', seal: '赫', tone: 'gold' }
    ],
    beats: [
      { type: 'line', who: 'narrator', visual: 'w2-parabola', text: '莱顿，1637 年。《几何学》刚印出。年轻的制图学徒赫拉德翻着一页方程，眉头皱了起来。' },
      { type: 'line', who: 'gerard', visual: 'w2-parabola', text: '先生，您说能用一行方程代替作图。可我要画的曲线是弯的——x²、y、加加减减，怎么知道它在纸上是圆是扁？' },
      { type: 'line', who: 'rene', visual: 'w2-parabola', text: '不要把 x 和 y 只当作等待求解的数。取两条互相垂直的轴，把平面上的点记为 (x，y)。当它们满足同一个方程，这些点就连成一条曲线。' },
      { type: 'line', who: 'gerard', visual: 'w2-parabola', text: '也就是说，式子里的成对数值，就是纸上的点？' },
      { type: 'line', who: 'rene', visual: 'w2-parabola', text: '不错。几何问题能翻译成代数，代数关系也能画成图形。先看一个最简单的方程：y＝x²。每取一个 x，就有一个点 (x，x²)。' },
      { type: 'demo', id: 'w2-demo', demo: 'w2-shift', visual: 'w2-parabola',
        title: '随讲动画 · 让整条曲线搬家',
        prompt: '先看 h 自动由负到正，再拖滑块重看：y＝(x−h)² 的顶点和虚线基准怎样走？h 为正、为零、为负时，各往哪边移？' },
      { type: 'line', who: 'rene', visual: 'w2-parabola', text: '把式子写成 y＝a(x−h)²＋k。a 决定开口向上还是向下、张开得宽还是窄；h 与 k 把顶点安在 (h，k)。' },
      { type: 'line', who: 'gerard', visual: 'w2-parabola', text: '为什么是 x−h？我向右挪两个单位，写成 x²＋2 不行吗？' },
      { type: 'choice', id: 'w2-b1', kind: 'branch', visual: 'w2-parabola',
        title: '把曲线向右送两格',
        prompt: '若要把 y＝x² 的图象向右平移 2 个单位，应该怎样改写解析式？',
        options: [
          { text: 'y＝x²＋2', replyWho: 'gerard', reply: '我一开始也这么想。可它在整个式子上加 2，每个点的纵坐标都加了 2，曲线是向上抬，不是向右走。' },
          { text: 'y＝(x＋2)²', replyWho: 'rene', reply: '这是向左边走 2。看顶点：令括号为 0，x＝−2，顶点到左边去了。' },
          { text: 'y＝2x²', replyWho: 'gerard', reply: '那会把曲线拉窄，可顶点还在原点，并没有平移。' },
          { text: 'y＝(x−2)²', correct: true, replyWho: 'rene', reply: '对。原来在 x＝0 取到的 y，现在要 x＝2 才让括号里归零。同一个“输入减 2”，把整条曲线送到右边。' }
        ] },
      { type: 'line', who: 'gerard', visual: 'w2-parabola', text: '所以 a 管“长什么样”，h 和 k 管“待在哪里”。那我从图上看见顶点和开口方向，也能反过来说出式子的变化！' },
      { type: 'line', who: 'narrator', visual: 'w2-parabola', text: '从左到右看这条抛物线：在对称轴左边，它一路下降；在右边，它一路上升。图象把函数的单调性摆在了眼前，但说的时候要指明区间。' },
      { type: 'line', who: 'narrator', visual: 'w2-abs', only: 'h1', text: '再看 y＝|x|：x 取相反数时 y 相同，图象关于 y 轴对称；它在 x＝0 处折出一个尖角。同一个函数可以写成式子、列出表，也可以画出这样的 V 形图。' },
      { type: 'line', who: 'rene', visual: 'w2-review', only: 'review', text: '要把图读准，还得能从式子推回去。比如 y＝2x²−8x＋5 配方得 2(x−2)²−3，立刻读出顶点 (2，−3)、对称轴 x＝2；在相应区间上，它先减后增。' },
      { type: 'line', who: 'rene', visual: 'w2-circle', only: 'uni', text: '那方程 x²＋y²＝4 呢？它描述一个圆。x＝0 时 y＝2 或 −2：同一个输入有两个输出，所以按“y 是 x 的函数”来要求，它不合格。方程是一个关系，未必天然是函数；圆可以拆成上、下两个分支。' },
      { type: 'line', who: 'narrator', visual: 'w2-parabola', text: '式与形可以互相翻译。但翻译之前，还得检查：这个关系对每个允许的 x，是不是都只给一个 y？' },
      { type: 'choice', id: 'w2-check', kind: 'check', visual: 'w2-parabola', only: ['h1', 'review'],
        title: '读图，也读式',
        prompt: '关于函数 f(x)＝−2(x−1)²＋3，哪一句正确？',
        options: [
          { text: '开口向上，顶点是 (1，3)，最小值是 3。', replyWho: 'gerard', reply: '前面的系数是 −2，平方项被倒过来了：开口向下，顶点处取到的是最大值。' },
          { text: '开口向下，顶点是 (1，3)，在 x＝1 处取得最大值 3。', correct: true, replyWho: 'rene', reply: '对。a＝−2 说明开口向下；顶点式里 h＝1、k＝3，所以顶点 (1，3) 是最高点。' },
          { text: '开口向下，顶点是 (−1，3)。', replyWho: 'rene', reply: '再读一遍括号里的符号：是 x−1，令它为 0 得 x＝1；顶点横坐标是 1，不是 −1。' },
          { text: '它在整个实数集上单调递增。', replyWho: 'gerard', reply: '开口向下的抛物线先升后降。说单调性必须指明哪一段区间。' }
        ] },
      { type: 'choice', id: 'w2-check-uni', kind: 'check', visual: 'w2-circle', only: 'uni',
        title: '关系不一定是函数',
        prompt: '方程 x²＋y²＝4 的全部点中，能否把 y 看作 x 的函数？',
        options: [
          { text: '能，因为方程里只有 x 和 y。', replyWho: 'rene', reply: '方程里有几个字母不是判据。判据是有没有“同一个 x，对应多个 y”。' },
          { text: '不能，例如 x＝0 时 y＝±2，同一个输入对应两个输出。', correct: true, replyWho: 'rene', reply: '对。若把问题改成“能否把 x 看作 y 的函数”，还要重新检查，不能把两个方向混为一谈。' },
          { text: '能，因为图象是一条封闭曲线。', replyWho: 'gerard', reply: '图象封闭不封闭不重要。竖直线 x＝0 穿过圆时，一次就打中了两个点。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w2-circle', text: '式、表、图是三种看函数的方式。它们可以互证，却不能代替“唯一输出”的检查。' }
    ],
    debrief: {
      title: '式与形，是同一段对应的两张面孔',
      closing: '从图象读性质，从式子验证性质——来回走一趟，理解才站稳。',
      points: ['a 决定开口方向与伸缩，h、k 把顶点移到 (h，k)。', '单调性、最值、对称性：说性质时，区间和前提都不能丢。', '方程描出的关系未必是函数，唯一输出是关口。'],
      bridge: '下一幕，切线要追问“此刻有多快”。'
    }
  };

  /* ============================== 第 3 窗 ============================== */
  F.EPISODES.w3 = {
    title: '让变化靠近“此刻”',
    tagline: '一条割线越靠越近，一条曲线下的面积越切越细。',
    place: '伍尔斯索普的农舍',
    time: '1666 年',
    cast: [
      { id: 'narrator', name: '旁白', role: '画外音', seal: '幕', tone: 'ink' },
      { id: 'newton', name: '艾萨克·牛顿', role: '数学家、物理学家 · 历史人物', seal: '牛', tone: 'teal' },
      { id: 'leibniz', name: '戈特弗里德·莱布尼茨', role: '数学家、哲学家 · 历史人物', seal: '莱', tone: 'gold' }
    ],
    beats: [
      { type: 'line', who: 'narrator', visual: 'w3-secant', text: '伍尔斯索普，1666 年。瘟疫让剑桥停课，牛顿回到乡间，把注意力放在运动上：速度是“此刻”的事，可一刹那里没有时间间隔，怎么算？' },
      { type: 'line', who: 'newton', visual: 'w3-secant', text: '假如路程是 s＝t²。从 t＝1 到 t＝1＋h，这段时间的平均速度是 Δs/Δt。代入一算，得到 2＋h。' },
      { type: 'line', who: 'newton', visual: 'w3-secant', text: '别让 h 真的等于 0。让 h 越来越小，看 2＋h 往哪里去：它趋向 2。这就是 t＝1 时的瞬时速度，也是 y＝x² 在 (1，1) 处切线的斜率。' },
      { type: 'demo', id: 'w3-demo', demo: 'w3-secant', visual: 'w3-secant',
        title: '随讲动画 · 让 Q 靠近 P',
        prompt: '先看 h 自动由 1.2 收到 0.05，割线 PQ 和黄金三角形怎样一起动；再拖滑块重看。h 越小，平均变化率越来越靠近多少？' },
      { type: 'line', who: 'newton', visual: 'w3-secant', text: '几何上，P、Q 两点的连线叫割线，它的斜率是平均变化率。Q 越沿曲线靠近 P，割线越贴近 P 点处的切线；切线斜率就是导数 f′(1)＝2。' },
      { type: 'line', who: 'narrator', visual: 'w3-secant', text: '若 f′(x) 在一段区间上大于 0，曲线从左往右上升，函数在这一段单调递增；小于 0 时下降；等于 0 的地方，可能正好是山坡的顶点。' },
      { type: 'choice', id: 'w3-b1', kind: 'branch', visual: 'w3-secant',
        title: '读懂导数的符号',
        prompt: '一段滑道的坡度处处满足 f′(x)＞0。曲线从左往右的走势是？',
        options: [
          { text: '从左到右下降，函数在这一段单调递减。', replyWho: 'newton', reply: '导数为负才对应下降。这里符号是正的，说明越往右，y 在增加。' },
          { text: '从左到右上升，函数在这一段单调递增。', correct: true, replyWho: 'newton', reply: '对。导数的符号在说话：正，说明每一点的切线向上斜，函数在这一段递增。' },
          { text: '保持水平，因为导数没有给出具体数值。', replyWho: 'newton', reply: '恒等于 0 才是水平。这里只知道导数大于 0，上升的陡缓可能不同，但方向是增。' },
          { text: '先上升再下降，因为导数不能说明单调性。', replyWho: 'newton', reply: '导数符号恰恰能说明单调性。若它在某点两侧由正变负，才会出现由升转降。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w3-area', place: '汉诺威的写作间', time: '1684 年', text: '莱布尼茨从另一扇门走进同一个世界：切线之外，还有曲线下的面积。' },
      { type: 'line', who: 'leibniz', visual: 'w3-area', text: '把曲线下方的区域切成一条条竖直的窄矩形。它们的底越来越窄，面积之和却越来越接近一个确定的数——这片累积量可以精确地计算。' },
      { type: 'line', who: 'newton', visual: 'w3-area', text: '更叫人惊讶的是，两者并不是各走各的路。让 A(x) 表示从起点到 x 的曲线下面积；右端点再向右走一小段，面积增加的速率，正是曲线上这个位置的高度 f(x)。' },
      { type: 'line', who: 'leibniz', visual: 'w3-area', text: '用今天的写法，A′(x)＝f(x)，而 A(b)−A(a) 就是曲线下从 a 到 b 的面积。求累积，可以反过来用变化率。' },
      { type: 'line', who: 'narrator', visual: 'w3-secant', only: 'h1', text: '你现在不用会算这些极限。只需带走两幅图：割线越靠越近，就化身切线；矩形越切越细，就铺成面积。' },
      { type: 'line', who: 'newton', visual: 'w3-secant', only: 'review', text: '还要记住：f′(x₀)＝0 只是极值“嫌疑点”，得看左右两边的导数符号是否真的换班。由增转减才是极大，由减转增才是极小。' },
      { type: 'line', who: 'leibniz', visual: 'w3-secant', only: 'uni', text: '严格些说，f′(x₀)＝lim(h→0)[f(x₀＋h)−f(x₀)]/h。它是曲线在 x₀ 处的局部线性化系数：在足够小的邻域里，曲线几乎就是它的切线。面积则是黎曼和的极限。' },
      { type: 'choice', id: 'w3-check', kind: 'check', visual: 'w3-area',
        title: '把变化与累积接起来',
        prompt: '哪句话把“变化率”与“累积量”的关系说得最准确？',
        options: [
          { text: '切线斜率是平均变化率，定积分是瞬时速度。', replyWho: 'newton', reply: '两者说反了。平均变化率对应割线斜率；瞬时速度对应瞬时变化率；累积面积对应定积分。' },
          { text: '累积面积 A(x) 的导数 A′(x) 回到原函数 f(x)，这是微积分基本定理的核心。', correct: true, replyWho: 'leibniz', reply: '正是。微分看此刻怎样变，积分看许多小量怎样累；微积分基本定理把它们接成一座桥。' },
          { text: '曲线下面积只能靠数格子，和导数没有关系。', replyWho: 'leibniz', reply: '数格子只是早期估算。把分割无限变细，面积和的极限是定积分；它与变化率之间有微积分基本定理相连。' },
          { text: '只要区间缩短，平均变化率就一定是 0。', replyWho: 'newton', reply: '区间缩短时，割线斜率趋向切线斜率，不一定趋向 0。例如 x² 在 x＝1 附近趋向 2。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w3-area', text: '十七世纪的两个人在不同地方追问同一个问题：怎样把“越来越近”变成可以计算的语言？微积分从此有了自己的语法。' }
    ],
    debrief: {
      title: '平均走向瞬时，小量汇成累积',
      closing: '微分与积分从两端出发，最后在“累积的导数回到原函数”处相遇。',
      points: ['割线斜率在 h→0 时趋向切线斜率，这就是导数的几何意义。', '导数的正负告诉我们函数在区间上的增与减。', '把窄矩形面积求和再取极限得到定积分；A′(x)＝f(x)。'],
      bridge: '下一幕，函数不再只是一条公式：一根被拨动的弦，也来问自己的身份。'
    }
  };

  /* ============================== 第 4 窗 ============================== */
  F.EPISODES.w4 = {
    title: '一根拨响的弦，算不算函数？',
    tagline: '“函数”的名字出现了，可它的门槛该划在哪里？',
    place: '柏林 · 欧拉的写作间',
    time: '1748 年',
    cast: [
      { id: 'narrator', name: '旁白', role: '画外音', seal: '幕', tone: 'ink' },
      { id: 'euler', name: '莱昂哈德·欧拉', role: '数学家 · 历史人物', seal: '欧', tone: 'teal' },
      { id: 'lena', name: '莱娜', role: '年轻乐师 · 虚构人物', seal: '莱', tone: 'gold' }
    ],
    beats: [
      { type: 'line', who: 'narrator', visual: 'w4-string', text: '1748 年，柏林。欧拉的《无穷分析引论》刚刚出版。年轻乐师莱娜抱着一把琴，走进数学家的写作间。' },
      { type: 'line', who: 'lena', visual: 'w4-string', text: '欧拉先生，我先拨了一下这根两端固定的弦。它在 x＝0 和 x＝1 处不动，在 x＝0.5 处被提到最高。可它的形状是两条斜率不同的直线拼成的，并没有一条统一的 sin 公式。它还能叫函数吗？' },
      { type: 'line', who: 'euler', visual: 'w4-string', text: '我曾把函数说成由变量与常量组成的解析表达式。若照这个说法，像这样一段一个式子的图形，似乎有些为难。' },
      { type: 'line', who: 'lena', visual: 'w4-string', text: '可每个位置 x，都只有一个离弦位移 y 呀。比如 x＝0.25 是 0.5，x＝0.75 也是 0.5；两个位置可以一样高，但每个位置都不含糊。' },
      { type: 'line', who: 'euler', visual: 'w4-string', text: '你说到点子上了。函数首先看一个量怎样依赖另一个量；解析式只是表达它的一种方式。若每个允许的 x 都确定唯一的 y，我们就该承认它。其实我后来也把函数的范围放宽了。' },
      { type: 'choice', id: 'w4-b1', kind: 'branch', visual: 'w4-string',
        title: '两个位置一样高，违规了吗？',
        prompt: '弦上 x＝0.25 和 x＝0.75 对应同一个位移 0.5。这会破坏它作为函数的资格吗？',
        options: [
          { text: '会。函数必须一个输入配一个不同的输出。', replyWho: 'euler', reply: '那是“一一对应”，比函数的要求更严。不同的输入可以有相同的输出，多对一并不妨碍函数。' },
          { text: '会。因为图象有尖角，不是一条光滑的曲线。', replyWho: 'lena', reply: '光滑不光滑，关系到它好不好求变化率；可“是不是函数”，只看每个输入有没有唯一输出。' },
          { text: '不会。不同输入可以共用输出；只要每个输入只有唯一输出，它就仍是函数。', correct: true, replyWho: 'euler', reply: '对。这根弦在两边高度相同，并没有让任何一个 x 得到两个 y。' }
        ] },
      { type: 'demo', id: 'w4-demo', demo: 'w4-string', visual: 'w4-string',
        title: '随讲动画 · 在弦上取一点',
        prompt: '先看波峰从 0 升到 1，再让探针 x 自动从左走到右；随后拖滑块重看。两段不同的式子怎样接成同一个对应？此刻用的是哪一条分支？' },
      { type: 'line', who: 'narrator', visual: 'w4-wave', text: '把视线移到弦振动起来以后。同样一根弦，随时间起伏的位移形状也能用正弦描述：y＝A sin(ωt＋φ)。' },
      { type: 'line', who: 'euler', visual: 'w4-wave', text: 'A 控制离开平衡位置的最大距离，叫振幅；ω 管振动的快慢，周期 T＝2π/ω；φ 把波形左右挪动。比如 y＝2sin(ωt) 的周期若是 π，那么 ω＝2。' },
      { type: 'line', who: 'narrator', visual: 'w4-domain', text: '欧拉还常提醒：同一个式子，放在不同范围上，身份并不相同。y＝x² 若只许 x≥0，负半轴被裁掉；算法没变，可定义域变了。' },
      { type: 'line', who: 'lena', visual: 'w4-string', only: 'h1', text: '所以，这根折线换个写法也行：在 [0，1] 上，y＝1−|2x−1| 和两段直线表示的是同一个形状。重要的是定义域与对应法则，不是哪件“公式外衣”。' },
      { type: 'line', who: 'euler', visual: 'w4-wave', only: 'review', text: '周期、振幅、相位常一起出现。y＝A sin(ωt＋φ) 的值域是 [−A，A]（A＞0），最小正周期是 2π/ω；φ 改变图象的左右位置。看奇偶性，要结合定义域和整体对称。' },
      { type: 'line', who: 'euler', visual: 'w4-domain', only: 'uni', text: '更一般的函数，只需给定义域中每个 x 指定唯一的 y；定义域与对应法则共同决定函数。f(x)＝x²（x∈ℝ）与 g(x)＝x²（x∈[0，＋∞)）的定义域不同，不是同一个函数；陪域也要交代清楚。' },
      { type: 'choice', id: 'w4-check', kind: 'check', visual: 'w4-domain',
        title: '“式”只是函数的衣裳',
        prompt: '关于“函数”与“解析式”的关系，哪一句更准确？',
        options: [
          { text: '有解析式的才叫函数，表格和图都不算。', replyWho: 'euler', reply: '表、图、分段式都可以表示对应。解析式只是其中一种写法，并不是入场券。' },
          { text: '只要解析式一样，两个函数就一定相同。', replyWho: 'lena', reply: '还得看定义域。y＝x² 在全体实数上与只在 x≥0 上，是两个不同的函数。' },
          { text: '函数由定义域与对应法则共同确定；解析式只是表示之一。', correct: true, replyWho: 'euler', reply: '对。看函数的身份，先问“允许哪些输入”，再问“每个输入怎样对应到唯一输出”。' },
          { text: '函数必须处处光滑，不能有尖角或分段。', replyWho: 'euler', reply: '光滑是很强的额外要求。分段、尖角都不妨碍一个对应成为函数；它们会影响可导性。' }
        ] },
      { type: 'line', who: 'narrator', visual: 'w4-wave', text: '从伯努利把这个词用于数学，到欧拉把函数的范围放宽：名字只是开始，概念的边界还在移动。' }
    ],
    debrief: {
      title: '函数＝定义域＋对应法则',
      closing: '式子可以换、图可以分段，但允许的输入和唯一的输出缺一不可。',
      points: ['分段函数是一个函数，不是几个函数拼起来的“杂牌”。', '同一式子定义域不同，未必是同一个函数。', '周期性、奇偶性、最值都建立在定义域的整体结构之上。'],
      bridge: '下一幕，温度分布连一条统一的式子都没有——这还算函数吗？'
    }
  };
})();
