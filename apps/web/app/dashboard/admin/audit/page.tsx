'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollText, Search } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import api from '@/lib/api';
import { formatDateTime } from '@/lib/utils';

interface AuditUser { id: string; fullName: string; email: string; role: string; }
interface AuditLog {
  id: string; action: string; entityType: string; entityId?: string;
  details?: Record<string, unknown>; ipAddress?: string;
  timestamp: string; user: AuditUser;
}

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'success', UPDATE: 'info', DELETE: 'danger', SUBMIT: 'warning',
  LOGIN: 'default', GO: 'success', NOGO: 'danger', INPUTS: 'warning',
};

function getActionColor(action: string): 'default' | 'info' | 'success' | 'danger' | 'warning' {
  for (const [key, val] of Object.entries(ACTION_COLORS)) {
    if (action.toUpperCase().includes(key)) return val as 'default' | 'info' | 'success' | 'danger' | 'warning';
  }
  return 'default';
}

const ENTITY_LABELS: Record<string, string> = {
  Project: 'Projet', Milestone: 'Jalon', Vote: 'Vote',
  Deliverable: 'Livrable', DeliverableFile: 'Fichier', Risk: 'Risque',
  Session: 'Session', User: 'Utilisateur',
};

export default function AdminAuditPage() {
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('');

  const { data: logs = [], isLoading, isError } = useQuery<AuditLog[]>({
    queryKey: ['admin-audit'],
    queryFn: () => api.get('/admin/audit?limit=500').then((r) => r.data.data),
    refetchInterval: 30000,
    staleTime: 0,
    refetchOnMount: true,
  });

  const filtered = logs.filter((l) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.user.fullName.toLowerCase().includes(q) ||
      l.entityType.toLowerCase().includes(q) ||
      l.entityId?.toLowerCase().includes(q);
    const matchEntity = !entityFilter || l.entityType === entityFilter;
    return matchSearch && matchEntity;
  });

  const entityTypes = [...new Set(logs.map((l) => l.entityType))].sort();

  if (isLoading) return <LoadingSpinner />;
  if (isError) return <div className="p-6 text-red-500">Erreur de chargement — vérifiez que l'API est démarrée et reconnectez-vous.</div>;

  return (
    <>
      <Header
        title="Logs d'audit"
        subtitle={`${logs.length} entrée${logs.length !== 1 ? 's' : ''} · actualisé toutes les 30s`}
      />
      <div className="flex-1 p-6 space-y-4">
        {/* Filtres */}
        <div className="flex gap-3 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <Input
              id="audit-search"
              placeholder="Rechercher action, utilisateur, entité…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
          >
            <option value="">Tous les types</option>
            {entityTypes.map((t) => (
              <option key={t} value={t}>{ENTITY_LABELS[t] ?? t}</option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Date/Heure', 'Utilisateur', 'Action', 'Entité', 'Détails', 'IP'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-slate-700 text-xs">{log.user.fullName}</p>
                    <p className="text-xs text-slate-400">{log.user.email}</p>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={getActionColor(log.action)} className="text-xs font-mono">
                      {log.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">
                    <span className="font-medium">{ENTITY_LABELS[log.entityType] ?? log.entityType}</span>
                    {log.entityId && (
                      <p className="text-slate-400 font-mono text-[10px] truncate max-w-[100px]" title={log.entityId}>
                        {log.entityId.slice(0, 8)}…
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-500 max-w-[200px]">
                    {log.details ? (
                      <span className="truncate block" title={JSON.stringify(log.details)}>
                        {Object.entries(log.details)
                          .slice(0, 2)
                          .map(([k, v]) => `${k}: ${String(v).slice(0, 30)}`)
                          .join(' · ')}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-400 font-mono">
                    {log.ipAddress ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <ScrollText size={32} className="mx-auto mb-2 opacity-30" />
              <p>Aucun log trouvé</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
