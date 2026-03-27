'use client';

import { Header } from '@/components/layout/Header';
import { useProjects } from '@/hooks/useProjects';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { FolderKanban, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { MODEL_LABELS, STATUS_LABELS } from '@/lib/constants';
import type { Project } from '@ttmflow/shared';

const PIE_COLORS = ['#2E75B6', '#16A34A', '#DC2626', '#EA580C', '#8B5CF6', '#64748B'];

export default function AnalyticsPage() {
  const { data, isLoading } = useProjects();
  const projects: Project[] = data?.data || [];

  if (isLoading) return <LoadingSpinner />;

  // Statistiques
  const total = projects.length;
  const validated = projects.filter((p) => p.status === 'VALIDATED').length;
  const active = projects.filter((p) => !['DRAFT', 'ARCHIVED', 'CLOSED'].includes(p.status)).length;
  const avgProgress = total > 0
    ? Math.round(projects.reduce((a, p) => a + p.progress, 0) / total)
    : 0;

  const stats = [
    { label: 'Total projets', value: total, icon: FolderKanban, color: 'bg-[#2E75B6]' },
    { label: 'Projets actifs', value: active, icon: Clock, color: 'bg-orange-500' },
    { label: 'Validés (GTM)', value: validated, icon: CheckCircle, color: 'bg-green-600' },
    { label: 'Avancement moyen', value: `${avgProgress}%`, icon: TrendingUp, color: 'bg-purple-500' },
  ];

  // Répartition par modèle
  const byModel = ['PRODUCT', 'INFRASTRUCTURE', 'OTHERS'].map((model) => ({
    name: MODEL_LABELS[model],
    value: projects.filter((p) => p.model === model).length,
  })).filter((d) => d.value > 0);

  // Répartition par statut
  const byStatus = Object.entries(
    projects.reduce<Record<string, number>>((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {}),
  ).map(([status, count]) => ({ name: STATUS_LABELS[status] || status, count }));

  return (
    <>
      <Header title="Analytiques" subtitle="Tableau de bord consolidé" />

      <div className="flex-1 p-6 space-y-6">
        <StatsCards stats={stats} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Répartition par statut */}
          <Card>
            <CardHeader><CardTitle>Projets par statut</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={byStatus} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2E75B6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Répartition par modèle */}
          <Card>
            <CardHeader><CardTitle>Projets par modèle</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={byModel} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {byModel.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
