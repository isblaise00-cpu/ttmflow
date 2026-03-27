'use client';

import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Info } from 'lucide-react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useCreateProject } from '@/hooks/useProjects';
import {
  getProjectMilestones,
  MILESTONE_LABELS,
  COMMITTEE_LABELS,
  type ModelType,
  type TrackType,
} from '@ttmflow/shared';
import { useState } from 'react';

const schema = z.object({
  name: z.string().min(3, 'Nom requis (min. 3 caractères)'),
  description: z.string().min(20, 'Description requise (min. 20 caractères)'),
  model: z.enum(['PRODUCT', 'INFRASTRUCTURE', 'OTHERS']),
  trackOption: z.enum(['FULL_TRACK', 'FAST_TRACK', 'SUPER_FAST_TRACK']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  estimatedEndDate: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function NewProjectPage() {
  const router = useRouter();
  const { mutate: createProject, isPending } = useCreateProject();

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { model: 'PRODUCT', trackOption: 'FULL_TRACK', priority: 'MEDIUM' },
  });

  const watchedModel = watch('model');
  const watchedTrack = watch('trackOption');

  // Prévisualisation des jalons en temps réel
  const previewMilestones =
    watchedModel && watchedTrack
      ? getProjectMilestones(watchedModel as ModelType, watchedTrack as TrackType)
      : [];

  const onSubmit = (data: FormData) => {
    createProject(data as Record<string, unknown>, {
      onSuccess: (project) => router.push(`/dashboard/projects/${project.id}`),
    });
  };

  return (
    <>
      <Header
        title="Nouveau projet TTM"
        subtitle="Créez et configurez votre projet Time-To-Market"
        actions={
          <Link href="/dashboard/projects">
            <Button variant="outline" size="sm">
              <ArrowLeft size={14} /> Retour
            </Button>
          </Link>
        }
      />

      <div className="flex-1 p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="max-w-4xl mx-auto grid grid-cols-3 gap-6">
          {/* Formulaire principal */}
          <div className="col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informations générales</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  id="name"
                  label="Nom du projet *"
                  placeholder="ex. Lancement Application Mobile v2"
                  error={errors.name?.message}
                  {...register('name')}
                />
                <Textarea
                  id="description"
                  label="Description *"
                  placeholder="Décrivez l'objectif, le périmètre et les bénéfices attendus du projet…"
                  rows={5}
                  error={errors.description?.message}
                  {...register('description')}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Select
                    id="priority"
                    label="Priorité"
                    options={[
                      { value: 'LOW', label: 'Faible' },
                      { value: 'MEDIUM', label: 'Moyenne' },
                      { value: 'HIGH', label: 'Élevée' },
                      { value: 'CRITICAL', label: 'Critique' },
                    ]}
                    {...register('priority')}
                  />
                  <Input
                    id="estimatedEndDate"
                    label="Date de fin estimée"
                    type="date"
                    {...register('estimatedEndDate')}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Configuration du track</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Select
                  id="model"
                  label="Modèle de projet *"
                  options={[
                    { value: 'PRODUCT', label: 'Produit — Lancement d\'une offre commerciale' },
                    { value: 'INFRASTRUCTURE', label: 'Infrastructure — Projet IT / technique' },
                    { value: 'OTHERS', label: 'Autres — Projet transversal' },
                  ]}
                  error={errors.model?.message}
                  {...register('model')}
                />
                <Select
                  id="trackOption"
                  label="Option de track *"
                  options={[
                    { value: 'FULL_TRACK', label: 'Full Track — T-1, T0, T1, T2, T3, T4' },
                    { value: 'FAST_TRACK', label: 'Fast Track — T-1, T0, T3, T4' },
                    { value: 'SUPER_FAST_TRACK', label: 'Super Fast Track — T0, T3, T4' },
                  ]}
                  error={errors.trackOption?.message}
                  {...register('trackOption')}
                />
              </CardContent>
            </Card>
          </div>

          {/* Panneau de prévisualisation */}
          <div className="col-span-1 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Jalons générés</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-500 mb-4 flex items-start gap-1.5">
                  <Info size={12} className="mt-0.5 flex-shrink-0" />
                  Ces jalons seront créés automatiquement selon la matrice de gouvernance.
                </p>
                <div className="space-y-2">
                  {previewMilestones.map((m, i) => (
                    <div key={m.code} className="flex items-center gap-3 p-2 rounded-md bg-slate-50">
                      <div className="w-7 h-7 rounded-full bg-[#2E75B6] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-700">
                          {MILESTONE_LABELS[m.code]}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {COMMITTEE_LABELS[m.committee]}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Button type="submit" loading={isPending} className="w-full" size="lg">
              Créer le projet
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
