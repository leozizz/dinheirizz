# 🔌 Guia de Configuração de Serviços Externos & Produção — Dinheirizz

Este guia detalha como cadastrar, configurar e validar **todas** as integrações externas utilizadas pelo Dinheirizz para evitar bloqueios em produção.

---

## 1. Pluggy (Open Finance Brasil)

O Dinheirizz utiliza exclusivamente o **Pluggy** (`pluggy-connect-sdk` no frontend e `PluggyAdapter` em `api/src/services/openFinance.ts` no backend; o adaptador legado Belvo foi removido na Issue #97).

### Por que ocorre o erro `503 Provedor Open Finance não configurado`?
Em produção (`ENVIRONMENT = "production"` no `wrangler.toml`), se `PLUGGY_CLIENT_ID` ou `PLUGGY_CLIENT_SECRET` estiverem vazios e `OPEN_FINANCE_SANDBOX` não for `"true"`, o endpoint `POST /api/v1/open-finance/connect-token` bloqueia o fallback de sandbox e retorna:
```json
{
  "error": "Provedor Open Finance não configurado",
  "message": "As credenciais do Pluggy não estão disponíveis neste ambiente."
}
```

### Passo a passo para ativar o Pluggy em Produção
1. **Criar conta e aplicação no Pluggy:**
   - Acesse [dashboard.pluggy.ai](https://dashboard.pluggy.ai/) e crie sua conta/organização.
   - Crie uma nova aplicação (ou acesse **API Keys / Credentials**) para obter:
     - `PLUGGY_CLIENT_ID`
     - `PLUGGY_CLIENT_SECRET`
2. **Configurar o Webhook do Pluggy:**
   - No painel do Pluggy, vá em **Webhooks** > **Create Webhook**.
   - **URL de destino:** `https://<seu-dominio-producao>/api/v1/open-finance/webhook`
   - **Secret:** Gere uma string forte aleatória e salve o mesmo valor em `PLUGGY_WEBHOOK_SECRET`.
   - O backend valida os headers `x-pluggy-signature` ou `x-open-finance-signature` via HMAC-SHA256 (`api/src/routes/openFinance.ts`).
3. **Configurar na Cloudflare Pages:**
   - Adicione como **Secrets**: `PLUGGY_CLIENT_ID`, `PLUGGY_CLIENT_SECRET`, `PLUGGY_WEBHOOK_SECRET`.
   - Adicione como variável normal: `OPEN_FINANCE_SANDBOX=false`.
   - Faça um novo deploy (**Retry deployment**).
4. **Uso pelo usuário final & Limite de CPF:**
   - O modal de conexão abre o widget **Pluggy Connect** (`pluggy-connect-sdk`) e oferece guia para o **Meu Pluggy** (`https://meu.pluggy.ai`).
   - **Importante:** O plano pessoal/gratuito do Meu Pluggy possui limite regulatório/comercial de **até 5 conexões/contas por CPF** (exibido na UI).
5. **Modo Sandbox (Apenas Homologação/Dev):**
   - Para testar o fluxo sem credenciais reais em desenvolvimento local ou preview, defina `OPEN_FINANCE_SANDBOX=true`.

---

## 2. Supabase (PostgreSQL + Auth Admin + JWT)

O frontend **não** usa `supabase-js`. Toda comunicação com o Supabase acontece pelo backend Hono (`api/src/routes/auth.ts` e `api/src/db/client.ts`).

### Variáveis necessárias
No **Supabase Dashboard > Project Settings**:
1. **Database > Connection string (URI):**
   - Selecione **Transaction Pooler** (porta `6543`) e adicione `?sslmode=require` ao final.
   - Salve em `DATABASE_URL` (Secret na Cloudflare).
2. **API > Project URL e Keys:**
   - `SUPABASE_URL`: URL do projeto (`https://<ref>.supabase.co`).
   - `SUPABASE_ANON_KEY`: Chave `anon` / `public`.
   - `SUPABASE_SERVICE_ROLE_KEY`: Chave `service_role` (**Secret obrigatório** — usada pelo BFF em `/api/v1/auth/signup` e `/api/v1/auth/reset-password` via `/auth/v1/admin/users` para que o cadastro use exclusivamente o OTP do Resend).
   - `SUPABASE_JWT_SECRET`: Campo **JWT Secret** (**Secret obrigatório** — valida tokens Bearer em todas as rotas protegidas).

### Sincronização do Banco de Dados (13 Migrações)
> [!WARNING]
> O arquivo `drizzle/meta/_journal.json` lista apenas as migrações `0000` a `0008_amusing_hannibal_king`. As migrações `0008_subscription_ignores.sql`, `0009_financial_profiles_and_goals.sql`, `0010_open_finance.sql` e `0011_personal_api_tokens.sql` **não** são executadas por `pnpm db:migrate`.

Para garantir que todas as 20 tabelas existam no Supabase:
```bash
# Opção 1: Sincronizar schema diretamente via Drizzle Kit
pnpm db:push
```
Ou execute manualmente os 4 arquivos SQL pendentes (`0008_subscription_ignores.sql` até `0011_personal_api_tokens.sql`) no **SQL Editor** do Supabase.

---

## 3. Resend (E-mails Transacionais & OTP)

O cadastro de novos usuários e a recuperação de senha dependem do Resend (`api/src/services/email.ts`).

### Passo a passo
1. Crie uma conta em [resend.com](https://resend.com/) e gere uma API Key (`re_...`) para `RESEND_API_KEY`.
2. **Verifique seu domínio próprio** em **Domains** (configurando registros DNS SPF, DKIM e DMARC).
3. Configure `EMAIL_FROM` com um remetente do domínio verificado, por exemplo:
   ```text
   Dinheirizz <nao-responda@dinheirizz.com>
   ```
   > [!NOTE]
   > O código lê **`EMAIL_FROM`** (e **não** `RESEND_FROM_EMAIL`). Sem `EMAIL_FROM`, o sistema usa `Dinheirizz <onboarding@resend.dev>`, que o Resend bloqueia para qualquer destinatário diferente do e-mail dono da conta.

---

## 4. Google Gemini AI & Criptografia BYOK

O Dinheirizz suporta **BYOK (Bring Your Own Key)** para o Copiloto Financeiro, OCR de Comprovantes e Insights:
- **Usuários comuns:** Inserem sua própria chave gratuita do [Google AI Studio](https://aistudio.google.com/app/apikey) (ou OpenAI/Anthropic) nas **Configurações** da aplicação. A chave é criptografada com **AES-256-GCM + PBKDF2** (`api/src/services/crypto.ts`) e salva na tabela `user_ai_settings`.
- **`AI_ENCRYPTION_KEY` (Obrigatório em Produção):** Defina uma string secreta de 32+ caracteres na Cloudflare. **Nunca altere essa chave após usuários salvarem suas API keys**, ou as chaves salvas não poderão ser descriptografadas.
- **`GEMINI_API_KEY` (Opcional):** Usada automaticamente apenas para usuários com role `admin` ou `corporate` quando não possuem chave BYOK configurada.

---

## 5. Web Push Notifications (VAPID)

As notificações proativas de contas a vencer e orçamento (`api/src/services/webPush.ts`) utilizam a Web Push API com assinatura **VAPID (ECDSA P-256)**.

Se `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` não estiverem configuradas na Cloudflare, o Worker gera um par de chaves efêmero em memória a cada cold start, invalidando todas as assinaturas já registradas pelos navegadores.

### Como gerar chaves VAPID compatíveis com WebCrypto (`raw` + `pkcs8` Base64URL)
Execute o comando abaixo localmente com Node.js 20+:
```bash
node -e "
const { subtle } = globalThis.crypto;
const toB64Url = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
(async () => {
  const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await subtle.exportKey('raw', kp.publicKey);
  const priv = await subtle.exportKey('pkcs8', kp.privateKey);
  console.log('VAPID_PUBLIC_KEY=' + toB64Url(pub));
  console.log('VAPID_PRIVATE_KEY=' + toB64Url(priv));
})();
"
```
Configure na Cloudflare Pages:
- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY` (marcar como **Secret**)
- `VAPID_SUBJECT` (ex: `mailto:notificacoes@dinheirizz.com`)

---

## 6. LivePix (Apoio Voluntário)

O modal "Apoiar com Pix" (`src/components/support/SupportModal.tsx`) lê a variável de Build Time `VITE_LIVEPIX_USERNAME` (padrão: `leozizz`). Caso deseje alterar o perfil de destino do LivePix, defina `VITE_LIVEPIX_USERNAME` nas variáveis de Build da Cloudflare Pages e gere um novo build.

---

## 7. Servidor MCP Pessoal (`/api/mcp`)

O Dinheirizz expõe um servidor **Model Context Protocol (MCP)** via JSON-RPC 2.0 em `POST /api/mcp`:
- **Não requer variáveis de ambiente extras** além de `DATABASE_URL` (e a tabela `personal_api_tokens` criada pela migração `0011_personal_api_tokens.sql`).
- O usuário autenticado gera um token pessoal na interface (**Configurações > Tokens MCP / API**) via `/api/v1/api-tokens`.
- Clientes externos (Claude Desktop, Cursor, Antigravity) autenticam enviando:
  - **URL:** `https://<seu-dominio-producao>/api/mcp`
  - **Header:** `Authorization: Bearer <token-pessoal>`

---

## 8. OAuth Social (Google / Apple)

Os botões de login social com Google e Apple na `LoginScreen.tsx` estão atualmente **desabilitados ("Em breve")** conforme definido na Issue #62 (LEO-78). Caso deseje reativá-los no futuro, será necessário configurar os respectivos OAuth Providers no **Supabase Dashboard > Authentication > Providers** e habilitar as rotas `/api/v1/auth/oauth/*`.
