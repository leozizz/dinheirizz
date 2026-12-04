import { Hono } from 'hono'
import type { RuntimeEnv } from '../lib/env'

const hasEnvValue = (env: RuntimeEnv | undefined, key: keyof RuntimeEnv): boolean => {
  const fromBinding = env?.[key]
  const fromProcess = process.env[key]
  const raw = typeof fromBinding === 'string' ? fromBinding : fromProcess
  return Boolean(raw && raw.trim().length > 0)
}

export const healthRouter = new Hono<{ Bindings: RuntimeEnv }>()

healthRouter.get('/', (c) => {
  const env = c.env

  const database = hasEnvValue(env, 'DATABASE_URL')
  const jwt = hasEnvValue(env, 'JWT_SECRET') || hasEnvValue(env, 'SUPABASE_JWT_SECRET')
  const supabase =
    hasEnvValue(env, 'SUPABASE_URL') &&
    (hasEnvValue(env, 'SUPABASE_PUBLISHABLE_KEY') || hasEnvValue(env, 'SUPABASE_ANON_KEY')) &&
    (hasEnvValue(env, 'SUPABASE_SECRET_KEY') || hasEnvValue(env, 'SUPABASE_SERVICE_ROLE_KEY'))
  const aiEncryption = hasEnvValue(env, 'AI_ENCRYPTION_KEY')
  const vapid = hasEnvValue(env, 'VAPID_PUBLIC_KEY') && hasEnvValue(env, 'VAPID_PRIVATE_KEY')

  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    config: {
      database,
      jwt,
      supabase,
      aiEncryption,
      vapid,
    },
  })
})
