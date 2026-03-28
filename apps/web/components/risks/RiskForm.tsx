'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { Risk } from './RiskMatrix';

const LEVEL_OPTIONS = [
  { value: 'LOW', label: 'Faible' },
  { value: 'MEDIUM', label: 'Moyen' },
  { value: 'HIGH', label: 'Élevé' },
  { value: 'CRITICAL', label: 'Critique' },
];

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Ouvert' },
  { value: 'MITIGATED', label: 'Mitigé' },
  { value: 'CLOSED', label: 'Clôturé' },
  { value: 'ACCEPTED', label: 'Accepté' },
];

const riskSchema = z.object({
  description: z.string().min(5, 'La description doit faire au moins 5 caractères'),
  probability: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], {
    required_error: 'La probabilité est requise',
  }),
  impact: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], {
    required_error: "L'impact est requis",
  }),
  mitigation: z.string().optional(),
  status: z.string().min(1, 'Le statut est requis'),
});

type RiskFormValues = z.infer<typeof riskSchema>;

interface RiskFormProps {
  defaultValues?: Partial<Risk>;
  onSubmit: (data: RiskFormValues) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
}

export function RiskForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: RiskFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RiskFormValues>({
    resolver: zodResolver(riskSchema),
    defaultValues: {
      description: defaultValues?.description ?? '',
      probability: defaultValues?.probability ?? 'LOW',
      impact: defaultValues?.impact ?? 'LOW',
      mitigation: defaultValues?.mitigation ?? '',
      status: defaultValues?.status ?? 'OPEN',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Description */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-slate-700">
          Description du risque <span className="text-red-500">*</span>
        </label>
        <textarea
          {...register('description')}
          rows={3}
          placeholder="Décrivez le risque identifié…"
          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82F6] focus:border-transparent resize-none"
        />
        {errors.description && (
          <p className="text-xs text-red-600">{errors.description.message}</p>
        )}
      </div>

      {/* Probabilité + Impact */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          id="probability"
          label="Probabilité *"
          options={LEVEL_OPTIONS}
          error={errors.probability?.message}
          {...register('probability')}
        />
        <Select
          id="impact"
          label="Impact *"
          options={LEVEL_OPTIONS}
          error={errors.impact?.message}
          {...register('impact')}
        />
      </div>

      {/* Statut */}
      <Select
        id="status"
        label="Statut *"
        options={STATUS_OPTIONS}
        error={errors.status?.message}
        {...register('status')}
      />

      {/* Mitigation */}
      <Textarea
        id="mitigation"
        label="Plan de mitigation"
        rows={3}
        placeholder="Décrivez les actions pour réduire ce risque…"
        error={errors.mitigation?.message}
        {...register('mitigation')}
      />

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          {defaultValues?.id ? 'Enregistrer' : 'Ajouter le risque'}
        </Button>
      </div>
    </form>
  );
}
