import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type UserRole = 'admin' | 'waiter' | 'kitchen';
export type DemoUser = { name: string; email: string; password: string; role: UserRole; title: string };

export const demoUsers: DemoUser[] = [
  { name: 'Ananya Shah', email: 'admin@bistroly.com', password: 'admin123', role: 'admin', title: 'Administrator' },
  { name: 'Mihir Patel', email: 'waiter@bistroly.com', password: 'waiter123', role: 'waiter', title: 'Waiter' },
  { name: 'Kitchen Team', email: 'kitchen@bistroly.com', password: 'kitchen123', role: 'kitchen', title: 'Kitchen staff' },
];

type AuthContextValue = { user: DemoUser | null; login: (email: string, password: string) => boolean; loginAs: (role: UserRole) => void; logout: () => void };
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser | null>(null);
  const value = useMemo<AuthContextValue>(() => ({
    user,
    login: (email, password) => {
      const match = demoUsers.find((candidate) => candidate.email.toLowerCase() === email.trim().toLowerCase() && candidate.password === password);
      if (!match) return false;
      setUser(match);
      return true;
    },
    loginAs: (role) => setUser(demoUsers.find((candidate) => candidate.role === role) ?? null),
    logout: () => setUser(null),
  }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}

export function homeForRole(role: UserRole) {
  if (role === 'waiter') return '/table-management';
  if (role === 'kitchen') return '/kitchen-display';
  return '/';
}

const roleRoutes: Record<UserRole, string[]> = {
  admin: ['*'],
  waiter: ['/table-management', '/order-creation', '/new-order', '/online-orders', '/orders-billing', '/reports', '/order-settlement', '/payment-complete'],
  kitchen: ['/kitchen-display', '/kot-view'],
};

export function canAccessRoute(role: UserRole, pathname: string) {
  const routes = roleRoutes[role];
  return routes.includes('*') || routes.includes(pathname);
}
