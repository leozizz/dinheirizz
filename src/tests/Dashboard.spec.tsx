import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Dashboard } from '../components/dashboard/Dashboard'
import { QuickActions } from '../components/dashboard/QuickActions'

vi.mock('../components/dashboard/PushNotificationBanner', () => ({
  PushNotificationBanner: () => <div data-testid="push-notification-banner" />
}))

const mockTransactions = [
  {
    id: 'tx-1',
    description: 'Salário Mensal',
    amount: 8500.0,
    paid: true,
    occurred_at: '2026-09-01T10:00:00Z',
    category: { name: 'Renda', color: '#10b981', icon: 'wallet' },
    type: 'income'
  },
  {
    id: 'tx-2',
    description: 'Supermercado Mensal',
    amount: -650.5,
    paid: true,
    occurred_at: '2026-09-02T14:30:00Z',
    category: { name: 'Alimentação', color: '#f59e0b', icon: 'utensils' },
    type: 'expense'
  }
]

describe('Dashboard & QuickActions (TDD)', () => {
  it('deve renderizar o card de saldo principal com valor formatado e resumo', () => {
    render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
      />
    )

    expect(screen.getByText('Saldo total disponível')).toBeInTheDocument()
    expect(screen.getAllByText('R$ 12.450,75').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Receitas do Mês')).toBeInTheDocument()
    expect(screen.getByText('Despesas do Mês')).toBeInTheDocument()
  })

  it('deve renderizar as 4 ações rápidas: Receber, Despesa, Transferir e Pix', () => {
    const handleAction = vi.fn()
    render(<QuickActions onAction={handleAction} />)

    const btnReceber = screen.getByRole('button', { name: /receber/i })
    const btnDespesa = screen.getByRole('button', { name: /despesa/i })
    const btnTransferir = screen.getByRole('button', { name: /transferir/i })
    const btnPix = screen.getByRole('button', { name: /pix/i })

    expect(btnReceber).toBeInTheDocument()
    expect(btnDespesa).toBeInTheDocument()
    expect(btnTransferir).toBeInTheDocument()
    expect(btnPix).toBeInTheDocument()

    fireEvent.click(btnReceber)
    expect(handleAction).toHaveBeenCalledWith('income')

    fireEvent.click(btnDespesa)
    expect(handleAction).toHaveBeenCalledWith('expense')

    fireEvent.click(btnTransferir)
    expect(handleAction).toHaveBeenCalledWith('transfer')

    fireEvent.click(btnPix)
    expect(handleAction).toHaveBeenCalledWith('pix')
  })

  it('deve listar as transações recentes com descrição e formatação correta', () => {
    render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
      />
    )

    expect(screen.getByText('Salário Mensal')).toBeInTheDocument()
    expect(screen.getByText('Supermercado Mensal')).toBeInTheDocument()
    expect(screen.getAllByText('Renda').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Alimentação').length).toBeGreaterThanOrEqual(1)
  })

  it('deve exibir AccountsBar e filtrar transações quando uma conta é selecionada', () => {
    const mockAccountsList = [
      { id: 'acc-1', name: 'Nubank Principal', balance: 3500.0, type: 'checking' as const },
      { id: 'acc-2', name: 'Inter Reserva', balance: 8950.75, type: 'savings' as const }
    ]

    const transactionsWithAccounts = [
      {
        id: 'tx-1',
        description: 'Salário Nubank',
        amount: 3500.0,
        paid: true,
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'income',
        accountId: 'acc-1'
      },
      {
        id: 'tx-2',
        description: 'Rendimento Inter',
        amount: 150.0,
        paid: true,
        occurred_at: '2026-09-02T10:00:00Z',
        type: 'income',
        accountId: 'acc-2'
      }
    ]

    const handleSelect = vi.fn()

    const { rerender } = render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={transactionsWithAccounts}
        onActionClick={vi.fn()}
        accounts={mockAccountsList}
        selectedAccountId={null}
        onSelectAccount={handleSelect}
        onNewAccount={vi.fn()}
      />
    )

    expect(screen.getByText('Suas Contas')).toBeInTheDocument()
    expect(screen.getByText('Nubank Principal')).toBeInTheDocument()
    expect(screen.getByText('Inter Reserva')).toBeInTheDocument()
    expect(screen.getByText('Salário Nubank')).toBeInTheDocument()
    expect(screen.getByText('Rendimento Inter')).toBeInTheDocument()

    // Quando selecionamos acc-1
    rerender(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={transactionsWithAccounts}
        onActionClick={vi.fn()}
        accounts={mockAccountsList}
        selectedAccountId="acc-1"
        onSelectAccount={handleSelect}
        onNewAccount={vi.fn()}
      />
    )

    // Apenas transações da conta acc-1 devem aparecer
    expect(screen.getByText('Salário Nubank')).toBeInTheDocument()
    expect(screen.queryByText('Rendimento Inter')).not.toBeInTheDocument()
    // O título e o saldo devem refletir a conta selecionada
    expect(screen.getByText('Saldo da conta Nubank Principal')).toBeInTheDocument()
    expect(screen.getAllByText('R$ 3.500,00').length).toBeGreaterThanOrEqual(1)
  })

  it('deve renderizar o botão "Carregar mais movimentações" quando hasMore={true} e acionar onLoadMore ao clicar', () => {
    const onLoadMore = vi.fn()
    render(
      <Dashboard
        totalBalance={1000}
        totalIncome={1500}
        totalExpense={500}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        hasMore={true}
        onLoadMore={onLoadMore}
        totalCount={10}
      />
    )

    const loadMoreBtn = screen.getByRole('button', { name: /carregar mais movimentações/i })
    expect(loadMoreBtn).toBeInTheDocument()
    expect(screen.getByText(/2 de 10 registros/i)).toBeInTheDocument()

    fireEvent.click(loadMoreBtn)
    expect(onLoadMore).toHaveBeenCalledTimes(1)
  })

  it('deve exibir spinner e desabilitar o botão quando isLoadingMore={true}', () => {
    render(
      <Dashboard
        totalBalance={1000}
        totalIncome={1500}
        totalExpense={500}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        hasMore={true}
        isLoadingMore={true}
        onLoadMore={vi.fn()}
      />
    )

    const loadingBtn = screen.getByRole('button', { name: /carregando movimentações.../i })
    expect(loadingBtn).toBeDisabled()
  })

  it('deve exibir mensagem de conclusão quando hasMore={false}', () => {
    render(
      <Dashboard
        totalBalance={1000}
        totalIncome={1500}
        totalExpense={500}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        hasMore={false}
        totalCount={2}
      />
    )

    expect(screen.queryByRole('button', { name: /carregar mais movimentações/i })).not.toBeInTheDocument()
    expect(screen.getByText(/você visualizou todas as 2 movimentações/i)).toBeInTheDocument()
  })

  it('deve renderizar abas de status (Todas, Concluídas, Pendentes) e filtrar a listagem', () => {
    const mixedTransactions = [
      {
        id: 'tx-completed-1',
        description: 'Salário Recebido',
        amount: 5000,
        paid: true,
        status: 'completed' as const,
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'income'
      },
      {
        id: 'tx-pending-1',
        description: 'Fatura de Luz a Pagar',
        amount: -180,
        paid: false,
        status: 'pending' as const,
        dueDate: '2026-09-26T00:00:00Z',
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'expense'
      }
    ]

    const handleFilterChange = vi.fn()

    render(
      <Dashboard
        totalBalance={4820}
        totalIncome={5000}
        totalExpense={180}
        transactions={mixedTransactions}
        onActionClick={vi.fn()}
        onStatusFilterChange={handleFilterChange}
      />
    )

    // Inicialmente no modo "Todas": ambas transações visíveis
    expect(screen.getByText('Salário Recebido')).toBeInTheDocument()
    expect(screen.getByText('Fatura de Luz a Pagar')).toBeInTheDocument()

    // Clica na aba Pendentes
    const pendingTab = screen.getByTestId('filter-pending-btn')
    fireEvent.click(pendingTab)
    expect(handleFilterChange).toHaveBeenCalledWith('pending')
    expect(screen.queryByText('Salário Recebido')).not.toBeInTheDocument()
    expect(screen.getByText('Fatura de Luz a Pagar')).toBeInTheDocument()

    // Clica na aba Concluídas
    const completedTab = screen.getByTestId('filter-completed-btn')
    fireEvent.click(completedTab)
    expect(handleFilterChange).toHaveBeenCalledWith('completed')
    expect(screen.getByText('Salário Recebido')).toBeInTheDocument()
    expect(screen.queryByText('Fatura de Luz a Pagar')).not.toBeInTheDocument()

    // Clica na aba Todas
    const allTab = screen.getByTestId('filter-all-btn')
    fireEvent.click(allTab)
    expect(handleFilterChange).toHaveBeenCalledWith('all')
    expect(screen.getByText('Salário Recebido')).toBeInTheDocument()
    expect(screen.getByText('Fatura de Luz a Pagar')).toBeInTheDocument()
  })

  it('deve exibir badges contextuais de vencimento, parcelamento e recorrência', () => {
    const localNow = new Date()
    const y = localNow.getFullYear()
    const m = String(localNow.getMonth() + 1).padStart(2, '0')
    const d = String(localNow.getDate()).padStart(2, '0')
    const todayStr = `${y}-${m}-${d}`

    const transactions = [
      {
        id: 'tx-due-today',
        description: 'Aluguel Vencendo',
        amount: -1200,
        paid: false,
        status: 'pending' as const,
        dueDate: `${todayStr}T12:00:00`,
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'expense'
      },
      {
        id: 'tx-overdue',
        description: 'Boleto Atrasado',
        amount: -80,
        paid: false,
        status: 'pending' as const,
        dueDate: '2026-09-10T00:00:00Z',
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'expense'
      },
      {
        id: 'tx-installment',
        description: 'Notebook Gamer',
        amount: -450,
        paid: false,
        status: 'pending' as const,
        installmentCurrent: 3,
        installmentTotal: 10,
        isRecurring: false,
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'expense'
      }
    ]

    render(
      <Dashboard
        totalBalance={1000}
        totalIncome={1000}
        totalExpense={1730}
        transactions={transactions}
        onActionClick={vi.fn()}
      />
    )

    expect(screen.getByText('Vence Hoje')).toBeInTheDocument()
    expect(screen.getByText('Atrasado')).toBeInTheDocument()
    expect(screen.getByText('3/10')).toBeInTheDocument()
  })

  it('deve segregar parcelas futuras distantes na aba Futuras e não poluir o feed padrão', () => {
    const now = new Date()
    const nextYear = now.getFullYear() + 1

    const transactionsWithFuture = [
      {
        id: 'tx-current-1',
        description: 'Mercado do Mês',
        amount: -250,
        paid: true,
        occurred_at: new Date(now.getFullYear(), now.getMonth(), 2).toISOString(),
        type: 'expense'
      },
      {
        id: 'tx-future-installment',
        description: 'Smartphone Parcelado (10/10)',
        amount: -300,
        paid: false,
        status: 'pending' as const,
        dueDate: new Date(nextYear, 5, 10).toISOString(),
        occurred_at: new Date(nextYear, 5, 10).toISOString(),
        installmentCurrent: 10,
        installmentTotal: 10,
        type: 'expense'
      }
    ]

    render(
      <Dashboard
        totalBalance={2000}
        totalIncome={2500}
        totalExpense={550}
        transactions={transactionsWithFuture}
        onActionClick={vi.fn()}
      />
    )

    // No modo padrão (Todas), apenas transações correntes/passadas aparecem; parcelas distantes não poluem
    expect(screen.getByText('Mercado do Mês')).toBeInTheDocument()
    expect(screen.queryByText('Smartphone Parcelado (10/10)')).not.toBeInTheDocument()

    // Ao clicar na aba Futuras, a parcela futura é exibida
    const futureTab = screen.getByTestId('filter-future-btn')
    fireEvent.click(futureTab)

    expect(screen.getByText('Smartphone Parcelado (10/10)')).toBeInTheDocument()
    expect(screen.queryByText('Mercado do Mês')).not.toBeInTheDocument()
  })

  it('deve exibir botão de baixa rápida para transação pendente e acionar onPayTransaction ao clicar', () => {
    const transactions = [
      {
        id: 'tx-pending-pay',
        description: 'Conta de Água',
        amount: -95,
        paid: false,
        status: 'pending' as const,
        dueDate: '2026-09-26T00:00:00Z',
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'expense'
      }
    ]

    const handlePay = vi.fn()

    render(
      <Dashboard
        totalBalance={500}
        totalIncome={500}
        totalExpense={95}
        transactions={transactions}
        onActionClick={vi.fn()}
        onPayTransaction={handlePay}
      />
    )

    const payBtn = screen.getByTestId('pay-tx-btn-tx-pending-pay')
    expect(payBtn).toBeInTheDocument()
    fireEvent.click(payBtn)

    expect(handlePay).toHaveBeenCalledWith('tx-pending-pay')
  })

  it('deve calcular e exibir o Saldo Previsto considerando receitas e despesas pendentes no card principal', () => {
    // Saldo atual = 5000. Despesa pendente = 800. Receita pendente = 300.
    // Saldo Previsto = 5000 + 300 - 800 = 4500.
    const transactions = [
      {
        id: 'tx-p-exp',
        description: 'Boleto Faculdade',
        amount: -800,
        paid: false,
        status: 'pending' as const,
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'expense'
      },
      {
        id: 'tx-p-inc',
        description: 'Venda de Item',
        amount: 300,
        paid: false,
        status: 'pending' as const,
        occurred_at: '2026-09-02T10:00:00Z',
        type: 'income'
      }
    ]

    render(
      <Dashboard
        totalBalance={5000}
        totalIncome={0}
        totalExpense={0}
        transactions={transactions}
        onActionClick={vi.fn()}
      />
    )

    expect(screen.getAllByText(/saldo previsto/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByTestId('projected-balance-value')).toHaveTextContent('R$ 4.500,00')
  })

  it('deve renderizar o bloco de Visão Geral com pendências e resumo de cartões de crédito', () => {
    const mockAccounts = [
      { id: 'acc-chk', name: 'Conta Corrente', balance: 4000, type: 'checking' as const },
      { id: 'acc-crd', name: 'Cartão Black', balance: -1250, type: 'credit' as const }
    ]

    const transactions = [
      {
        id: 'tx-p1',
        description: 'Condomínio',
        amount: -600,
        paid: false,
        status: 'pending' as const,
        occurred_at: '2026-09-01T10:00:00Z',
        type: 'expense'
      }
    ]

    render(
      <Dashboard
        totalBalance={2750}
        totalIncome={0}
        totalExpense={0}
        transactions={transactions}
        accounts={mockAccounts}
        onActionClick={vi.fn()}
      />
    )

    expect(screen.getByText('Visão Geral')).toBeInTheDocument()
    expect(screen.getByText('A Pagar')).toBeInTheDocument()
    expect(screen.getByText('Cartão de Crédito')).toBeInTheDocument()
    expect(screen.getByText('R$ 1.250,00')).toBeInTheDocument()
  })

  it('deve alternar entre o modo Feed (Lista) e o modo Calendário com persistência em localStorage', () => {
    localStorage.clear()
    render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
      />
    )

    const btnFeed = screen.getByTestId('view-feed-btn')
    const btnCalendar = screen.getByTestId('view-calendar-btn')
    expect(btnFeed).toBeInTheDocument()
    expect(btnCalendar).toBeInTheDocument()

    // Inicialmente no modo Feed
    expect(screen.getByText('Últimas Movimentações')).toBeInTheDocument()
    expect(screen.getByText('Salário Mensal')).toBeInTheDocument()

    // Clica para alternar para o modo Calendário
    fireEvent.click(btnCalendar)

    expect(localStorage.getItem('dinheirizz_view_mode')).toBe('calendar')
    expect(screen.getByText(/visão de vencimentos e saldo diário/i)).toBeInTheDocument()

    // Clica de volta no modo Feed
    fireEvent.click(screen.getByTestId('view-feed-btn'))
    expect(localStorage.getItem('dinheirizz_view_mode')).toBe('feed')
    expect(screen.getByText('Últimas Movimentações')).toBeInTheDocument()
  })

  it('deve renderizar o CreditCardWidget quando cartões de crédito forem informados', () => {
    const mockCreditCards = [
      {
        id: 'card-1',
        name: 'Nubank Ultravioleta',
        brand: 'mastercard' as const,
        limitAmount: 15000,
        usedLimit: 3000,
        availableLimit: 12000,
        closingDay: 25,
        dueDay: 5,
        color: '#7bc816',
        lastFourDigits: '8821',
        accountId: 'acc-1',
        currentInvoice: {
          id: 'inv-1',
          period: '2026-11',
          amount: 1500,
          status: 'open' as const,
          closingDate: '2026-11-25T00:00:00.000Z',
          dueDate: '2026-12-05T00:00:00.000Z'
        }
      }
    ]

    render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        creditCards={mockCreditCards}
        onOpenCreateCreditCard={vi.fn()}
      />
    )

    expect(screen.getByTestId('credit-cards-container')).toBeInTheDocument()
    expect(screen.getByTestId('credit-card-item-card-1')).toBeInTheDocument()
    expect(screen.getByText('Nubank Ultravioleta')).toBeInTheDocument()
  })

  it('deve renderizar o botão Exportar Relatório e disparar onExportReport ao clicar', () => {
    const handleExport = vi.fn()

    render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        onExportReport={handleExport}
      />
    )

    const exportBtn = screen.getByTestId('dashboard-export-report-btn')
    expect(exportBtn).toBeInTheDocument()
    expect(exportBtn).toHaveTextContent('Exportar Relatório')

    fireEvent.click(exportBtn)
    expect(handleExport).toHaveBeenCalledTimes(1)
  })

  it('deve renderizar o PushNotificationBanner no topo do Dashboard', () => {
    render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
      />
    )

    expect(screen.getByTestId('push-notification-banner')).toBeInTheDocument()
  })

  it('deve somar faturas de creditCards no card Cartão de Crédito da Visão Geral', () => {
    const mockCreditCards = [
      {
        id: 'card-1',
        name: 'Nubank Ultravioleta',
        brand: 'mastercard' as const,
        limitAmount: 15000,
        usedLimit: 3000,
        availableLimit: 12000,
        closingDay: 25,
        dueDay: 5,
        color: '#7bc816',
        lastFourDigits: '8821',
        accountId: 'acc-1',
        currentInvoice: {
          id: 'inv-1',
          period: '2026-11',
          amount: 1250.4,
          status: 'open' as const,
          closingDate: '2026-11-25T00:00:00.000Z',
          dueDate: '2026-12-05T00:00:00.000Z'
        }
      }
    ]

    render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        creditCards={mockCreditCards}
      />
    )

    const creditCardOverview = screen.getByTestId('overview-card-credit-card')
    expect(creditCardOverview).toHaveTextContent('R$ 1.250,40')
    expect(creditCardOverview).toHaveTextContent('1 cartão vinculado')
  })

  it('deve exibir OnboardingChecklist para usuário autenticado sem transações e ocultar ao dispensar', () => {
    localStorage.clear()
    render(
      <Dashboard
        totalBalance={0}
        totalIncome={0}
        totalExpense={0}
        transactions={[]}
        accounts={[{ id: 'acc-1', name: 'Conta Principal', balance: 0, type: 'checking' }]}
        onActionClick={vi.fn()}
        onNewAccount={vi.fn()}
        onImportStatement={vi.fn()}
        onOpenBudgetModal={vi.fn()}
        isAuthenticated={true}
        userId="user-123"
      />
    )

    expect(screen.getByTestId('onboarding-checklist')).toBeInTheDocument()

    const dismissBtn = screen.getByTestId('onboarding-dismiss-btn')
    fireEvent.click(dismissBtn)

    expect(screen.queryByTestId('onboarding-checklist')).not.toBeInTheDocument()
    expect(localStorage.getItem('dinheirizz_onboarding_dismissed_user-123')).toBe('true')
  })

  it('não deve exibir OnboardingChecklist no Modo Demonstração (isAuthenticated=false)', () => {
    localStorage.clear()
    render(
      <Dashboard
        totalBalance={0}
        totalIncome={0}
        totalExpense={0}
        transactions={[]}
        accounts={[]}
        onActionClick={vi.fn()}
        isAuthenticated={false}
      />
    )

    expect(screen.queryByTestId('onboarding-checklist')).not.toBeInTheDocument()
  })

  it('deve renderizar o Bento Grid de 12 colunas com container max-w-7xl e todos os slots estruturais', () => {
    const { container } = render(
      <Dashboard
        totalBalance={12450.75}
        totalIncome={15000.0}
        totalExpense={2549.25}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
      />
    )

    const rootWrapper = container.firstChild as HTMLElement
    expect(rootWrapper).toHaveClass('max-w-7xl')

    const bentoGrid = screen.getByTestId('dashboard-bento-grid')
    expect(bentoGrid).toHaveClass('grid', 'grid-cols-1', 'lg:grid-cols-12')

    const verdictSlot = screen.getByTestId('bento-slot-verdict')
    expect(verdictSlot).toHaveClass('lg:col-span-12')

    const heroSlot = screen.getByTestId('bento-slot-hero')
    expect(heroSlot).toHaveClass('lg:col-span-7')
    expect(heroSlot.firstElementChild).not.toHaveClass('h-full')
    expect(heroSlot.firstElementChild).not.toHaveClass('justify-between')

    expect(screen.getByTestId('bento-slot-overview')).toHaveClass('lg:col-span-5')
    expect(screen.getByTestId('bento-slot-forecast')).toHaveClass('lg:col-span-7')
    expect(screen.getByTestId('bento-slot-donut')).toHaveClass('lg:col-span-5')
    expect(screen.getByTestId('bento-slot-transactions')).toHaveClass('lg:col-span-12')
  })

  it('deve renderizar dashboard-skeleton-grid espelhando o Bento Grid de 12 colunas quando isLoading={true}', () => {
    const { container } = render(
      <Dashboard
        totalBalance={0}
        totalIncome={0}
        totalExpense={0}
        transactions={[]}
        onActionClick={vi.fn()}
        isLoading={true}
      />
    )

    const rootWrapper = container.firstChild as HTMLElement
    expect(rootWrapper).toHaveClass('max-w-7xl')

    const skeletonGrid = screen.getByTestId('dashboard-skeleton-grid')
    expect(skeletonGrid).toHaveClass('grid', 'grid-cols-1', 'lg:grid-cols-12')
  })

  it('deve renderizar QuickActions com compact={true} em 3 colunas no desktop mantendo os 6 botões clicáveis', () => {
    const handleAction = vi.fn()
    const { container } = render(<QuickActions onAction={handleAction} compact />)

    const grid = container.firstChild as HTMLElement
    expect(grid).toHaveClass('lg:grid-cols-3')

    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(6)

    fireEvent.click(screen.getByTestId('quick-action-income'))
    expect(handleAction).toHaveBeenCalledWith('income')
  })

  it('deve reequilibrar a grade inferior com Suas Contas (12 cols), pares 6/6 com fallback 12 cols e Consultor IA (12 cols)', () => {
    const mockAccountsList = [
      { id: 'acc-1', name: 'Nubank Principal', balance: 3500.0, type: 'checking' as const }
    ]

    const { rerender } = render(
      <Dashboard
        totalBalance={3500}
        totalIncome={3500}
        totalExpense={0}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        accounts={mockAccountsList}
        onSelectAccount={vi.fn()}
        onNewAccount={vi.fn()}
        creditCards={[]}
        budgets={[]}
        onOpenBudgetModal={vi.fn()}
        goals={[]}
        onOpenCreateGoal={vi.fn()}
        subscriptions={[]}
      />
    )

    expect(screen.getByTestId('bento-slot-accounts')).toHaveClass('lg:col-span-12')
    expect(screen.getByTestId('bento-slot-cards')).toHaveClass('lg:col-span-6')
    expect(screen.getByTestId('bento-slot-budget')).toHaveClass('lg:col-span-6')
    expect(screen.getByTestId('bento-slot-goals')).toHaveClass('lg:col-span-6')
    expect(screen.getByTestId('bento-slot-subscriptions')).toHaveClass('lg:col-span-6')

    // Apenas Cartões presente (sem Orçamento) e apenas Metas presente (sem Assinaturas)
    rerender(
      <Dashboard
        totalBalance={3500}
        totalIncome={3500}
        totalExpense={0}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        creditCards={[]}
        goals={[]}
        onOpenCreateGoal={vi.fn()}
      />
    )

    expect(screen.queryByTestId('bento-slot-accounts')).not.toBeInTheDocument()
    expect(screen.getByTestId('bento-slot-cards')).toHaveClass('lg:col-span-12')
    expect(screen.queryByTestId('bento-slot-budget')).not.toBeInTheDocument()
    expect(screen.getByTestId('bento-slot-goals')).toHaveClass('lg:col-span-12')
    expect(screen.queryByTestId('bento-slot-subscriptions')).not.toBeInTheDocument()

    // Apenas Orçamento e Assinaturas presentes
    rerender(
      <Dashboard
        totalBalance={3500}
        totalIncome={3500}
        totalExpense={0}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        budgets={[]}
        onOpenBudgetModal={vi.fn()}
        subscriptions={[]}
      />
    )

    expect(screen.queryByTestId('bento-slot-cards')).not.toBeInTheDocument()
    expect(screen.getByTestId('bento-slot-budget')).toHaveClass('lg:col-span-12')
    expect(screen.queryByTestId('bento-slot-goals')).not.toBeInTheDocument()
    expect(screen.getByTestId('bento-slot-subscriptions')).toHaveClass('lg:col-span-12')
  })

  it('deve respeitar a hierarquia semântica estrita de headings (h2 -> h3, sem h4 órfão e sem h2 no valor numérico)', async () => {
    const mockAccountsList = [
      { id: 'acc-1', name: 'Nubank Principal', balance: 3500.0, type: 'checking' as const }
    ]

    const { container } = render(
      <Dashboard
        totalBalance={5000}
        totalIncome={8000}
        totalExpense={3000}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        accounts={mockAccountsList}
        onSelectAccount={vi.fn()}
        onNewAccount={vi.fn()}
        creditCards={[]}
        budgets={[
          {
            id: 'b-1',
            categoryId: 'cat-1',
            categoryName: 'Alimentação',
            categoryColor: '#7bc816',
            monthlyLimit: 1000,
            spent: 400,
            remaining: 600,
            percentageUsed: 40,
            status: 'ok'
          } as never
        ]}
        onOpenBudgetModal={vi.fn()}
        goals={[]}
        onOpenCreateGoal={vi.fn()}
        subscriptions={[]}
        insight={{
          id: 'ins-1',
          score: 85,
          summary: 'Saldo positivo no mês.',
          recommendations: ['Manter reserva de emergência'],
          highlights: ['Receitas acima da média', 'Despesas sob controle'],
          created_at: new Date().toISOString()
        } as never}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /Ver recomendações completas/i }))

    const balanceEl = screen.getByTestId('main-balance-value')
    expect(balanceEl.tagName).not.toBe('H2')
    expect(['P', 'SPAN']).toContain(balanceEl.tagName)

    expect(screen.getByRole('heading', { level: 2, name: /Saldo total disponível/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Visão Geral/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Ações Rápidas/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Movimentações/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Suas Contas/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Cartões de Crédito/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Orçamento Mensal/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Consultor Dinheirizz/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Distribuição por Categoria/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Previsão de Saldo & Fluxo de Caixa/i })).toBeInTheDocument()

    expect(screen.getByRole('heading', { level: 3, name: /Últimas Movimentações/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: /Recomendações Práticas/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: /Outros Destaques/i })).toBeInTheDocument()

    expect(container.querySelectorAll('h4, h5, h6').length).toBe(0)
  })

  it('deve eliminar Card-ception, caixas atrás de ícones e pills decorativos no Saldo Total, Visão Geral e Movimentações (GH-#108)', () => {
    const { container } = render(
      <Dashboard
        totalBalance={5000}
        totalIncome={8000}
        totalExpense={3000}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
      />
    )

    // Saldo Total: sem sub-cards aninhados (bg-card + border) nem pill rounded-full com borda em "Ativo"
    const heroSlot = screen.getByTestId('bento-slot-hero')
    expect(heroSlot.querySelectorAll('.bg-card.border').length).toBe(0)
    const ativoLabel = screen.getByText('Ativo')
    expect(ativoLabel.closest('span')).not.toHaveClass('rounded-full')
    expect(ativoLabel.closest('span')).not.toHaveClass('border')

    // Visão Geral: células planas sem sub-cards bg-card + border
    const overviewIds = [
      'overview-card-payable',
      'overview-card-receivable',
      'overview-card-credit-card',
      'overview-card-transfers'
    ]
    overviewIds.forEach((id) => {
      const cell = screen.getByTestId(id)
      expect(cell).not.toHaveClass('bg-card')
      expect(cell).not.toHaveClass('rounded-2xl')
    })

    // Movimentações: ícones 16px sem container colorido w-9 h-9 rounded-xl
    const txItems = screen.getAllByTestId('transaction-item')
    expect(txItems.length).toBeGreaterThan(0)
    txItems.forEach((item) => {
      expect(item.querySelector('.w-9.h-9.rounded-xl')).toBeNull()
    })
    expect(container.querySelectorAll('.bg-emerald-500\\/10, .bg-rose-500\\/10').length).toBe(0)
  })
})


