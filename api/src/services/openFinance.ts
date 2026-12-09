import type { RuntimeEnv } from '../lib/env'
import { isProductionEnv } from '../lib/env'
import type { OpenFinanceProvider } from '../schemas/openFinance'

export interface ConnectTokenResult {
  connectToken: string
  provider: OpenFinanceProvider
  mode: 'sandbox' | 'production'
  consentScope: 'read_only'
  expiresAt: string
}

export type ExternalItemStatus =
  | 'active'
  | 'updating'
  | 'waiting_user_input'
  | 'login_error'
  | 'outdated'

export interface PluggyProductStatusDetail {
  isUpdated?: boolean
  lastUpdatedAt?: string | null
  warnings?: Array<{
    code?: string
    message?: string
    providerMessage?: string
  }>
}

export interface ExternalItemStatusDetail {
  accounts?: PluggyProductStatusDetail
  creditCards?: PluggyProductStatusDetail
  transactions?: PluggyProductStatusDetail
}

export interface ExternalItemInfo {
  externalItemId: string
  status: ExternalItemStatus
  executionStatus?: string | null
  statusDetail?: ExternalItemStatusDetail | null
  error?: { code?: string; message?: string } | null
  institutionId: string
  institutionName: string
  consentExpiresAt: string | null
}

export interface ExternalAccountInfo {
  externalAccountId: string
  type: 'BANK' | 'CREDIT'
  name: string
  balance: number
  creditLimit?: number
  lastFourDigits?: string
  brand?: string
}

export interface ExternalTransactionInfo {
  externalId: string
  externalAccountId: string
  amount: number
  type: 'income' | 'expense'
  description: string
  occurredAt: string
}

export interface OpenFinanceProviderAdapter {
  readonly provider: OpenFinanceProvider
  readonly mode: 'sandbox' | 'production'
  createConnectToken(params: {
    userId: string
    itemId?: string
  }): Promise<ConnectTokenResult>
  getItem(externalItemId: string): Promise<ExternalItemInfo>
  listAccounts(externalItemId: string): Promise<ExternalAccountInfo[]>
  listTransactions(
    externalAccountId: string,
    options?: { from?: string; to?: string }
  ): Promise<ExternalTransactionInfo[]>
  revokeItem(externalItemId: string): Promise<void>
}

const toHex = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

const constantTimeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export const computeHmacSha256Hex = async (
  rawBody: string,
  secret: string
): Promise<string> => {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody))
  return toHex(signature)
}

export interface ParsedPluggySignature {
  timestamp?: number
  signatures: string[]
}

export const parsePluggySignatureHeader = (
  signatureHeader: string
): ParsedPluggySignature => {
  const parts = signatureHeader
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)

  let timestamp: number | undefined
  const signatures: string[] = []

  for (const part of parts) {
    const eqIndex = part.indexOf('=')
    if (eqIndex <= 0) continue
    const key = part.slice(0, eqIndex).trim().toLowerCase()
    const value = part.slice(eqIndex + 1).trim()
    if (!value) continue

    if (key === 't') {
      const parsedTs = Number(value)
      if (Number.isInteger(parsedTs) && parsedTs > 0) {
        timestamp = parsedTs
      }
    } else if (key === 'v1') {
      signatures.push(value)
    }
  }

  return { timestamp, signatures }
}

export const computePluggyWebhookSignature = async (
  rawBody: string,
  secret: string,
  timestampSeconds = Math.floor(Date.now() / 1000)
): Promise<{ timestamp: number; signature: string; header: string }> => {
  const signature = await computeHmacSha256Hex(
    `${timestampSeconds}.${rawBody}`,
    secret
  )
  return {
    timestamp: timestampSeconds,
    signature,
    header: `t=${timestampSeconds},v1=${signature}`
  }
}

export const verifyHmacSha256Signature = async (
  rawBody: string,
  signatureHeader: string | undefined | null,
  secret: string | undefined | null,
  options?: {
    nowSeconds?: number
    toleranceSeconds?: number
    allowLegacy?: boolean
  }
): Promise<boolean> => {
  if (!signatureHeader || !secret) return false
  const trimmed = signatureHeader.trim()
  if (!trimmed) return false

  if (trimmed.includes('t=') || trimmed.includes('v1=')) {
    const parsed = parsePluggySignatureHeader(trimmed)
    if (parsed.timestamp === undefined || parsed.signatures.length === 0) {
      return false
    }
    const nowSeconds = options?.nowSeconds ?? Math.floor(Date.now() / 1000)
    const tolerance = options?.toleranceSeconds ?? 300
    if (Math.abs(nowSeconds - parsed.timestamp) > tolerance) {
      return false
    }
    const expected = await computeHmacSha256Hex(
      `${parsed.timestamp}.${rawBody}`,
      secret
    )
    return parsed.signatures.some((sig) =>
      constantTimeEqual(sig.toLowerCase(), expected.toLowerCase())
    )
  }

  const allowLegacy = options?.allowLegacy ?? !isProductionEnv()
  if (!allowLegacy) return false

  const normalizedHeader = trimmed.replace(/^sha256=/i, '').toLowerCase()
  if (!normalizedHeader) return false
  const expected = await computeHmacSha256Hex(rawBody, secret)
  return constantTimeEqual(normalizedHeader, expected.toLowerCase())
}

export class SandboxOpenFinanceAdapter implements OpenFinanceProviderAdapter {
  readonly provider: OpenFinanceProvider
  readonly mode = 'sandbox' as const

  constructor(provider: OpenFinanceProvider = 'sandbox') {
    this.provider = provider
  }

  async createConnectToken(params: {
    userId: string
    itemId?: string
  }): Promise<ConnectTokenResult> {
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString()
    const suffix = params.itemId ? `reconnect-${params.itemId}` : params.userId.slice(0, 8)
    const token = `sbx-token-${this.provider}-${suffix}-${Date.now()}`
    return {
      connectToken: token,
      provider: this.provider,
      mode: 'sandbox',
      consentScope: 'read_only',
      expiresAt
    }
  }

  async getItem(externalItemId: string): Promise<ExternalItemInfo> {
    return {
      externalItemId,
      status: 'active',
      institutionId: '201',
      institutionName: 'Nubank Sandbox',
      consentExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
    }
  }

  async listAccounts(externalItemId: string): Promise<ExternalAccountInfo[]> {
    return [
      {
        externalAccountId: `sandbox-acc-checking-${externalItemId}`,
        type: 'BANK',
        name: 'Conta Corrente',
        balance: 4250.8
      },
      {
        externalAccountId: `sandbox-acc-credit-${externalItemId}`,
        type: 'CREDIT',
        name: 'Cartão Gold',
        balance: -890.5,
        creditLimit: 6000,
        lastFourDigits: '4821',
        brand: 'mastercard'
      }
    ]
  }

  async listTransactions(externalAccountId: string): Promise<ExternalTransactionInfo[]> {
    const itemSuffix = externalAccountId.replace(/^sandbox-acc-(checking|credit)-/, '')
    if (externalAccountId.startsWith('sandbox-acc-credit-')) {
      return [
        {
          externalId: `sandbox-cc-tx-1-${itemSuffix}`,
          externalAccountId,
          amount: 55.9,
          type: 'expense',
          description: 'Netflix.com',
          occurredAt: '2026-11-17T10:00:00.000Z'
        }
      ]
    }

    return [
      {
        externalId: `sandbox-tx-1-${itemSuffix}`,
        externalAccountId,
        amount: 42.9,
        type: 'expense',
        description: 'iFood *Restaurante',
        occurredAt: '2026-11-18T14:30:00.000Z'
      },
      {
        externalId: `sandbox-tx-2-${itemSuffix}`,
        externalAccountId,
        amount: 28.5,
        type: 'expense',
        description: 'Uber *Viagem',
        occurredAt: '2026-11-19T09:15:00.000Z'
      },
      {
        externalId: `sandbox-tx-3-${itemSuffix}`,
        externalAccountId,
        amount: 5500.0,
        type: 'income',
        description: 'Salário Mensal',
        occurredAt: '2026-11-05T08:00:00.000Z'
      }
    ]
  }

  async revokeItem(_externalItemId: string): Promise<void> {
    return Promise.resolve()
  }
}

const PLUGGY_API_KEY_TTL_MS = 100 * 60 * 1000
const PLUGGY_MAX_TRANSACTION_PAGES = 100
const pluggyApiKeyCache = new Map<string, { apiKey: string; expiresAtMs: number }>()

export const clearPluggyApiKeyCache = (): void => {
  pluggyApiKeyCache.clear()
}

const mapPluggyItemStatus = (status: string): ExternalItemStatus => {
  switch (status) {
    case 'WAITING_USER_INPUT':
      return 'waiting_user_input'
    case 'LOGIN_ERROR':
      return 'login_error'
    case 'OUTDATED':
      return 'outdated'
    case 'UPDATING':
      return 'updating'
    default:
      return 'active'
  }
}

export class PluggyAdapter implements OpenFinanceProviderAdapter {
  readonly provider = 'pluggy' as const
  readonly mode = 'production' as const
  private readonly clientId: string
  private readonly clientSecret: string
  private readonly baseUrl = 'https://api.pluggy.ai'

  constructor(clientId: string, clientSecret: string) {
    this.clientId = clientId
    this.clientSecret = clientSecret
  }

  private async getApiKey(forceRefresh = false): Promise<string> {
    if (!forceRefresh) {
      const cached = pluggyApiKeyCache.get(this.clientId)
      if (cached && cached.expiresAtMs > Date.now()) {
        return cached.apiKey
      }
    }

    const res = await fetch(`${this.baseUrl}/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: this.clientId,
        clientSecret: this.clientSecret
      })
    })
    if (!res.ok) {
      throw new Error(`Pluggy auth failed with status ${res.status}`)
    }
    const data = (await res.json()) as { apiKey: string }
    pluggyApiKeyCache.set(this.clientId, {
      apiKey: data.apiKey,
      expiresAtMs: Date.now() + PLUGGY_API_KEY_TTL_MS
    })
    return data.apiKey
  }

  private async fetchWithAuth(
    url: string,
    init?: RequestInit,
    retried = false
  ): Promise<Response> {
    const apiKey = await this.getApiKey(retried)
    const headers = new Headers(init?.headers)
    headers.set('X-API-KEY', apiKey)

    const res = await fetch(url, {
      ...init,
      headers
    })

    if (res.status === 401 && !retried) {
      pluggyApiKeyCache.delete(this.clientId)
      return this.fetchWithAuth(url, init, true)
    }

    return res
  }

  private resolveNextTransactionsUrl(next: string): string {
    const trimmed = next.trim()
    if (trimmed.startsWith('?')) {
      return `${this.baseUrl}/v2/transactions${trimmed}`
    }
    if (trimmed.startsWith('/')) {
      if (trimmed.startsWith('/v2/') || trimmed.startsWith('/transactions')) {
        return `${this.baseUrl}${trimmed}`
      }
      throw new Error('URL de paginação Pluggy inválida')
    }
    let parsed: URL
    try {
      parsed = new URL(trimmed)
    } catch {
      throw new Error('URL de paginação Pluggy inválida')
    }
    if (parsed.origin !== this.baseUrl) {
      throw new Error('Host externo não permitido na paginação Pluggy')
    }
    return parsed.toString()
  }

  async createConnectToken(params: {
    userId: string
    itemId?: string
  }): Promise<ConnectTokenResult> {
    const res = await this.fetchWithAuth(`${this.baseUrl}/connect_token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: params.itemId,
        options: { clientUserId: params.userId }
      })
    })
    if (!res.ok) {
      throw new Error(`Pluggy connect_token failed with status ${res.status}`)
    }
    const data = (await res.json()) as { accessToken: string }
    return {
      connectToken: data.accessToken,
      provider: 'pluggy',
      mode: 'production',
      consentScope: 'read_only',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString()
    }
  }

  async getItem(externalItemId: string): Promise<ExternalItemInfo> {
    const res = await this.fetchWithAuth(
      `${this.baseUrl}/items/${encodeURIComponent(externalItemId)}`
    )
    if (!res.ok) {
      throw new Error(`Pluggy getItem failed with status ${res.status}`)
    }
    const item = (await res.json()) as {
      id: string
      status: string
      executionStatus?: string | null
      statusDetail?: ExternalItemStatusDetail | null
      error?: { code?: string; message?: string } | null
      connector: { id: number; name: string }
      consentExpiresAt?: string | null
    }

    return {
      externalItemId: item.id,
      status: mapPluggyItemStatus(item.status),
      executionStatus: item.executionStatus ?? null,
      statusDetail: item.statusDetail ?? null,
      error: item.error ?? null,
      institutionId: String(item.connector.id),
      institutionName: item.connector.name,
      consentExpiresAt: item.consentExpiresAt ?? null
    }
  }

  async listAccounts(externalItemId: string): Promise<ExternalAccountInfo[]> {
    const res = await this.fetchWithAuth(
      `${this.baseUrl}/accounts?itemId=${encodeURIComponent(externalItemId)}`
    )
    if (!res.ok) {
      throw new Error(`Pluggy listAccounts failed with status ${res.status}`)
    }
    const data = (await res.json()) as {
      results: Array<{
        id: string
        type: 'BANK' | 'CREDIT'
        name: string
        balance: number
        creditData?: { creditLimit?: number }
        number?: string
      }>
    }
    return data.results.map((acc) => ({
      externalAccountId: acc.id,
      type: acc.type === 'CREDIT' ? 'CREDIT' : 'BANK',
      name: acc.name,
      balance: acc.balance,
      creditLimit: acc.creditData?.creditLimit,
      lastFourDigits: acc.number ? acc.number.slice(-4) : undefined
    }))
  }

  async listTransactions(
    externalAccountId: string,
    options?: { from?: string; to?: string }
  ): Promise<ExternalTransactionInfo[]> {
    const qs = new URLSearchParams({ accountId: externalAccountId })
    if (options?.from) qs.set('from', options.from)
    if (options?.to) qs.set('to', options.to)

    const allTransactions: ExternalTransactionInfo[] = []
    let nextUrl: string | null = `${this.baseUrl}/v2/transactions?${qs.toString()}`
    let pageCount = 0

    while (nextUrl && pageCount < PLUGGY_MAX_TRANSACTION_PAGES) {
      pageCount++
      const res = await this.fetchWithAuth(nextUrl)
      if (!res.ok) {
        throw new Error(`Pluggy listTransactions failed with status ${res.status}`)
      }
      const data = (await res.json()) as {
        results?: Array<{
          id: string
          amount: number
          type: 'DEBIT' | 'CREDIT'
          description: string
          date: string
        }>
        next?: string | null
      }

      const pageResults = data.results ?? []
      for (const tx of pageResults) {
        allTransactions.push({
          externalId: tx.id,
          externalAccountId,
          amount: Math.abs(tx.amount),
          type: tx.type === 'CREDIT' ? 'income' : 'expense',
          description: tx.description,
          occurredAt: tx.date
        })
      }

      nextUrl =
        typeof data.next === 'string' && data.next.trim().length > 0
          ? this.resolveNextTransactionsUrl(data.next)
          : null
    }

    return allTransactions
  }

  async revokeItem(externalItemId: string): Promise<void> {
    const res = await this.fetchWithAuth(
      `${this.baseUrl}/items/${encodeURIComponent(externalItemId)}`,
      { method: 'DELETE' }
    )
    if (!res.ok && res.status !== 404) {
      throw new Error(`Pluggy revokeItem failed with status ${res.status}`)
    }
  }
}

export class OpenFinanceConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OpenFinanceConfigError'
  }
}

export const getOpenFinanceAdapter = (
  provider: OpenFinanceProvider,
  env?: Partial<RuntimeEnv>
): OpenFinanceProviderAdapter => {
  if (provider === 'belvo') {
    throw new Error('Provedor Belvo não é mais suportado. Utilize o Pluggy.')
  }

  const sandboxFlag = env?.OPEN_FINANCE_SANDBOX ?? process.env.OPEN_FINANCE_SANDBOX
  if (provider === 'sandbox' || sandboxFlag === 'true') {
    return new SandboxOpenFinanceAdapter(provider)
  }

  if (provider === 'pluggy') {
    const clientId = env?.PLUGGY_CLIENT_ID ?? process.env.PLUGGY_CLIENT_ID
    const clientSecret = env?.PLUGGY_CLIENT_SECRET ?? process.env.PLUGGY_CLIENT_SECRET
    if (clientId && clientSecret) {
      return new PluggyAdapter(clientId, clientSecret)
    }
  }

  if (isProductionEnv(env)) {
    throw new OpenFinanceConfigError(
      'As credenciais do Pluggy não estão disponíveis neste ambiente.'
    )
  }

  return new SandboxOpenFinanceAdapter(provider)
}
