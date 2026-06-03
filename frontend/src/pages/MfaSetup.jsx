import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import { startMfaSetup, confirmMfaSetup } from '../api/auth';
import { ShieldCheck, CheckCircle2, Copy, ArrowLeft } from 'lucide-react';

/**
 * Builds the otpauth:// URI scanned by authenticator apps.
 * Format: otpauth://totp/ISSUER:account?secret=SECRET&issuer=ISSUER
 */
function buildOtpAuthUri({ secret, account, issuer }) {
  const label = encodeURIComponent(`${issuer}:${account}`);
  const params = new URLSearchParams({ secret, issuer });
  return `otpauth://totp/${label}?${params.toString()}`;
}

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

const ISSUER = 'NeonBlock';

export default function MfaSetup() {
  const { user, tokens } = useAuth();
  const navigate = useNavigate();

  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [bootError, setBootError] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const associated = useRef(false); // guard against StrictMode double-invoke

  // Ask the backend (and Cognito) for a fresh TOTP secret on mount.
  useEffect(() => {
    async function associate() {
      if (associated.current) return; // Cognito rejects rapid duplicate associates
      if (!tokens?.accessToken) {
        setBootError('Sessão não encontrada. Faça login novamente.');
        return;
      }
      associated.current = true;
      try {
        const res = await startMfaSetup(tokens.accessToken);
        if (res.status === 200 && res.data?.secretCode) {
          setSecret(res.data.secretCode);
        } else {
          setBootError(res.data?.error ?? 'Não foi possível iniciar o cadastro de MFA.');
        }
      } catch {
        setBootError('Não foi possível conectar ao servidor.');
      }
    }
    associate();
  }, [tokens]);

  async function submit(e) {
    e.preventDefault();
    if (code.length !== 6) { setError('O código deve ter 6 dígitos.'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await confirmMfaSetup({ accessToken: tokens.accessToken, code });
      if (res.status === 200) {
        setDone(true);
      } else {
        setError(res.data?.error ?? 'Código inválido. Tente o código atual do app.');
      }
    } catch {
      setError('Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }

  const otpUri = secret
    ? buildOtpAuthUri({ secret, account: user?.email || 'user', issuer: ISSUER })
    : '';

  if (done) {
    return (
      <div className="max-w-md mx-auto mt-10 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl
          bg-neon-cyan/10 border border-neon-cyan/30">
          <CheckCircle2 className="w-8 h-8 text-neon-cyan" />
        </div>
        <h2 className="text-xl font-bold text-noir-text">MFA ativado!</h2>
        <p className="text-noir-muted text-sm">
          A partir do próximo login, será solicitado o código do seu aplicativo autenticador.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-5 py-2.5 rounded-xl bg-neon-cyan text-noir-bg text-sm font-bold
            tracking-widest uppercase hover:brightness-110 transition-all"
        >
          Voltar ao painel
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-6">
      <button
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-1.5 text-xs text-noir-muted hover:text-noir-text transition-colors mb-5"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Voltar
      </button>

      <div className="bg-noir-surface rounded-2xl border border-white/[0.06] p-8 shadow-2xl shadow-black/40 space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-neon-pink/10 border border-neon-pink/25">
            <ShieldCheck className="w-5 h-5 text-neon-pink" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-noir-text">Configurar MFA (TOTP)</h1>
            <p className="text-xs text-noir-muted">Proteja sua conta com um segundo fator.</p>
          </div>
        </div>

        {bootError ? (
          <ErrorBanner msg={bootError} />
        ) : !secret ? (
          <div className="flex items-center justify-center gap-2 py-8 text-noir-muted text-sm">
            <Spinner /> Gerando segredo…
          </div>
        ) : (
          <>
            <ol className="text-sm text-noir-muted space-y-1.5 list-decimal list-inside">
              <li>Abra o Google Authenticator (ou Authy).</li>
              <li>Escaneie o QR code abaixo ou digite a chave manualmente.</li>
              <li>Informe o código de 6 dígitos gerado pelo app.</li>
            </ol>

            <div className="flex justify-center">
              <div className="bg-white p-3 rounded-xl">
                <QRCodeSVG value={otpUri} size={168} />
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2">
                Chave manual
              </p>
              <button
                type="button"
                onClick={() => navigator.clipboard?.writeText(secret)}
                className="w-full flex items-center justify-between gap-2 bg-noir-bg border border-white/10
                  rounded-xl px-4 py-3 text-sm font-mono text-neon-cyan hover:border-neon-cyan/40 transition-colors"
                title="Copiar"
              >
                <span className="truncate">{secret}</span>
                <Copy className="w-4 h-4 shrink-0 text-noir-muted" />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-noir-muted uppercase tracking-wider mb-2">
                  Código do aplicativo
                </label>
                <input
                  type="text" inputMode="numeric" maxLength={6} value={code} autoFocus
                  onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError(''); }}
                  placeholder="000000"
                  className="w-full bg-noir-bg border border-white/10 rounded-xl px-4 py-3 text-center
                    text-2xl font-mono tracking-[0.5em] text-neon-cyan placeholder:text-noir-muted/25
                    focus:outline-none focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/10 transition-all"
                />
              </div>

              <ErrorBanner msg={error} />

              <button
                type="submit" disabled={loading || code.length !== 6}
                className="w-full py-3 rounded-xl bg-neon-pink text-white text-sm font-bold
                  tracking-widest uppercase hover:brightness-110 disabled:opacity-50
                  disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {loading ? <Spinner /> : 'Ativar MFA'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
