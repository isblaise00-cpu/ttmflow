'use client';

import { use, useState } from 'react';
import { Plus, X, FileText } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { DeliverableCard, type Deliverable } from '@/components/deliverables/DeliverableCard';
import { DeliverableEditor } from '@/components/deliverables/DeliverableEditor';
import {
  useDeliverables,
  useCreateDeliverable,
  useUpdateDeliverable,
  useSubmitDeliverable,
} from '@/hooks/useDeliverables';

interface EditorState {
  mode: 'create' | 'edit';
  deliverable?: Deliverable;
  title: string;
  contentHtml: string;
  contentJson: object;
}

export default function DeliverablesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params);
  const { data: deliverables = [], isLoading } = useDeliverables(projectId);
  const { mutate: create, isPending: creating } = useCreateDeliverable(projectId);
  const { mutate: submitDeliverable, isPending: submitting } = useSubmitDeliverable('');

  const [editorState, setEditorState] = useState<EditorState | null>(null);

  // Hooks d'update/submit individuels — on les déclare dynamiquement via closures dans handlers
  const { mutate: update, isPending: updating } = useUpdateDeliverable(
    editorState?.deliverable?.id ?? '',
  );
  const { mutate: submit, isPending: submitPending } = useSubmitDeliverable(
    editorState?.deliverable?.id ?? '',
  );

  function openCreate() {
    setEditorState({ mode: 'create', title: '', contentHtml: '', contentJson: {} });
  }

  function openEdit(deliverable: Deliverable) {
    setEditorState({
      mode: 'edit',
      deliverable,
      title: deliverable.title,
      contentHtml: deliverable.contentHtml ?? '',
      contentJson: {},
    });
  }

  function closeEditor() {
    setEditorState(null);
  }

  function handleSave() {
    if (!editorState) return;
    const payload = {
      title: editorState.title,
      contentHtml: editorState.contentHtml,
      contentJson: editorState.contentJson,
    };
    if (editorState.mode === 'create') {
      create(payload, { onSuccess: closeEditor });
    } else {
      update(payload, { onSuccess: closeEditor });
    }
  }

  function handleSubmitDeliverable(deliverable: Deliverable) {
    // Ouvrir pour édition puis soumettre, ou soumettre directement
    setEditorState({
      mode: 'edit',
      deliverable,
      title: deliverable.title,
      contentHtml: deliverable.contentHtml ?? '',
      contentJson: {},
    });
  }

  if (isLoading) return <LoadingSpinner />;

  return (
    <>
      <Header
        title="Livrables"
        subtitle={`${deliverables.length} livrable${deliverables.length !== 1 ? 's' : ''}`}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus size={14} />
            Nouveau livrable
          </Button>
        }
      />

      <div className="flex-1 p-6 space-y-6">
        {/* Panneau éditeur */}
        {editorState && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  {editorState.mode === 'create' ? 'Nouveau livrable' : 'Modifier le livrable'}
                </CardTitle>
                <button
                  type="button"
                  onClick={closeEditor}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                id="deliverable-title"
                label="Titre du livrable *"
                placeholder="Ex: Cahier des charges fonctionnel"
                value={editorState.title}
                onChange={(e) =>
                  setEditorState((s) => (s ? { ...s, title: e.target.value } : s))
                }
              />

              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                  Contenu
                </label>
                <DeliverableEditor
                  content={editorState.contentHtml}
                  onChange={(html, json) =>
                    setEditorState((s) =>
                      s ? { ...s, contentHtml: html, contentJson: json } : s,
                    )
                  }
                  editable
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={closeEditor}
                  >
                    Annuler
                  </Button>
                  <Button
                    variant="secondary"
                    loading={creating || updating}
                    onClick={handleSave}
                    disabled={!editorState.title.trim()}
                  >
                    Enregistrer le brouillon
                  </Button>
                </div>
                {editorState.mode === 'edit' && editorState.deliverable?.status === 'DRAFT' && (
                  <Button
                    loading={submitPending}
                    onClick={() => submit()}
                    disabled={!editorState.title.trim()}
                  >
                    Soumettre
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Liste des livrables */}
        {deliverables.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
              <FileText size={24} />
            </div>
            <h3 className="text-base font-medium text-slate-700 mb-1">Aucun livrable</h3>
            <p className="text-sm text-slate-400 mb-4">
              Créez votre premier livrable pour ce projet.
            </p>
            <Button onClick={openCreate}>
              <Plus size={14} />
              Nouveau livrable
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {deliverables.map((deliverable: Deliverable) => (
              <DeliverableCard
                key={deliverable.id}
                deliverable={deliverable}
                onEdit={openEdit}
                onSubmit={handleSubmitDeliverable}
                submitting={submitting}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
