import { app } from './app'

const port = Number(process.env.PORT ?? 3000)
const hostname = process.env.HOST ?? '0.0.0.0'

app.listen({ port, hostname }, (server) => {
  console.log(`[ddns-server] listening on http://${server.hostname}:${server.port}`)
})

process.on('SIGTERM', async () => {
  await app.stop()
  process.exit(0)
})
