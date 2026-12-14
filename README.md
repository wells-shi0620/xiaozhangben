# 小账本

轻量记账 PWA，可直接添加到 iPhone 主屏幕，数据只保存在本机。

## 安装（iPhone）

1. 用 **Safari** 打开站点地址（不要用微信/Phone 内置浏览器）
2. 点底部中间的「分享」按钮
3. 在列表里选「添加到主屏幕」
4. 右上角点「添加」

## 项目结构

- `index.html`：页面骨架
- `styles.css`：样式（含深色模式）
- `app.js`：全部逻辑（零依赖）
- `manifest.webmanifest` / `sw.js`：PWA 安装与离线缓存
- `icon.svg`：图标源文件，构建时生成 512 / 192 / 180 三种 PNG 并提交入库

推送 `main` 分支即自动部署到 GitHub Pages。
