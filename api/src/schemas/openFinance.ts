import { z } from 'zod'

export const openFinanceCreateProviderSchema = z.enum(['pluggy', 'sandbox'])
export type OpenFinanceCreateProvider = z.infer<typeof openFinanceCreateProviderSchema>

export const openFinanceProviderSchema = z.enum(['pluggy', 'belvo', 'sandbox'])
export type OpenFinanceProvider = z.infer<typeof openFinanceProviderSchema>

export const openFinanceStatusSchema = z.enum([
  'active',
  'updating',
  'waiting_user_input',
  'login_error',
  'outdated',
  'revoked'
])
export type OpenFinanceStatus = z.infer<typeof openFinanceStatusSchema>

export const pluggyWebhookEventTypeSchema = z.enum([
  'item/created',
  'item/updated',
  'item/error',
  'item/waiting_user_input',
  'item/deleted',
  'transactions/created',
  'transactions/updated',
  'transactions/deleted'
])
export type PluggyWebhookEventType = z.infer<typeof pluggyWebhookEventTypeSchema>

export const connectTokenRequestSchema = z.object({
  provider: openFinanceCreateProviderSchema.default('pluggy'),
  itemId: z.string().min(1).optional(),
  profileId: z.string().uuid('ID de perfil inválido').optional().nullable()
})
export type ConnectTokenRequest = z.infer<typeof connectTokenRequestSchema>

export const createConnectionRequestSchema = z.object({
  provider: openFinanceCreateProviderSchema,
  externalItemId: z.string().min(1, 'externalItemId é obrigatório'),
  institutionId: z.string().min(1, 'institutionId é obrigatório'),
  institutionName: z.string().min(1, 'institutionName é obrigatório'),
  institutionLogoUrl: z.string().url().optional().nullable(),
  profileId: z.string().uuid('ID de perfil inválido').optional().nullable()
})
export type CreateConnectionRequest = z.infer<typeof createConnectionRequestSchema>

export const webhookEventSchema = z
  .object({
    event: pluggyWebhookEventTypeSchema,
    eventId: z.string().min(1).optional(),
    itemId: z.string().min(1).optional(),
    id: z.string().min(1).optional(),
    accountId: z.string().min(1).optional(),
    triggeredBy: z.string().optional(),
    error: z
      .object({
        code: z.string().optional(),
        message: z.string().optional()
      })
      .optional(),
    transactionIds: z.array(z.string().min(1)).optional(),
    deletedTransactionIds: z.array(z.string().min(1)).optional(),
    createdTransactionsLink: z.string().optional(),
    data: z.record(z.unknown()).optional()
  })
  .transform((payload, ctx) => {
    const dataItemId =
      typeof payload.data?.itemId === 'string' && payload.data.itemId.length > 0
        ? payload.data.itemId
        : undefined
    const resolvedItemId = payload.itemId ?? dataItemId ?? payload.id
    if (!resolvedItemId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'itemId é obrigatório no payload do webhook',
        path: ['itemId']
      })
      return z.NEVER
    }
    return {
      ...payload,
      itemId: resolvedItemId
    }
  })
export type WebhookEventPayload = z.infer<typeof webhookEventSchema>
