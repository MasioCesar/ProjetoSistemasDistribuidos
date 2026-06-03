import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  confirmSignUp as apiConfirmSignUp,
  resendConfirmationCode as apiResendCode,
} from '../api/auth';
import { Mail, CheckCircle2 } from 'lucide-react';

function Glow() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full bg-neon-cyan/[0.04] blur-3xl" />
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

export default function ConfirmSignUp() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const email     = location.state?.email ?? '';

  const [digits, setDigits]   = useState(Array(6).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [done, setDone]       = useState(false);
  const [cooldown, setCooldown] = useState(0); // seconds left before resend is allowed
  const [resendMsg, setResendMsg] = useState('');
  const refs                  = useRef([]);

  useEffect(() => { refs.current[0]?.focus(); }, []);

  // Tick down the resend cooldown.
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  async function handleResend() {
    if (cooldown > 0 || !email) return;
    setResendMsg('');
    setError('');
    try {
      const res = await apiResendCode({ email });
      if (res.status === 200) {
        setResendMsg('Novo código enviado para o seu e-mail.');
        setCooldown(30);
      } else {
        setError(res.data?.error ?? 'Não foi possível reenviar o código.');
      }
    } catch {
      setError('Erro de conexão ao reenviar o código.');
    }
  }

  /* ── Digit management ──────────────────────────────────────────── */
  function updateDigit(i, raw) {
    const v   = raw.replace(/\D/g, '').slice(-1);
    const next = digits.slice();
    next[i] = v;
    setDigits(next);
    setError('');
    if (v && i < 5) refs.current[i + 1]?.focus();
  }

  function handleKeyDown(i, e) {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
    if (e.key === 'ArrowLeft'  && i > 0) refs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  }

  function handlePaste(e) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted.length) return;
    const next = Array(6).fill('');
    pasted.split('').forEach((c, i) => { next[i] = c; });
    setDigits(next);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  }

  /* ── Submit ─────────────────────────────────────────────────────── */
  const code = digits.join('');
  const full = code.length === 6;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!full) { setError('Preencha todos os 6 dígitos.'); return; }
    setLoading(true);
    try {
      const res = await apiConfirmSignUp({ email, code });
      if (res.status === 200) {
        setDone(true);
        setTimeout(() => navigate('/login'), 2200);
      } else {
        setError(res.data?.error ?? 'Código inválido ou expirado. Solicite um novo código.');
        setDigits(Array(6).fill(''));
        setTimeout(() => refs.current[0]?.focus(), 50);
      }
    } catch {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  /* ── Success screen ────────────────────────────────────────────── */
  if (done) {
    return (
      <div className="min-h-screen bg-noir-bg flex items-center justify-center p-4">
        <Glow />
        <div className="relative text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl
            bg-neon-cyan/10 border border-neon-cyan/30 mb-2">
            <CheckCircle2 className="w-8 h-8 text-neon-cyan" />
          </div>
          <h2 className="text-xl font-bold text-noir-text">Conta confirmada!</h2>
          <p className="text-noir-muted text-sm">Redirecionando para o login…</p>
          <div className="w-6 h-6 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mt-2" />
        </div>
      </div>
    );
  }

  /* ── Main screen ───────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-noir-bg flex items-center justify-center p-4">
      <Glow />

      <div className="relative w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl
            bg-neon-cyan/10 border border-neon-cyan/25 mb-5">
            <Mail className="w-7 h-7 text-neon-cyan" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-noir-text">
            Confirmar e-mail
          </h1>
          {email ? (
            <p className="text-sm text-noir-muted mt-1.5">
              Código enviado para{' '}
              <span className="text-noir-text font-medium">{email}</span>
            </p>
          ) : (
            <p className="text-sm text-noir-muted mt-1.5">
              Insira o código recebido por e-mail
            </p>
          )}
        </div>

        {/* Card */}
        <div className="bg-noir-surface rounded-2xl border border-white/[0.06] p-8 shadow-2xl shadow-black/40">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-5 text-center">
                Código de verificação
              </label>

              {/* 6 OTP boxes */}
              <div
                className="flex gap-2.5 justify-center"
                onPaste={handlePaste}
              >
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={el => { refs.current[i] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={d}
                    onChange={e => updateDigit(i, e.target.value)}
                    onKeyDown={e => handleKeyDown(i, e)}
                    className={`w-11 h-14 bg-noir-bg border rounded-xl text-center
                      text-xl font-mono font-bold text-neon-cyan
                      focus:outline-none transition-all
                      ${d
                        ? 'border-neon-cyan/50 ring-2 ring-neon-cyan/10'
                        : 'border-white/10 focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/10'
                      }`}
                  />
                ))}
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-neon-pink/10 border border-neon-pink/25">
                <span className="w-1.5 h-1.5 rounded-full bg-neon-pink shrink-0" />
                <p className="text-neon-pink text-xs leading-snug">{error}</p>
              </div>
            )}

            {resendMsg && (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-neon-cyan/10 border border-neon-cyan/25">
                <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan shrink-0" />
                <p className="text-neon-cyan text-xs leading-snug">{resendMsg}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !full}
              className="w-full py-3 rounded-xl bg-neon-cyan text-noir-bg text-sm font-bold
                tracking-widest uppercase hover:brightness-110 disabled:opacity-50
                disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading
                ? <span className="w-4 h-4 border-2 border-noir-bg border-t-transparent rounded-full animate-spin" />
                : 'Confirmar Cadastro'
              }
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || !email}
              className="w-full text-xs text-noir-muted hover:text-neon-cyan
                disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {cooldown > 0 ? `Reenviar código em ${cooldown}s` : 'Reenviar código'}
            </button>
          </form>
        </div>

        <p className="text-center text-[10px] text-noir-muted/40 mt-6 tracking-wider uppercase">
          O código expira em 24h
        </p>
      </div>
    </div>
  );
}
