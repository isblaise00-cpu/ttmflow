'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Users, ShieldCheck, ShieldOff, KeyRound, ChevronDown, Check,
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

interface Committee { id: string; name: string; type: string; }
interface Membership { id: string; committeeId: string; committee: Committee; }
interface User {
  id: string; email: string; fullName: string; firstName: string; lastName: string;
  department: string; function?: string; role: string; isActive: boolean;
  lastLoginAt?: string; createdAt: string;
  committeeMemberships: Membership[];
}

const ROLE_LABELS: Record<string, string> = {
  OWNER: 'Porteur', COMMITTEE_MEMBER: 'Membre comité', ADMIN: 'Administrateur', OBSERVER: 'Observateur',
};
const ROLE_COLORS: Record<string, string> = {
  OWNER: 'info', COMMITTEE_MEMBER: 'success', ADMIN: 'danger', OBSERVER: 'default',
};

function ResetPasswordModal({ user, onClose }: { user: User; onClose: () => void }) {
  const [pwd, setPwd] = useState('');
  const { mutate, isPending } = useMutation({
    mutationFn: () => api.post(`/admin/users/${user.id}/reset-password`, { newPassword: pwd }),
    onSuccess: () => { toast.success('Mot de passe réinitialisé'); onClose(); },
    onError: () => toast.error('Erreur lors de la réinitialisation'),
  });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <Card className="w-full max-w-sm mx-4">
        <CardContent className="p-6 space-y-4">
          <h3 className="font-semibold text-slate-800">Réinitialiser le mot de passe</h3>
          <p className="text-sm text-slate-500">{user.fullName} — {user.email}</p>
          <Input
            id="new-pwd"
            label="Nouveau mot de passe *"
            type="password"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            placeholder="8 caractères minimum"
          />
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onClose}>Annuler</Button>
            <Button loading={isPending} disabled={pwd.length < 8} onClick={() => mutate()}>
              Réinitialiser
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CommitteeDropdown({ user, allCommittees, onClose }: {
  user: User; allCommittees: Committee[]; onClose: () => void;
}) {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string[]>(
    user.committeeMemberships.map((m) => m.committeeId),
  );
  const { mutate, isPending } = useMutation({
    mutationFn: () => api.patch(`/admin/users/${user.id}/committees`, { committeeIds: selected }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Comités mis à jour');
      onClose();
    },
    onError: () => toast.error('Erreur lors de la mise à jour'),
  });
  function toggle(id: string) {
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <Card className="w-full max-w-sm mx-4">
        <CardContent className="p-6 space-y-4">
          <h3 className="font-semibold text-slate-800">Comités — {user.fullName}</h3>
          <p className="text-xs text-slate-500">Cochez les comités auxquels appartient cet utilisateur.</p>
          <div className="space-y-2">
            {allCommittees.map((c) => (
              <label key={c.id} className="flex items-center gap-3 cursor-pointer p-2 rounded hover:bg-slate-50">
                <div
                  onClick={() => toggle(c.id)}
                  className={cn(
                    'w-5 h-5 rounded border-2 flex items-center justify-center transition-colors cursor-pointer',
                    selected.includes(c.id)
                      ? 'bg-[#2E75B6] border-[#2E75B6]'
                      : 'border-slate-300 bg-white',
                  )}
                >
                  {selected.includes(c.id) && <Check size={12} className="text-white" />}
                </div>
                <span className="text-sm text-slate-700">{c.name}</span>
              </label>
            ))}
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onClose}>Annuler</Button>
            <Button loading={isPending} onClick={() => mutate()}>Enregistrer</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const { data: users = [], isLoading, isError } = useQuery<User[]>({
    queryKey: ['admin-users'],
    queryFn: () => api.get('/admin/users').then((r) => r.data.data),
    staleTime: 0,
    refetchOnMount: true,
  });
  const { data: committees = [] } = useQuery<Committee[]>({
    queryKey: ['admin-committees-list'],
    queryFn: () => api.get('/admin/committees').then((r) => r.data.data),
    staleTime: 0,
  });

  const [search, setSearch] = useState('');
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [committeeUser, setCommitteeUser] = useState<User | null>(null);

  const { mutate: toggleActive } = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/users/${id}/toggle-active`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); toast.success('Statut mis à jour'); },
  });

  const filtered = users.filter((u) =>
    u.fullName.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.department?.toLowerCase().includes(search.toLowerCase()),
  );

  if (isLoading) return <LoadingSpinner />;
  if (isError) return <div className="p-6 text-red-500">Erreur de chargement — vérifiez que l'API est démarrée et reconnectez-vous.</div>;

  return (
    <>
      <Header
        title="Utilisateurs"
        subtitle={`${users.length} utilisateur${users.length !== 1 ? 's' : ''}`}
      />

      {resetUser && <ResetPasswordModal user={resetUser} onClose={() => setResetUser(null)} />}
      {committeeUser && (
        <CommitteeDropdown
          user={committeeUser}
          allCommittees={committees}
          onClose={() => setCommitteeUser(null)}
        />
      )}

      <div className="flex-1 p-6 space-y-4">
        <Input
          id="search"
          placeholder="Rechercher un utilisateur…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Utilisateur', 'Département', 'Rôle', 'Comités', 'Statut', 'Actions'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div>
                      <p className="font-medium text-slate-800">{u.fullName}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.department}</td>
                  <td className="px-4 py-3">
                    <Badge variant={ROLE_COLORS[u.role] as 'default' | 'info' | 'success' | 'danger'}>
                      {ROLE_LABELS[u.role] ?? u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {u.committeeMemberships.length === 0 ? (
                      <span className="text-xs text-slate-400">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {u.committeeMemberships.map((m) => (
                          <span key={m.id} className="text-xs bg-purple-50 text-purple-700 rounded px-1.5 py-0.5">
                            {m.committee.type}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={u.isActive ? 'success' : 'danger'}>
                      {u.isActive ? 'Actif' : 'Bloqué'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 flex-wrap">
                      <Button
                        size="sm" variant="ghost"
                        title="Gérer les comités"
                        onClick={() => setCommitteeUser(u)}
                      >
                        <ChevronDown size={13} /> Comités
                      </Button>
                      <Button
                        size="sm" variant="ghost"
                        title={u.isActive ? 'Bloquer' : 'Débloquer'}
                        onClick={() => toggleActive(u.id)}
                      >
                        {u.isActive ? <ShieldOff size={13} /> : <ShieldCheck size={13} />}
                        {u.isActive ? 'Bloquer' : 'Débloquer'}
                      </Button>
                      <Button
                        size="sm" variant="ghost"
                        title="Réinitialiser le mot de passe"
                        onClick={() => setResetUser(u)}
                      >
                        <KeyRound size={13} /> MDP
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Users size={32} className="mx-auto mb-2 opacity-30" />
              <p>Aucun utilisateur trouvé</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
