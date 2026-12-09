import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { WelcomeScreen } from '../components/auth/WelcomeScreen'

describe('Landing Page Institucional (WelcomeScreen & Submódulos)', () => {
  it('deve renderizar a estrutura completa com Header, Hero, Showcase, Segurança e Footer', () => {
    const handleLogin = vi.fn()
    const handleDemo = vi.fn()

    render(<WelcomeScreen onGoToLogin={handleLogin} onExploreDemo={handleDemo} />)

    // Header institucional
    const header = screen.getByRole('banner')
    expect(screen.getByTestId('welcome-header-login-btn')).toBeInTheDocument()
    expect(within(header).getByTestId('welcome-pwa-btn')).toBeInTheDocument()
    expect(within(header).queryByText('v2.0')).not.toBeInTheDocument()
    expect(screen.getAllByText('Dinheirizz').length).toBeGreaterThanOrEqual(1)
    const nav = within(header).getByRole('navigation', { name: /navegação institucional/i })
    expect(nav.className).toContain('hidden')
    expect(nav.className).toContain('lg:flex')
    within(nav)
      .getAllByRole('link')
      .forEach((link) => {
        expect(link.className).toContain('whitespace-nowrap')
      })

    // Hero Section
    const heroHeading = screen.getByRole('heading', {
      level: 1,
      name: /controle financeiro pessoal e empresarial sem ruído/i,
    })
    expect(heroHeading).toBeInTheDocument()
    expect(heroHeading.className).not.toMatch(/font-extrabold/)
    expect(heroHeading.className).toMatch(/(font-medium|font-semibold)/)
    expect(heroHeading.textContent?.trim().endsWith('.')).toBe(false)

    expect(screen.getByTestId('welcome-login-btn')).toBeInTheDocument()
    expect(screen.getByTestId('welcome-demo-btn')).toBeInTheDocument()
    expect(screen.queryByText(/Dinheirizz 2\.0 PWA/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/painel\.dinheirizz\.app/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Insight Assistido por IA/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/\+18,4%/)).not.toBeInTheDocument()

    // Showcase de Recursos
    const showcase = screen.getByTestId('landing-showcase')
    expect(showcase).toBeInTheDocument()
    expect(within(showcase).queryByText(/Experiência Dinheirizz 2\.0/i)).not.toBeInTheDocument()
    expect(within(showcase).queryByText(/Visão Tática 360°/i)).not.toBeInTheDocument()
    expect(within(showcase).queryByText(/Soberania & Privacidade/i)).not.toBeInTheDocument()
    expect(within(showcase).queryByText(/Diagnósticos Proativos/i)).not.toBeInTheDocument()
    expect(within(showcase).queryByText(/Disciplina Financeira/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('landing-tab-dashboard')).toBeInTheDocument()
    expect(screen.getByTestId('landing-tab-pix')).toBeInTheDocument()
    expect(screen.getByTestId('landing-tab-ai')).toBeInTheDocument()
    expect(screen.getByTestId('landing-tab-transactions')).toBeInTheDocument()

    // Seção de Tecnologia e Segurança
    const security = screen.getByTestId('landing-security')
    expect(security).toBeInTheDocument()
    expect(within(security).queryByText(/Engenharia & Soberania de Dados/i)).not.toBeInTheDocument()
    expect(screen.getByText(/Supabase Cloud/i)).toBeInTheDocument()
    expect(screen.getByText(/Cloudflare Pages & Edge/i)).toBeInTheDocument()
    expect(screen.getByText(/Criptografia em Repouso/i)).toBeInTheDocument()
    expect(screen.getByText(/PWA Nativo/i)).toBeInTheDocument()

    // Rodapé Institucional
    const footer = screen.getByTestId('landing-footer')
    expect(footer).toBeInTheDocument()
    expect(within(footer).queryByText(/Desenvolvido com/i)).not.toBeInTheDocument()
    expect(footer.textContent).not.toContain('❤️')
    expect(screen.getByTestId('landing-system-status')).toBeInTheDocument()
  })

  it('deve disparar os callbacks onGoToLogin e onExploreDemo nos botões correspondentes', () => {
    const handleLogin = vi.fn()
    const handleDemo = vi.fn()

    render(<WelcomeScreen onGoToLogin={handleLogin} onExploreDemo={handleDemo} />)

    // Clique no botão do Hero "Acessar minha conta"
    fireEvent.click(screen.getByTestId('welcome-login-btn'))
    expect(handleLogin).toHaveBeenCalledTimes(1)

    // Clique no botão do Header "Entrar"
    fireEvent.click(screen.getByTestId('welcome-header-login-btn'))
    expect(handleLogin).toHaveBeenCalledTimes(2)

    // Clique no botão do Hero "Explorar modo demonstração"
    fireEvent.click(screen.getByTestId('welcome-demo-btn'))
    expect(handleDemo).toHaveBeenCalledTimes(1)
  })

  it('deve alternar dinamicamente o conteúdo ao clicar nas abas do Showcase de Recursos', () => {
    render(<WelcomeScreen onGoToLogin={vi.fn()} onExploreDemo={vi.fn()} />)

    const showcaseContainer = screen.getByTestId('landing-showcase')

    // Aba inicial: Dashboard & Calendário
    expect(within(showcaseContainer).getByText(/Visão consolidada de receitas e despesas/i)).toBeInTheDocument()

    // Clica na aba Carteira Pix
    fireEvent.click(screen.getByTestId('landing-tab-pix'))
    expect(within(showcaseContainer).getByText(/Carteira Pix & Chaves/i)).toBeInTheDocument()
    expect(within(showcaseContainer).getAllByText(/Criptografia client-side/i).length).toBeGreaterThanOrEqual(1)

    // Clica na aba Inteligência Artificial
    fireEvent.click(screen.getByTestId('landing-tab-ai'))
    expect(within(showcaseContainer).getByText(/Inteligência Financeira com IA/i)).toBeInTheDocument()
    expect(within(showcaseContainer).getAllByText(/Análises preditivas/i).length).toBeGreaterThanOrEqual(1)

    // Clica na aba Gestão de Transações
    fireEvent.click(screen.getByTestId('landing-tab-transactions'))
    expect(within(showcaseContainer).getByText(/Orçamentos por Envelopes & Categorias/i)).toBeInTheDocument()

    // Volta para Dashboard
    fireEvent.click(screen.getByTestId('landing-tab-dashboard'))
    expect(within(showcaseContainer).getByText(/Dashboard & Calendário Financeiro/i)).toBeInTheDocument()
  })

  it('deve garantir que todos os botões e seletores possuam data-testid e touch targets adequados', () => {
    render(<WelcomeScreen onGoToLogin={vi.fn()} onExploreDemo={vi.fn()} />)

    const buttons = [
      screen.getByTestId('welcome-header-login-btn'),
      screen.getByTestId('welcome-login-btn'),
      screen.getByTestId('welcome-demo-btn'),
      screen.getByTestId('welcome-pwa-btn'),
      screen.getByTestId('landing-tab-dashboard'),
      screen.getByTestId('landing-tab-pix'),
      screen.getByTestId('landing-tab-ai'),
      screen.getByTestId('landing-tab-transactions'),
      screen.getByTestId('landing-showcase-demo-btn'),
      screen.getByTestId('landing-footer-login-btn'),
    ]

    buttons.forEach((btn) => {
      expect(btn).toBeInTheDocument()
      // Verifica classes de touch target mínimo (h-11, min-h-[44px], py-3 etc)
      expect(btn.className).toMatch(/(min-h-\[44px\]|min-h-\[48px\]|h-11|py-)/)
    })
  })
})
