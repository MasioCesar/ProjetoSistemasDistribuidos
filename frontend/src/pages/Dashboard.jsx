import { useAuth } from '../context/AuthContext';
import {
  TrendingUp, TrendingDown, Wallet, Shield,
  AlertTriangle, Users, Lock, Activity, BarChart2, Zap,
} from 'lucide-react';

/* ══════════════════════════════════════════════════════════════════
   TRADER DASHBOARD
══════════════════════════════════════════════════════════════════ */
function TraderDashboard({ user }) {
  const firstName = user?.name?.split(' ')[0] ?? 'Trader';

  const coins = [
    { symbol: 'BTC', name: 'Bitcoin',  price: '$59.182', change: '+2,1%', up: true },
    { symbol: 'ETH', name: 'Ethereum', price: '$3.108',  change: '+0,8%', up: true },
    { symbol: 'SOL', name: 'Solana',   price: '$142,50', change: '−1,2%', up: false },
    { symbol: 'BNB', name: 'BNB',      price: '$541,20', change: '+0,3%', up: true  },
  ];

  return (
    <div className="p-7 w-full max-w-5xl mx-auto space-y-7">
      {/* Greeting */}
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-noir-text">
          Bom dia, {firstName} 👋
        </h2>
        <p className="text-noir-muted text-sm mt-0.5">
          Mercado aberto · atualizado agora
        </p>
      </div>

      {/* Balance card */}
      <div className="relative overflow-hidden bg-noir-surface rounded-2xl border border-white/[0.06] p-6">
        {/* Glow orb */}
        <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-neon-cyan/8 blur-2xl pointer-events-none" />

        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <Wallet className="w-3.5 h-3.5 text-noir-muted" />
            <span className="text-[11px] text-noir-muted uppercase tracking-widest">
              Saldo estimado
            </span>
          </div>

          <div className="flex items-end gap-3 mb-1">
            <span className="text-4xl font-extrabold tabular-nums tracking-tight text-noir-text">
              0,04812
            </span>
            <span className="text-neon-cyan text-lg font-bold mb-0.5">BTC</span>
          </div>
          <p className="text-noir-muted text-sm">
            ≈ <span className="text-noir-text font-medium">$2.847,90</span> USD
          </p>

          <div className="mt-4 flex items-center gap-1.5 text-xs text-neon-cyan/70">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>+3,24% nas últimas 24 h</span>
          </div>
        </div>
      </div>

      {/* Quick trade */}
      <div className="grid grid-cols-2 gap-3">
        <button className="p-5 bg-neon-cyan/[0.07] hover:bg-neon-cyan/[0.12]
          border border-neon-cyan/20 hover:border-neon-cyan/40
          rounded-2xl transition-all text-left group">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-neon-cyan" />
            <span className="text-[11px] text-neon-cyan font-bold uppercase tracking-widest">Comprar</span>
          </div>
          <p className="text-2xl font-extrabold text-noir-text tracking-tight">BTC</p>
          <p className="text-xs text-noir-muted mt-0.5">Bitcoin</p>
        </button>

        <button className="p-5 bg-neon-pink/[0.07] hover:bg-neon-pink/[0.12]
          border border-neon-pink/20 hover:border-neon-pink/40
          rounded-2xl transition-all text-left group">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown className="w-4 h-4 text-neon-pink" />
            <span className="text-[11px] text-neon-pink font-bold uppercase tracking-widest">Vender</span>
          </div>
          <p className="text-2xl font-extrabold text-noir-text tracking-tight">BTC</p>
          <p className="text-xs text-noir-muted mt-0.5">Bitcoin</p>
        </button>
      </div>

      {/* Market ticker */}
      <div className="bg-noir-surface rounded-2xl border border-white/[0.06] p-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 className="w-3.5 h-3.5 text-noir-muted" />
          <h3 className="text-[11px] font-semibold text-noir-muted uppercase tracking-widest">
            Mercado
          </h3>
        </div>
        <div className="space-y-3">
          {coins.map(c => (
            <div key={c.symbol} className="flex items-center justify-between
              py-2 border-b border-white/[0.04] last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white/[0.05] flex items-center justify-center">
                  <span className="text-[11px] font-bold text-noir-muted">{c.symbol[0]}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-noir-text">{c.symbol}</p>
                  <p className="text-[11px] text-noir-muted">{c.name}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-mono text-noir-text">{c.price}</p>
                <p className={`text-[11px] font-medium ${c.up ? 'text-neon-cyan' : 'text-neon-pink'}`}>
                  {c.change}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   ADMIN / SOC DASHBOARD
══════════════════════════════════════════════════════════════════ */

const SOC_METRICS = [
  {
    label:  'Adoção de MFA',
    value:  '95%',
    sub:    '+2,1% esta semana',
    Icon:   Shield,
    color:  'text-neon-cyan',
    bg:     'bg-neon-cyan/[0.07]',
    border: 'border-neon-cyan/20',
  },
  {
    label:  'Bloqueios de IP',
    value:  '12',
    sub:    'Hoje',
    Icon:   AlertTriangle,
    color:  'text-neon-pink',
    bg:     'bg-neon-pink/[0.07]',
    border: 'border-neon-pink/20',
  },
  {
    label:  'Sessões Ativas',
    value:  '847',
    sub:    '23 admin · 824 traders',
    Icon:   Users,
    color:  'text-yellow-400',
    bg:     'bg-yellow-400/[0.07]',
    border: 'border-yellow-400/20',
  },
  {
    label:  'Tokens Revogados',
    value:  '3',
    sub:    'Últimas 24 h',
    Icon:   Lock,
    color:  'text-orange-400',
    bg:     'bg-orange-400/[0.07]',
    border: 'border-orange-400/20',
  },
];

const EVENTS = [
  { severity: 'critical', msg: 'GPS spoofing detectado — IP 45.170.55.12',     ago: '3 min' },
  { severity: 'critical', msg: 'Brute-force bloqueado — IP 192.168.1.1',        ago: '12 min' },
  { severity: 'warning',  msg: 'Token revogado — sub:f9e1d7c0…',               ago: '1 h' },
  { severity: 'info',     msg: 'Novo usuário ativou MFA',                       ago: '2 h' },
  { severity: 'info',     msg: 'Login federado via Google OAuth — success',     ago: '3 h' },
];

const SEV_DOT = {
  critical: 'bg-neon-pink',
  warning:  'bg-yellow-400',
  info:     'bg-neon-cyan/60',
};

function AdminDashboard() {
  return (
    <div className="p-7 w-full max-w-5xl mx-auto space-y-7">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Shield className="w-4 h-4 text-neon-pink" />
            <span className="text-[11px] font-bold text-neon-pink uppercase tracking-widest">
              Centro de Operações de Segurança
            </span>
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-noir-text">
            Painel SOC — Cognito Monitor
          </h2>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl
          bg-neon-cyan/10 border border-neon-cyan/20 shrink-0">
          <Activity className="w-3.5 h-3.5 text-neon-cyan" />
          <span className="text-xs font-bold text-neon-cyan">LIVE</span>
          <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3">
        {SOC_METRICS.map(({ label, value, sub, Icon, color, bg, border }) => (
          <div key={label} className={`${bg} border ${border} rounded-2xl p-5`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-noir-muted">{label}</span>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <p className={`text-3xl font-extrabold tabular-nums ${color}`}>{value}</p>
            <p className="text-[11px] text-noir-muted mt-1.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Cognito config */}
      <div className="bg-noir-surface rounded-2xl border border-white/[0.06] p-5">
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-3.5 h-3.5 text-noir-muted" />
          <h3 className="text-[11px] font-semibold text-noir-muted uppercase tracking-widest">
            Configuração Cognito
          </h3>
        </div>
        <div className="space-y-0">
          {[
            { k: 'User Pool ID',         v: 'us-east-2_ExamplePool' },
            { k: 'Região AWS',           v: 'us-east-2' },
            { k: 'Identidade Federada',  v: 'Google OAuth 2.0' },
            { k: 'Política de Senha',    v: '≥8 chars · maiúsculas · símbolos' },
            { k: 'MFA',                  v: 'SOFTWARE_TOKEN (TOTP)' },
          ].map(row => (
            <div key={row.k} className="flex items-center justify-between
              py-2.5 border-b border-white/[0.04] last:border-0">
              <span className="text-xs text-noir-muted">{row.k}</span>
              <span className="text-xs font-mono text-neon-cyan/80">{row.v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Event log */}
      <div className="bg-noir-surface rounded-2xl border border-white/[0.06] p-5">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-3.5 h-3.5 text-noir-muted" />
          <h3 className="text-[11px] font-semibold text-noir-muted uppercase tracking-widest">
            Log de Eventos
          </h3>
        </div>
        <div className="space-y-3">
          {EVENTS.map((ev, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${SEV_DOT[ev.severity]}`} />
              <p className="flex-1 text-xs text-noir-text leading-relaxed">{ev.msg}</p>
              <span className="text-[11px] text-noir-muted shrink-0">{ev.ago}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   PAGE EXPORT
══════════════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const { user } = useAuth();
  return user?.role === 'Admin'
    ? <AdminDashboard />
    : <TraderDashboard user={user} />;
}
