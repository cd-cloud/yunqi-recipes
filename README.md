# 运气食谱 · 我的菜谱收藏

一个按类别与子分类收纳菜谱的网页。默认收录 32 道面点、烘焙、家常热菜、汤羹（高汤/面汤/成品炖汤）与调味酱料，包含完整食材、步骤、注意事项与原视频来源。

在线访问：https://cd-cloud.github.io/yunqi-recipes/ （推送到 `main` 分支后通过 GitHub Actions 自动部署）

## 功能

- 按主食面点、家常热菜、清爽凉菜、汤羹、烘焙甜点、酱料调味、饮品其他分类展示，「汤羹」下支持「高汤」「面汤」子分类筛选，支持按最近更新 / 编号排序
- 按菜谱名称、分类/子分类、介绍、食材、步骤或厨房心得全文搜索
- 收藏与取消收藏，并可只看收藏
- 下厨打卡与简短点评：记录哪天做了哪道菜、1～5 星味道评价与小点评（≤200 字）；左侧「下厨打卡」按日期汇总厨房日记，菜谱卡片显示「已做 N 次」
- 每道菜谱拥有独立可分享链接，支持浏览器前进/后退返回
- 详情页支持食材备料勾选、份量倍数换算（0.5x～2x）、步骤完成标记与做饭屏幕常亮
- 支持步骤配图（`stepImages`）展示食材颜色、火候与质地参考，点击可放大查看，编辑菜谱时自动保留
- 添加、编辑与删除菜谱，支持恢复默认收录菜谱
- 封面支持填写图片链接或上传本地图片（自动压缩后保存）
- 支持导出 JSON 备份文件，导入时支持「合并导入」或「覆盖恢复」
- 自定义菜谱、编辑记录、收藏状态和下厨打卡记录通过浏览器 `localStorage` 保存
- 适配手机、平板与桌面屏幕

## 本地运行

```bash
npm run dev
```

需要指定地址或端口时：

```bash
npm run dev -- --host 127.0.0.1 --port 7100
```

## 视频提取辅助脚本（macOS）

`scripts/bilibili-extract.swift` 利用 macOS 原生 AVFoundation + Vision OCR，从下载好的视频中提取硬字幕与无字幕、无水印的步骤参考帧：

```bash
swift scripts/bilibili-extract.swift /path/to/video.mp4 /tmp/recipe_extract 90 228 308 380
```

- `subtitles.txt`：按时间轴去重后的视频底部字幕
- `frame_<秒>.jpg`：指定秒数的原始画面
- `clean_<秒>.jpg`：自动裁去顶部水印和底部字幕条的画面，可直接放入 `public/images/steps/` 并关联到菜谱的 `stepImages`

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
