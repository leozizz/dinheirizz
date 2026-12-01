# 💸 Dinheirizz

Plataforma de gestão financeira pessoal e empresarial (PF/PJ) construída com arquitetura **BFF (Backend-for-Frontend)** em Edge Runtime, PWA offline-ready e integração com IA e Open Finance Brasil.

---

## 🧱 Stack Tecnológica

- **Frontend:** React 19, TypeScript estrito, Vite 6 (`vite-plugin-pwa`), Tailwind CSS v4, Radix UI / shadcn (`new-york`), TanStack React Query, Zod + React Hook Form, Framer Motion, Recharts.
- **Backend Edge API:** Hono 4 (`api/`) executando em **Cloudflare Pages Functions** (`functions/api/[[route]].ts`) com `nodejs_compat`.
- **Banco de Dados & Auth:** Supabase PostgreSQL + Drizzle ORM (`drizzle/`, 20 tabelas), Supabase Auth Admin API (gerenciada pelo BFF, sem `supabase-js` no browser).
- **Integrações Externas:** Pluggy (`pluggy-connect-sdk`, Open Finance Brasil), Resend (e-mails OTP e alertas), Google Gemini (Copiloto, OCR e Insights), Web Push (VAPID P-256), LivePix e Servidor MCP (`/api/mcp`).
- **Qualidade & Testes:** Vitest, Playwright E2E e `agent-standards` (`pnpm standards:review`).

---

## ✨ Funcionalidades Implementadas

Todas as entregas abaixo constam como concluídas no backlog (GitHub `#1`–`#98` / Paperclip `LEO-9`–`LEO-118`):

- **Autenticação BFF & Segurança:** Cadastro com verificação OTP via Resend (`#14`, `#66`), login JWT, recuperação de senha e isolamento total de credenciais no servidor (`#62`).
- **Contas, Cartões & Skins Bancárias:** Gestão de contas, transferências, chaves Pix, faturas/ciclos de cartão de crédito (`#53`) e logotipos/skins vetoriais offline dos bancos brasileiros (`#98`).
- **Perfis PF/PJ & Metas (Caixinhas):** Separação por perfil financeiro e acompanhamento de metas de economia (`#82`).
- **Orçamentos & Assinaturas:** Envelopes mensais por categoria (`#31`) e detector automático de assinaturas recorrentes com lista de ignorados (`#81`).
- **Open Finance Brasil (Pluggy):** Conexão bancária via **Pluggy Connect** e **Meu Pluggy**, com sincronização automática de contas/transações e webhook HMAC-SHA256 (`#84`, `#97`). *(Limite do Meu Pluggy pessoal: até 5 conexões por CPF).*
- **IA Financeira & Automação:**
  - Copiloto Financeiro conversacional com contexto real (`#83`).
  - Command Bar global (`Cmd+K`) com lançamento rápido em linguagem natural (`#80`).
  - Leitura de comprovantes por IA Multimodal / OCR (`#33`) e importação de extratos OFX / CSV / PDF (`#32`).
  - Suporte a **BYOK** (chave própria criptografada em AES-256-GCM).
- **Relatórios, PWA & Notificações:** Exportação PDF/CSV (`#54`), notificações Web Push (`#55`), tema dual **Dark Luxury** e **Light Clean** (`#50`, `#76`), PWA instalável (`#68`, `#72`, `#73`) e apoio voluntário via LivePix (`#96`).
- **Servidor MCP Pessoal (`/api/mcp`):** Endpoint JSON-RPC 2.0 autenticado por Personal API Tokens para conectar assistentes externos (`#85`).

---

## 🚀 Setup Local (Desenvolvimento)

### Pré-requisitos
- **Node.js** `20.18+` ou `22`
- **pnpm** `10.28.0` (`corepack enable`)

### Passos
1. **Instale as dependências:**
   ```bash
   pnpm install
   ```
2. **Configure as variáveis de ambiente:**
   ```bash
   cp .env.example .env
   ```
   Preencha o `.env` com os dados do seu projeto Supabase e serviços externos (veja os guias abaixo). Em desenvolvimento local sem `PLUGGY_CLIENT_ID`/`PLUGGY_CLIENT_SECRET`, o Open Finance usa automaticamente o modo `OPEN_FINANCE_SANDBOX=true`.
3. **Sincronize o banco de dados:**
   ```bash
   pnpm db:push
   ```
   *(Veja a nota sobre migrações em [docs/deployment-cloudflare.md](docs/deployment-cloudflare.md#2-estado-das-migrações-drizzle-atenção-crítica)).*
4. **Inicie o servidor de desenvolvimento:**
   ```bash
   pnpm dev
   ```
   Para testar o bundle completo com as Cloudflare Pages Functions localmente:
   ```bash
   pnpm build && pnpm pages:dev
   ```

---

## 🛠️ Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `pnpm dev` | Inicia o servidor Vite em modo desenvolvimento |
| `pnpm build` | Executa `tsc -b && vite build` gerando `dist/` |
| `pnpm pages:dev` | Sobe `dist/` + `functions/` localmente via Wrangler |
| `pnpm test` | Executa a suíte de testes unitários/integração (Vitest) |
| `pnpm test:e2e` | Executa testes End-to-End (Playwright) |
| `pnpm db:status` | Verifica tabelas e histórico de migrações no PostgreSQL |
| `pnpm db:push` | Sincroniza o schema `api/src/db/schema.ts` com o banco |
| `pnpm standards:review` | Executa auditoria de qualidade e regras do projeto |
| `pnpm sync:status` | Lista status das issues do GitHub e tasks do Paperclip |

---

## 📚 Documentação de Produção & Variáveis de Ambiente

- **[Guia de Deploy no Cloudflare Pages](docs/deployment-cloudflare.md):** Matriz completa de variáveis Build Time vs Runtime, secrets obrigatórios, estado das 13 migrações Drizzle e troubleshooting (inclui erro `503` do Pluggy).
- **[Guia de Integrações Externas & Produção](docs/external-integrations-guide.md):** Passo a passo de cadastro e configuração para **Pluggy**, **Supabase**, **Resend**, **Google Gemini / BYOK**, **Web Push (VAPID)**, **LivePix** e **Servidor MCP**.
- **[Template de Variáveis de Ambiente](.env.example):** Lista comentada de todas as variáveis suportadas.
- **[ADR 0001 — BFF Auth e Isolamento do Frontend](docs/adr/0001-bff-auth-and-frontend-isolation.md):** Decisão arquitetural de autenticação.
