import React from 'react'
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import App from '../App'

describe('App Component (Dinheirizz 2.0 Frontend)', () => {
  it('deve renderizar a tela de Boas-Vindas inicialmente quando deslogado', async () => {
    render(<App />)
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /controle financeiro pessoal e empresarial sem ruído/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('welcome-login-btn')).toBeInTheDocument()
    expect(screen.getByTestId('welcome-demo-btn')).toBeInTheDocument()
    expect(screen.getByTestId('welcome-pwa-btn')).toBeInTheDocument()
  })

  it('deve navegar para a tela de Login ao clicar em Acessar minha conta', async () => {
    render(<App />)
    const loginBtn = await screen.findByTestId('welcome-login-btn')
    fireEvent.click(loginBtn)

    expect(await screen.findByPlaceholderText('seu@email.com')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument()
    expect(screen.getByTestId('login-back-btn')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /voltar/i })).toBeInTheDocument()
  })

  it('deve abrir o Dashboard em modo demonstração ao clicar em Explorar modo demonstração', async () => {
    render(<App />)
    const demoBtn = await screen.findByTestId('welcome-demo-btn')
    fireEvent.click(demoBtn)

    expect(await screen.findByText(/modo de demonstração/i)).toBeInTheDocument()
    expect(screen.getByText(/saldo total/i)).toBeInTheDocument()
    expect(screen.getAllByText(/R\$ 14\.850,20/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByTestId('quick-action-income')).toBeInTheDocument()
    expect(screen.getByTestId('quick-action-expense')).toBeInTheDocument()
    expect(screen.getByTestId('quick-action-transfer')).toBeInTheDocument()
    expect(screen.getByTestId('quick-action-pix')).toBeInTheDocument()
  })

  it('deve abrir modal de Nova Conta e permitir cadastrar nova conta no modo demo', async () => {
    render(<App />)
    const demoBtn = await screen.findByTestId('welcome-demo-btn')
    fireEvent.click(demoBtn)

    const novaContaBtn = await screen.findByRole('button', { name: /Nova Conta/i }, { timeout: 4000 })
    fireEvent.click(novaContaBtn)

    expect(
      await screen.findByText('Cadastre uma conta corrente, carteira ou investimento', {}, { timeout: 4000 })
    ).toBeInTheDocument()

    const nameInput = screen.getByPlaceholderText(/Ex: Nubank Principal/i)
    fireEvent.change(nameInput, { target: { value: 'C6 Bank PJ' } })

    const balanceInput = screen.getByPlaceholderText('0,00')
    fireEvent.change(balanceInput, { target: { value: '2500,00' } })

    const submitBtn = screen.getByRole('button', { name: /Salvar Conta/i })
    fireEvent.submit(submitBtn.closest('form')!)

    expect(await screen.findByText('C6 Bank PJ')).toBeInTheDocument()
  })

  it('deve abrir modal de Transferência com contas de origem e destino no modo demo', async () => {
    render(<App />)
    const demoBtn = await screen.findByTestId('welcome-demo-btn')
    fireEvent.click(demoBtn)

    const transferBtn = await screen.findByRole('button', { name: /transferir/i }, { timeout: 4000 })
    fireEvent.click(transferBtn)

    expect(await screen.findByText('Transferência entre Contas', {}, { timeout: 10000 })).toBeInTheDocument()
    expect(screen.getByText('Conta de Origem')).toBeInTheDocument()
    expect(screen.getByText('Conta de Destino')).toBeInTheDocument()
  })

  it('deve atualizar o saldo total ao registrar uma despesa ou receita no modo demo', async () => {
    render(<App />)
    const demoBtn = await screen.findByTestId('welcome-demo-btn')
    fireEvent.click(demoBtn)

    expect(await screen.findByText(/modo de demonstração/i)).toBeInTheDocument()
    expect(screen.getAllByText(/R\$ 14\.850,20/i).length).toBeGreaterThanOrEqual(1)

    // Abre modal de despesa
    const despesaBtn = screen.getByTestId('quick-action-expense')
    fireEvent.click(despesaBtn)

    const amountInput = await screen.findByPlaceholderText('0,00')
    fireEvent.change(amountInput, { target: { value: '850,20' } })

    const submitBtn = screen.getByTestId('transaction-submit-btn')
    fireEvent.click(submitBtn)

    // O saldo anterior era 14.850,20 - 850,20 = 14.000,00
    expect((await screen.findAllByText(/R\$ 14\.000,00/i)).length).toBeGreaterThanOrEqual(1)
  })
})
