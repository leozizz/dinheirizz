import { describe, it, expect } from 'vitest'
import app from '../index'

describe('GET /api/health', () => {
  it('deve retornar status 200 com status "ok" e versão "2.0.0"', async () => {
    const res = await app.request('/api/health')
    expect(res.status).toBe(200)

    const data = await res.json()
    expect(data).toHaveProperty('status', 'ok')
    expect(data).toHaveProperty('version', '2.0.0')
    expect(data).toHaveProperty('timestamp')
    expect(data).toHaveProperty('config')
    expect(typeof data.config.database).toBe('boolean')
    expect(typeof data.config.jwt).toBe('boolean')
    expect(typeof data.config.supabase).toBe('boolean')
    expect(typeof data.config.aiEncryption).toBe('boolean')
    expect(typeof data.config.vapid).toBe('boolean')
  })

  it('deve refletir variáveis do c.env como booleanos sem vazar valores ou segredos', async () => {
    const fakeSecret = 'super-secret-value-that-must-never-leak-123456'
    const res = await app.request(
      '/api/health',
      {},
      {
        DATABASE_URL: `postgres://user:${fakeSecret}@localhost:5432/db`,
        JWT_SECRET: fakeSecret,
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_123',
        SUPABASE_SECRET_KEY: 'sb_secret_456',
        AI_ENCRYPTION_KEY: fakeSecret,
        VAPID_PUBLIC_KEY: 'vapid-pub',
        VAPID_PRIVATE_KEY: fakeSecret,
      }
    )
    expect(res.status).toBe(200)

    const text = await res.text()
    expect(text).not.toContain(fakeSecret)
    expect(text).not.toContain('sb_publishable_123')
    expect(text).not.toContain('sb_secret_456')
    expect(text).not.toContain('vapid-pub')

    const data = JSON.parse(text)
    expect(data.config).toEqual({
      database: true,
      jwt: true,
      supabase: true,
      aiEncryption: true,
      vapid: true,
    })
  })
})
