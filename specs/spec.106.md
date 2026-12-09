# specs/spec.106.md
# Especificação de Implementação — GH-#106 (LEO-185)

---

## 1. Identificação

```
Issue Paperclip:    LEO-185
Issue GitHub:       #106
Título:             [UI/UX] Preservar SupportButton fixed sem colisões + limpeza de tokens, A11y e formatação pt-BR
Tipo:               fix
Branch:             fix/106-support-button-tokens-a11y
Escopo de Time:     Frontend (sem alterações de Backend/API/Banco de Dados)
```

---

## 2. Contexto

Durante auditoria visual ao vivo via Playwright MCP nos viewports `1440px`, `768px` e `375px` (modos `Dark Luxury` e `Light Clean`), foram identificados problemas de colisão com o botão flutuante `SupportButton`, ruído visual decorrente de orbs com `blur(140px)` e glows coloridos, alvos de toque abaixo de `44px` em botões de header e filtros, além de formatação numérica percentual com ponto decimal (`42.3%`) fora do padrão `pt-BR`.

> **Ressalva obrigatória:** O botão **"Apoiar com Pix"** (`SupportButton`, `data-testid="support-floating-button"`) **deve permanecer `position: fixed` como está**. As correções de colisão devem atuar no espaçamento/clearance dos layouts e/ou posicionamento seguro para evitar sobreposição sem remover o comportamento `fixed`.

---

## 3. Leitura Obrigatória Antes de Qualquer Código

### 3.1 Documentação Interna
```
AGENTS.md                 # Regras globais, SDD, UTF-8, tipagem estrita e fluxo de 7 etapas
STANDARDS.md              # Padrões de código, arrow functions, zero any, data-testid obrigatório, zero !important
specs/design-system.md    # Tokens semânticos OKLCH Dual-Theme (Dark Luxury + Light Clean) e Apple HIG (44px)
specs/testing.md          # Convenções Vitest, Testing Library e gate Playwright
```

### 3.2 Arquivos do Repositório Impactados
```
src/index.css                                      # Tokens e classes .glass-card-glow, .gradient-orb-primary, .gradient-orb-accent
src/App.tsx                                        # Wrapper principal, orbs de fundo, header (Buscar...) e clearance do SupportButton
src/components/support/SupportButton.tsx           # Botão fixed "Apoiar com Pix" (preservar fixed; revisar safe-area/z-index se necessário)
src/components/auth/WelcomeScreen.tsx              # Orbs de fundo na Landing e clearance inferior para o SupportButton
src/components/landing/HeroSection.tsx             # Preview painel.dinheirizz.app e espaçamento responsivo sem colisão
src/components/auth/LoginScreen.tsx                # Orbs de fundo na tela de login
src/components/modals/ProfileModal.tsx             # Orbs de fundo no modal de perfil
src/components/modals/BudgetModal.tsx              # Uso da classe .glass-card-glow
src/components/dashboard/Dashboard.tsx             # Clearance inferior, filtros (Feed/Calendário, Todas/Concluídas/Pendentes/Futuras, Importar/Exportar)
src/components/dashboard/QuickActions.tsx          # Card "Importar / Extrato bancário" em Ações Rápidas
src/components/dashboard/CategoryDonutChart.tsx    # Formatação percentual pt-BR + tabular-nums + touch targets
src/components/dashboard/FinancialCalendar.tsx     # Remoção de shadow-[0_0_8px_...] nos pontos indicadores
src/lib/formatters.ts                              # Helper de formatação numérica/percentual pt-BR
```

---

## 4. Escopo

### Escopo Backend
- **Nenhum.** Não há alterações em `api/`, `functions/`, `drizzle/`, schemas Zod de API ou políticas RLS do Supabase. A demanda segue diretamente para **Frontend** após aprovação do Tech Lead.

### Escopo Frontend (Incluso)

#### FR-01 — Clearance para `SupportButton` (`fixed`) sem colisões
- **Preservação obrigatória:** `SupportButton` (`src/components/support/SupportButton.tsx`) mantém `position: fixed` no canto inferior direito (`right-[max(1rem,env(safe-area-inset-right,1rem))]`, `bottom-[max(1rem,env(safe-area-inset-bottom,1rem))]`, `z-40`).
- **Landing (`WelcomeScreen.tsx` / `HeroSection.tsx`):** Garantir clearance inferior e/ou espaçamento seguro nos viewports Mobile (`375px`) e Desktop (`1440px`) para que o botão fixo não sobreponha o preview `painel.dinheirizz.app` nem seus cartões/textos internos.
- **Dashboard (`App.tsx` / `Dashboard.tsx` / `QuickActions.tsx`):** Garantir clearance inferior suficiente no container principal (atualmente `pb-20` em `App.tsx`) e espaçamento adequado na grade de `Ações Rápidas` para que o `SupportButton` fixo não sobreponha o card `Importar` (`Extrato bancário`, `data-testid="import-statement-btn"`) em `375px` e `1440px`.

#### FR-02 — Remoção de ruído de fundo e glow colorido (Anti-Slop)
- **Remoção de Orbs:** Remover completamente as regras `.gradient-orb-primary`, `.gradient-orb-accent`, `.light .gradient-orb-primary` e `.light .gradient-orb-accent` (`filter: blur(140px)`) de `src/index.css`.
- **Limpeza de JSX:** Remover os elementos decorativos `gradient-orb-primary` e `gradient-orb-accent` de:
  - `src/App.tsx`
  - `src/components/auth/LoginScreen.tsx`
  - `src/components/auth/WelcomeScreen.tsx`
  - `src/components/modals/ProfileModal.tsx`
- **Substituição de `.glass-card-glow`:** Em `src/index.css`, substituir os estilos de `.glass-card-glow` e `.light .glass-card-glow` por borda hairline limpa usando `--border` (`border: 1px solid var(--border)`) e sombra neutra sem glow colorido (removendo `oklch(... / 0.25)` / `0 0 25px ...`), mantendo compatibilidade total com `Dark Luxury` e `Light Clean`.
- **Calendário Financeiro (`FinancialCalendar.tsx`):** Remover os halos luminosos `shadow-[0_0_8px_rgba(251,191,36,0.8)]`, `shadow-[0_0_8px_rgba(52,211,153,0.8)]` e `shadow-[0_0_8px_rgba(251,113,133,0.8)]` dos pontos indicadores de feriado, receita e despesa, mantendo apenas os pontos sólidos com tokens/cores limpas.

#### FR-03 — Padronização numérica (`pt-BR`) e microcopy
- **Percentuais `pt-BR` + `tabular-nums` (`CategoryDonutChart.tsx`):**
  - Substituir `.toFixed(1)` por formatação `pt-BR` com vírgula decimal (ex.: `42.3%` → `42,3%`), utilizando `Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })` (recomendado centralizar em helper `formatPercentage` em `src/lib/formatters.ts` com arrow function e tipagem estrita).
  - Aplicar `tabular-nums` tanto no resumo central (`{...}% do total`) quanto nos badges percentuais da legenda.
- **Microcopy do Header (`App.tsx`):**
  - Encurtar o texto do botão da Command Palette desktop (`data-testid="header-command-palette-btn"`) de `Buscar...` para `Buscar`.

#### FR-04 — Acessibilidade (WCAG 2.1/2.2 AA), Touch Targets (`min-h-11`) e `data-testid`
- **Touch targets mínimos (`>= 44px` / `min-h-11`):**
  - Header desktop em `src/App.tsx`: ajustar `header-command-palette-btn`, `header-theme-toggle-btn` e `header-notifications-btn` para `min-h-11` (`44px`, e `min-w-11` nos botões icon-only).
  - Controles de visualização e ações em `src/components/dashboard/Dashboard.tsx`:
    - `view-feed-btn` (`Feed`) e `view-calendar-btn` (`Calendário`) → `min-h-11`
    - `filter-all-btn` (`Todas`), `filter-completed-btn` (`Concluídas`), `filter-pending-btn` (`Pendentes`), `filter-future-btn` (`Futuras`) → `min-h-11`
    - `dashboard-import-btn` (`Importar Extrato`) e `dashboard-export-report-btn` (`Exportar Relatório`) → `min-h-11`
  - Toggles de modo em `src/components/dashboard/CategoryDonutChart.tsx`:
    - `donut-btn-expenses` (`Despesas`) e `donut-btn-incomes` (`Receitas`) → `min-h-11`
- **Atributos `data-testid`:**
  - Garantir `data-testid` em todos os botões, inputs e seletores interativos novos ou tocados nos componentes do escopo (ex.: botões de navegação de mês e dias no `FinancialCalendar`, controles do `CategoryDonutChart`, botões do header e filtros do `Dashboard`).
- **Restrições CSS & Dual-Theme:**
  - Proibido usar `!important` no CSS.
  - Garantir contraste >= 4.5:1 e consistência visual nos temas `Dark Luxury` e `Light Clean`.

### Fora do Escopo
- Remoção do comportamento `fixed` do `SupportButton` (expressamente proibido pela issue).
- Alterações de rotas de API, banco de dados ou contratos de backend.
- Redesign estrutural de páginas não citadas no escopo.

---

## 5. Contratos de Dados e Helpers

```ts
// src/lib/formatters.ts
export const formatPercentage = (value: number, fractionDigits = 1): string => { ... }
// Exemplo: formatPercentage(42.3) -> "42,3%"
```
- Arrow functions obrigatórias (`const fn = () => {}`).
- Tipagem TypeScript estrita (zero `any`).

---

## 6. Arquivos que Serão Criados ou Alterados

```
ALTERAR:
  src/index.css                                   # Remover .gradient-orb-* e substituir .glass-card-glow por borda hairline (--border)
  src/lib/formatters.ts                           # Adicionar helper formatPercentage em pt-BR
  src/App.tsx                                     # Remover orbs, encurtar "Buscar..." -> "Buscar", ajustar min-h-11 no header e clearance inferior
  src/components/auth/WelcomeScreen.tsx           # Remover orbs e garantir clearance para SupportButton
  src/components/landing/HeroSection.tsx          # Garantir clearance/posicionamento do preview painel.dinheirizz.app sem colisão
  src/components/auth/LoginScreen.tsx             # Remover orbs de fundo
  src/components/modals/ProfileModal.tsx          # Remover orbs de fundo
  src/components/dashboard/Dashboard.tsx          # Ajustar min-h-11 nos filtros/botões e clearance do SupportButton
  src/components/dashboard/CategoryDonutChart.tsx # Usar formatPercentage (pt-BR), tabular-nums no centro e min-h-11 nos toggles
  src/components/dashboard/FinancialCalendar.tsx  # Remover shadow-[0_0_8px_...] dos dots indicadores
  src/tests/CategoryDonutChart.spec.tsx           # Atualizar asserções de porcentagem para vírgula pt-BR (50,0%, 33,3%, etc.)

CRIAR (ou expandir suítes existentes):
  src/tests/UiPolish106.spec.tsx                  # Testes TDD cobrindo formatação pt-BR, microcopy "Buscar", min-h-11 nos controles e ausência de glow/orbs
```

---

## 7. Estratégia de Testes (TDD)

### 🔴 Red — testes que devem falhar primeiro
- `CategoryDonutChart.spec.tsx` / `UiPolish106.spec.tsx`: deve renderizar percentuais no formato `pt-BR` com vírgula decimal (`50,0%`, `33,3%`, `42,3%`) e classe `tabular-nums`.
- `UiPolish106.spec.tsx`: botão desktop da Command Palette deve exibir exatamente `Buscar` (sem `...`) e possuir classe de touch target `min-h-11`.
- `UiPolish106.spec.tsx`: botões `Feed`, `Calendário`, `Todas`, `Concluídas`, `Importar Extrato`, `Exportar Relatório`, `Despesas` e `Receitas` devem possuir `min-h-11` (`44px`) e `data-testid`.
- `UiPolish106.spec.tsx`: `FinancialCalendar` não deve aplicar classes `shadow-[0_0_8px_` nos indicadores de dia; `SupportButton` deve manter posicionamento `fixed`.

### 🟢 Green — mínimo para os testes passarem
- Implementar `formatPercentage` em `src/lib/formatters.ts` e aplicar em `CategoryDonutChart.tsx` com `tabular-nums`.
- Limpar `.gradient-orb-*` e `.glass-card-glow` em `src/index.css` e remover elementos orb dos componentes listados.
- Remover `shadow-[0_0_8px_...]` em `FinancialCalendar.tsx`.
- Ajustar `Buscar` e `min-h-11` nos botões de header/filtros e aplicar clearance seguro para `SupportButton` na Landing e no Dashboard.

### 🔵 Refactor & Gate Visual (UX Reviewer + QA)
- Inspecionar em browser real via Playwright MCP/CLI nos viewports `375px`, `768px` e `1440px` em `Dark Luxury` e `Light Clean`:
  - Verificar `document.documentElement.scrollWidth <= window.innerWidth` em todos os viewports e temas.
  - Confirmar ausência de colisão do `SupportButton` (`fixed`) com `painel.dinheirizz.app` na Landing e com `Importar / Extrato bancário` em `Ações Rápidas` no Dashboard.
  - Rodar `pnpm test`, `pnpm build` e `pnpm standards:review`.

---

## 8. Critérios de Aceite & Checklist Visual Anti-Slop

- [ ] **Clearance para `SupportButton` (`fixed`):** O botão "Apoiar com Pix" permanece `fixed` e não sobrepõe o preview `painel.dinheirizz.app` na Landing nem o card `Importar / Extrato bancário` em `Ações Rápidas` no Dashboard nos viewports `375px` e `1440px`.
- [ ] **Remoção de ruído de fundo/glow:** Os 3 `gradient-orb-*` (`blur(140px)`) foram removidos do CSS e dos componentes; `.glass-card-glow` usa borda hairline (`--border`) sem glow colorido em `src/index.css`.
- [ ] **Padronização numérica & microcopy:** `CategoryDonutChart` exibe percentuais em `pt-BR` (ex.: `42,3%`) com `tabular-nums`; botão de busca no header exibe `Buscar`; `FinancialCalendar` não possui `shadow-[0_0_8px_...]`.
- [ ] **Acessibilidade & `data-testid`:** Controles de header e filtros (`Feed`, `Calendário`, `Todas`, `Concluídas`, `Importar Extrato`, `Exportar Relatório`, toggles do Donut) possuem `min-h-11` (`44px`) e `data-testid`.
- [ ] **Dual-Theme & Anti-Slop:** Sem `!important`, contraste WCAG AA mantido em `Dark Luxury` e `Light Clean`, zero `any`, apenas arrow functions.
- [ ] **Validação Técnica:** `scrollWidth <= innerWidth` em `375px`, `768px` e `1440px` (Dark & Light), `pnpm test`, `pnpm build` e `pnpm standards:review` 100% aprovados.
