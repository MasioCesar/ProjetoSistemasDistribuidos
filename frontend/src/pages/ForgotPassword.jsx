import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  forgotPassword as apiForgotPassword,
  confirmForgotPassword as apiConfirmForgotPassword,
} from '../api/auth';
import { Zap, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';

function ErrorBanner({ msg }) {
  if (!msg) return null;
  return (
    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-neon-pink/10 border border-neon-pink/25">
      <span className="w-1.5 h-1.5 rounded-full bg-neon-pink shrink-0" />
      <p className="text-neon-pink text-xs leading-snug">{msg}</p>
    </div>
  );
}

function Spinner() {
  return (
    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
  );
}

const inputCls =
  'w-full bg-noir-bg border border-white/10 rounded-xl px-4 py-3 text-sm text-noir-text ' +
  'placeholder:text-noir-muted/40 focus:outline-none focus:border-neon-cyan/50 ' +
  'focus:ring-2 focus:ring-neon-cyan/10 transition-all';

const labelCls =
  'block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2';

/* ── Page ───────────────────────────────────────────────────────────────── */
export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState('request'); // 'request' | 'confirm' | 'done'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function requestCode(e) {
    e.preventDefault();
    if (!email.includes('@')) { setError('Insira um e-mail válido.'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await apiForgotPassword({ email });
      if (res.status === 200) {
        setStep('confirm');
      } else {
        setError(res.data?.error ?? 'Não foi possível enviar o código.');
      }
    } catch {
      setError('Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }

  async function confirmReset(e) {
    e.preventDefault();
    if (code.length < 6) { setError('Informe o código de 6 dígitos.'); return; }
    if (newPassword.length < 8) { setError('A nova senha deve ter no mínimo 8 caracteres.'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await apiConfirmForgotPassword({ email, code, newPassword });
      if (res.status === 200) {
        setStep('done');
      } else {
        setError(res.data?.error ?? 'Código inválido ou senha fora da política.');
      }
    } catch {
      setError('Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-noir-bg flex items-center justify-center p-4">
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl
            bg-neon-cyan/10 border border-neon-cyan/25 mb-5">
            <Zap className="w-7 h-7 text-neon-cyan" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-noir-text">
            Recuperar senha
          </h1>
        </div>

        <div className="bg-noir-surface rounded-2xl border border-white/[0.06] p-8 shadow-2xl shadow-black/40">
          {step === 'request' && (
            <form onSubmit={requestCode} className="space-y-5">
              <p className="text-sm text-noir-muted">
                Informe seu e-mail e enviaremos um código de verificação.
              </p>
              <div>
                <label className={labelCls}>E-mail</label>
                <input
                  type="email" value={email} autoFocus autoComplete="email"
                  onChange={e => { setEmail(e.target.value); setError(''); }}
                  placeholder="trader@exemplo.com" className={inputCls}
                />
              </div>
              <ErrorBanner msg={error} />
              <button
                type="submit" disabled={loading}
                className="w-full py-3 rounded-xl bg-neon-cyan text-noir-bg text-sm font-bold
                  tracking-widest uppercase hover:brightness-110 disabled:opacity-50
                  disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {loading ? <Spinner /> : 'Enviar código'}
              </button>
            </form>
          )}

          {step === 'confirm' && (
            <form onSubmit={confirmReset} className="space-y-5">
              <div className="flex items-center justify-center w-12 h-12 rounded-2xl
                bg-neon-cyan/10 border border-neon-cyan/25 mx-auto">
                <KeyRound className="w-6 h-6 text-neon-cyan" />
              </div>
              <p className="text-sm text-noir-muted text-center">
                Enviamos um código para <span className="text-noir-text">{email}</span>.
              </p>
              <div>
                <label className={labelCls}>Código de verificação</label>
                <input
                  type="text" inputMode="numeric" maxLength={6} value={code} autoFocus
                  onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }}
                  placeholder="000000" className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Nova senha</label>
                <input
                  type="password" value={newPassword} autoComplete="new-password"
                  onChange={e => { setNewPassword(e.target.value); setError(''); }}
                  placeholder="••••••••" className={inputCls}
                />
              </div>
              <ErrorBanner msg={error} />
              <button
                type="submit" disabled={loading}
                className="w-full py-3 rounded-xl bg-neon-cyan text-noir-bg text-sm font-bold
                  tracking-widest uppercase hover:brightness-110 disabled:opacity-50
                  disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {loading ? <Spinner /> : 'Redefinir senha'}
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="space-y-5 text-center">
              <div className="flex items-center justify-center w-12 h-12 rounded-2xl
                bg-neon-cyan/10 border border-neon-cyan/25 mx-auto">
                <CheckCircle2 className="w-6 h-6 text-neon-cyan" />
              </div>
              <p className="text-sm text-noir-muted">
                Senha redefinida com sucesso. Já pode entrar com a nova senha.
              </p>
              <button
                type="button" onClick={() => navigate('/login')}
                className="w-full py-3 rounded-xl bg-neon-cyan text-noir-bg text-sm font-bold
                  tracking-widest uppercase hover:brightness-110 transition-all"
              >
                Ir para o login
              </button>
            </div>
          )}

          {step !== 'done' && (
            <Link
              to="/login"
              className="mt-5 w-full flex items-center justify-center gap-1.5 text-xs text-noir-muted
                hover:text-noir-text transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar ao login
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
