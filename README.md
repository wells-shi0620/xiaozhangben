# 小账本

轻量记账 PWA，可直接添加到 iPhone 主屏幕，数据只保存在本机。

- `index.html`：应用全部界面与逻辑（零依赖）
- `manifest.webmanifest` / `sw.js`：PWA 安装与离线缓存
- `icon.svg`：图标源文件，构建时由 Actions 生成 512 / 192 / 180 三种 PNG
- 推送 main 分支即自动部署到 GitHub Pages
