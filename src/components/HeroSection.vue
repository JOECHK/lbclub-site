<template>
  <section id="home" class="hero container">
    <div class="hero-copy">
      <p class="eyebrow"><span class="dot"></span> WELCOME TO LBCLUB</p>
      <h1>写代码、折腾硬件，<br /><span class="grad">也记录一点生活。</span></h1>
      <p class="lead">
        你好，我是 Joe，一名前端开发者。这里放我的文章、项目，以及那些不务正业的折腾记录。
      </p>
      <div class="actions">
        <a class="btn btn-primary" href="#posts">看看文章 <span>→</span></a>
        <a class="btn btn-ghost" href="https://github.com/JOECHK" target="_blank" rel="noopener">
          GitHub ↗
        </a>
      </div>
      <ul class="hero-meta">
        <li><b>前端开发</b></li>
        <li><span class="sep"></span></li>
        <li><b>硬件 &amp; 串流</b></li>
        <li><span class="sep"></span></li>
        <li><b>游戏爱好者</b></li>
      </ul>
    </div>

    <div class="terminal" aria-hidden="true">
      <div class="term-top">
        <span class="term-dot"></span><span class="term-dot"></span><span class="term-dot"></span>
        <span class="term-title">lbclub ~ zsh</span>
      </div>
      <div class="term-body">
        <div class="term-line"><span class="prompt">$</span> <span class="cmd">whoami</span></div>
        <div class="term-line out">&gt; <b>Joe</b> — frontend developer</div>
        <div class="term-line"><span class="prompt">$</span> <span class="cmd">cat /etc/interests</span></div>
        <div class="term-line out">&gt; code · hardware · gaming · streaming</div>
        <div class="term-line"><span class="prompt">$</span> <span class="cmd">ping lbclub.me</span></div>
        <div class="term-line out">&gt; 64 bytes from home: time=<b>12ms</b> ttl=64</div>
        <div class="term-line"><span class="prompt">$</span> <span class="cmd">./start_fun.sh</span></div>
        <div class="term-line out">&gt; loading side quests... ready.</div>
        <div class="term-line"><span class="prompt">$</span> <span class="cursor"></span></div>
      </div>
      <div class="term-footer"><span>UTF-8</span><span>lbclub.me</span></div>
    </div>
  </section>
</template>