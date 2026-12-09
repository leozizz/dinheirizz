import React, { useContext, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { ThemeContext } from '../../contexts/ThemeContext'
import {
  Mail,
  Lock,
  Wallet,
  AlertCircle,
  ArrowRight,
  User,
  AtSign,
  CheckCircle2,
  XCircle,
  ShieldCheck
} from 'lucide-react'
import { loginSchema, signUpSchema } from '../../schemas/auth'
import { EmailVerificationModal } from './EmailVerificationModal'

import { toast, Toaster } from 'sonner'

export const LoginScreen = () => {
  const { signInWithPassword, signUp } = useAuth()
  const themeContext = useContext(ThemeContext)
  const resolvedTheme = themeContext?.resolvedTheme ?? 'dark'
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showVerificationModal, setShowVerificationModal] = useState(false)
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('')

  const passwordMatch =
    password.length > 0 && confirmPassword.length > 0 && password === confirmPassword
  const passwordMismatch =
    password.length > 0 && confirmPassword.length > 0 && password !== confirmPassword

  const resetForm = () => {
    setErrorMessage(null)
    setFullName('')
    setUsername('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setLoading(true)

    try {
      if (mode === 'login') {
        const validation = loginSchema.safeParse({ email, password })
        if (!validation.success) {
          const err = validation.error.errors[0]?.message || 'Dados de login inválidos.'
          setErrorMessage(err)
          toast.error(err)
          setLoading(false)
          return
        }

        const result = await signInWithPassword({ email, password })
        if (result.error) {
          const err = 'Credenciais inválidas ou erro ao autenticar. Verifique seus dados.'
          setErrorMessage(err)
          toast.error(err)
        } else {
          toast.success('Login realizado com sucesso!')
        }
      } else {
        const validation = signUpSchema.safeParse({
          fullName,
          username: username.trim() || undefined,
          email,
          password,
          confirmPassword
        })

        if (!validation.success) {
          const err = validation.error.errors[0]?.message || 'Dados de cadastro inválidos.'
          setErrorMessage(err)
          toast.error(err)
          setLoading(false)
          return
        }

        const result = await signUp({
          email,
          password,
          fullName: fullName.trim(),
          username: username.trim() || undefined
        })

        if (result.isDuplicate || (result.error && result.error.message.toLowerCase().includes('já está cadastrado'))) {
          const warn = 'Este e-mail já está cadastrado. Redirecionando para o login...'
          setErrorMessage(warn)
          toast.warning(warn)
          setMode('login')
          setPassword('')
          setConfirmPassword('')
        } else if (result.error) {
          const err = 'Erro ao criar conta: ' + result.error.message
          setErrorMessage(err)
          toast.error(err)
        } else {
          toast.success('Conta criada com sucesso! Enviamos um código para o seu e-mail.')
          setPendingVerificationEmail(email)
          setShowVerificationModal(true)
          setPassword('')
          setConfirmPassword('')
        }
      }

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro inesperado ao processar a autenticação.'
      setErrorMessage(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative min-h-dvh flex items-center justify-center p-4 sm:p-6 py-8 sm:py-12 overflow-y-auto bg-background text-foreground">
      <Toaster richColors theme={resolvedTheme} position="top-right" />

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-md bg-card p-6 sm:p-8 md:p-9 rounded-2xl border border-border shadow-xl animate-fade-in my-auto">
        {/* Header Branding */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center justify-center gap-2.5 mb-2.5">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-primary" aria-hidden="true" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground font-display">
              Dinheirizz
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Entre na sua conta ou crie um novo perfil
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-muted/50 p-1 rounded-2xl mb-6 border border-border">
          <button
            type="button"
            data-testid="tab-login"
            onClick={() => {
              setMode('login')
              setErrorMessage(null)
            }}
            className={`flex-1 min-h-[44px] py-2 text-sm font-medium rounded-xl transition-all duration-200 cursor-pointer ${
              mode === 'login'
                ? 'bg-background text-foreground shadow-sm font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            data-testid="tab-signup"
            onClick={() => {
              setMode('signup')
              setErrorMessage(null)
            }}
            className={`flex-1 min-h-[44px] py-2 text-sm font-medium rounded-xl transition-all duration-200 cursor-pointer ${
              mode === 'signup'
                ? 'bg-background text-foreground shadow-sm font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Criar conta
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-6 p-3.5 rounded-xl bg-destructive/10 border border-destructive/30 flex items-start gap-3 text-destructive text-sm animate-fade-in">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-destructive mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              {/* Nome Completo */}
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5 ml-1">
                  Nome Completo
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <input
                    type="text"
                    required
                    data-testid="auth-fullname-input"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Seu nome completo"
                    className="w-full pl-10 pr-4 h-11 sm:h-12 rounded-xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Username / Handle */}
              <div>
                <div className="flex justify-between items-center mb-1.5 ml-1">
                  <label className="block text-xs font-medium text-foreground">
                    Identificador (@username)
                  </label>
                  <span className="text-[10px] text-muted-foreground">Opcional</span>
                </div>
                <div className="relative">
                  <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <input
                    type="text"
                    data-testid="auth-username-input"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
                    placeholder="seu_usuario"
                    className="w-full pl-10 pr-4 h-11 sm:h-12 rounded-xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-transparent transition-all lowercase"
                  />
                </div>
              </div>
            </>
          )}

          {/* E-mail */}
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5 ml-1">
              E-mail
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="email"
                required
                data-testid="auth-email-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full pl-10 pr-4 h-11 sm:h-12 rounded-xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Senha */}
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5 ml-1">
              Senha
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="password"
                required
                data-testid="auth-password-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 h-11 sm:h-12 rounded-xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-transparent transition-all"
              />
            </div>
            {mode === 'signup' && (
              <p className="text-[11px] text-muted-foreground mt-1 ml-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-primary inline" />
                Mínimo 8 caracteres, contendo letras e números
              </p>
            )}
          </div>

          {/* Confirmação de Senha (Signup) */}
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5 ml-1">
                Confirmar Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <input
                  type="password"
                  required
                  data-testid="auth-confirm-password-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita sua senha"
                  className="w-full pl-10 pr-4 h-11 sm:h-12 rounded-xl bg-input/40 border border-border text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-transparent transition-all"
                />
              </div>

              {/* Feedback dinâmico de match */}
              {passwordMatch && (
                <div className="flex items-center gap-1.5 mt-1.5 ml-1 text-primary text-xs animate-fade-in font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>As senhas coincidem</span>
                </div>
              )}
              {passwordMismatch && (
                <div className="flex items-center gap-1.5 mt-1.5 ml-1 text-destructive text-xs animate-fade-in font-medium">
                  <XCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>As senhas não coincidem</span>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            data-testid="auth-submit-btn"
            disabled={loading}
            className="w-full mt-3 min-h-[48px] h-11 sm:h-12 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="inline-block w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            ) : (
              <>
                <span>{mode === 'login' ? 'Entrar' : 'Cadastrar'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <EmailVerificationModal
        isOpen={showVerificationModal}
        email={pendingVerificationEmail}
        onClose={() => {
          setShowVerificationModal(false)
          setMode('login')
        }}
        onSuccess={() => {
          setShowVerificationModal(false)
          setMode('login')
          toast.success('E-mail verificado com sucesso! Você já pode entrar.')
        }}
      />
    </div>
  )
}
