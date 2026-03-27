'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

const schema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(8, 'Mot de passe requis'),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await login(data.email, data.password);
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : 'Identifiants incorrects';
      toast.error(message || 'Identifiants incorrects');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1B3A5C] to-[#2E75B6] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
              <ChevronRight className="text-white" size={22} />
            </div>
            <span className="text-white font-bold text-2xl">TTMFlow</span>
          </div>
          <p className="text-white/60 text-sm">Pilotage intelligent du Time-To-Market</p>
        </div>

        {/* Formulaire */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h1 className="text-xl font-bold text-slate-800 mb-6">Connexion</h1>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              id="email"
              label="Adresse email"
              type="email"
              placeholder="jean.dupont@entreprise.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              id="password"
              label="Mot de passe"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" loading={loading} className="w-full mt-6" size="lg">
              Se connecter
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Pas encore de compte ?{' '}
            <Link href="/auth/register" className="text-[#2E75B6] hover:underline font-medium">
              Créer un compte
            </Link>
          </p>
        </div>

        {/* Comptes de démo */}
        <div className="mt-6 bg-white/10 rounded-xl p-4">
          <p className="text-white/70 text-xs font-medium mb-2">Comptes de démonstration :</p>
          <div className="space-y-1 text-xs text-white/50">
            <p>Admin : admin@ttmflow.com / Admin123!</p>
            <p>Owner : owner@ttmflow.com / Owner123!</p>
            <p>Comité : mttm1@ttmflow.com / Member123!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
