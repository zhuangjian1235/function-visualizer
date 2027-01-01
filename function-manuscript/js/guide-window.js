/* 学习指南 · 网页阅读版（只在「学习指南」小窗口内使用，不注册路由、不写学习记录） */
(function () {
  'use strict';
  window.FMLearnGuideHTML = function () {
    const C = window.FMContent || {};
    const version = C.VERSION || '';
    return `
<article class="learn-guide">
  <header class="lg-hero">
    <p class="lg-kicker">FIELD GUIDE / 学习指南</p>
    <h1>先选一条路，<br><em>再翻开第一页。</em></h1>
    <p class="lg-lead">这不是背定义的清单。你会跟着七段数学史，先听一个问题怎么被问出来，再用对白、随讲动画、讲解卡和小练习，把“函数”慢慢说清楚。</p>
    <div class="lg-actions">
      <a class="lg-btn lg-btn-primary" href="docs/function-learning-guide-v${version}.pdf" target="_blank" rel="noopener">打开完整版 PDF <span aria-hidden="true">↗</span></a>
      <a class="lg-btn" href="docs/function-learning-guide-v${version}.html" target="_blank" rel="noopener">打开书页版 HTML <span aria-hidden="true">↗</span></a>
    </div>
    <p class="lg-version">七幕 · 9 段随讲动画 · 34 张讲解卡 · 全部离线可用</p>
  </header>

  <nav class="lg-toc" aria-label="学习指南章节目录">
    <span class="lg-toc-label">本页目录</span>
    <button type="button" data-guide-jump="lg-route">01 选路线</button>
    <button type="button" data-guide-jump="lg-flow">02 一幕怎么走</button>
    <button type="button" data-guide-jump="lg-evidence">03 怎样算学会</button>
    <button type="button" data-guide-jump="lg-deep">04 学得更深</button>
    <button type="button" data-guide-jump="lg-faq">05 常见疑问</button>
  </nav>

  <div class="lg-body">
    <section class="lg-section" id="lg-route" aria-labelledby="lg-route-title">
      <div class="lg-sechead"><span class="lg-num" aria-hidden="true">01</span><div><p class="lg-kicker">出发前 · 先选一条路</p><h2 id="lg-route-title">同一套七幕，三种走法。</h2></div></div>
      <p class="lg-intro">不必从“最基础的”开始，选和你现在的准备最接近的一条。三条路看同一套故事，讲解的深浅、可选的工坊和提示不同；中途也可以换路线，原来的作答都还在本机，只是证据册按你当前选的路线统计。</p>
      <div class="lg-route-grid">
        <article class="lg-route lg-route-h1">
          <p class="lg-route-tag">必修 · 函数的概念与性质</p>
          <h3>高一新学</h3>
          <p class="lg-route-sub">先把“对应”看清楚</p>
          <p>从变量之间的依赖关系学起，再走到两个实数集合之间的对应。重点读第 1、2、4、5、7 幕；第 3、6 幕是观景幕，不考导数计算与 ε–δ。</p>
          <p class="lg-route-meta">建议 3–4 课时 · 先看清表、式、图说的是不是同一件事</p>
        </article>
        <article class="lg-route lg-route-review">
          <p class="lg-route-tag">复习 · 导数及其应用</p>
          <h3>高二、高三复习</h3>
          <p class="lg-route-sub">用变化率重新织网</p>
          <p>七幕全读。用第 3 幕把平均变化率接到瞬时变化率，用第 6 幕重看极限、连续与可导，再把单调性、极值、最值与定积分接回来。</p>
          <p class="lg-route-meta">建议 2–3 课时 · 七幕连成一条变化与累积的线</p>
        </article>
        <article class="lg-route lg-route-uni">
          <p class="lg-route-tag">拓展 · 衔接微积分</p>
          <h3>大学衔接</h3>
          <p class="lg-route-sub">向严格再走一步</p>
          <p>从直觉走向严格：用 ε–δ 说清极限，分清连续与可导。第 6、7 幕是重点，还会读到黎曼和、积分与累积、峰值与平均值的区别。</p>
          <p class="lg-route-meta">建议 3–4 课时 · 补足严格表述与微积分基本定理</p>
        </article>
      </div>
    </section>

    <section class="lg-section" id="lg-flow" aria-labelledby="lg-flow-title">
      <div class="lg-sechead"><span class="lg-num" aria-hidden="true">02</span><div><p class="lg-kicker">核心流程 · 一幕怎样展开</p><h2 id="lg-flow-title">八个节拍，从问题走到说清楚。</h2></div></div>
      <p class="lg-intro">不必急着把每一步都点完。看懂一处变化、合上卡片还能讲出关系，比快速走完更值。只走主线对白、随讲动画、讲解卡和选择，约 10–15 分钟一幕。</p>
      <div class="lg-steps">
        <div class="lg-step"><span class="lg-step-num" aria-hidden="true">01</span><div><h3>入景 · 先听一个问题</h3><p>读标题、时代与地点，看看人物遇到什么麻烦。比如：一块平方表，真的只是用来抄数的吗？</p></div></div>
        <div class="lg-step"><span class="lg-step-num" aria-hidden="true">02</span><div><h3>今天的一问 <span class="lg-chip">可选 · 不记进度</span></h3><p>点幕名旁的小问题，把同一关系放进取件码、阶梯水价之类的生活情境。先想一小问，卡住可展开提示；读完点“收起，继续读故事”。</p></div></div>
        <div class="lg-step"><span class="lg-step-num" aria-hidden="true">03</span><div><h3>先猜再看 <span class="lg-chip">可选 · 不计分</span></h3><p>关键动画前有 2–3 个猜测。选一个最接近自己想法的，再看动画；也可以直接跳过。猜错不要紧，它只帮你发现自己的直觉。</p></div></div>
        <div class="lg-step"><span class="lg-step-num" aria-hidden="true">04</span><div><h3>看随讲动画 · 说到哪，变到哪</h3><p>人物讲到切线，割线就在旁边收拢；讲到平移，顶点就跟着走。画面可以“停一停”，可以拖滑块，也可以回起点；注意看旁边同步变化的读数。</p></div></div>
        <div class="lg-step"><span class="lg-step-num" aria-hidden="true">05</span><div><h3>读讲解卡 · 在这里慢下来</h3><p>暖纸色的「讲」卡会先把刚才的画面翻译成人话：一句引子、三条解释、一条公式，再给一句“先收住”。读完后先合上它，试着自己复述一遍。</p></div></div>
        <div class="lg-step"><span class="lg-step-num" aria-hidden="true">06</span><div><h3>随堂小检 · 只试一次 <span class="lg-chip">不计分 · 可改选</span></h3><p>紧接讲解卡有一道小题，帮你确认刚才想的和真正学到的有没有对齐。选错会给理由，可以改选；猜对不必骄傲，说不清理由就倒回去看动画。</p></div></div>
        <div class="lg-step"><span class="lg-step-num" aria-hidden="true">07</span><div><h3>情境抉择 · 把判断放回故事</h3><p>故事发生转折时，人物会把选择交给你。读完选项再选，故事内会解释“为什么”。可以改选，也可以跳过；它不会锁住后面的情节。</p></div></div>
        <div class="lg-step"><span class="lg-step-num" aria-hidden="true">08</span><div><h3>落幕 · 收好这一页，再想练就展开工坊</h3><p>落幕卡用一句话收束概念和关系，并用问题牵到下一幕。想看自己会不会用，再展开底部的「选做工坊」：实验、分层任务、概念卡和反思都可以选做。</p></div></div>
      </div>
    </section>

    <section class="lg-section" id="lg-evidence" aria-labelledby="lg-evidence-title">
      <div class="lg-sechead"><span class="lg-num" aria-hidden="true">03</span><div><p class="lg-kicker">记录 · 不是排名</p><h2 id="lg-evidence-title">怎样算学过？看证据，不数点击。</h2></div></div>
      <p class="lg-intro">证据册把“过程”摊开给你自己看。它不排名、不公开，也不会因为你一次选错或没拖动动画就扣分。</p>
      <div class="lg-evidence">
        <article><span class="lg-evidence-mark lg-mark-a" aria-hidden="true">七</span><h3>七幕进度</h3><p>走到这一幕的落幕页，才算走完。顶栏和证据册的“/7”只数当前路线；中途关掉页面，下次回来还在原来的那一拍。</p></article>
        <article><span class="lg-evidence-mark lg-mark-g" aria-hidden="true">档</span><h3>我现在能做到 <span class="lg-chip">可选 · 不计分</span></h3><p>反思旁可以选「还卡着 / 能跟下来 / 能自己解释 / 能教别人」。只是给自己下一步的提示，不进掌握率，写不写都可以继续。</p></article>
        <article><span class="lg-evidence-mark lg-mark-r" aria-hidden="true">变</span><h3>我的变化</h3><p>前测与后测各有 4 题，对应四个维度。两次完成后，证据册会把它们并排放在一起，让你看到哪一处理解更稳、哪里还想再听一遍。分数可升可降，差值不是因果，更不是能力判决。</p></article>
        <article><span class="lg-evidence-mark lg-mark-t" aria-hidden="true">声</span><h3>学习体验回声 <span class="lg-chip">给老师看 · 非成绩</span></h3><p>12 句关于学习体验的自然陈述，1–5 分表示“有多像我”，可以只答一部分或整份跳过。保存后，你可以主动下载一份给教师的本地摘要：按注意、关联、信心、满意四个维度整理，只按已答题计，不合成总分。</p></article>
      </div>
      <p class="lg-footnote">学习记录只保存在这台设备的当前浏览器里，不上传、不需要账号。换设备或清理浏览器前，记得在「证据册」导出 JSON 备份。</p>
    </section>

    <section class="lg-section" id="lg-deep" aria-labelledby="lg-deep-title">
      <div class="lg-sechead"><span class="lg-num" aria-hidden="true">04</span><div><p class="lg-kicker">学法 · 比多点几次「继续」更重要</p><h2 id="lg-deep-title">先猜，再看；停一下，再说。</h2></div></div>
      <ol class="lg-tips">
        <li><strong>猜错也先别翻页。</strong>在心里说出“我猜它会……因为……”，再看动画怎么回答你。知道自己原来怎么想，是理解的起点。</li>
        <li><strong>看完一帧，试着说出来。</strong>不要只说“它在动”。问问自己：哪个量在变？另一个量怎样跟着变？图形哪一部分对应解析式里的哪一部分？</li>
        <li><strong>盖住讲解卡，用自己的话重讲三步。</strong>讲不顺的那一步，就是你该回去重看的那一帧；“好像懂了”不算，能用例子说清才算。</li>
        <li><strong>工坊只挑一题做到底。</strong>需要提示不丢人，订正后答对同样值得记下“支持下掌握”。把七幕都点一遍，不如把一处真弄懂。</li>
      </ol>
    </section>

    <section class="lg-section" id="lg-faq" aria-labelledby="lg-faq-title">
      <div class="lg-sechead"><span class="lg-num" aria-hidden="true">05</span><div><p class="lg-kicker">遇到问题 · 先看这里</p><h2 id="lg-faq-title">四个常见疑问。</h2></div></div>
      <div class="lg-faq">
        <details><summary>答错了会扣分、会锁住下一幕吗？</summary><p>不会。情境抉择、随堂小检和先猜再看都不扣分，答错会给理由，可以改选、跳过或继续听。七幕进度只看你有没有走到落幕页；需要提高掌握证据，可以自己决定要不要再做选做工坊。</p></details>
        <details><summary>中途退出，下次从哪里回来？</summary><p>点顶栏「七幕」可以回到当前路线正在读的那一幕，主页的戏单也会标出当前幕。学习记录在现在这台设备的浏览器里，下次打开同一个入口会接着来。</p></details>
        <details><summary>不想看长动画，或想再看一遍怎么办？</summary><p>随讲动画有「停一停」「回到起点」，也可以拖滑块自己找某一帧。若系统或网页偏好里开启了减弱动态效果，动画会直接呈现终帧，仍可拖动重看。</p></details>
        <details><summary>能打印或离线带走吗？</summary><p>可以。上方的按钮能打开排版好的 10 页 PDF 或书页版 HTML；整个网站与指南也能一起离线使用，不依赖在线字体或第三方服务。完整版还包含给家长与教师的课堂节奏、评价阅读和隐私说明。</p></details>
      </div>
      <div class="lg-end"><div><p class="lg-kicker">准备好了吗</p><p><strong>挑一条路线，先听人物把问题问出来。</strong><br>函数，不是一天发明的。你的问题，可以从今天开始。</p></div><button type="button" class="lg-btn lg-btn-primary" data-guide-close>回到页面，选一条路线 <span aria-hidden="true">→</span></button></div>
      <p class="lg-endversion">《变化与对应·函数思想史稿》教学原型 v${version} · 2027.01</p>
    </section>
  </div>
</article>`;
  };
})();
