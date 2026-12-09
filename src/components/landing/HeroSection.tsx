import React from 'react'
import { ArrowRight, Eye, ShieldCheck, Lock, Cpu } from 'lucide-react'

export interface HeroSectionProps {
  onGoToLogin: () => void
  onExploreDemo?: () => void
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onGoToLogin, onExploreDemo }) => {
  return (
    <section className="relative pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: Headlines & CTAs */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-6">
            {/* Main Heading */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground leading-[1.12] font-display">
              Controle financeiro pessoal e empresarial sem ruído
            </h1>

            {/* Description */}
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto lg:mx-0 leading-relaxed font-sans">
              Acompanhe saldo consolidado, fluxo de caixa diário e metas por envelopes em um painel rápido e privado
            </p>

            {/* Action Buttons (Exactly 2 CTAs) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3.5 pt-2">
              <button
                type="button"
                data-testid="welcome-login-btn"
                onClick={onGoToLogin}
                className="min-h-[48px] h-12 px-6 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2.5 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Acessar minha conta</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {onExploreDemo && (
                <button
                  type="button"
                  data-testid="welcome-demo-btn"
                  onClick={onExploreDemo}
                  className="min-h-[44px] h-11 px-5 rounded-2xl bg-muted/50 hover:bg-muted border border-border text-foreground font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
                >
                  <Eye className="w-4 h-4 text-primary" />
                  <span>Explorar demonstração</span>
                </button>
              )}
            </div>

            {/* Trust Indicators */}
            <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-6 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                <span>Criptografia Client-side</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                <span>Zero Anúncios ou Rastreamento</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                <span>Cloudflare Edge Sub-30ms</span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Financial Summary Composition */}
          <div className="lg:col-span-5 relative">
            <div className="mx-auto max-w-md w-full rounded-2xl bg-card border border-border p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-xs font-medium text-foreground">
                  Resumo financeiro
                </span>
                <span className="text-xs text-muted-foreground">
                  Competência atual
                </span>
              </div>

              {/* Balance Summary */}
              <div className="p-4 rounded-xl bg-muted/30 border border-border space-y-1">
                <span className="text-xs text-muted-foreground font-medium block">
                  Saldo consolidado
                </span>
                <span className="text-2xl sm:text-3xl font-semibold text-foreground font-display font-tabular block">
                  R$ 24.850,00
                </span>
              </div>

              {/* Quick Stats Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-1">
                  <span className="text-xs text-muted-foreground block">Receitas previstas</span>
                  <span className="text-sm sm:text-base font-semibold text-primary font-tabular block">
                    R$ 12.400,00
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-1">
                  <span className="text-xs text-muted-foreground block">Despesas fixas</span>
                  <span className="text-sm sm:text-base font-semibold text-destructive font-tabular block">
                    R$ 4.250,00
                  </span>
                </div>
              </div>

              {/* Envelope Progress */}
              <div className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">Reserva de emergência</span>
                  <span className="text-muted-foreground font-tabular">76% da meta</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full w-[76%]" />
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground font-tabular">
                  <span>R$ 15.200,00 acumulados</span>
                  <span>Meta R$ 20.000,00</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
