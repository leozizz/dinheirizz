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

### Passo a passo para ativar o Pluggy em Produção (Meu Pluggy — Personal Use)
1. **Criar conta e aplicação no Pluggy:**
   - Acesse [dashboard.pluggy.ai](https://dashboard.pluggy.ai/) e crie sua conta/organização (modo **Meu Pluggy / Personal Use** conforme [docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use](https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use)).
   - Crie uma nova aplicação (ou acesse **API Keys / Credentials**) para obter:
     - `PLUGGY_CLIENT_ID`
     - `PLUGGY_CLIENT_SECRET`
   - O backend reutiliza automaticamente o `apiKey` em cache por 100 minutos (abaixo do limite de 2h) com renovação transparente em caso de `401`.
2. **Configurar o Webhook do Pluggy:**
   - No painel do Pluggy, vá em **Webhooks** > **Create Webhook**.
   - **URL de destino:** `https://<seu-dominio-producao>/api/v1/open-finance/webhook`
   - **Eventos recomendados:** `item/created`, `item/updated`, `item/error`, `item/waiting_user_input`, `item/deleted`, `transactions/created`, `transactions/updated`, `transactions/deleted`.
   - **Secret:** Gere uma string forte aleatória (mínimo 32 caracteres) e salve o mesmo valor em `PLUGGY_WEBHOOK_SECRET`.
   - **Segurança & Runtime:** O endpoint valida o header oficial `X-Pluggy-Signature` (`t=<timestamp>,v1=<hmac_sha256_hex>` assinado sobre `${t}.${rawBody}`) com janela anti-replay de **300 segundos**, responde `200 OK` imediatamente via `executionCtx.waitUntil` em Cloudflare Pages Functions e consulta `GET /items/{id}` + `GET /v2/transactions` (paginação por cursor) de forma idempotente.
3. **Configurar na Cloudflare Pages:**
   - Adicione como **Secrets**: `PLUGGY_CLIENT_ID`, `PLUGGY_CLIENT_SECRET`, `PLUGGY_WEBHOOK_SECRET`.
   - Adicione como variável normal: `OPEN_FINANCE_SANDBOX=false`.
   - Faça um novo deploy (**Retry deployment**).
4. **Uso pelo usuário final, Ciclo de Vida & Limite de CPF:**
   - O modal de conexão abre o widget **Pluggy Connect** (`pluggy-connect-sdk`) e oferece guia para o **Meu Pluggy** (`https://meu.pluggy.ai`).
   - A Pluggy realiza atualização automática diária dos itens; evite sincronizações manuais em loop. Em estados `waiting_user_input` (MFA), `login_error` ou `outdated`, utilize a ação de reconexão/verificação passando o `itemId` no `connect-token`.
   - **Importante:** O plano pessoal/gratuito do Meu Pluggy possui limite regulatório/comercial de **até 5 conexões/contas por CPF** (exibido na UI).
5. **Modo Sandbox (Apenas Homologação/Dev):**
   - Para testar o fluxo sem credenciais reais em desenvolvimento local ou preview, defina `OPEN_FINANCE_SANDBOX=true`. Em produção (`OPEN_FINANCE_SANDBOX=false`), conectores sandbox são bloqueados.

---

## 2. Supabase (PostgreSQL + Auth Admin + JWT)

O frontend **não** usa `supabase-js`. Toda comunicação com o Supabase acontece pelo backend Hono (`api/src/routes/auth.ts` e `api/src/db/client.ts`).

### Variáveis necessárias
No **Supabase Dashboard > Project Settings**:
1. **Database > Connection string (URI):**
   - Selecione **Transaction Pooler** (porta `6543`) e adicione `?sslmode=require` ao final.
   - Salve em `DATABASE_URL` (Secret na Cloudflare).
2. **API > Project URL e API Keys:**
   - `SUPABASE_URL`: URL do projeto (`https://<ref>.supabase.co`).
   - `SUPABASE_PUBLISHABLE_KEY`: Chave pública moderna (`sb_publishable_...`; fallback legado: `SUPABASE_ANON_KEY`).
   - `SUPABASE_SECRET_KEY`: Chave secreta moderna (`sb_secret_...`, **Secret obrigatório** — usada pelo BFF em `/api/v1/auth/signup` e `/api/v1/auth/reset-password` via `/auth/v1/admin/users` para que o cadastro use exclusivamente o OTP do Resend; fallback legado: `SUPABASE_SERVICE_ROLE_KEY`).
   - `JWT_SECRET`: Segredo canônico de 32+ caracteres do BFF (**Secret obrigatório** — assina e valida tokens `HS256` em todas as rotas protegidas; fallback legado: `SUPABASE_JWT_SECRET`).

> [!NOTE]
> **Nota Arquitetural (`SUPABASE_JWKS_URL`):** O BFF emite seus próprios tokens `HS256` assinados com `JWT_SECRET`. Caso no futuro o Dinheirizz passe a validar tokens emitidos diretamente pelo Supabase Auth (assimétricos `ES256`/`RS256`), recomenda-se adotar `SUPABASE_JWKS_URL` (`https://<ref>.supabase.co/auth/v1/.well-known/jwks.json`) eliminando a dependência de segredo compartilhado.

### Como gerar o `JWT_SECRET` (e outros segredos de 32+ caracteres)
O `JWT_SECRET` (assim como `AI_ENCRYPTION_KEY` e `PLUGGY_WEBHOOK_SECRET`) exige uma string aleatória gerada por CSPRNG com pelo menos **32 caracteres** (recomendado: 256 bits / 32 bytes de entropia). **Gere um valor exclusivo para cada variável** e nunca reutilize a mesma chave entre ambientes ou serviços.

- **Node.js (multiplataforma — já disponível no projeto):**
  ```bash
  node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
  ```
- **OpenSSL (Linux, macOS ou Git Bash no Windows):**
  ```bash
  openssl rand -base64 32
  ```
- **PowerShell (nativo no Windows, via .NET CSPRNG):**
  ```powershell
  $b = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
  ```
- **Alternativa sem terminal:** utilize o gerador de senhas/segredos de um cofre confiável (1Password, Bitwarden, KeePassXC) com pelo menos 43–64 caracteres aleatórios e salve diretamente no cofre.

> [!CAUTION]
> Nunca versione esses valores no Git (`.env` deve permanecer no `.gitignore`) e nunca exponha `JWT_SECRET` ou `AI_ENCRYPTION_KEY` com prefixo `VITE_`. Ao rotacionar `JWT_SECRET` em produção, todas as sessões ativas serão invalidadas e os usuários precisarão fazer login novamente.

### Sincronização do Banco de Dados (13 Migrações)
Todas as 13 migrações (`0000_lively_mystique` até `0011_personal_api_tokens`) estão registradas em `drizzle/meta/_journal.json`:
```bash
# Aplicar todas as migrações pendentes via Drizzle Kit
pnpm db:migrate

# Verificar as 20 tabelas do schema
pnpm db:status
```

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

Em produção (`ENVIRONMENT=production`), `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` são obrigatórias — sua ausência ou falha de importação lança erro explícito. Em desenvolvimento local/testes, um par efêmero é gerado em memória caso estejam ausentes.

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
