# Li Pic

纯前端在线图片拼接编辑器，使用 Vue 3、TypeScript、Vite、Pinia、UnoCSS、Reka UI 和 Canvas API 构建，图标与操作反馈分别采用 Lucide 和 Vue Sonner。

## 本地开发

项目要求 Node.js 20 或更高版本，并使用 pnpm：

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