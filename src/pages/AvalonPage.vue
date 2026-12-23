<script setup lang="ts">
import { computed, ref } from 'vue'
import type { RoleId } from '../avalon/engine'
import { ROLE_ART } from '../avalon/roleArt'

type Camp = 'good' | 'evil'

interface PlayerRow {
  players: number
  good: number
  evil: number
  sizes: number[]
  doubleRound?: number
}

interface Role {
  id: RoleId
  no: string
  name: string
  en: string
  camp: Camp
  ability: string
  tip: string
}

const playerRows: PlayerRow[] = [
  { players: 5, good: 3, evil: 2, sizes: [2, 3, 2, 3, 3] },
  { players: 6, good: 4, evil: 2, sizes: [2, 3, 4, 3, 4] },
  { players: 7, good: 4, evil: 3, sizes: [2, 3, 3, 4, 4], doubleRound: 4 },
  { players: 8, good: 5, evil: 3, sizes: [3, 4, 4, 5, 5], doubleRound: 4 },
  { players: 9, good: 6, evil: 3, sizes: [3, 4, 4, 5, 5], doubleRound: 4 },
  { players: 10, good: 6, evil: 4, sizes: [3, 4, 4, 5, 5], doubleRound: 4 },
]

const roles: Role[] = [
  {
    id: 'merlin',
    no: '01',
    name: '梅林',
    en: 'MERLIN',
    camp: 'good',
    ability: '能看到所有坏人——包括莫甘娜和奥伯伦——但看不见莫德雷德。',
    tip: '悄悄带路，别让刺客盯上你。',
  },
  {
    id: 'percival',
    no: '02',
    name: '派西维尔',
    en: 'PERCIVAL',
    camp: 'good',
    ability: '开局能看到梅林和莫甘娜两个候选人，但分不清谁是谁。',
    tip: '保护真梅林，也提防假扮梅林的莫甘娜。',
  },
  {
    id: 'servant',
    no: '03',
    name: '平民',
    en: 'SERVANT',
    camp: 'good',
    ability: '没有开局信息，也不知道任何人的身份。',
    tip: '靠发言、投票和任务记录找线索；永远只能出成功。',
  },
  {
    id: 'morgana',
    no: '04',
    name: '莫甘娜',
    en: 'MORGANA',
    camp: 'evil',
    ability: '在派西维尔的眼里，她和梅林是两个分不清的候选人。梅林仍能看见她。',
    tip: '伪装成梅林，把好人带偏。',
  },
  {
    id: 'mordred',
    no: '05',
    name: '莫德雷德',
    en: 'MORDRED',
    camp: 'evil',
    ability: '梅林看不见他；其他坏人认识他（奥伯伦除外）。',
    tip: '藏在阴影里，是坏人最大的信息优势。',
  },
  {
    id: 'oberon',
    no: '06',
    name: '奥伯伦',
    en: 'OBERON',
    camp: 'evil',
    ability: '看不见其他坏人，其他坏人也看不见他；但梅林能看见他。',
    tip: '独来独往的坏人，只能靠自己找队友。',
  },
  {
    id: 'minion',
    no: '07',
    name: '士兵',
    en: 'MINION',
    camp: 'evil',
    ability: '认识其他坏人（奥伯伦除外），可以出成功或失败。',
    tip: '普通爪牙，最容易混进好人的队伍。',
  },
  {
    id: 'assassin',
    no: '08',
    name: '刺客',
    en: 'ASSASSIN',
    camp: 'evil',
    ability: '三次任务成功后，与坏人商议并指认梅林。',
    tip: '猜中梅林，坏人立刻翻盘。原版独立角色。',
  },
]

const roleFilters: { value: 'all' | Camp; label: string; count: number }[] = [
  { value: 'all', label: '全部', count: 8 },
  { value: 'good', label: '好人阵营', count: 3 },
  { value: 'evil', label: '坏人阵营', count: 5 },
]

const selectedPlayers = ref(5)
const selectedRow = computed(
  () => playerRows.find((row) => row.players === selectedPlayers.value) ?? playerRows[0],
)
const roleFilter = ref<'all' | Camp>('all')
const visibleRoles = computed(() =>
  roleFilter.value === 'all' ? roles : roles.filter((role) => role.camp === roleFilter.value),
)

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <div class="avalon-page">
    <header class="avalon-bar">
      <div class="container avalon-bar-inner">
        <a class="avalon-brand" href="#home" aria-label="返回 LBCLUB 首页">
          <span class="brand-mark">LB</span>
          <span class="avalon-brand-text">LBCLUB<small>// 桌游角</small></span>
        </a>

        <nav class="avalon-nav" aria-label="规则手册目录">
          <button type="button" @click="scrollToId('avalon-intro')">入门</button>
          <button type="button" @click="scrollToId('avalon-flow')">流程</button>
          <button type="button" @click="scrollToId('avalon-table')">人数表</button>
          <button type="button" @click="scrollToId('avalon-roles')">角色</button>
          <button type="button" @click="scrollToId('avalon-tips')">避坑</button>
        </nav>

        <a class="avalon-back" href="#boardgames">← 返回桌游角</a>
      </div>
    </header>

    <main>
      <section class="avalon-hero container">
        <div class="avalon-hero-copy">
          <p class="section-index">BOARD GAMES / 01</p>
          <p class="avalon-overline">THE RESISTANCE: AVALON</p>
          <h1>阿瓦隆<span>规则手册</span></h1>
          <p class="avalon-lead">
            亚瑟王传说里的 <strong>5–10 人</strong>隐藏身份社交推理。没有主持人，没有淘汰：
            用发言、投票和一点点演技，决定谁能坐到圆桌边。
          </p>
          <div class="avalon-hero-actions">
            <button class="btn btn-primary" type="button" @click="scrollToId('avalon-intro')">
              从头看起 <span>↓</span>
            </button>
            <a
              class="btn btn-ghost"
              href="https://avalon-game.com/zh-cn/"
              target="_blank"
              rel="noopener noreferrer"
            >
              上参考站试一局 <span>↗</span>
            </a>
          </div>
          <dl class="avalon-stats">
            <div><dt>人数</dt><dd>5–10<small>人</small></dd></div>
            <div><dt>一局</dt><dd>20–30<small>分钟</small></dd></div>
            <div><dt>胜负</dt><dd>3<small>次任务</small></dd></div>
            <div><dt>图鉴</dt><dd>8<small>个角色</small></dd></div>
          </dl>
        </div>

        <div class="avalon-emblem" aria-hidden="true">
          <img class="avalon-hero-portrait avalon-hero-portrait--merlin" :src="ROLE_ART.merlin" alt="" />
          <img class="avalon-hero-portrait avalon-hero-portrait--morgana" :src="ROLE_ART.morgana" alt="" />
          <img class="avalon-hero-portrait avalon-hero-portrait--assassin" :src="ROLE_ART.assassin" alt="" />
          <span class="avalon-emblem-orbit"></span>
          <span class="avalon-emblem-orbit orbit-two"></span>
          <span class="avalon-emblem-core">
            <small>THE RESISTANCE</small>
            <b>AVALON</b>
            <i>ROUND TABLE</i>
          </span>
          <span v-for="seat in 5" :key="seat" class="avalon-emblem-seat" :style="{ '--seat': seat - 1 }"></span>
        </div>
      </section>

      <section id="avalon-intro" class="avalon-section container">
        <header class="avalon-sec-head">
          <div>
            <p class="section-index">01 / QUICK START</p>
            <h2>一分钟看懂</h2>
          </div>
          <p class="avalon-sec-note">第一次听阿瓦隆？先记住这四步。</p>
        </header>

        <div class="avalon-step-grid">
          <article class="avalon-step">
            <span class="avalon-step-no">STEP 01</span>
            <h3>拿身份 · 分阵营</h3>
            <p>5–10 人围坐，秘密抽取角色。好人要完成 3 次任务；坏人要破坏 3 次任务，或者找出梅林。</p>
          </article>
          <article class="avalon-step">
            <span class="avalon-step-no">STEP 02</span>
            <h3>组队 · 投票</h3>
            <p>队长按人数表提名队伍，所有人投票。赞成票超过半数才通过，平票算否决，换队长重提。</p>
          </article>
          <article class="avalon-step">
            <span class="avalon-step-no">STEP 03</span>
            <h3>任务 · 出牌</h3>
            <p>只有队员秘密出「成功」或「失败」。好人只能出成功，坏人可以二选一。通常 1 张失败牌就让该次任务失败。</p>
          </article>
          <article class="avalon-step">
            <span class="avalon-step-no">STEP 04</span>
            <h3>终局 · 刺杀</h3>
            <p>先累计 3 次任务成功，还不一定是赢家：还要过刺杀梅林这一关。三次失败则坏人直接赢。</p>
          </article>
        </div>

        <div class="avalon-win-grid">
          <article class="avalon-win-card avalon-win-good">
            <p class="avalon-win-label">GOOD · 好人阵营</p>
            <h3>3 次任务成功<br /><span>且梅林没被刺杀</span></h3>
            <p>任务成功达到三次只是拿到终局门票。刺杀阶段若梅林被正确指认，坏人翻盘。</p>
          </article>
          <article class="avalon-win-card avalon-win-evil">
            <p class="avalon-win-label">EVIL · 坏人阵营</p>
            <h3>3 次任务失败<br /><span>或刺杀梅林</span></h3>
            <p>三次任务失败立即获胜；三次任务成功后，刺客（或邪恶阵营）指认梅林——猜中，坏人也获胜。</p>
          </article>
        </div>
      </section>

      <section id="avalon-flow" class="avalon-section container">
        <header class="avalon-sec-head">
          <div>
            <p class="section-index">02 / GAME FLOW</p>
            <h2>一局怎么走</h2>
          </div>
          <p class="avalon-sec-note">按顺序记住四个阶段：组队 → 出牌 → 轮转 → 刺杀。</p>
        </header>

        <ol class="avalon-flow">
          <li>
            <span class="avalon-flow-no">01</span>
            <div class="avalon-flow-body">
              <h3>队长组队，全员投票</h3>
              <p>队长按人数表提名任务队员。所有玩家（包括队长）都要投票：<strong>赞成票必须超过半数</strong>才通过；平票视为否决。</p>
              <small>被否决不算任务失败：队长顺时针换成下一位，重新提名同一轮任务。原版连续 5 次否决，坏人立即获胜；参考站线上版是 4 次否决后，第 5 位队长直接派队。</small>
            </div>
          </li>
          <li>
            <span class="avalon-flow-no">02</span>
            <div class="avalon-flow-body">
              <h3>只有队员，秘密出牌</h3>
              <p>通过组队投票的队员各自秘密提交「成功」或「失败」牌。好人只能出成功；坏人可以出成功或失败。公布结果时只公开成功或失败，不公开谁出了什么。</p>
              <small>通常 1 张失败牌就让任务失败。例外：7–10 人局的第 4 次任务需要 2 张失败牌才失败，只有 1 张失败牌仍算成功。</small>
            </div>
          </li>
          <li>
            <span class="avalon-flow-no">03</span>
            <div class="avalon-flow-body">
              <h3>公布结果，轮换队长</h3>
              <p>队长标记顺时针交给下一位，继续「组队投票 → 任务出牌」。任意一方累计 3 次任务成功或 3 次任务失败，游戏进入终局；最多进行 5 次任务。</p>
            </div>
          </li>
          <li>
            <span class="avalon-flow-no">04</span>
            <div class="avalon-flow-body">
              <h3>三次任务成功，还要刺杀梅林</h3>
              <p>好人累计 3 次任务成功后，进入刺杀阶段：原版由刺客和坏人同伴商议，指认一名玩家为梅林。猜中，坏人获胜；猜错，好人获胜。</p>
              <small>参考站的线上版由邪恶阵营共同执行刺杀。没有梅林的变体不进入刺杀阶段，三次任务成功即好人获胜。</small>
            </div>
          </li>
        </ol>
      </section>

      <section id="avalon-table" class="avalon-section container">
        <header class="avalon-sec-head">
          <div>
            <p class="section-index">03 / MISSION SIZES</p>
            <h2>任务人数表</h2>
          </div>
          <p class="avalon-sec-note">每组数字对应当前任务需要几名队员。选个人数看看。</p>
        </header>

        <div class="avalon-table-panel">
          <div class="avalon-picker" role="group" aria-label="选择玩家人数">
            <span>选择人数</span>
            <button
              v-for="row in playerRows"
              :key="row.players"
              type="button"
              class="avalon-pick"
              :class="{ active: selectedPlayers === row.players }"
              :aria-pressed="selectedPlayers === row.players"
              @click="selectedPlayers = row.players"
            >
              {{ row.players }} 人
            </button>
          </div>

          <p class="avalon-pick-summary">
            <strong>{{ selectedPlayers }} 人局</strong>
            <span>好人 {{ selectedRow.good }} / 坏人 {{ selectedRow.evil }}</span>
            <span>任务人数 {{ selectedRow.sizes.join(' → ') }}</span>
          </p>

          <div class="avalon-table-scroll">
            <table class="mission-table">
              <caption class="avalon-sr">
                5 到 10 人局的任务人数表
              </caption>
              <thead>
                <tr>
                  <th scope="col">玩家人数</th>
                  <th scope="col">好人 / 坏人</th>
                  <th scope="col">任务 1</th>
                  <th scope="col">任务 2</th>
                  <th scope="col">任务 3</th>
                  <th scope="col">任务 4</th>
                  <th scope="col">任务 5</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in playerRows"
                  :key="row.players"
                  :class="{ active: selectedPlayers === row.players }"
                >
                  <th scope="row">{{ row.players }} 人</th>
                  <td>{{ row.good }} / {{ row.evil }}</td>
                  <td v-for="(size, index) in row.sizes" :key="index">
                    {{ size }}<sup v-if="row.doubleRound === index + 1">*</sup>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p class="avalon-footnote">
            <strong>*</strong> 7–10 人局的第 4 次任务：需要 <strong>2 张失败牌</strong>才失败；只有 1 张失败牌仍算任务成功。
          </p>
        </div>
      </section>

      <section id="avalon-roles" class="avalon-section container">
        <header class="avalon-sec-head">
          <div>
            <p class="section-index">04 / ROLES</p>
            <h2>经典角色图鉴</h2>
          </div>
          <p class="avalon-sec-note">知道你是谁，更要知道别人可能看到什么。</p>
        </header>

        <div class="avalon-role-tools">
          <div class="avalon-role-filters" role="group" aria-label="按阵营筛选角色">
            <button
              v-for="item in roleFilters"
              :key="item.value"
              type="button"
              class="avalon-role-filter"
              :class="{ active: roleFilter === item.value }"
              :aria-pressed="roleFilter === item.value"
              @click="roleFilter = item.value"
            >
              {{ item.label }} <span>{{ item.count }}</span>
            </button>
          </div>
          <p class="avalon-role-count">当前显示 {{ visibleRoles.length }} 个角色</p>
        </div>

        <div class="avalon-role-grid">
          <article
            v-for="role in visibleRoles"
            :key="role.name"
            class="avalon-role-card"
            :class="role.camp === 'good' ? 'is-good' : 'is-evil'"
          >
            <div class="avalon-role-meta">
              <span class="avalon-camp">{{ role.camp === 'good' ? 'GOOD · 好人' : 'EVIL · 坏人' }}</span>
              <span class="avalon-role-no">{{ role.no }}</span>
            </div>
            <figure class="avalon-role-portrait">
              <img :src="ROLE_ART[role.id]" :alt="role.name + '角色肖像'" />
              <figcaption aria-hidden="true">{{ role.en }}</figcaption>
            </figure>
            <h3>{{ role.name }} <span>{{ role.en }}</span></h3>
            <p class="avalon-role-ability">{{ role.ability }}</p>
            <p class="avalon-role-tip">→ {{ role.tip }}</p>
          </article>
        </div>
      </section>

      <section id="avalon-setup" class="avalon-section container">
        <header class="avalon-sec-head">
          <div>
            <p class="section-index">05 / FIRST GAME</p>
            <h2>第一局这么开</h2>
          </div>
          <p class="avalon-sec-note">从最经典的 5 人配置开始，不用急着加扩展。</p>
        </header>

        <div class="avalon-setup-grid">
          <article class="avalon-setup-card">
            <p class="avalon-setup-label">5-PLAYER SETUP · 新手推荐</p>
            <h3>五个人，就可以开一桌。</h3>
            <div class="avalon-setup-camps">
              <div>
                <span>GOOD · 好人 3</span>
                <strong>梅林 · 派西维尔 · 平民</strong>
              </div>
              <div>
                <span>EVIL · 坏人 2</span>
                <strong>莫甘娜 · 莫德雷德</strong>
              </div>
            </div>
            <p class="avalon-setup-note">
              参考站推荐配置（无独立刺客，三次任务成功后由邪恶阵营执行刺杀）。先熟悉组队、投票和任务，再慢慢加角色。
            </p>
          </article>

          <article class="avalon-setup-checklist">
            <h3>开局前，先说好这四件事</h3>
            <ul>
              <li>第一次先玩 5 人局，不加湖中仙女、神剑等扩展。</li>
              <li>角色牌只给自己看；发言可以骗人，但不能亮牌。</li>
              <li>新手拿到梅林：别一上来就点出所有坏人，用投票和理由悄悄带队。</li>
              <li>记住：发言、投票和任务结果都是信息，任务成功不等于全员好人。</li>
            </ul>
          </article>
        </div>
      </section>

      <section id="avalon-tips" class="avalon-section container">
        <header class="avalon-sec-head">
          <div>
            <p class="section-index">06 / TRAPS</p>
            <h2>新手别踩这些坑</h2>
          </div>
          <p class="avalon-sec-note">第一次开桌，最容易在这儿吵起来。</p>
        </header>

        <div class="avalon-tip-grid">
          <article class="avalon-tip-card">
            <span>01</span>
            <h3>任务成功 ≠ 队里全是好人</h3>
            <p>坏人可以故意出「成功」来换取信任。任务成功只说明失败牌不够，不说明队员身份。</p>
          </article>
          <article class="avalon-tip-card">
            <span>02</span>
            <h3>平票算否决，不是通过</h3>
            <p>必须严格超过半数同意。比如 6 人局需要 4 票同意，3 票对 3 票就是否决。</p>
          </article>
          <article class="avalon-tip-card">
            <span>03</span>
            <h3>第 4 次任务的双失败规则</h3>
            <p>7–10 人局的第 4 次任务要有 2 张失败牌才失败；只有 1 张失败牌，任务仍然成功。</p>
          </article>
          <article class="avalon-tip-card">
            <span>04</span>
            <h3>三次成功还不是终局</h3>
            <p>只要游戏里有梅林，就要过刺杀这一关。梅林藏得太明显，好人也可能被翻盘。</p>
          </article>
          <article class="avalon-tip-card">
            <span>05</span>
            <h3>梅林看不见莫德雷德</h3>
            <p>没被梅林点名的，不一定就是好人——这正是莫德雷德最危险的地方。</p>
          </article>
          <article class="avalon-tip-card">
            <span>06</span>
            <h3>被否决不是任务失败</h3>
            <p>它只让队长换人重提，不改变任务的成功或失败次数，别把两件事记混了。</p>
          </article>
        </div>
      </section>

      <section class="avalon-source container">
        <div class="avalon-source-card">
          <p class="avalon-source-label">RULES SOURCE / 规则出处</p>
          <div class="avalon-source-links">
            <a href="https://avalon-game.com/zh-cn/wiki/rules/" target="_blank" rel="noopener noreferrer">
              阿瓦隆规则与玩法 ↗
            </a>
            <a href="https://avalon-game.com/zh-cn/wiki/roles/" target="_blank" rel="noopener noreferrer">
              全部角色 ↗
            </a>
            <a href="https://avalon-game.com/zh-cn/" target="_blank" rel="noopener noreferrer">
              avalon-game.com ↗
            </a>
          </div>
          <p class="avalon-source-note">
            本页按参考站中文站整理。该站线上版和原版桌游略有不同：同一任务连续 4 次否决后，第 5 位队长直接派队（原版为 5 次否决后坏人获胜）；刺杀由邪恶阵营处理（原版为独立刺客）。线下开局前，请先约定采用哪套规则。
          </p>
        </div>
      </section>
    </main>

    <footer class="avalon-footer">
      <div class="container avalon-footer-inner">
        <span>© 2026 LBCLUB · 桌游角</span>
        <a href="#boardgames">← 返回桌游角</a>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.avalon-page {
  min-height: 100vh;
}

.avalon-page :focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}

.avalon-bar {
  position: sticky;
  top: 0;
  z-index: 50;
  border-bottom: 1px solid var(--line-soft);
  background: rgba(10, 12, 15, .84);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.avalon-bar-inner {
  display: flex;
  align-items: center;
  gap: 24px;
  height: 66px;
}

.avalon-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avalon-brand-text {
  display: flex;
  flex-direction: column;
  font-size: 14px;
  font-weight: 800;
  letter-spacing: .04em;
  line-height: 1.15;
}

.avalon-brand-text small {
  color: var(--muted);
  font-family: var(--mono);
  font-size: 9px;
  font-weight: 400;
  letter-spacing: .12em;
}

.avalon-nav {
  display: flex;
  align-items: center;
  gap: 22px;
  margin-left: auto;
}

.avalon-nav button {
  padding: 4px 0;
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: color .2s;
}

.avalon-nav button:hover {
  color: var(--accent);
}

.avalon-back {
  color: var(--accent);
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: .04em;
  white-space: nowrap;
}

.avalon-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) 340px;
  align-items: center;
  gap: 56px;
  padding-top: 88px;
  padding-bottom: 76px;
}

.avalon-overline {
  margin: 0 0 14px;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 12px;
  letter-spacing: .2em;
}

.avalon-hero h1 {
  margin: 0 0 26px;
  font-size: clamp(56px, 9vw, 110px);
  font-weight: 800;
  letter-spacing: -.06em;
  line-height: .94;
}

.avalon-hero h1 span {
  display: block;
  margin-top: 16px;
  color: var(--accent);
  font-family: var(--mono);
  font-size: clamp(20px, 2.4vw, 30px);
  font-weight: 500;
  letter-spacing: .16em;
}

.avalon-lead {
  max-width: 600px;
  margin: 0 0 30px;
  color: #b9c3cd;
  font-size: 17px;
}

.avalon-lead strong {
  color: var(--text);
}

.avalon-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.avalon-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
  margin: 40px 0 0;
  padding-top: 22px;
  border-top: 1px solid var(--line);
}

.avalon-stats dt {
  margin-bottom: 4px;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: .14em;
}

.avalon-stats dd {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -.02em;
}

.avalon-stats small {
  margin-left: 4px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 400;
}

.avalon-emblem {
  position: relative;
  display: grid;
  place-items: center;
  justify-self: center;
  width: min(100%, 340px);
  aspect-ratio: 1;
}

.avalon-emblem::before {
  content: "";
  position: absolute;
  width: 84%;
  height: 84%;
  border: 1px solid rgba(226, 183, 102, .15);
  border-radius: 50%;
  box-shadow: 0 0 90px rgba(226, 183, 102, .08);
}

.avalon-emblem-orbit {
  position: absolute;
  width: 92%;
  height: 92%;
  border: 1px dashed rgba(226, 183, 102, .26);
  border-radius: 50%;
  animation: avalon-orbit 55s linear infinite;
}

.avalon-emblem-orbit.orbit-two {
  width: 66%;
  height: 66%;
  border-color: rgba(255, 255, 255, .12);
  animation-direction: reverse;
  animation-duration: 75s;
}

.avalon-emblem-core {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 168px;
  height: 168px;
  border: 1px solid #344336;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 30%, #1c2a20, #0c110e 75%);
  box-shadow: inset 0 0 40px rgba(226, 183, 102, .05), 0 0 50px rgba(226, 183, 102, .08);
}

.avalon-emblem-core small,
.avalon-emblem-core i {
  color: var(--muted);
  font-family: var(--mono);
  font-size: 8px;
  font-style: normal;
  letter-spacing: .14em;
}

.avalon-emblem-core b {
  margin: 8px 0;
  color: var(--accent);
  font-size: 28px;
  letter-spacing: .08em;
}

.avalon-emblem-seat {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 13px;
  height: 13px;
  margin: -6.5px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 14px rgba(226, 183, 102, .5);
  transform: rotate(calc(var(--seat) * 72deg)) translateY(-145px) rotate(calc(var(--seat) * -72deg));
}

.avalon-emblem-seat:nth-of-type(2n) {
  background: #ff8f8f;
  box-shadow: 0 0 14px rgba(255, 143, 143, .45);
}

@keyframes avalon-orbit {
  to { transform: rotate(360deg); }
}

.avalon-section {
  padding-top: 82px;
  scroll-margin-top: 66px;
}

.avalon-sec-head {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 30px;
  padding-top: 22px;
  border-top: 1px solid var(--line-soft);
}

.avalon-sec-head h2 {
  margin: 0;
  font-size: clamp(28px, 3.8vw, 42px);
  font-weight: 800;
  letter-spacing: -.025em;
}

.avalon-sec-note {
  max-width: 420px;
  margin: 0;
  color: var(--muted);
  font-size: 14px;
  text-align: right;
}

.avalon-step-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.avalon-step {
  min-height: 220px;
  padding: 24px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: linear-gradient(180deg, var(--panel), rgba(18, 22, 27, .55));
  transition: border-color .25s, transform .25s;
}

.avalon-step:hover {
  border-color: rgba(226, 183, 102, .35);
  transform: translateY(-3px);
}

.avalon-step-no {
  color: var(--accent);
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: .14em;
}

.avalon-step h3 {
  margin: 42px 0 10px;
  font-size: 19px;
}

.avalon-step p {
  margin: 0;
  color: var(--muted);
  font-size: 13.5px;
}

.avalon-win-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 14px;
}

.avalon-win-card {
  position: relative;
  overflow: hidden;
  padding: 30px 32px;
  border: 1px solid;
  border-radius: var(--radius);
}

.avalon-win-good {
  --camp: var(--accent);
  border-color: rgba(226, 183, 102, .24);
  background: linear-gradient(120deg, rgba(226, 183, 102, .08), var(--panel) 68%);
}

.avalon-win-evil {
  --camp: #ff9a9a;
  border-color: rgba(255, 154, 154, .22);
  background: linear-gradient(120deg, rgba(255, 154, 154, .07), var(--panel) 68%);
}

.avalon-win-label {
  margin: 0 0 10px;
  color: var(--camp);
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: .14em;
}

.avalon-win-card h3 {
  margin: 0 0 10px;
  font-size: clamp(24px, 3vw, 32px);
  line-height: 1.25;
  letter-spacing: -.02em;
}

.avalon-win-card h3 span {
  color: var(--camp);
}

.avalon-win-card p:last-child {
  margin: 0;
  color: var(--muted);
  font-size: 13.5px;
}

.avalon-flow {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.avalon-flow li {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 16px;
  padding: 24px 28px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
}

.avalon-flow-no {
  color: var(--accent);
  font-family: var(--mono);
  font-size: 21px;
  letter-spacing: .04em;
}

.avalon-flow-body h3 {
  margin: 0 0 8px;
  font-size: 20px;
}

.avalon-flow-body p {
  margin: 0 0 8px;
  color: #b8c2cc;
  font-size: 14.5px;
}

.avalon-flow-body p strong {
  color: var(--text);
}

.avalon-flow-body small {
  display: block;
  padding-left: 12px;
  border-left: 2px solid var(--line);
  color: var(--muted);
  font-size: 12.5px;
}

.avalon-table-panel {
  padding: 24px 26px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
}

.avalon-picker {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.avalon-picker > span {
  margin-right: 6px;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: .1em;
}

.avalon-pick,
.avalon-role-filter {
  padding: 6px 14px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: rgba(255, 255, 255, .02);
  color: #b9c3cd;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: border-color .2s, color .2s, background .2s;
}

.avalon-pick:hover,
.avalon-role-filter:hover {
  border-color: #46515e;
  color: var(--text);
}

.avalon-pick.active,
.avalon-role-filter.active {
  border-color: var(--accent);
  background: var(--accent);
  color: #0a0c0f;
  font-weight: 700;
}

.avalon-pick-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin: 16px 0;
  font-family: var(--mono);
  font-size: 12px;
  color: var(--muted);
}

.avalon-pick-summary strong {
  color: var(--accent);
}

.avalon-table-scroll {
  overflow-x: auto;
}

.mission-table {
  width: 100%;
  min-width: 660px;
  border-collapse: collapse;
  font-size: 14px;
  text-align: center;
}

.mission-table th,
.mission-table td {
  padding: 10px 8px;
}

.mission-table thead th {
  color: var(--muted);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 400;
  letter-spacing: .08em;
}

.mission-table tbody tr {
  border-top: 1px solid var(--line);
  transition: background .2s;
}

.mission-table tbody th {
  font-weight: 700;
}

.mission-table tbody tr.active {
  background: rgba(226, 183, 102, .07);
  color: var(--text);
}

.mission-table sup {
  color: var(--accent);
  font-size: 15px;
  font-weight: 700;
}

.avalon-footnote {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 12.5px;
}

.avalon-footnote strong {
  color: var(--accent);
}

.avalon-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.avalon-role-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 18px;
}

.avalon-role-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.avalon-role-filter span {
  margin-left: 3px;
  opacity: .65;
  font-family: var(--mono);
  font-size: 11px;
}

.avalon-role-count {
  margin: 0;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 11px;
}

.avalon-role-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.avalon-role-card {
  display: flex;
  flex-direction: column;
  min-height: 245px;
  padding: 22px;
  border: 1px solid var(--line);
  border-top: 2px solid;
  border-radius: var(--radius);
  background: var(--panel);
  transition: transform .25s, border-color .25s;
}

.avalon-role-card:hover {
  transform: translateY(-3px);
}

.avalon-role-card.is-good {
  border-top-color: var(--accent);
}

.avalon-role-card.is-evil {
  border-top-color: #ff8f8f;
}

.avalon-role-card.is-good .avalon-camp {
  color: var(--accent);
}

.avalon-role-card.is-evil .avalon-camp {
  color: #ff9b9b;
}

.avalon-role-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.avalon-camp,
.avalon-role-no {
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: .1em;
}

.avalon-role-no {
  color: var(--muted);
}

.avalon-role-card h3 {
  margin: 0 0 12px;
  font-size: 22px;
}

.avalon-role-card h3 span {
  margin-left: 4px;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 10px;
  font-weight: 400;
  letter-spacing: .1em;
}

.avalon-role-ability {
  margin: 0 0 12px;
  color: #cfd8e0;
  font-size: 13.5px;
}

.avalon-role-tip {
  margin: auto 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-size: 12.5px;
}

.avalon-setup-grid {
  display: grid;
  grid-template-columns: 1.15fr .85fr;
  gap: 14px;
}

.avalon-setup-card,
.avalon-setup-checklist {
  padding: 28px 30px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
}

.avalon-setup-label {
  margin: 0 0 10px;
  color: var(--accent);
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: .14em;
}

.avalon-setup-card h3,
.avalon-setup-checklist h3 {
  margin: 0 0 16px;
  font-size: 22px;
}

.avalon-setup-camps {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.avalon-setup-camps > div {
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: rgba(255, 255, 255, .02);
}

.avalon-setup-camps span {
  display: block;
  margin-bottom: 4px;
  color: var(--accent);
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: .08em;
}

.avalon-setup-camps > div + div span {
  color: #ff9b9b;
}

.avalon-setup-camps strong {
  font-size: 14px;
}

.avalon-setup-note {
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 12.5px;
}

.avalon-setup-checklist ul {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.avalon-setup-checklist li {
  position: relative;
  padding-left: 26px;
  color: #b8c2cc;
  font-size: 13.5px;
}

.avalon-setup-checklist li::before {
  content: "✓";
  position: absolute;
  left: 0;
  color: var(--accent);
  font-family: var(--mono);
}

.avalon-tip-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.avalon-tip-card {
  padding: 22px 24px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
}

.avalon-tip-card > span {
  color: var(--accent);
  font-family: var(--mono);
  font-size: 11px;
  letter-spacing: .1em;
}

.avalon-tip-card h3 {
  margin: 20px 0 8px;
  font-size: 17px;
}

.avalon-tip-card p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.avalon-source {
  padding-top: 82px;
  padding-bottom: 70px;
}

.avalon-source-card {
  padding: 28px 30px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: linear-gradient(120deg, var(--panel), rgba(226, 183, 102, .045));
}

.avalon-source-label {
  margin: 0 0 12px;
  color: var(--accent);
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: .14em;
}

.avalon-source-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  margin-bottom: 14px;
  font-size: 14px;
}

.avalon-source-links a {
  color: var(--text);
  border-bottom: 1px solid var(--line);
  transition: color .2s, border-color .2s;
}

.avalon-source-links a:hover {
  color: var(--accent);
  border-color: var(--accent);
}

.avalon-source-note {
  margin: 0;
  color: var(--muted);
  font-size: 12.5px;
}

.avalon-footer {
  border-top: 1px solid var(--line-soft);
  padding: 24px 0;
}

.avalon-footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  color: var(--muted);
  font-family: var(--mono);
  font-size: 11px;
}

.avalon-footer-inner a:hover {
  color: var(--accent);
}

@media (max-width: 980px) {
  .avalon-hero {
    grid-template-columns: 1fr;
    gap: 36px;
    padding-top: 60px;
  }

  .avalon-emblem {
    display: none;
  }

  .avalon-step-grid,
  .avalon-role-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .avalon-setup-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .avalon-nav {
    display: none;
  }

  .avalon-back {
    margin-left: auto;
  }

  .avalon-hero {
    padding-top: 52px;
    padding-bottom: 56px;
  }

  .avalon-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .avalon-sec-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .avalon-sec-note {
    text-align: left;
  }

  .avalon-step-grid,
  .avalon-win-grid,
  .avalon-role-grid,
  .avalon-tip-grid {
    grid-template-columns: 1fr;
  }

  .avalon-step {
    min-height: 0;
  }

  .avalon-step h3 {
    margin-top: 22px;
  }

  .avalon-flow li {
    grid-template-columns: 1fr;
    gap: 4px;
    padding: 22px;
  }

  .avalon-table-panel {
    padding: 18px;
  }

  .avalon-role-tools {
    flex-direction: column;
    align-items: flex-start;
  }

  .avalon-setup-card,
  .avalon-setup-checklist,
  .avalon-source-card {
    padding: 22px;
  }

  .avalon-setup-camps {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .avalon-emblem-orbit {
    animation: none;
  }
}

/* ═════════════════════════════════════════════════════════════════
   NIGHT OF THE ROUND TABLE · 暗夜圆桌
   A werewolf-night skin for the Avalon rules handbook.
   ═════════════════════════════════════════════════════════════════ */
.avalon-page {
  --bg: #080614;
  --panel: #141021;
  --line: rgba(222, 184, 113, 0.25);
  --line-soft: rgba(222, 184, 113, 0.13);
  --text: #f4ead7;
  --muted: #a79fac;
  --accent: #e2b766;
  --accent-2: #b7d6e3;
  --av-serif: "Noto Serif SC", "Noto Serif", "Songti SC", "STSong", "SimSun", Georgia, serif;
  position: relative;
  isolation: isolate;
  color: var(--text);
  background:
    radial-gradient(ellipse 56% 40% at 88% 0%, rgba(178, 126, 72, 0.22), transparent 67%),
    radial-gradient(ellipse 44% 36% at 4% 20%, rgba(88, 58, 137, 0.25), transparent 70%),
    radial-gradient(ellipse 50% 28% at 50% 100%, rgba(111, 29, 44, 0.18), transparent 72%),
    linear-gradient(180deg, #080614 0%, #0c0819 44%, #07050f 100%);
  background-attachment: fixed;
}

.avalon-page::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  opacity: 0.5;
  background-image:
    radial-gradient(circle at 18% 22%, rgba(246, 222, 177, 0.65) 0 1px, transparent 1.6px),
    radial-gradient(circle at 62% 64%, rgba(220, 211, 255, 0.45) 0 1px, transparent 1.5px),
    radial-gradient(circle at 84% 13%, rgba(246, 222, 177, 0.4) 0 1.3px, transparent 1.8px),
    radial-gradient(circle at 36% 82%, rgba(246, 222, 177, 0.3) 0 1.2px, transparent 1.8px);
  background-size: 340px 300px, 270px 250px, 430px 380px, 520px 470px;
}

.avalon-page h1,
.avalon-page h2,
.avalon-page h3 {
  font-family: var(--av-serif);
}

.avalon-bar {
  background: rgba(7, 5, 16, 0.85);
  border-bottom-color: var(--line-soft);
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.28);
}

.avalon-bar-inner {
  height: 72px;
}

.avalon-page .brand-mark {
  border-radius: 50%;
  background: linear-gradient(135deg, #f5dd9f, #ae7a35);
  color: #180e24;
  box-shadow: 0 0 24px rgba(226, 183, 102, 0.22);
}

.avalon-brand-text {
  font-family: var(--av-serif);
  letter-spacing: 0.12em;
}

.avalon-nav {
  gap: 8px;
  font-family: var(--av-serif);
  font-size: 14px;
  font-weight: 600;
}

.avalon-nav button {
  padding: 8px 15px;
  border: 1px solid transparent;
  border-radius: 999px;
}

.avalon-nav button:hover {
  border-color: var(--line);
  background: rgba(226, 183, 102, 0.07);
}

.avalon-back {
  padding: 6px 15px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--accent);
}

.avalon-hero {
  grid-template-columns: minmax(0, 1fr) 470px;
  gap: 36px;
  padding-top: 86px;
  padding-bottom: 88px;
}

.avalon-overline {
  color: #c2ab81;
  letter-spacing: 0.24em;
}

.avalon-hero h1 {
  margin-bottom: 22px;
  font-family: var(--av-serif);
  font-size: clamp(72px, 8.4vw, 124px);
  font-weight: 900;
  line-height: 0.95;
  letter-spacing: 0.04em;
  color: #f7eed9;
  text-shadow: 0 4px 50px rgba(226, 183, 102, 0.18);
}

.avalon-hero h1 span {
  margin-top: 21px;
  color: var(--accent);
  font-family: var(--av-serif);
  font-size: clamp(21px, 2.4vw, 32px);
  font-weight: 700;
  letter-spacing: 0.3em;
  text-indent: 0.3em;
}

.avalon-lead {
  color: #c8bfd0;
  font-size: 17.5px;
  line-height: 1.9;
}

.avalon-stats {
  border-top-color: var(--line);
}

.avalon-stats dd {
  font-family: var(--av-serif);
  letter-spacing: 0.02em;
}

.avalon-emblem {
  display: block;
  width: min(100%, 470px);
  height: 500px;
  aspect-ratio: auto;
  justify-self: center;
}

.avalon-emblem::before {
  top: 50%;
  left: 50%;
  width: 86%;
  height: auto;
  aspect-ratio: 1;
  border-color: rgba(226, 183, 102, 0.24);
  background: radial-gradient(circle at 50% 45%, rgba(117, 76, 142, 0.2), transparent 66%);
  box-shadow: 0 0 110px rgba(226, 183, 102, 0.1);
  transform: translate(-50%, -50%);
}

.avalon-emblem-orbit,
.avalon-emblem-core,
.avalon-emblem-seat {
  display: none;
}

.avalon-hero-portrait {
  position: absolute;
  z-index: 2;
  display: block;
  object-fit: cover;
  object-position: 50% 22%;
  border: 1px solid #c8a25f;
  border-radius: 15px;
  background: #151023;
  box-shadow:
    0 26px 58px rgba(0, 0, 0, 0.6),
    0 0 0 4px rgba(226, 183, 102, 0.075),
    inset 0 0 0 3px #120d20;
  filter: saturate(0.94) contrast(1.03);
}

.avalon-hero-portrait--merlin {
  top: 86px;
  left: 4px;
  width: 210px;
  height: 264px;
  transform: rotate(-11deg);
}

.avalon-hero-portrait--morgana {
  top: 66px;
  right: 2px;
  width: 210px;
  height: 264px;
  transform: rotate(11deg);
}

.avalon-hero-portrait--assassin {
  top: 246px;
  left: 50%;
  z-index: 3;
  width: 190px;
  height: 244px;
  transform: translateX(-50%) rotate(-1deg);
}

.avalon-section {
  border-top-color: var(--line);
}

.avalon-sec-head h2 {
  letter-spacing: 0.04em;
}

.avalon-sec-note {
  color: #c2b7c5;
}

.avalon-step,
.avalon-win-card,
.avalon-flow li,
.avalon-table-panel,
.avalon-role-card,
.avalon-setup-card,
.avalon-setup-checklist,
.avalon-tip-card,
.avalon-source-card {
  border-color: var(--line);
  background: linear-gradient(155deg, rgba(32, 25, 51, 0.93) 0%, rgba(17, 14, 32, 0.97) 62%, rgba(21, 15, 25, 0.96) 100%);
  box-shadow: 0 22px 58px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 244, 212, 0.055);
}

.avalon-step {
  position: relative;
  border-radius: 16px;
}

.avalon-step::after {
  content: "✦";
  position: absolute;
  top: 18px;
  right: 22px;
  color: rgba(226, 183, 102, 0.42);
  font-size: 14px;
}

.avalon-step:hover {
  border-color: rgba(226, 183, 102, 0.54);
  box-shadow: 0 26px 70px rgba(0, 0, 0, 0.28), 0 0 34px rgba(226, 183, 102, 0.08);
}

.avalon-step h3 {
  font-family: var(--av-serif);
  font-size: 23px;
  letter-spacing: 0.05em;
}

.avalon-win-card {
  border-radius: 16px;
}

.avalon-win-card h3 {
  font-family: var(--av-serif);
  letter-spacing: 0.05em;
}

.avalon-flow li {
  border-radius: 14px;
}

.avalon-flow-no {
  color: var(--accent);
  font-family: var(--av-serif);
}

.avalon-flow-body h3 {
  font-family: var(--av-serif);
  letter-spacing: 0.05em;
}

.avalon-table-panel {
  border-radius: 18px;
}

.avalon-page table {
  font-variant-numeric: tabular-nums;
}

.avalon-page table th {
  color: #d8bd85;
  font-family: var(--av-serif);
  letter-spacing: 0.04em;
}

.avalon-pick,
.avalon-role-filter {
  border-color: var(--line);
  border-radius: 12px;
  background: rgba(255, 245, 220, 0.025);
}

.avalon-pick:hover,
.avalon-role-filter:hover {
  border-color: #b99b69;
  background: rgba(226, 183, 102, 0.07);
}

.avalon-pick.active,
.avalon-role-filter.active {
  border-color: #edcf90;
  background: linear-gradient(160deg, #f5dfa6 0%, #d5a858 100%);
  color: #1c1124;
  box-shadow: 0 8px 24px rgba(226, 183, 102, 0.19);
}

.avalon-pick.active span,
.avalon-role-filter.active span {
  color: #42311e;
}

.avalon-role-card {
  min-height: 0;
  padding: 0 0 20px;
  overflow: hidden;
  border-radius: 16px;
}

.avalon-role-card.is-good {
  border-top-color: var(--accent);
}

.avalon-role-card.is-evil {
  border-top-color: #e98a94;
}

.avalon-role-meta {
  margin: 15px 18px 8px;
}

.avalon-role-portrait {
  position: relative;
  aspect-ratio: 1;
  margin: 0 18px 15px;
  overflow: hidden;
  border: 1px solid #c9a25f;
  border-radius: 11px;
  background: #120d21;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
}

.avalon-role-portrait img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.92) contrast(1.04);
}

.avalon-role-portrait::after {
  content: "";
  position: absolute;
  inset: 55% 0 0;
  background: linear-gradient(to top, rgba(10, 7, 20, 0.88), transparent);
  pointer-events: none;
}

.avalon-role-portrait figcaption {
  position: absolute;
  z-index: 1;
  left: 12px;
  bottom: 9px;
  color: #e1c58d;
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.2em;
}

.avalon-role-card h3 {
  margin: 0 18px 9px;
  font-family: var(--av-serif);
  font-size: 25px;
  letter-spacing: 0.06em;
}

.avalon-role-ability {
  margin: 0 18px 11px;
  color: #cbc1d0;
}

.avalon-role-tip {
  margin: auto 18px 0;
  padding-top: 12px;
  border-top-color: var(--line);
}

.avalon-setup-card,
.avalon-setup-checklist,
.avalon-tip-card,
.avalon-source-card {
  border-radius: 16px;
}

.avalon-setup-card h3,
.avalon-setup-checklist h3,
.avalon-tip-card h3 {
  font-family: var(--av-serif);
  letter-spacing: 0.05em;
}

.avalon-setup-camps > div {
  border-color: var(--line);
  background: rgba(255, 245, 225, 0.028);
}

.avalon-tip-card {
  position: relative;
}

.avalon-tip-card > span {
  color: var(--accent);
  font-family: var(--av-serif);
}

.avalon-source-card {
  background: linear-gradient(120deg, var(--panel), rgba(226, 183, 102, 0.05));
}

.avalon-source-links a {
  border-bottom-color: var(--line);
}

.avalon-footer {
  border-top-color: var(--line-soft);
}

.avalon-footer-inner a {
  color: var(--accent);
}

@media (max-width: 980px) {
  .avalon-hero {
    grid-template-columns: 1fr;
    gap: 26px;
  }

  .avalon-emblem {
    display: block;
    justify-self: center;
  }
}

@media (max-width: 680px) {
  .avalon-bar-inner {
    height: 60px;
  }

  .avalon-hero h1 {
    font-size: clamp(60px, 19vw, 96px);
  }

  .avalon-emblem {
    width: 100%;
    height: 400px;
    transform: scale(0.79);
    transform-origin: top center;
    margin-bottom: -92px;
  }

  .avalon-role-card {
    padding-bottom: 18px;
  }
}
</style>
