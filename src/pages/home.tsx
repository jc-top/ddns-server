export const HomePage = () => (
  <html lang="zh-CN">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>DDNS Server · Elysia Fullstack</title>
      <link rel="stylesheet" href="/static/styles.css" />
    </head>
    <body>
      <main class="container">
        <header class="hero">
          <h1>DDNS Server</h1>
          <p class="tagline">Elysia + Bun full-stack starter（无数据库）</p>
        </header>

        <section class="card">
          <h2>服务状态</h2>
          <dl class="grid">
            <div>
              <dt>Status</dt>
              <dd id="health-status">checking...</dd>
            </div>
            <div>
              <dt>Uptime</dt>
              <dd id="health-uptime">-</dd>
            </div>
            <div>
              <dt>Version</dt>
              <dd id="app-version">-</dd>
            </div>
            <div>
              <dt>Runtime</dt>
              <dd id="app-runtime">-</dd>
            </div>
          </dl>
          <button id="refresh-btn" type="button">
            刷新状态
          </button>
        </section>

        <section class="card">
          <h2>API 示例</h2>
          <form id="echo-form">
            <input
              id="echo-input"
              name="message"
              type="text"
              placeholder="输入一条消息..."
              maxlength="200"
              required
            />
            <button type="submit">POST /api/echo</button>
          </form>
          <pre id="echo-result">等待请求...</pre>
        </section>
      </main>
      <script src="/static/app.js" defer></script>
    </body>
  </html>
)
