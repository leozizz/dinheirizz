# 🚀 Guia de Deploy e Operação no Cloudflare Pages — Dinheirizz

> **Documento Oficial de Engenharia & DevOps**  
> **Aplicação:** Dinheirizz (Gestão Financeira Pessoal e Empresarial)  
> **Stack:** React 19, TypeScript estrito, Vite 6 (`VitePWA`), Tailwind CSS v4, Hono 4 (`api/` + Pages Functions), Drizzle ORM, Supabase (PostgreSQL + Auth Admin), Resend, Pluggy (Open Finance Brasil), Google Gemini e Cloudflare Pages.

---

## 1. Visão Geral da Arquitetura

O Dinheirizz utiliza uma arquitetura **BFF (Backend-for-Frontend)** na edge da Cloudflare:

- **Frontend SPA + PWA (`src/` → `dist/`):** Single Page Application em React 19 + Vite 6. **Não** instancia `supabase-js` no navegador — toda autenticação, sessão e dados passam pela API `/api/*`.
- **Backend Edge API (`api/` + `functions/api/[[route]].ts`):** API Hono 4 executando em Cloudflare Pages Functions com `compatibility_flags = ["nodejs_compat", "nodejs_compat_populate_process_env"]`.
- **Banco de Dados Relacional:** Supabase PostgreSQL gerenciado com **Drizzle ORM** (`api/src/db/schema.ts`), com `{ max: 1 }` por requisição em edge workers.
- **Integrações Externas:** Supabase Auth Admin, Resend (OTP e alertas), Pluggy (Open Finance Brasil), Google Gemini (IA Multimodal / Copiloto), Web Push (VAPID), LivePix e Servidor MCP Pessoal (`/api/mcp`).

```
                ┌─────────────────────────────────────────────────────┐
                │                  Cloudflare Pages                   │
                │                                                     │
Cliente HTTP ──►│  /api/*  ──► Pages Functions (Hono API em Edge)    │──► Supabase PostgreSQL
                │                                                     │    Resend / Pluggy / Gemini
                │  /*      ──► Assets Estáticos SPA + PWA (dist/)     │
                └─────────────────────────────────────────────────────┘
```

---

## 2. Estado das Migrações Drizzle (Atenção Crítica)

O diretório `drizzle/` possui **13 arquivos SQL** (`0000` até `0011`, incluindo dois arquivos `0008_*`), cobrindo **20 tabelas** definidas em `api/src/db/schema.ts`:

| Migração | Escopo Principal | No `_journal.json`? |
| :--- | :--- | :---: |
| `0000_lively_mystique.sql` | `users`, `accounts`, `categories`, `transactions`, `pix_keys` | Sim (`idx: 0`) |
| `0001_add_user_profile_columns.sql` | Colunas de perfil em `users` | Sim (`idx: 1`) |
| `0002_create_insights_table.sql` | Cache de `insights` | Sim (`idx: 2`) |
| `0003_byok_and_roles.sql` | Roles e chaves BYOK | Sim (`idx: 3`) |
| `0004_overrated_veda.sql` | `user_ai_settings`, parcelamento e recorrência | Sim (`idx: 4`) |
| `0005_slow_phil_sheldon.sql` | Ajuste de dia útil e recorrência | Sim (`idx: 5`) |
| `0006_luxuriant_gressill.sql` | `budgets`, `verification_tokens`, `users.email_verified` | Sim (`idx: 6`) |
| `0007_square_lorna_dane.sql` | `credit_cards`, `invoices` e vínculos em `transactions` | Sim (`idx: 7`) |
| `0008_amusing_hannibal_king.sql` | `push_subscriptions`, `notification_preferences` | Sim (`idx: 8`) |
| `0008_subscription_ignores.sql` | `subscription_ignores` (rastreador de assinaturas) | **Não** |
| `0009_financial_profiles_and_goals.sql` | `financial_profiles`, `savings_goals` e `profile_id` | **Não** |
| `0010_open_finance.sql` | `open_finance_connections`, `open_finance_account_links` | **Não** |
| `0011_personal_api_tokens.sql` | `personal_api_tokens`, `mcp_audit_logs` | **Não** |

> [!WARNING]
> **Lacuna no `drizzle/meta/_journal.json`:** O arquivo `_journal.json` para em `idx: 8` (`0008_amusing_hannibal_king`). Por isso, rodar apenas `pnpm db:migrate` (`drizzle-kit migrate`) **não aplicará** as migrações `0008_subscription_ignores.sql`, `0009`, `0010` e `0011`!

### Como garantir que todas as 20 tabelas existam no Supabase de Produção
1. Verifique o estado atual com `pnpm db:status` (requer `DATABASE_URL`).
2. Para sincronizar o schema completo a partir de `api/src/db/schema.ts`, utilize:
   ```bash
   pnpm db:push
   ```
   *(Ou execute manualmente, em ordem, os SQLs `0008_subscription_ignores.sql`, `0009_financial_profiles_and_goals.sql`, `0010_open_finance.sql` e `0011_personal_api_tokens.sql` no **Supabase SQL Editor**.)*

---

## 3. Matriz Completa de Variáveis de Ambiente

A aplicação consome variáveis em **Build Time** (prefixo `VITE_` gravado no bundle `dist/`) e **Runtime** (injetadas nas Pages Functions via `c.env` e `process.env` graças a `nodejs_compat_populate_process_env`).

### 3.1. Variáveis de Build Time (Frontend / Cloudflare Build)

| Variável | Obrigatória | Padrão / Exemplo | Observação |
| :--- | :---: | :--- | :--- |
| `NODE_VERSION` | **SIM** | `20.18.0` ou `22` | Necessária no Cloudflare Pages para suportar Vite 6 e pnpm 10. |
| `VITE_LIVEPIX_USERNAME` | Não | `leozizz` | Username usado no modal "Apoiar com Pix" (`SupportModal.tsx`). |

### 3.2. Variáveis de Runtime (Pages Functions / API Backend)

Configure todas as variáveis sensíveis como **Secret (Encrypt)** no painel da Cloudflare Pages (ou via `wrangler pages secret put`).

#### A. Banco de Dados & Autenticação (Obrigatórias em Produção)

> [!CAUTION]
> **Rotação Obrigatória de Senha do Banco:** Caso o histórico antigo dos scripts (`scripts/clean_db.mjs`, `scripts/inspect_db.mjs`, `scripts/apply_migration.mjs`) tenha exposto a senha do PostgreSQL, rotacione imediatamente a senha do banco no Supabase Dashboard (**Project Settings > Database > Reset database password**) e atualize o secret `DATABASE_URL` na Cloudflare.

| Variável | Obrigatória | Secret | Descrição / Impacto se Ausente |
| :--- | :---: | :---: | :--- |
| `DATABASE_URL` | **SIM** | **SIM** | Connection String PostgreSQL do Supabase (use o **Pooler porta `6543`** com `?sslmode=require`). Sem ela, a API entra em fallback de memória (mock). |
| `SUPABASE_URL` | **SIM** | Não | URL do projeto Supabase (`https://<ref>.supabase.co`). Obrigatória para `signup`, `login` e `reset-password`. |
| `SUPABASE_SECRET_KEY` | **SIM** | **SIM** | Chave secreta moderna do Supabase (`sb_secret_...`). **Obrigatória** para `/api/v1/auth/signup` e `/reset-password` via Admin API (fallback legado: `SUPABASE_SERVICE_ROLE_KEY`). |
| `SUPABASE_PUBLISHABLE_KEY` | **SIM** | Não | Chave pública moderna do Supabase (`sb_publishable_...`) usada em fluxos de login/refresh (fallback legado: `SUPABASE_ANON_KEY`). |
| `JWT_SECRET` | **SIM** | **SIM** | Segredo canônico do BFF (32+ chars) para assinatura/validação de tokens HS256. Se ausente em produção (e sem o legado `SUPABASE_JWT_SECRET`), lança erro `500`. Veja [como gerar](./external-integrations-guide.md#como-gerar-o-jwt_secret-e-outros-segredos-de-32-caracteres). |

#### B. E-mails Transacionais — Resend (Obrigatório para Cadastro e Recuperação)

| Variável | Obrigatória | Secret | Descrição / Impacto se Ausente |
| :--- | :---: | :---: | :--- |
| `RESEND_API_KEY` | **SIM** | **SIM** | Chave `re_...` do Resend. Obrigatória em produção para envio de OTP de verificação e reset de senha. |
| `EMAIL_FROM` | **Recomendado** | Não | Remetente verificado no Resend, ex: `Dinheirizz <nao-responda@seudominio.com>`. **Atenção:** o código lê `EMAIL_FROM` (e **não** `RESEND_FROM_EMAIL`). Se omitido, usa `onboarding@resend.dev` (só envia para o e-mail dono da conta Resend). |

#### C. Inteligência Artificial & Criptografia BYOK

| Variável | Obrigatória | Secret | Descrição / Impacto se Ausente |
| :--- | :---: | :---: | :--- |
| `AI_ENCRYPTION_KEY` | **SIM** | **SIM** | Segredo de **32+ caracteres** para criptografar chaves BYOK na tabela `user_ai_settings` (AES-256-GCM + PBKDF2). Em produção, ausência ou tamanho `< 32` chars lança erro explícito; **nunca altere** após ir para produção ou usuários perderão acesso às chaves salvas. |
| `GEMINI_API_KEY` | Opcional | **SIM** | Chave da Google Gemini API usada para usuários `admin` / `corporate` sem chave BYOK própria. Usuários padrão configuram a própria chave nas Configurações. |

#### D. Open Finance Brasil — Pluggy (Obrigatório para Conexão Bancária Real)

| Variável | Obrigatória | Secret | Descrição / Impacto se Ausente |
| :--- | :---: | :---: | :--- |
| `PLUGGY_CLIENT_ID` | **SIM*** | **SIM** | Client ID da aplicação no Pluggy Dashboard. *Se ausente em produção (com `OPEN_FINANCE_SANDBOX` diferente de `true`), `/api/v1/open-finance/connect-token` retorna **HTTP 503** (`Provedor Open Finance não configurado`). |
| `PLUGGY_CLIENT_SECRET` | **SIM*** | **SIM** | Client Secret da aplicação no Pluggy Dashboard. |
| `PLUGGY_WEBHOOK_SECRET` | **SIM*** | **SIM** | Segredo HMAC-SHA256 configurado no webhook do Pluggy. Sem ele, `POST /api/v1/open-finance/webhook` retorna **HTTP 401**. |
| `OPEN_FINANCE_SANDBOX` | Opcional | Não | Defina como `false` em produção com Pluggy real. Defina como `true` apenas se quiser forçar o adaptador Sandbox em homologação/preview. |

#### E. Web Push Notifications (VAPID)

| Variável | Obrigatória | Secret | Descrição / Impacto se Ausente |
| :--- | :---: | :---: | :--- |
| `VAPID_PUBLIC_KEY` | **SIM** | Não | Chave pública ECDSA P-256 em Base64URL. Em produção, a ausência ou chave inválida lança erro explícito. |
| `VAPID_PRIVATE_KEY` | **SIM** | **SIM** | Chave privada ECDSA P-256 em formato **PKCS8 Base64URL**. Obrigatória em produção. |
| `VAPID_SUBJECT` | Opcional | Não | Contato `mailto:` ou `https://`. Padrão: `mailto:notificacoes@dinheirizz.com`. |

> [!CAUTION]
> **Nunca** adicione o prefixo `VITE_` em `DATABASE_URL`, `SUPABASE_SECRET_KEY`, `JWT_SECRET`, `AI_ENCRYPTION_KEY`, `RESEND_API_KEY`, `PLUGGY_CLIENT_SECRET`, `PLUGGY_WEBHOOK_SECRET` ou `VAPID_PRIVATE_KEY`.

---

## 4. Passo a Passo de Deploy no Cloudflare Pages

### Método A: Deploy Contínuo via GitHub (Recomendado)

1. Acesse [dash.cloudflare.com](https://dash.cloudflare.com/) > **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
2. Selecione o repositório `leozizz/dinheirizz` e o branch de produção (`main`).
3. Configure o build:
   - **Framework preset:** `Vite` (ou `None`)
   - **Build command:** `pnpm build`
   - **Build output directory:** `dist`
4. Em **Settings > Environment variables** (para **Production** e, se aplicável, **Preview**):
   - Adicione `NODE_VERSION=22` (ou `20.18.0`) e `VITE_LIVEPIX_USERNAME`.
   - Adicione todos os segredos de Runtime listados na Seção 3.2 (marcando **Encrypt** nos sensíveis).
5. Salve e dispare o deploy (**Save and Deploy**).

### Método B: Deploy Manual e Secrets via Wrangler CLI

```bash
# 1. Autenticar e gerar build
npx wrangler login
pnpm build

# 2. Cadastrar segredos de produção (uma única vez ou ao rotacionar)
npx wrangler pages secret put DATABASE_URL --project-name dinheirizz
npx wrangler pages secret put SUPABASE_URL --project-name dinheirizz
npx wrangler pages secret put SUPABASE_PUBLISHABLE_KEY --project-name dinheirizz
npx wrangler pages secret put SUPABASE_SECRET_KEY --project-name dinheirizz
npx wrangler pages secret put JWT_SECRET --project-name dinheirizz
npx wrangler pages secret put RESEND_API_KEY --project-name dinheirizz
npx wrangler pages secret put EMAIL_FROM --project-name dinheirizz
npx wrangler pages secret put AI_ENCRYPTION_KEY --project-name dinheirizz
npx wrangler pages secret put PLUGGY_CLIENT_ID --project-name dinheirizz
npx wrangler pages secret put PLUGGY_CLIENT_SECRET --project-name dinheirizz
npx wrangler pages secret put PLUGGY_WEBHOOK_SECRET --project-name dinheirizz
npx wrangler pages secret put VAPID_PUBLIC_KEY --project-name dinheirizz
npx wrangler pages secret put VAPID_PRIVATE_KEY --project-name dinheirizz

# 3. Publicar
npx wrangler pages deploy dist --project-name dinheirizz --branch main
```

> [!IMPORTANT]
> Após alterar qualquer variável ou secret no painel da Cloudflare Pages, é necessário **disparar um novo deploy (Retry deployment)** para que o novo snapshot de variáveis entre em vigor nas Functions e no bundle `VITE_*`.

---

## 5. Configuração do `wrangler.toml`

```toml
name = "dinheirizz"
compatibility_date = "2024-09-23"
compatibility_flags = ["nodejs_compat", "nodejs_compat_populate_process_env"]
pages_build_output_dir = "dist"

[vars]
ENVIRONMENT = "production"
```

- `nodejs_compat` habilita APIs Node (`node:async_hooks`, `Buffer`, etc.) usadas pelo driver `postgres` e Hono.
- `nodejs_compat_populate_process_env` garante que variáveis configuradas no painel da Cloudflare também fiquem acessíveis via `process.env.*` além de `c.env.*`.
- `ENVIRONMENT = "production"` ativa as travas estritas de segurança (exigência de `JWT_SECRET`, `SUPABASE_SECRET_KEY`, `AI_ENCRYPTION_KEY`, `VAPID_*`, `RESEND_API_KEY` e credenciais `PLUGGY_*`).

---

## 6. Guia de Troubleshooting em Produção

### 6.1. Erro `503 Provedor Open Finance não configurado` (Pluggy)
- **Sintoma:**
  ```json
  {
    "error": "Provedor Open Finance não configurado",
    "message": "As credenciais do Pluggy não estão disponíveis neste ambiente."
  }
  ```
- **Causa:** `wrangler.toml` define `ENVIRONMENT = "production"`, mas `PLUGGY_CLIENT_ID` e/ou `PLUGGY_CLIENT_SECRET` não estão definidos nas Environment Variables da Cloudflare Pages (e `OPEN_FINANCE_SANDBOX` não é `true`).
- **Solução:** Siga o [Guia de Integrações Externas (Pluggy)](./external-integrations-guide.md#1-pluggy-open-finance-brasil) para obter as credenciais no Pluggy Dashboard, cadastre `PLUGGY_CLIENT_ID`, `PLUGGY_CLIENT_SECRET`, `PLUGGY_WEBHOOK_SECRET` e `OPEN_FINANCE_SANDBOX=false` na Cloudflare Pages e refaça o deploy.

### 6.2. Erro `401 Assinatura de webhook inválida ou ausente` no Pluggy Webhook
- **Causa:** `PLUGGY_WEBHOOK_SECRET` ausente na Cloudflare ou diferente do secret configurado no webhook do Pluggy (`https://<seu-dominio>/api/v1/open-finance/webhook`).
- **Solução:** Confirme que o Pluggy envia o header `x-pluggy-signature` (ou `x-open-finance-signature`) assinado com HMAC-SHA256 usando exatamente o mesmo valor de `PLUGGY_WEBHOOK_SECRET`.

### 6.3. Erro `500 Serviço de autenticação não configurado` no Cadastro / Reset de Senha
- **Causa:** `SUPABASE_URL` ou `SUPABASE_SECRET_KEY` (ou legado `SUPABASE_SERVICE_ROLE_KEY`) ausentes nas variáveis de runtime da Cloudflare.
- **Solução:** Copie a Secret Key (`sb_secret_...`) em Supabase Dashboard > **Project Settings > API Keys** e adicione como Secret `SUPABASE_SECRET_KEY` na Cloudflare.

### 6.4. E-mails OTP não chegam ou falham com erro de domínio no Resend
- **Causa:** `EMAIL_FROM` não configurado (usando fallback `onboarding@resend.dev`, que só entrega para o e-mail dono da conta Resend) ou `RESEND_FROM_EMAIL` usado por engano.
- **Solução:** Use exatamente o nome **`EMAIL_FROM`** com um domínio verificado no Resend (ex: `Dinheirizz <nao-responda@dinheirizz.com>`).

### 6.5. Erro `500` ao acessar Open Finance, Metas, Perfis PJ/PF ou Tokens MCP
- **Causa:** Tabelas das migrações `0008_subscription_ignores.sql` a `0011_personal_api_tokens.sql` não foram criadas porque não constam em `drizzle/meta/_journal.json`.
- **Solução:** Execute `pnpm db:push` apontando para a `DATABASE_URL` de produção ou aplique os SQLs pendentes no Supabase SQL Editor.

### 6.6. Notificações Web Push param de funcionar após deploy ou cold start
- **Causa:** `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` não configuradas; o Worker gera chaves efêmeras em memória.
- **Solução:** Gere um par de chaves P-256 persistente conforme o [Guia de Integrações Externas](./external-integrations-guide.md#5-web-push-notifications-vapid) e configure ambos os secrets na Cloudflare.

---

## 7. Checklist Final Pré-Deploy em Produção

- [ ] Todas as migrações até `0011_personal_api_tokens.sql` aplicadas no Supabase (`pnpm db:migrate`).
- [ ] `DATABASE_URL` usando Supabase Pooler (porta `6543`, `?sslmode=require`) e senha rotacionada caso tenha sido exposta anteriormente.
- [ ] `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` e `JWT_SECRET` configurados na Cloudflare.
- [ ] `RESEND_API_KEY` e `EMAIL_FROM` (com domínio verificado no Resend) configurados.
- [ ] `AI_ENCRYPTION_KEY` (32+ chars únicos) configurada e anotada em cofre seguro.
- [ ] `PLUGGY_CLIENT_ID`, `PLUGGY_CLIENT_SECRET`, `PLUGGY_WEBHOOK_SECRET` e `OPEN_FINANCE_SANDBOX=false` configurados na Cloudflare + Webhook registrado no Pluggy.
- [ ] `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` configurados para Web Push persistente.
- [ ] `pnpm standards:review`, `pnpm build` e `pnpm test` aprovados antes do merge na `main`.
