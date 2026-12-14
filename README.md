# 小账本

一个纯前端的记账 PWA，数据只保存在浏览器本地（localStorage），不上传服务器。

## 安装到 iPhone

1. iPhone 用 **Safari** 打开站点地址
2. 点底部「分享」→「添加到主屏幕」
3. 桌面出现「小账本」图标，点开即全屏运行

## 文件

- `index.html` — 全部界面与逻辑（无依赖、无构建）
- `manifest.webmanifest` — PWA 清单
- `sw.js` — 离线缓存
- `icon.svg` — 图标源文件，构建时由 GitHub Actions 渲染成 PNG

## 改起来

直接改 `index.html`，推送到 `main` 分支，GitHub Actions 会自动重新部署。
