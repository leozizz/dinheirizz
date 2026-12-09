import React, { useContext, useEffect, useRef, useState } from 'react'
import {
  Wallet,
  LogIn,
  Sun,
  Moon,
  Download,
  CheckCircle2,
  Share,
  PlusSquare,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { ThemeContext } from '../../contexts/ThemeContext'
import { usePwaInstall } from '../../hooks/usePwaInstall'

export interface LandingHeaderProps {
  onGoToLogin: () => void
}

export const LandingHeader: React.FC<LandingHeaderProps> = ({ onGoToLogin }) => {
  const themeContext = useContext(ThemeContext)
  const resolvedTheme = themeContext?.resolvedTheme ?? 'dark'
  const { isInstalled, isInstalling, triggerInstall } = usePwaInstall()
  const [isIosGuideOpen, setIsIosGuideOpen] = useState<boolean>(false)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)
  const pwaBtnRef = useRef<HTMLButtonElement | null>(null)

  const handleToggleTheme = () => {
    if (themeContext) {
      void themeContext.toggleTheme()
    }
  }

  const closeIosGuide = (): void => {
    setIsIosGuideOpen(false)
    pwaBtnRef.current?.focus()
  }

  useEffect(() => {
    if (!isIosGuideOpen) {
      return
    }

    closeBtnRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        closeIosGuide()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isIosGuideOpen])

  const handlePwaInstallClick = async (): Promise<void> => {
    const outcome = await triggerInstall()
    if (outcome === 'accepted') {
      toast.success('Dinheirizz instalado com sucesso!')
      return
    }
    if (outcome === 'dismissed') {
      toast.info('Instalação cancelada. Você pode instalar quando quiser.')
      return
    }
    if (outcome === 'ios-guide') {
      setIsIosGuideOpen(true)
      return
    }
    if (outcome === 'unsupported') {
      toast.info(
        'Instalação automática indisponível neste navegador. Use o menu do navegador para adicionar à tela inicial ou acesse pelo Chrome/Edge.',
      )
    }
  }

  return (
    <>
      <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-background/80 border-b border-border transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2">
          {/* Brand / Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <span className="text-lg sm:text-xl font-semibold tracking-tight text-foreground font-display whitespace-nowrap">
              Dinheirizz
            </span>
          </div>

          {/* Anchors Navigation for Desktop */}
          <nav aria-label="Navegação institucional" className="hidden lg:flex items-center gap-8">
            <a
              href="#recursos"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors min-h-[44px] flex items-center whitespace-nowrap"
            >
              Recursos
            </a>
            <a
              href="#seguranca"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors min-h-[44px] flex items-center whitespace-nowrap"
            >
              Segurança & Infra
            </a>
            <a
              href="#tecnologia"
              className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors min-h-[44px] flex items-center whitespace-nowrap"
            >
              Tecnologia
            </a>
          </nav>

          {/* Fast Action CTA, PWA Install & Theme Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Alternância Rápida de Tema na Landing Page */}
            <button
              type="button"
              data-testid="landing-theme-toggle-btn"
              onClick={handleToggleTheme}
              aria-label="Alternar tema visual"
              title={resolvedTheme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
              className="min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-muted/40 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground border border-border cursor-pointer active:scale-95 transition-all"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-foreground" />
              )}
            </button>

            <button
              ref={pwaBtnRef}
              type="button"
              data-testid="welcome-pwa-btn"
              disabled={isInstalled || isInstalling}
              aria-label={
                isInstalled
                  ? 'Aplicativo Dinheirizz já instalado'
                  : 'Instalar aplicativo Dinheirizz (PWA)'
              }
              onClick={() => void handlePwaInstallClick()}
              className="min-h-[44px] min-w-[44px] h-11 px-3 sm:px-3.5 rounded-xl bg-muted/40 hover:bg-muted border border-border text-muted-foreground hover:text-foreground font-medium text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-default disabled:opacity-75"
            >
              {isInstalled ? (
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4 text-foreground shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isInstalled
                  ? 'App já instalado'
                  : isInstalling
                    ? 'Instalando...'
                    : 'Instalar App'}
              </span>
            </button>

            <button
              type="button"
              data-testid="welcome-header-login-btn"
              onClick={onGoToLogin}
              aria-label="Entrar na conta Dinheirizz"
              className="min-h-[44px] h-11 px-3.5 sm:px-5 rounded-xl bg-primary/10 hover:bg-primary/20 border border-primary/30 text-primary font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Entrar</span>
            </button>
          </div>
        </div>
      </header>

      {isIosGuideOpen && (
        <div
          data-testid="pwa-ios-install-guide"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-ios-install-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeIosGuide()
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-popover text-popover-foreground p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2
                  id="pwa-ios-install-title"
                  className="text-base font-semibold text-foreground font-display"
                >
                  Instalar Dinheirizz no iOS
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Siga os 2 passos abaixo no Safari para adicionar o app à sua tela inicial
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                data-testid="pwa-ios-guide-close-btn"
                aria-label="Fechar instruções de instalação"
                onClick={closeIosGuide}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="space-y-3">
              <li className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                  1
                </span>
                <div className="space-y-0.5 text-xs text-foreground leading-relaxed">
                  <p className="font-medium flex items-center gap-1.5">
                    <Share className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>
                      Toque no ícone de <strong>Compartilhar</strong> na barra inferior ou superior do Safari.
                    </span>
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                  2
                </span>
                <div className="space-y-0.5 text-xs text-foreground leading-relaxed">
                  <p className="font-medium flex items-center gap-1.5">
                    <PlusSquare className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                    <span>
                      Selecione <strong>Adicionar à Tela de Início</strong> e toque em <strong>Adicionar</strong>.
                    </span>
                  </p>
                </div>
              </li>
            </ol>

            <button
              type="button"
              data-testid="pwa-ios-guide-confirm-btn"
              onClick={closeIosGuide}
              className="w-full min-h-[44px] rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  )
}
