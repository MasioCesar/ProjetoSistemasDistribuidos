import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  login as apiLogin,
  respondToMfa as apiRespondToMfa,
  getHostedUiUrls,
} from '../api/auth';
import { Eye, EyeOff, Zap, ShieldCheck, ArrowLeft } from 'lucide-react';

/* ── Social login (Cognito Hosted UI) ───────────────────────────────────────
 * Fetches the authorize URL from the backend, appends identity_provider so the
 * user goes straight to Google/Facebook, and redirects the whole tab there.
 * The provider returns to /auth/callback, handled by AuthCallback.jsx.            */
async function startSocialLogin(provider, onError) {
  try {
    const res = await getHostedUiUrls();
    if (res.status !== 200 || !res.data?.authorizationUrl) {
      onError('Login social não configurado no backend.');
      return;
    }
    const url = new URL(res.data.authorizationUrl);
    url.searchParams.set('identity_provider', provider); // 'Google' | 'Facebook'
    url.searchParams.set('prompt', 'select_account');    // sempre mostra o seletor de conta
    window.location.assign(url.toString());
  } catch {
    onError('Não foi possível iniciar o login social.');
  }
}

function SocialButtons({ onError }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-[10px] uppercase tracking-widest text-noir-muted/60">ou</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => startSocialLogin('Google', onError)}
          className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/10
            text-sm text-noir-text hover:bg-white/5 transition-colors"
        >
          <span className="font-bold text-[#4285F4]">G</span> Google
        </button>
        <button
          type="button"
          onClick={() => startSocialLogin('Facebook', onError)}
          className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/10
            text-sm text-noir-text hover:bg-white/5 transition-colors"
        >
          <span className="font-bold text-[#1877F2]">f</span> Facebook
        </button>
      </div>
    </div>
  );
}

/* ── Shared UI atoms ─────────────────────────────────────────────────────── */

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

/* ── Background decoration ──────────────────────────────────────────────── */
function Glow() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <div className="absolute -top-56 -right-56 w-[480px] h-[480px] rounded-full bg-neon-cyan/[0.04] blur-3xl" />
      <div className="absolute -bottom-56 -left-56 w-[480px] h-[480px] rounded-full bg-neon-pink/[0.04] blur-3xl" />
      {/* Subtle grid */}
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage:
            'linear-gradient(var(--color-neon-cyan) 1px, transparent 1px), linear-gradient(90deg, var(--color-neon-cyan) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
    </div>
  );
}

/* ── Step 1 — Credentials ───────────────────────────────────────────────── */
function CredentialsForm({ onSuccess, onMfa }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function update(e) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setError('');
  }

  async function submit(e) {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Preencha e-mail e senha.'); return; }
    setLoading(true);
    try {
      const res = await apiLogin({ email: form.email, password: form.password });
      if (res.status === 200) {
        onSuccess(res.data);
      } else if (res.status === 202) {
        // MFA required — pass challenge data + email up
        onMfa({ ...res.data, email: form.email });
      } else if (res.status === 401) {
        setError('E-mail ou senha inválidos.');
      } else {
        setError(res.data?.error ?? 'Erro ao autenticar. Tente novamente.');
      }
    } catch {
      setError('Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2">
          E-mail
        </label>
        <input
          type="email" name="email" value={form.email} onChange={update}
          placeholder="trader@exemplo.com" autoComplete="email"
          className="w-full bg-noir-bg border border-white/10 rounded-xl px-4 py-3
            text-sm text-noir-text placeholder:text-noir-muted/40
            focus:outline-none focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/10
            transition-all"
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2">
          Senha
        </label>
        <div className="relative">
          <input
            type={show ? 'text' : 'password'} name="password"
            value={form.password} onChange={update}
            placeholder="••••••••" autoComplete="current-password"
            className="w-full bg-noir-bg border border-white/10 rounded-xl px-4 py-3 pr-11
              text-sm text-noir-text placeholder:text-noir-muted/40
              focus:outline-none focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/10
              transition-all"
          />
          <button
            type="button" onClick={() => setShow(s => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-noir-muted hover:text-noir-text transition-colors p-1"
            tabIndex={-1}
          >
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <ErrorBanner msg={error} />

      <button
        type="submit" disabled={loading}
        className="w-full py-3 rounded-xl bg-neon-cyan text-noir-bg text-sm font-bold
          tracking-widest uppercase hover:brightness-110 disabled:opacity-50
          disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
      >
        {loading ? <Spinner /> : 'Entrar'}
      </button>

      <div className="text-center">
        <Link to="/forgot-password" className="text-xs text-noir-muted hover:text-neon-cyan transition-colors">
          Esqueceu a senha?
        </Link>
      </div>

      <SocialButtons onError={setError} />

      <p className="text-center text-xs text-noir-muted">
        Não tem conta?{' '}
        <Link to="/signup" className="text-neon-cyan hover:underline font-medium">
          Criar conta
        </Link>
      </p>
    </form>
  );
}

/* ── Step 2 — MFA ───────────────────────────────────────────────────────── */
function MfaForm({ challenge, onSuccess, onBack }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (code.length !== 6) { setError('O código deve ter exatamente 6 dígitos.'); return; }
    setLoading(true);
    try {
      const res = await apiRespondToMfa({
        email:         challenge.email,
        code,
        session:       challenge.session,
        challengeName: challenge.challengeName,
      });
      if (res.status === 200) {
        onSuccess(res.data);
      } else {
        setError(res.data?.error ?? 'Código inválido ou sessão expirada.');
      }
    } catch {
      setError('Erro ao validar código MFA.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Icon */}
      <div className="flex items-center justify-center w-12 h-12 rounded-2xl
        bg-neon-pink/10 border border-neon-pink/25 mx-auto">
        <ShieldCheck className="w-6 h-6 text-neon-pink" />
      </div>

      <div className="text-center space-y-1">
        <p className="text-sm text-noir-muted">
          Insira o código do seu aplicativo autenticador
        </p>
        <p className="text-[10px] font-mono text-neon-pink/50 uppercase tracking-widest">
          {challenge.challengeName}
        </p>
      </div>

      {/* Wide 6-digit input */}
      <div>
        <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2 text-center">
          Código de verificação
        </label>
        <input
          type="text" inputMode="numeric" maxLength={6}
          value={code} autoFocus
          onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }}
          placeholder="000000"
          className="w-full bg-noir-bg border border-white/10 rounded-xl px-4 py-4
            text-center text-3xl font-mono tracking-[0.6em] text-neon-cyan
            placeholder:text-noir-muted/25 placeholder:tracking-[0.3em]
            focus:outline-none focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/10
            transition-all"
        />
      </div>

      <ErrorBanner msg={error} />

      <button
        type="submit" disabled={loading || code.length !== 6}
        className="w-full py-3 rounded-xl bg-neon-pink text-white text-sm font-bold
          tracking-widest uppercase hover:brightness-110 disabled:opacity-50
          disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
      >
        {loading ? <Spinner /> : 'Verificar'}
      </button>

      <button
        type="button" onClick={onBack}
        className="w-full flex items-center justify-center gap-1.5 text-xs text-noir-muted
          hover:text-noir-text transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Voltar ao login
      </button>
    </form>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────── */
export default function Login() {
  const { loginWithTokens } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const returnTo  = location.state?.from?.pathname ?? '/dashboard';

  const [step, setStep]         = useState('credentials'); // 'credentials' | 'mfa'
  const [challenge, setChallenge] = useState(null);

  async function handleSuccess(tokensData) {
    await loginWithTokens(tokensData);
    navigate(returnTo, { replace: true });
  }

  function handleMfaRequired(challengeData) {
    setChallenge(challengeData);
    setStep('mfa');
  }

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
          <h1 className="text-2xl font-extrabold tracking-tight text-noir-text">
            NeonBlock Exchange
          </h1>
          <p className="text-noir-muted text-sm mt-1.5">
            {step === 'credentials' ? 'Acesse sua conta' : 'Verificação em dois fatores'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-noir-surface rounded-2xl border border-white/[0.06] p-8 shadow-2xl
          shadow-black/40">
          {step === 'credentials' ? (
            <CredentialsForm onSuccess={handleSuccess} onMfa={handleMfaRequired} />
          ) : (
            <MfaForm
              challenge={challenge}
              onSuccess={handleSuccess}
              onBack={() => setStep('credentials')}
            />
          )}
        </div>

        <p className="text-center text-[10px] text-noir-muted/40 mt-6 tracking-wider uppercase">
          Protegido por AWS Cognito · TLS 1.3
        </p>
      </div>
    </div>
  );
}
