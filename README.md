# 学习笔记 · Notes

《人工智能应用》课程作业：一个纯静态的个人学习笔记站点。笔记用 Markdown 撰写，编译成一份 JS 数据文件，由浏览器端渲染；没有框架、没有打包、没有后端，直接部署到 GitHub Pages 即可公开访问。

![站点预览](preview.png)

---

## 一、作业提交信息（提交 Issue 时填这 5 项）

> 下面用 `<>` 标出的部分需要你替换成自己的真实信息，替换后删除尖括号。

| # | 字段 | 填写内容 |
|---|------|----------|
| 1 | **GitHub 用户名** | `<你的GitHub用户名>`（必须与提交 Issue 的账号一致） |
| 2 | **仓库名称** | `ai-notes`（只填仓库名，不要带 `https://github.com/` 和用户名） |
| 3 | **仓库链接** | `https://github.com/<你的GitHub用户名>/ai-notes` |
| 4 | **公开访问链接** | `https://<你的GitHub用户名>.github.io/ai-notes/` |
| 5 | **特色说明** | 见下方「四、特色说明（可直接粘贴）」 |

如果仓库名不用 `ai-notes`，把第 2–4 项里的 `ai-notes` 一并改掉即可。

---

## 二、站点里有什么

三篇笔记，按时间倒序排列：

1. **把流程固化成技能：Skill 部署全流程** —— 主线笔记。讲清 Skill 的目录结构与 `description` 触发机制、用户级与项目级的取舍、四条部署路径、上线后的安全审计与触发测试，以及五个真实踩过的坑。
2. **学习笔记的三层结构：输入、重构、输出** —— 笔记方法本身。
3. **GitHub Pages 上线清单** —— 从 `git init` 到公开链接的六步流程与 404 排查顺序。

除阅读之外，站点还带一个**写笔记页面**（`editor.html`）：左侧 Markdown、右侧实时预览，可存成本地草稿并导出 `.md`，详见第五节。

---

## 三、目录结构

```
.
├── index.html           # 列表页：搜索、标签筛选、统计
├── note.html            # 详情页：正文、目录、阅读进度、上下篇
├── editor.html          # 写笔记：表单 + 实时预览 + 本地草稿
├── assets/
│   ├── style.css        # 全部样式（含深色模式）
│   ├── common.js        # 主题切换 + Markdown 渲染器 + 文本统计
│   ├── store.js         # 本地草稿存储（localStorage）
│   ├── app.js           # 列表页逻辑
│   ├── note.js          # 详情页逻辑
│   ├── editor.js        # 编辑器逻辑
│   └── notes.js         # 由 build.py 生成，不要手改
├── notes/               # 笔记源文件（Markdown，带 frontmatter）
├── build.py             # 把 notes/*.md 编译成 assets/notes.js
└── .nojekyll            # 关闭 GitHub Pages 的 Jekyll 处理
```

## 四、本地预览

方式一（推荐，需要 Python）：

```bash
python -m http.server 8000
# 打开 http://localhost:8000
```

方式二：直接双击 `index.html`。站点不依赖 `fetch`，`file://` 协议下也能正常打开。

## 五、新增一篇笔记

站点没有后端，写不了文件，所以"新增"被拆成两步：**先在浏览器里写成本地草稿，再导出成 Markdown 进仓库**。

### 方式一：在站点里写（推荐）

1. 打开 `editor.html`（首页右上角「写笔记」）。
2. 填标题、日期、标签、摘要，正文用 Markdown 写，右边实时预览；`Ctrl / ⌘ + S` 保存。
3. 点「保存草稿」——草稿存在浏览器 localStorage 里，**立刻**会出现在首页列表和详情页，带「本地草稿」标记。
4. 点「下载 .md」，把文件放进 `notes/`，运行 `python build.py`，刷新页面。此时它变成正式笔记，可以在编辑器底部把本地草稿删掉。

> 本地草稿只存在当前浏览器，换设备看不到，也不会进仓库。首页顶部会提示还有几篇没导出。

![写笔记页面](preview-editor.png)

### 方式二：直接写 Markdown

1. 在 `notes/` 下新建一个 `.md` 文件，开头写元信息：

```markdown
---
title: 标题
subtitle: 一句话副标题
date: 2026-12-10
tags: 标签一, 标签二
summary: 列表页显示的摘要，一到两句。
---

正文从这里开始，支持标题、列表、引用、代码块、粗体、链接。
```

2. 重新编译数据：

```bash
python build.py
```

3. 刷新页面。文件名（不含 `.md`）就是这篇笔记的 ID，详情页地址为 `note.html?id=<文件名>`。

## 六、部署到 GitHub Pages

仓库**已经初始化并提交好了**（分支 `main`），所以只需要接上远程、推上去。

### 1. 先改提交作者（可选，但建议）

当前两次提交的作者是占位的 `yechuqi`，不改成你自己，GitHub 上不会显示成你的提交。最省事的做法是重新提交（还没推送，不会有影响）：

```bash
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"      # 建议用 GitHub 的 noreply 邮箱
rm -rf .git
git init -b main
git add .
git commit -m "init: 学习笔记站点"
```

### 2. 在 GitHub 上新建空仓库

浏览器打开 <https://github.com/new>，仓库名填 `ai-notes`，**不要**勾选 Add README / .gitignore / license，否则推送会冲突。可见性必须选 **Public**。

### 3. 推送

```bash
git remote add origin https://github.com/<你的GitHub用户名>/ai-notes.git
git push -u origin main
```

### 4. 开启 Pages

仓库 **Settings → Pages**：Source 选 `Deploy from a branch`，分支 `main`，目录 `/ (root)`，保存。

等 1–2 分钟，访问 `https://<你的GitHub用户名>.github.io/ai-notes/`。

> 仓库必须是 **public**；`.nojekyll` 不要删（它关掉 Jekyll，避免下划线开头的文件被忽略）。
>
> 之后每次改完笔记，`git add . && git commit -m "notes: 新增一篇" && git push` 就会自动重建，不需要在网页上做任何操作。

---

## 七、特色说明（可直接粘贴到 Issue 第 5 项）

> 站点收录三篇学习笔记，按时间倒序排列，主题分别是 Skill 部署全流程、笔记方法论与 GitHub Pages 上线清单，其中「Skill 部署」为主线笔记，约 1500 字，包含目录结构示例、YAML 配置片段与五个实际踩坑记录。
>
> 组织方式：每篇笔记是 `notes/` 下的一个 Markdown 文件，头部用 frontmatter 记录标题、日期、标签和摘要；`build.py` 把全部 Markdown 编译成一份 `assets/notes.js` 数据文件，前端据此渲染列表与详情，实现"内容与展示分离"，加笔记只需新建一个 md 文件再跑一次脚本。
>
> 技术实现：零框架、零依赖、零打包，只用原生 HTML/CSS/JavaScript（约 900 行）。自行实现了一个小型 Markdown 渲染器，支持标题、列表、引用、代码块、行内代码与链接；用 CSS 变量实现深浅色主题并记忆用户选择；用 IntersectionObserver 做目录高亮，用 scroll 事件做阅读进度条；纯静态文件，可直接托管在 GitHub Pages 上。
>
> 最值得展示的：**内置的写笔记页面**——左侧写 Markdown、右侧实时预览，保存后存为本地草稿（localStorage）并立刻出现在列表里，可一键导出带 frontmatter 的 `.md`，放进 `notes/` 跑一次 `build.py` 就成为正式笔记，把"写—看—发布"连成一条闭环。此外还有全文搜索（标题/正文/标签，结果高亮，按 `/` 快速聚焦）、标签筛选、字数与阅读时长统计、自动生成的文章目录、笔记间上下篇导航，以及移动端适配。整站可离线双击打开，不依赖任何外部 CDN。

---

## 八、说明

- 笔记内容为个人学习记录与思考，引用他人观点处已注明来源类型。
- 站点不含任何第三方统计脚本、字体或 CDN 资源。
