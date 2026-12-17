import { useState } from 'react'
import { EyeIcon, EyeOffIcon, ScissorsIcon } from './Icons'

export default function LoginScreen({ onLogin }) {
  const [form, setForm] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return

    setSubmitting(true)
    setError('')

    try {
      await onLogin(form.username.trim().toLowerCase(), form.password)
    } catch (loginError) {
      setError(loginError.message)
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card" aria-labelledby="login-title">
        <div className="brand-mark" aria-hidden="true">
          <ScissorsIcon size={26} />
        </div>

        <div className="auth-intro">
          <p className="eyebrow">Acesso restrito</p>
          <h1 id="login-title">Entrada do barbeiro</h1>
          <p className="muted">Entre para abrir a agenda do dia e acompanhar o movimento do mês.</p>
        </div>

        <form className="stack" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Usuário</span>
            <input
              type="text"
              name="username"
              value={form.username}
              onChange={handleChange}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="seu usuário"
              required
              autoFocus
            />
          </label>

          <label className="field">
            <span className="field-label">Senha</span>
            <span className="input-with-action">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                className="input-action"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </span>
          </label>

          <p className="form-error" role="alert" hidden={!error}>
            {error}
          </p>

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {submitting ? <span className="spinner" aria-hidden="true" /> : null}
            {submitting ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  )
}
