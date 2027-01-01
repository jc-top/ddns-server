import path from 'node:path'
import { Elysia, t } from 'elysia'
import { html } from '@elysiajs/html'
import { staticPlugin } from '@elysiajs/static'
import pkg from '../package.json'
import { HomePage } from './pages/home'

const startedAt = Date.now()
const version = process.env.APP_VERSION ?? pkg.version

export const app = new Elysia({ name: 'app' })
  .use(html())
  .use(
    staticPlugin({
      assets: path.join(import.meta.dir, '../public'),
      prefix: '/static'
    })
  )
  .get('/', () => HomePage())
  .group('/api', (api) =>
    api
      .get('/health', () => ({
        status: 'ok',
        uptime: Number(process.uptime().toFixed(2)),
        startedAt: new Date(startedAt).toISOString(),
        timestamp: new Date().toISOString()
      }))
      .get('/info', () => ({
        name: pkg.name,
        version,
        runtime: `Bun ${Bun.version}`,
        env: process.env.NODE_ENV ?? 'development'
      }))
      .post(
        '/echo',
        ({ body }) => ({
          echo: body.message,
          receivedAt: new Date().toISOString()
        }),
        {
          body: t.Object({
            message: t.String({ minLength: 1, maxLength: 200 })
          })
        }
      )
  )
