export type SamcosSession = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    fullName: string;
    userType: 'member' | 'staff' | 'applicant';
    roles?: string[];
  };
  permissions?: string[];
};

const SESSION_KEY = 'samcos_session';

export function saveSession(session: SamcosSession): void {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getSession(): SamcosSession | null {
  if (typeof window === 'undefined') return null;
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as SamcosSession;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(SESSION_KEY);
}

export function hasSessionPermission(session: SamcosSession, permission: string): boolean {
  if (session.permissions?.includes(permission)) return true;
  if (session.user.roles?.some((role) => role === 'admin' || role === 'super_admin')) return true;

  try {
    const payload = session.accessToken.split('.')[1];
    if (!payload) return false;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(window.atob(base64)) as { permissions?: unknown };
    return Array.isArray(claims.permissions) && claims.permissions.includes(permission);
  } catch {
    return false;
  }
}
