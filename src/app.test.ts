import { describe, expect, it } from 'bun:test'
import { app } from './app'

describe('app', () => {
  it('renders the home page as HTML', async () => {
    const res = await app.handle(new Request('http://localhost/'))

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')

    const body = await res.text()
    expect(body).toMatch(/<!doctype html>/i)
    expect(body).toContain('DDNS Server')
  })

  it('serves static assets', async () => {
    const res = await app.handle(new Request('http://localhost/static/app.js'))

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('javascript')
  })

  it('GET /api/health returns ok', async () => {
    const res = await app.handle(new Request('http://localhost/api/health'))

    expect(res.status).toBe(200)
    const data = (await res.json()) as { status: string }
    expect(data.status).toBe('ok')
  })

  it('GET /api/info returns app metadata', async () => {
    const res = await app.handle(new Request('http://localhost/api/info'))

    expect(res.status).toBe(200)
    const data = (await res.json()) as { name: string; runtime: string }
    expect(data.name).toBe('ddns-server')
    expect(data.runtime).toStartWith('Bun ')
  })

  it('POST /api/echo returns the message', async () => {
    const res = await app.handle(
      new Request('http://localhost/api/echo', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: 'ping' })
      })
    )

    expect(res.status).toBe(200)
    const data = (await res.json()) as { echo: string }
    expect(data.echo).toBe('ping')
  })

  it('POST /api/echo rejects empty messages', async () => {
    const res = await app.handle(
      new Request('http://localhost/api/echo', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: '' })
      })
    )

    expect(res.status).not.toBe(200)
  })
})
