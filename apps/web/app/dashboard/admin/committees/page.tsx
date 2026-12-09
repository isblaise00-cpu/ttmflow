'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, Building2 } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

interface Committee { id: string; name: string; type: string; description?: string; quorumPercent: number; isActive: boolean; }
interface UserMembership {
  id: string; fullName: string; email: string; department: string; role: string;
  committeeMemberships: { committeeId: string; id: string }[];
}

export default function AdminCommitteesPage() {
  const qc = useQueryClient();

  const { data: committees = [], isLoading: loadingC, isError: errC } = useQuery<Committee[]>({
    queryKey: ['admin-committees'],
    queryFn: () => api.get('/admin/committees').then((r) => r.data.data),
    staleTime: 0,
    refetchOnMount: true,
  });
  const { data: users = [], isLoading: loadingU, isError: errU } = useQuery<UserMembership[]>({
    queryKey: ['admin-committees-users'],
    queryFn: () => api.get('/admin/committees/users').then((r) => r.data.data),
    staleTime: 0,
    refetchOnMount: true,
  });

  // Etat local des cases à cocher : { userId -> Set<committeeId> }
  const [pending, setPending] = useState<Record<string, Set<string>>>({});

  function getMemberships(user: UserMembership): Set<string> {
    if (pending[user.id]) return pending[user.id];
    return new Set(user.committeeMemberships.map((m) => m.committeeId));
  }

  function toggle(userId: string, committeeId: string, user: UserMembership) {
    const current = new Set(getMemberships(user));
    if (current.has(committeeId)) current.delete(committeeId);
    else current.add(committeeId);
    setPending((prev) => ({ ...prev, [userId]: current }));
  }

  const { mutate: saveUser, isPending: saving } = useMutation({
    mutationFn: ({ userId, committeeIds }: { userId: string; committeeIds: string[] }) =>
      api.patch(`/admin/users/${userId}/committees`, { committeeIds }),
    onSuccess: (_, { userId }) => {
      qc.invalidateQueries({ queryKey: ['admin-committees-users'] });
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setPending((prev) => { const n = { ...prev }; delete n[userId]; return n; });
      toast.success('Comités mis à jour');
    },
    onError: () => toast.error('Erreur lors de la mise à jour'),
  });

  if (loadingC || loadingU) return <LoadingSpinner />;
  if (errC || errU) return <div className="p-6 text-red-500">Erreur de chargement — vérifiez que l'API est démarrée et reconnectez-vous.</div>;

  return (
    <>
      <Header title="Comités" subtitle="Gestion des membres par comité" />
      <div className="flex-1 p-6 space-y-6">

        {/* Vue des comités */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {committees.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                    <Building2 size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-800 text-sm">{c.name}</p>
                      <Badge variant={c.isActive ? 'success' : 'default'} className="text-xs">
                        {c.isActive ? 'Actif' : 'Inactif'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{c.description}</p>
                    <p className="text-xs text-slate-400 mt-1">Quorum : {c.quorumPercent}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Matrice utilisateurs × comités */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Appartenance aux comités</CardTitle>
            <p className="text-xs text-slate-500">
              Cochez / décochez les cases puis cliquez "Enregistrer" sur la ligne pour appliquer.
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase w-56">Utilisateur</th>
                    {committees.map((c) => (
                      <th key={c.id} className="text-center px-3 py-3 text-xs font-semibold text-slate-500 uppercase min-w-[80px]">
                        {c.type}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const memberships = getMemberships(u);
                    const isDirty = !!pending[u.id];
                    return (
                      <tr key={u.id} className={cn('hover:bg-slate-50', isDirty && 'bg-amber-50/50')}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-700 text-sm">{u.fullName}</p>
                          <p className="text-xs text-slate-400">{u.department}</p>
                        </td>
                        {committees.map((c) => (
                          <td key={c.id} className="text-center px-3 py-3">
                            <div
                              onClick={() => toggle(u.id, c.id, u)}
                              className={cn(
                                'w-5 h-5 rounded border-2 flex items-center justify-center mx-auto cursor-pointer transition-colors',
                                memberships.has(c.id)
                                  ? 'bg-[#2E75B6] border-[#2E75B6]'
                                  : 'border-slate-300 bg-white hover:border-[#2E75B6]',
                              )}
                            >
                              {memberships.has(c.id) && <Check size={11} className="text-white" />}
                            </div>
                          </td>
                        ))}
                        <td className="px-4 py-3">
                          {isDirty && (
                            <Button
                              size="sm"
                              loading={saving}
                              onClick={() =>
                                saveUser({ userId: u.id, committeeIds: Array.from(memberships) })
                              }
                            >
                              Enregistrer
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
