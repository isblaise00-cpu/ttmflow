'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/authStore';
import { authApi } from '@/lib/api';

export function useAuth() {
  const router = useRouter();
  const { user, isAuthenticated, setAuth, clearAuth } = useAuthStore();

  async function login(email: string, password: string) {
    const data = await authApi.login(email, password);
    setAuth(data.user, data.tokens);
    toast.success(`Bienvenue, ${data.user.firstName} !`);
    router.push('/dashboard');
  }

  async function logout() {
    clearAuth();
    router.push('/auth/login');
  }

  async function register(formData: Record<string, string>) {
    const data = await authApi.register(formData);
    setAuth(data.user, data.tokens);
    toast.success('Compte créé avec succès !');
    router.push('/dashboard');
  }

  return { user, isAuthenticated, login, logout, register };
}
