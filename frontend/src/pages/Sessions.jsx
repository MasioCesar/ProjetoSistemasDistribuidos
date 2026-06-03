import { useAuth } from '../context/AuthContext';
import { Monitor, Smartphone, ShieldAlert, XCircle, Ban, RefreshCcw } from 'lucide-react';

export default function Sessions() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';

  // Dados mockados para a apresentação, já que o backend atual não tem rota de sessões
  const activeSessions = [
    {
      id: 'sess_982hfk2',
      device: 'Chrome 124.0 · Windows 11',
      location: 'Maceió, AL - Brasil',
      ip: '177.104.22.91',
      lastSeen: 'Agora mesmo',
      tokenId: 'jwt-a7f8-99b2-c1d4',
      isSpoofed: false,
      icon: Monitor,
    },
    {
      id: 'sess_118mxp4',
      device: 'NeonBlock Mobile App · iOS',
      location: 'Moscou - Rússia',
      ip: '45.170.55.12',
      lastSeen: 'Há 3 minutos',
      tokenId: 'jwt-f9e1-d7c0-a3b2',
      isSpoofed: true, // Aqui entra a poluição de coordenadas que combinamos!
      icon: Smartphone,
    }
  ];

  return (
    <div className="p-7 w-full max-w-5xl mx-auto space-y-7">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-noir-text">
          Sessões e Dispositivos
        </h2>
        <p className="text-noir-muted text-sm mt-0.5">
          Gerencie os locais onde sua conta está conectada.
        </p>
      </div>

      <div className="space-y-4">
        {activeSessions.map((session) => (
          <div 
            key={session.id} 
            className={`p-6 rounded-2xl bg-noir-surface border transition-all ${
              isAdmin && session.isSpoofed ? 'border-neon-pink/50 shadow-[0_0_15px_rgba(255,51,102,0.1)]' : 'border-white/[0.06]'
            }`}
          >
            {/* Cabeçalho da Sessão (Visível para TODOS) */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-white/[0.03] flex items-center justify-center border border-white/[0.05]">
                  <session.icon className="w-6 h-6 text-noir-muted" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-noir-text">{session.device}</h3>
                  <p className="text-xs text-noir-muted mt-0.5">{session.location} · {session.lastSeen}</p>
                </div>
              </div>
              <button className="px-4 py-2 text-xs font-semibold text-noir-text border border-white/10 rounded-lg hover:bg-white/5 transition-colors">
                Desconectar
              </button>
            </div>

            {/* Painel de Auditoria SOC (Visível APENAS para ADMIN) */}
            {isAdmin && (
              <div className="mt-6 pt-5 border-t border-white/[0.04]">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-bold text-neon-cyan uppercase tracking-widest flex items-center gap-2">
                    <ShieldAlert className="w-3 h-3" />
                    Telemetria de Segurança (Acesso Restrito)
                  </span>
                  {session.isSpoofed && (
                    <span className="px-2 py-1 text-[10px] font-bold text-neon-pink bg-neon-pink/10 border border-neon-pink/20 rounded animate-pulse">
                      ALERTA DE GPS SPOOFING
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 mb-5 text-xs font-mono text-noir-muted">
                  <div>
                    <span className="block text-[10px] uppercase text-noir-muted/50 mb-1">Endereço IP</span>
                    {session.ip}
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-noir-muted/50 mb-1">JWT ID (Sub)</span>
                    <span className="text-neon-cyan/70">{session.tokenId}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-noir-bg bg-neon-pink rounded hover:brightness-110 transition-all">
                    <XCircle className="w-3.5 h-3.5" />
                    Revogar Tokens
                  </button>
                  <button className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-neon-pink border border-neon-pink/30 rounded hover:bg-neon-pink/10 transition-all">
                    <Ban className="w-3.5 h-3.5" />
                    Banir IP
                  </button>
                  <button className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-neon-cyan border border-neon-cyan/30 rounded hover:bg-neon-cyan/10 transition-all ml-auto">
                    <RefreshCcw className="w-3.5 h-3.5" />
                    Forçar MFA
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}