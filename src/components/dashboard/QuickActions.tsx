import React from 'react'
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, QrCode, UploadCloud, Camera } from 'lucide-react'

export type ActionType = 'income' | 'expense' | 'transfer' | 'pix' | 'import' | 'scan'

export interface QuickActionsProps {
  onAction: (action: ActionType) => void
  onHover?: (action: ActionType) => void
  compact?: boolean
}

export const QuickActions = ({ onAction, onHover, compact = false }: QuickActionsProps) => {
  const actions = [
    {
      id: 'income' as ActionType,
      label: 'Receber',
      sublabel: 'Receita',
      icon: ArrowDownLeft,
      color: 'text-primary'
    },
    {
      id: 'expense' as ActionType,
      label: 'Despesa',
      sublabel: 'Gastar',
      icon: ArrowUpRight,
      color: 'text-rose-500 dark:text-rose-400'
    },
    {
      id: 'scan' as ActionType,
      label: 'Escanear',
      sublabel: 'Comprovante IA',
      icon: Camera,
      color: 'text-purple-500 dark:text-purple-400'
    },
    {
      id: 'transfer' as ActionType,
      label: 'Transferir',
      sublabel: 'Entre contas',
      icon: ArrowLeftRight,
      color: 'text-sky-500 dark:text-sky-400'
    },
    {
      id: 'pix' as ActionType,
      label: 'Pix',
      sublabel: 'Carteira digital',
      icon: QrCode,
      color: 'text-teal-600 dark:text-teal-300'
    },
    {
      id: 'import' as ActionType,
      label: 'Importar',
      sublabel: 'Extrato bancário',
      icon: UploadCloud,
      color: 'text-amber-600 dark:text-amber-400'
    }
  ]

  const getTestId = (id: ActionType) => {
    if (id === 'import') return 'import-statement-btn'
    if (id === 'scan') return 'quick-scan-receipt-btn'
    return `quick-action-${id}`
  }

  return (
    <div
      className={
        compact
          ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-1 my-0'
          : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 my-4 sm:my-6'
      }
    >
      {actions.map((action) => {
        const Icon = action.icon
        return (
          <button
            key={action.id}
            type="button"
            data-testid={getTestId(action.id)}
            onClick={() => onAction(action.id)}
            onMouseEnter={() => onHover?.(action.id)}
            className={`${compact ? 'p-2.5 min-h-[72px]' : 'p-3 sm:p-4 min-h-[76px] sm:min-h-[88px]'} rounded-xl flex flex-col items-center text-center group cursor-pointer transition-colors duration-150 hover:bg-muted/40 justify-center active:scale-[0.98]`}
          >
            <Icon className={`w-4 h-4 mb-1.5 transition-transform group-hover:scale-110 ${action.color}`} />
            <span className="text-xs sm:text-sm font-semibold text-foreground block truncate w-full">
              {action.label}
            </span>
            <span className="text-[11px] text-muted-foreground mt-0.5 block truncate w-full">
              {action.sublabel}
            </span>
          </button>
        )
      })}
    </div>
  )
}
