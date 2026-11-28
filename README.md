# 运气食谱 · 我的菜谱收藏

一个按类别收纳菜谱的网页。默认收录“细腻荞麦馒头”和“空气炸锅原味贝果”，包含完整食材、步骤、注意事项与原视频来源。

在线访问：https://cd-cloud.github.io/yunqi-recipes/ （推送到 `main` 分支后通过 GitHub Actions 自动部署）

## 功能

- 按主食面点、家常热菜、清爽凉菜、汤羹、烘焙甜点、饮品其他分类展示
- 按菜谱名称、介绍或食材搜索
- 收藏与取消收藏，并可只看收藏
- 查看食材、步骤、厨房心得和来源链接
- 添加、编辑与删除菜谱，包含分类、封面、食材、步骤与心得
- 封面支持填写图片链接或上传本地图片（自动压缩后保存）
- 支持导出 JSON 备份文件，并可导入备份恢复数据
- 自定义菜谱、编辑记录和收藏状态通过浏览器 `localStorage` 保存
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
