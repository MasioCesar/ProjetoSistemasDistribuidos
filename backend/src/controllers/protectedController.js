export function createProtectedController() {
  return {
    me(user) {
      return {
        statusCode: 200,
        body: { user }
      };
    },

    securitySummary() {
      return {
        statusCode: 200,
        body: {
          mfaAdoption: '95%',
          blockedIpsToday: 12,
          activeSessions: 847,
          revokedTokensLast24h: 3,
          source: 'mock'
        }
      };
    },

    securityLogs() {
      return {
        statusCode: 200,
        body: {
          source: 'mock',
          events: [
            { severity: 'critical', message: 'GPS spoofing detectado - IP 45.170.55.12', age: '3 min' },
            { severity: 'critical', message: 'Brute-force bloqueado - IP 192.168.1.1', age: '12 min' },
            { severity: 'warning', message: 'Token revogado - sub:f9e1d7c0', age: '1 h' },
            { severity: 'info', message: 'Novo usuario ativou MFA', age: '2 h' },
            { severity: 'info', message: 'Login federado via Google OAuth - success', age: '3 h' }
          ]
        }
      };
    }
  };
}
