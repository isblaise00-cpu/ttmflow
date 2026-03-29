'use client';

import { use, useState, useRef } from 'react';
import NextImage from 'next/image';
import { Plus, X, FileText, Paperclip, Trash2, Download, Send } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { DeliverableCard, type Deliverable } from '@/components/deliverables/DeliverableCard';
import { DeliverableEditor } from '@/components/deliverables/DeliverableEditor';
import {
  useDeliverables,
  useCreateDeliverable,
  useUpdateDeliverable,
  useSubmitDeliverable,
  useUploadDeliverableFile,
  useDeleteDeliverableFile,
} from '@/hooks/useDeliverables';
import { formatDate } from '@/lib/utils';

interface EditorState {
  mode: 'create' | 'edit';
  deliverable?: Deliverable;
  title: string;
  contentHtml: string;
  contentJson: object;
}

interface AttachedFile {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function FileAttachments({
  projectId,
  deliverableId,
  files,
}: {
  projectId: string;
  deliverableId: string;
  files: AttachedFile[];
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { mutate: upload, isPending: uploading } = useUploadDeliverableFile(projectId, deliverableId);
  const { mutate: deleteFile } = useDeleteDeliverableFile(projectId, deliverableId);

  return (
    <div className="space-y-2">
      {/* En-tête : compteur + bouton */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
          <NextImage
            src="/icons8-fichier-joint-64.png"
            alt="fichiers joints"
            width={16}
            height={16}
            className="opacity-70"
          />
          Fichiers joints ({files.length})
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip size={13} />
          Joindre un fichier
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = '';
          }}
        />
      </div>

      {/* Liste des fichiers */}
      {files.length > 0 && (
        <div className="divide-y divide-slate-100 border border-slate-100 rounded-md overflow-hidden">
          {files.map((f) => (
            <div key={f.id} className="flex items-center justify-between px-3 py-2 hover:bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                <NextImage
                  src="/icons8-fichier-joint-64.png"
                  alt="fichier"
                  width={16}
                  height={16}
                  className="flex-shrink-0 opacity-70"
                />
                <span className="text-sm text-slate-700 truncate">{f.fileName}</span>
                <Badge variant="default" className="text-xs shrink-0">{formatFileSize(f.fileSize)}</Badge>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <a
                  href={`http://localhost:3001${f.fileUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded hover:bg-slate-100 text-slate-500 transition-colors"
                  title="Télécharger"
                >
                  <Download size={13} />
                </a>
                <button
                  type="button"
                  onClick={() => deleteFile(f.id)}
                  className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                  title="Supprimer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function DeliverablesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: projectId } = use(params);
  const { data: deliverables = [], isLoading } = useDeliverables(projectId);
  const { mutate: create, isPending: creating } = useCreateDeliverable(projectId);

  const [editorState, setEditorState] = useState<EditorState | null>(null);

  // Livrable courant depuis la query live (rafraîchi après upload de fichier)
  const liveDeliverable = editorState?.deliverable
    ? (deliverables as (Deliverable & { files?: AttachedFile[] })[]).find(
        (d) => d.id === editorState.deliverable!.id,
      )
    : undefined;

  const { mutate: update, isPending: updating } = useUpdateDeliverable(
    projectId,
    editorState?.deliverable?.id ?? '',
  );
  const { mutate: submit, isPending: submitPending } = useSubmitDeliverable(
    projectId,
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
                  Contenu — supporte le texte enrichi, images (coller ou bouton), liens
                </label>
                <DeliverableEditor
                  content={editorState.contentHtml}
                  onChange={(html, json) =>
                    setEditorState((s) => s ? { ...s, contentHtml: html, contentJson: json } : s)
                  }
                  editable
                />
              </div>

              {/* Fichiers joints — disponibles uniquement en mode édition (après création) */}
              {editorState.mode === 'edit' && editorState.deliverable && (
                <FileAttachments
                  projectId={projectId}
                  deliverableId={editorState.deliverable.id}
                  files={liveDeliverable?.files ?? []}
                />
              )}
              {editorState.mode === 'create' && (
                <p className="text-xs text-slate-400">
                  Enregistrez d'abord le brouillon pour pouvoir joindre des fichiers.
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="flex gap-2">
                  <Button variant="outline" onClick={closeEditor}>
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
                    <Send size={14} />
                    Soumettre au comité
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
                onSubmit={(d) => openEdit(d)}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
