# ddns-server

基于 [Elysia](https://elysiajs.com) + [Bun](https://bun.sh) 的全栈 Web 应用骨架（无数据库）：

- **后端**：Elysia（类型安全路由、参数校验）
- **前端**：`@elysiajs/html`（TSX 服务端渲染）+ 原生 JS 交互，静态资源由 `@elysiajs/static` 提供
- **容器**：多阶段 Dockerfile，`oven/bun:1.5-alpine`，非 root 运行
- **CI/CD**：GitHub Actions 多架构构建（`linux/amd64` + `linux/arm64`）并推送到阿里云 ACR，随后通过 Webhook 通知服务器更新

## 目录结构

```
.
├── .github/workflows/ci-cd.yml   # CI/CD：检查 → 多架构镜像 → Webhook 通知
├── src/
│   ├── app.ts                    # Elysia 应用：HTML 页面 + REST API
│   ├── index.tsx                 # 服务入口（listen）
│   ├── pages/home.tsx            # TSX 页面
│   └── app.test.ts               # Bun 测试
├── public/                       # 静态资源（挂载在 /static）
│   ├── app.js
│   └── styles.css
├── Dockerfile
├── .dockerignore
├── .gitignore
├── tsconfig.json
└── package.json
```

## 本地开发

需要 [Bun](https://bun.sh) 1.5+。

```bash
bun install
bun run dev        # 热重载，默认 http://localhost:3000
bun run typecheck  # TypeScript 类型检查
bun test           # 运行测试
bun run start      # 生产模式启动
```

### API 路由

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/` | 首页（TSX 服务端渲染） |
| GET | `/api/health` | 健康检查（供 Docker HEALTHCHECK / 探针使用） |
| GET | `/api/info` | 应用信息（名称、版本、运行时） |
| POST | `/api/echo` | 示例接口，请求体 `{ "message": "..." }`（1–200 字符） |

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 监听端口 |
| `HOST` | `0.0.0.0` | 监听地址 |
| `APP_VERSION` | `package.json` 的 `version` | 版本号（CI 构建时注入 tag / commit sha） |
| `NODE_ENV` | `development` | 运行环境；`production` 时静态资源走预注册路由 |

## Docker

```bash
# 本机构建（单架构）
docker build -t ddns/ddns-server:local .

# 多架构构建并推送（需先 docker login）
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --provenance=false --sbom=false \
  -t <ACR_REGISTRY>/<ACR_NAMESPACE>/<IMAGE_NAME>:latest \
  --push .

# 运行
docker run -d --name ddns-server -p 3000:3000 ddns/ddns-server:local
```

## CI/CD 流程（`.github/workflows/ci-cd.yml`）

触发条件：推送到 `main`、推送 `v*` 标签、PR 到 `main`、手动 `workflow_dispatch`。

1. **check**：`bun install --frozen-lockfile` → `bun run typecheck` → `bun test`（PR 也会跑）
2. **docker**（非 PR）：QEMU + Buildx 构建 `linux/amd64` 与 `linux/arm64` 镜像，推送到阿里云 ACR；产出单一 tag 下的 manifest list
   - `main` 分支：`latest` + `sha-<short>`
   - `v*` 标签：`v1.2.3`、`1.2.3`、`1.2` + `sha-<short>`
   - 已设置 `provenance: false`、`sbom: false`：避免 BuildKit 默认附带 OCI attestation manifest 被阿里云 ACR 拒绝（`unknown manifest class for application/vnd.oci.empty.v1+json`）
3. **deploy**（非 PR）：推送成功后 `POST` 到 `DEPLOY_WEBHOOK_URL`，通知服务器拉取更新

### 需要配置的 GitHub Organization Variables / Secrets

在 GitHub 组织 **Settings → Secrets and variables → Actions** 中添加（需授权本仓库访问；个人仓库则在仓库级设置，引用方式相同）。

**Variables（`vars.*`）**

| 名称 | 示例值 | 说明 |
| --- | --- | --- |
| `ACR_REGISTRY` | `crpi-3buyctlkxkx5ptjj.cn-beijing.personal.cr.aliyuncs.com` | ACR 个人实例域名 |
| `ACR_USERNAME` | `acr@1312352084887787` | ACR 登录用户名 |
| `ACR_NAMESPACE` | `ddns` | ACR 命名空间（个人实例中创建的命名空间） |
| `DEPLOY_WEBHOOK_URL` | `https://your-server.example.com/webhook/update` | 部署更新 Webhook 地址 |

**Secrets（`secrets.*`）**

| 名称 | 说明 |
| --- | --- |
| `ACR_PASSWORD` | ACR 固定密码（个人实例控制台「访问凭证」中设置，非阿里云账号登录密码） |
| `DEPLOY_WEBHOOK_TOKEN` | 可选，Webhook 鉴权 token；设置后以 `Authorization: Bearer <token>` 发送 |

镜像仓库名 `IMAGE_NAME` 已写死在 workflow 的 `env` 中（`ddns-server`，与仓库同名），最终镜像地址为：`<ACR_REGISTRY>/<ACR_NAMESPACE>/ddns-server:<tag>`。

#### 登录失败（`unauthorized: authentication required`）排查

该报错表示 ACR 拒绝了实际发送的凭证（用户名或密码不对 / 密码为空），不是网络或域名问题：

1. 登录 ACR 控制台 → 个人版实例 → 仓库管理 → 访问凭证，复制页面上的完整 `docker login` 命令确认用户名与实例域名完全一致。
2. `ACR_PASSWORD` 必须是该用户在“访问凭证”页面单独设置的**固定密码**（不是阿里云登录密码）；RAM 子账号（如 `acr@<账号ID>`）需用自己的账号登录控制台单独设置，主账号设置的密码对子账号无效。
3. 确认 `ACR_PASSWORD` 建在 **Secrets** 页而不是 Variables 页，且 Organization Secret 的 Repository access 已勾选本仓库（未授权时解析为空字符串）。
4. 重新保存时不要带首尾空格或换行（workflow 中的 `Validate ACR configuration` 步骤会提前拦截空值和空白字符）。
5. 可先本地验证：`docker login --username=<ACR_USERNAME> <ACR_REGISTRY>`，成功则说明凭证本身正确，只需排查 GitHub Secret 配置。

### Webhook 请求格式

推送成功后，`deploy` job 会发送如下请求：

```http
POST <DEPLOY_WEBHOOK_URL>
Content-Type: application/json
Authorization: Bearer <DEPLOY_WEBHOOK_TOKEN>   # 仅当设置了 secret 时携带
```

```json
{
  "event": "update",
  "image": "crpi-3buyctlkxkx5ptjj.cn-beijing.personal.cr.aliyuncs.com/ddns/ddns-server",
  "image_ref": "crpi-3buyctlkxkx5ptjj.cn-beijing.personal.cr.aliyuncs.com/ddns/ddns-server:latest",
  "tag": "latest",
  "digest": "sha256:...",
  "sha": "<触发构建的 commit sha>",
  "ref": "main"
}
```

服务器端收到请求后可按 `image_ref` 重新 `docker pull` 并重启容器（或直接执行 `docker compose pull && docker compose up -d`）。响应任意 `2xx` 即视为通知成功。
