# MBA Learning

一个面向创业者的 MBA 学习 Web App。内容目标是用更少阅读成本理解 MBA 真正在训练什么：商业判断、跨职能协作、资源配置、组织领导、创业验证和人脉系统。

## 目录

- `index.html`：静态 Web App 入口。
- `app.js`：内容加载、Markdown 渲染、搜索、进度记录。
- `styles.css`：响应式界面样式。
- `content/`：独立 Markdown 章节和 manifest。
- `assets/`：主题视觉资产。
- `scripts/validate-content.js`：内容与链接结构校验。

## 本地预览

```bash
python3 -m http.server 4173
```

然后访问 `http://127.0.0.1:4173`。

## 部署

当前设计为纯静态站点。生产环境 Caddy 指向 `/var/www/mba-learning`，代码仍在本仓库管理；更新内容后运行部署脚本同步：

```bash
npm run build
sudo scripts/deploy.sh
```

当前 Caddy 配置：

```caddyfile
mba-learning.tom-blogs.top {
	root * /var/www/mba-learning
	try_files {path} /index.html
	file_server
}
```
