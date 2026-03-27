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
  firstName: z.string().min(2, 'Prénom requis'),
  lastName: z.string().min(2, 'Nom requis'),
  email: z.string().email('Email invalide'),
  password: z.string().min(8, '8 caractères minimum'),
  department: z.string().min(2, 'Département requis'),
  function: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await registerUser(data as Record<string, string>);
    } catch (err: unknown) {
      const message = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
        : 'Erreur lors de la création du compte';
      toast.error(message || 'Erreur lors de la création du compte');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1B3A5C] to-[#2E75B6] flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center">
              <ChevronRight className="text-white" size={20} />
            </div>
            <span className="text-white font-bold text-xl">TTMFlow</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <h1 className="text-xl font-bold text-slate-800 mb-6">Créer un compte</h1>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Input id="firstName" label="Prénom" placeholder="Jean" error={errors.firstName?.message} {...register('firstName')} />
              <Input id="lastName" label="Nom" placeholder="Dupont" error={errors.lastName?.message} {...register('lastName')} />
            </div>
            <Input id="email" label="Email professionnel" type="email" placeholder="jean.dupont@entreprise.com" error={errors.email?.message} {...register('email')} />
            <Input id="password" label="Mot de passe" type="password" placeholder="8 caractères minimum" error={errors.password?.message} {...register('password')} />
            <Input id="department" label="Département / Direction" placeholder="Direction Digitale" error={errors.department?.message} {...register('department')} />
            <Input id="function" label="Fonction (optionnel)" placeholder="Chef de projet" {...register('function')} />

            <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
              Créer mon compte
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            Déjà un compte ?{' '}
            <Link href="/auth/login" className="text-[#2E75B6] hover:underline font-medium">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
