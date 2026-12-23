# LBCLUB 个人网站

使用 **Vue 3 + TypeScript + Vite** 构建的个人网站，样式保持原有深色极客风格。

## 本地开发

```bash
npm install
npm run dev
```

浏览器打开 Vite 输出的本地地址（通常是 `http://localhost:5173`）。

## 构建

```bash
npm run build
npm run preview
```

构建产物在 `dist/` 目录。

## 项目结构

```text
.
├─ index.html                  # Vite 入口
├─ src/
│  ├─ main.ts                  # 应用入口
│  ├─ App.vue                  # 页面组装、文章弹窗状态
│  ├─ style.css                # 原有全部样式
│  ├─ data/posts.ts            # 文章数据（新增文章改这里）
│  ├─ directives/reveal.ts     # 滚动显现指令
│  └─ components/
│     ├─ SiteHeader.vue
│     ├─ HeroSection.vue
│     ├─ TickerBar.vue
│     ├─ PostsSection.vue
│     ├─ ProjectSection.vue
│     ├─ AboutSection.vue
│     ├─ ContactSection.vue
│     └─ PostModal.vue
└─ .github/workflows/deploy.yml # GitHub Pages 自动部署
```

## 修改内容

- **文章**：修改 `src/data/posts.ts` 里的 `posts` 数组，复制一条改标题、标签、日期、摘要和正文即可。
- **项目**：修改 `src/components/ProjectSection.vue`。
- **关于我 / 联系方式**：修改 `src/components/AboutSection.vue`、`ContactSection.vue`。
- **首页文案**：修改 `src/components/HeroSection.vue`。
- **样式**：修改 `src/style.css`。

## 部署到 GitHub Pages

仓库已经带有 GitHub Actions 工作流，推送到 `main` 分支后自动构建并发布。

首次需要在 GitHub 仓库设置里开启：

1. 打开 `Settings → Pages`
2. `Build and deployment → Source` 选择 **GitHub Actions**
3. 推送到 `main` 后等待 Actions 完成

之后每次修改并推送：

```bash
git add .
git commit -m "update site"
git push
```

## 绑定自定义域名

在仓库 `Settings → Pages → Custom domain` 填写 `www.lbclub.me`，然后在阿里云 DNS 添加：

- 记录类型：`CNAME`
- 主机记录：`www`
- 记录值：`JOECHK.github.io`

DNS 生效后勾选 `Enforce HTTPS`。