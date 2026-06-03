import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signUp as apiSignUp } from '../api/auth';
import { Eye, EyeOff, Zap, CheckCircle2 } from 'lucide-react';

/* ── Helpers ─────────────────────────────────────────────────────────────── */

function calcStrength(pw) {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8)         s++;
  if (/[A-Z]/.test(pw))       s++;
  if (/[0-9]/.test(pw))       s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

const STRENGTH_META = [
  null,
  { label: 'Fraca',   bar: 'bg-neon-pink',    text: 'text-neon-pink' },
  { label: 'Regular', bar: 'bg-yellow-500',   text: 'text-yellow-500' },
  { label: 'Boa',     bar: 'bg-yellow-300',   text: 'text-yellow-300' },
  { label: 'Forte',   bar: 'bg-neon-cyan',    text: 'text-neon-cyan' },
];

function validate({ name, email, password, confirm }) {
  if (!name.trim())              return 'Informe seu nome completo.';
  if (!email.includes('@'))      return 'Insira um e-mail válido.';
  if (password.length < 8)       return 'Senha deve ter no mínimo 8 caracteres.';
  if (calcStrength(password) < 3)
    return 'Use letras maiúsculas, números e símbolos para fortalecer a senha.';
  if (password !== confirm)      return 'As senhas não coincidem.';
  return null;
}

/* ── Shared atoms ────────────────────────────────────────────────────────── */

function ErrorBanner({ msg }) {
  if (!msg) return null;
  return (
    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-neon-pink/10 border border-neon-pink/25">
      <span className="w-1.5 h-1.5 rounded-full bg-neon-pink shrink-0" />
      <p className="text-neon-pink text-xs leading-snug">{msg}</p>
    </div>
  );
}

function Glow() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <div className="absolute -top-56 -left-56 w-[480px] h-[480px] rounded-full bg-neon-cyan/[0.04] blur-3xl" />
      <div className="absolute -bottom-56 -right-56 w-[480px] h-[480px] rounded-full bg-neon-pink/[0.04] blur-3xl" />
      <div
        className="absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage:
            'linear-gradient(var(--color-neon-cyan) 1px, transparent 1px), linear-gradient(90deg, var(--color-neon-cyan) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
    </div>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */
export default function SignUp() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const strength = calcStrength(form.password);
  const meta = STRENGTH_META[strength];

  function update(e) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const err = validate(form);
    if (err) { setError(err); return; }
    setLoading(true);
    try {
      const res = await apiSignUp({
        name:     form.name.trim(),
        email:    form.email.trim(),
        password: form.password,
      });
      if (res.status === 201) {
        navigate('/confirm-signup', { state: { email: form.email.trim() } });
      } else {
        setError(res.data?.error ?? 'Erro ao criar conta. Tente novamente.');
      }
    } catch {
      setError('Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }

  const inputCls = `w-full bg-noir-bg border border-white/10 rounded-xl px-4 py-3
    text-sm text-noir-text placeholder:text-noir-muted/40
    focus:outline-none focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/10
    transition-all`;

  return (
    <div className="min-h-screen bg-noir-bg flex items-center justify-center p-4">
      <Glow />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl
            bg-neon-cyan/10 border border-neon-cyan/25 mb-5">
            <Zap className="w-7 h-7 text-neon-cyan" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-noir-text">Criar conta</h1>
          <p className="text-noir-muted text-sm mt-1.5">Junte-se à NeonBlock Exchange</p>
        </div>

        {/* Card */}
        <div className="bg-noir-surface rounded-2xl border border-white/[0.06] p-8 shadow-2xl shadow-black/40">
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Name */}
            <div>
              <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2">
                Nome completo
              </label>
              <input type="text" name="name" value={form.name} onChange={update}
                placeholder="Seu Nome" className={inputCls} />
            </div>

            {/* Email */}
            <div>
              <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2">
                E-mail
              </label>
              <input type="email" name="email" value={form.email} onChange={update}
                placeholder="trader@exemplo.com" className={inputCls} autoComplete="email" />
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2">
                Senha
              </label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'} name="password"
                  value={form.password} onChange={update}
                  placeholder="Mínimo 8 caracteres"
                  className={`${inputCls} pr-11`}
                  autoComplete="new-password"
                />
                <button type="button" tabIndex={-1}
                  onClick={() => setShow(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-noir-muted hover:text-noir-text transition-colors p-1">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Strength bar */}
              {form.password.length > 0 && meta && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i}
                        className={`h-1 flex-1 rounded-full transition-all duration-300
                          ${i <= strength ? meta.bar : 'bg-white/10'}`}
                      />
                    ))}
                  </div>
                  <p className={`text-[11px] ${meta.text}`}>{meta.label}</p>
                </div>
              )}
            </div>

            {/* Confirm */}
            <div>
              <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2">
                Confirmar senha
              </label>
              <div className="relative">
                <input
                  type="password" name="confirm"
                  value={form.confirm} onChange={update}
                  placeholder="Repita a senha"
                  className={`${inputCls} pr-11`}
                  autoComplete="new-password"
                />
                {form.confirm.length > 0 && form.confirm === form.password && (
                  <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neon-cyan" />
                )}
              </div>
            </div>

            <ErrorBanner msg={error} />

            <button
              type="submit" disabled={loading}
              className="w-full py-3 rounded-xl bg-neon-cyan text-noir-bg text-sm font-bold
                tracking-widest uppercase hover:brightness-110 disabled:opacity-50
                disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 mt-1"
            >
              {loading
                ? <span className="w-4 h-4 border-2 border-noir-bg border-t-transparent rounded-full animate-spin" />
                : 'Criar conta'
              }
            </button>

            <p className="text-center text-xs text-noir-muted">
              Já tem conta?{' '}
              <Link to="/login" className="text-neon-cyan hover:underline font-medium">Entrar</Link>
            </p>
          </form>
        </div>

        <p className="text-center text-[10px] text-noir-muted/40 mt-6 tracking-wider uppercase">
          Protegido por AWS Cognito · TLS 1.3
        </p>
      </div>
    </div>
  );
}
