# Li Pic

纯前端在线图片拼接编辑器，使用 Vue 3、TypeScript、Vite、Pinia、UnoCSS、Reka UI 和 Canvas API 构建，图标与操作反馈分别采用 Lucide 和 Vue Sonner。

## 本地开发

项目使用 Node.js 22.12 或更高版本（包括 Workers 部署工具），并使用 pnpm：

```bash
pnpm install
pnpm dev
```

## 质量检查

```bash
pnpm typecheck
pnpm test
pnpm build
```

当前基础版本支持配置化拼图模板、批量/拖拽上传、画布比例和样式调整，以及高清 PNG/JPG 导出。

## 部署到 Cloudflare Workers

项目通过 Workers Static Assets 托管 `dist`，配置位于 `wrangler.jsonc`。

首次部署前，安装依赖并在浏览器中授权 Cloudflare 账号：

```bash
pnpm install
pnpm exec wrangler login
```

在本地预览 Workers 环境：

```bash
pnpm preview:worker
```

构建并发布：

```bash
pnpm run deploy
```

发布成功后，Wrangler 会输出访问地址。后续更新继续运行 `pnpm run deploy`。
使用 `pnpm run deploy` 可明确执行项目脚本，避免与 pnpm 自带的 deploy 命令混淆。
自定义域名可在 Cloudflare 控制台的 Workers 项目设置中绑定。
不要把账号令牌或其他密钥写入项目配置。

### GitHub 自动部署

在 Cloudflare Workers 中关联此仓库后，使用以下构建设置：

- 根目录：`/`
- 构建命令：`pnpm run build`
- 部署命令：`pnpm exec wrangler deploy`
- Node.js 版本：22.12 或更高版本

将 `wrangler.jsonc`、`pnpm-workspace.yaml`、`package.json` 和
`pnpm-lock.yaml` 一并提交，避免部署时触发交互式自动配置。
`pnpm-workspace.yaml` 明确声明根项目，并允许 esbuild、workerd 安装所需的构建脚本。
