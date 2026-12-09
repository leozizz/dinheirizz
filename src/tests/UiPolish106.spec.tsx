import React from 'react'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { formatPercentage } from '../lib/formatters'
import { CategoryDonutChart } from '../components/dashboard/CategoryDonutChart'
import { FinancialCalendar } from '../components/dashboard/FinancialCalendar'
import { SupportButton } from '../components/support/SupportButton'
import { Dashboard, type TransactionItem } from '../components/dashboard/Dashboard'

const mockTransactions: TransactionItem[] = [
  {
    id: 'tx-1',
    description: 'Aluguel',
    amount: -1500,
    paid: true,
    occurred_at: '2026-10-05T10:00:00Z',
    category: { name: 'Moradia', color: '#f43f5e' },
    type: 'expense'
  },
  {
    id: 'tx-2',
    description: 'Salário Tech',
    amount: 5000,
    paid: true,
    occurred_at: '2026-10-05T10:00:00Z',
    category: { name: 'Salário', color: '#10b981' },
    type: 'income'
  }
]

const renderWithQuery = (ui: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  })
  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  )
}

describe('GH-#106 — UI Polish, Tokens, A11y e Formatação pt-BR (TDD)', () => {
  it('deve formatar percentuais em pt-BR com vírgula decimal via formatPercentage', () => {
    expect(formatPercentage(42.3)).toBe('42,3%')
    expect(formatPercentage(50)).toBe('50,0%')
    expect(formatPercentage(33.333, 1)).toBe('33,3%')
    expect(formatPercentage(Number.NaN)).toBe('0,0%')
  })

  it('deve aplicar tabular-nums e min-h-11 nos controles do CategoryDonutChart', () => {
    const { container } = render(<CategoryDonutChart transactions={mockTransactions} />)

    const expensesBtn = screen.getByTestId('donut-btn-expenses')
    const incomesBtn = screen.getByTestId('donut-btn-incomes')

    expect(expensesBtn.className).toContain('min-h-11')
    expect(incomesBtn.className).toContain('min-h-11')
    expect(screen.getByText('100,0%')).toHaveClass('tabular-nums')

    const firstSliceRow = container.querySelector('[class*="translate-x-1"], [class*="bg-muted/30"]')
    if (firstSliceRow) {
      fireEvent.mouseEnter(firstSliceRow)
      const centerPercentage = screen.getByText(/100,0% do total/)
      expect(centerPercentage).toHaveClass('tabular-nums')
    }
  })

  it('deve preservar SupportButton com posicionamento fixed', () => {
    render(<SupportButton />)
    const btn = screen.getByTestId('support-floating-button')
    expect(btn.className).toContain('fixed')
  })

  it('não deve usar halos shadow-[0_0_8px_...] no FinancialCalendar', () => {
    const { container } = render(
      <FinancialCalendar
        transactions={mockTransactions}
        currentBalance={3500}
        initialDate={new Date(2026, 9, 15)}
      />
    )

    expect(container.innerHTML).not.toContain('shadow-[0_0_8px_')
    expect(screen.getByTestId('calendar-prev-month-btn')).toBeInTheDocument()
    expect(screen.getByTestId('calendar-next-month-btn')).toBeInTheDocument()
  })

  it('deve garantir min-h-11 nos botões de filtro e ação do Dashboard', () => {
    renderWithQuery(
      <Dashboard
        totalBalance={3500}
        totalIncome={5000}
        totalExpense={1500}
        transactions={mockTransactions}
        onActionClick={vi.fn()}
        onImportStatement={vi.fn()}
        onExportReport={vi.fn()}
      />
    )

    const controlTestIds = [
      'view-feed-btn',
      'view-calendar-btn',
      'filter-all-btn',
      'filter-completed-btn',
      'filter-pending-btn',
      'filter-future-btn',
      'dashboard-import-btn',
      'dashboard-export-report-btn'
    ]

    for (const testId of controlTestIds) {
      const el = screen.getByTestId(testId)
      expect(el.className).toContain('min-h-11')
    }
  })

  it('deve remover gradient-orb-* e glow colorido de src/index.css', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css')
    const cssContent = fs.readFileSync(cssPath, 'utf-8')

    expect(cssContent).not.toContain('.gradient-orb-primary')
    expect(cssContent).not.toContain('.gradient-orb-accent')
    expect(cssContent).not.toContain('blur(140px)')
    expect(cssContent).not.toContain('0 0 25px')
  })
})
