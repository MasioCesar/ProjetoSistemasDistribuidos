import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { exchangeOAuthCode } from '../api/auth';
import { useAuth } from '../context/AuthContext';

export default function AuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithTokens } = useAuth();
  const [error, setError] = useState('');
  const exchanged = useRef(false); // OAuth code is single-use; never exchange twice

  useEffect(() => {
    async function finishLogin() {
      if (exchanged.current) return;
      exchanged.current = true;

      const code = params.get('code');
      const oauthError = params.get('error');

      if (oauthError) {
        setError(params.get('error_description') || oauthError);
        return;
      }

      if (!code) {
        setError('Codigo OAuth ausente.');
        return;
      }

      const redirectUri = `${window.location.origin}/auth/callback`;
      const response = await exchangeOAuthCode({ code, redirectUri });

      if (response.status !== 200) {
        setError(response.data?.error || 'Nao foi possivel concluir login social.');
        return;
      }

      await loginWithTokens(response.data);
      navigate('/dashboard', { replace: true });
    }

    finishLogin().catch(() => setError('Erro ao concluir login social.'));
  }, [loginWithTokens, navigate, params]);

  return (
    <div className="min-h-screen bg-noir-bg flex items-center justify-center p-6">
      <div className="bg-noir-surface border border-white/[0.06] rounded-2xl p-8 w-full max-w-md text-center">
        <h1 className="text-xl font-extrabold text-noir-text">
          Concluindo login
        </h1>
        {error ? (
          <p className="mt-4 text-sm text-neon-pink">{error}</p>
        ) : (
          <p className="mt-4 text-sm text-noir-muted">
            Validando retorno do Cognito...
          </p>
        )}
      </div>
    </div>
  );
}
