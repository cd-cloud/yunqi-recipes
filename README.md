# 知味集 · 我的菜谱收藏

一个按类别收纳菜谱的本地网页。默认收录“细腻荞麦馒头”，包含完整食材、步骤、注意事项与原视频来源。

## 功能

- 按主食面点、家常热菜、清爽凉菜、汤羹、烘焙甜点、饮品其他分类展示
- 按菜谱名称、介绍或食材搜索
- 收藏与取消收藏，并可只看收藏
- 查看食材、步骤、厨房心得和来源链接
- 手动添加新菜谱，包含分类、封面、食材、步骤与心得
- 自定义菜谱和收藏状态通过浏览器 `localStorage` 保存
- 适配手机、平板与桌面屏幕

## 本地运行

```bash
npm run dev
```

需要指定地址或端口时：

```bash
npm run dev -- --host 127.0.0.1 --port 7100
```

## 构建与检查

```bash
npm run lint
npm run build
npm run preview
```

生产文件输出到 `dist/`。

## 技术

React、TypeScript、Vite、Tailwind CSS、Radix UI、Lucide 图标。界面样式集中在 `src/App.css`，默认菜谱位于 `src/data/recipes.ts`。

素材来源见 `CREDITS.md`。本项目为纯前端网页，清除浏览器数据会同时清除自行添加的菜谱。
