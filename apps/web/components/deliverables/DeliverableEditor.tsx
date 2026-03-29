'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import {
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered,
  Quote, Undo, Redo, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Link as LinkIcon, Image as ImageIcon, Heading1, Heading2, Heading3,
  Minus, Code,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRef } from 'react';

interface DeliverableEditorProps {
  content?: string;
  onChange: (html: string, json: object) => void;
  editable?: boolean;
}

interface ToolbarButtonProps {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({ onClick, active, disabled, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      disabled={disabled}
      title={title}
      className={cn(
        'p-1.5 rounded text-sm transition-colors',
        'hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed',
        active ? 'bg-[#2E75B6]/10 text-[#2E75B6]' : 'text-slate-600',
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-slate-200 mx-0.5 self-center" />;
}

export function DeliverableEditor({ content = '', onChange, editable = true }: DeliverableEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        bulletList: { HTMLAttributes: { class: 'list-disc pl-5 space-y-0.5' } },
        orderedList: { HTMLAttributes: { class: 'list-decimal pl-5 space-y-0.5' } },
        blockquote: { HTMLAttributes: { class: 'border-l-4 border-[#2E75B6] pl-4 italic text-slate-600' } },
        code: { HTMLAttributes: { class: 'bg-slate-100 text-slate-800 rounded px-1 py-0.5 font-mono text-sm' } },
        codeBlock: { HTMLAttributes: { class: 'bg-slate-100 text-slate-800 rounded p-3 font-mono text-sm overflow-x-auto' } },
      }),
      Underline,
      Image.configure({ inline: false, allowBase64: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-[#2E75B6] underline' } }),
      Placeholder.configure({
        placeholder: 'Rédigez le contenu du livrable… (Ctrl+V pour coller des images)',
        emptyEditorClass: 'is-editor-empty',
      }),
    ],
    content: content || '',
    editable,
    onUpdate: ({ editor: ed }: { editor: import('@tiptap/react').Editor }) => {
      onChange(ed.getHTML(), ed.getJSON());
    },
    editorProps: {
      handlePaste(view, event) {
        const items = Array.from(event.clipboardData?.items ?? []);
        const imageItem = items.find((i) => i.type.startsWith('image/'));
        if (imageItem) {
          event.preventDefault();
          const file = imageItem.getAsFile();
          if (!file) return false;
          const reader = new FileReader();
          reader.onload = (e) => {
            const src = e.target?.result as string;
            view.dispatch(
              view.state.tr.replaceSelectionWith(
                view.state.schema.nodes.image.create({ src }),
              ),
            );
          };
          reader.readAsDataURL(file);
          return true;
        }
        return false;
      },
    },
  });

  if (!editor) return null;

  function insertLink() {
    const url = window.prompt('URL du lien :');
    if (url) editor?.chain().focus().setLink({ href: url }).run();
  }

  function insertImageFromFile(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      editor?.chain().focus().setImage({ src }).run();
    };
    reader.readAsDataURL(file);
  }

  function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) insertImageFromFile(file);
    e.target.value = '';
  }

  return (
    <div className={cn('border border-slate-200 rounded-lg overflow-hidden bg-white', !editable && 'opacity-70')}>
      {editable && (
        <div className="flex flex-wrap items-center gap-0.5 p-1.5 border-b border-slate-100 bg-slate-50">
          {/* Titres */}
          <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} active={editor.isActive('heading', { level: 1 })} title="Titre 1">
            <Heading1 size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} active={editor.isActive('heading', { level: 2 })} title="Titre 2">
            <Heading2 size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} active={editor.isActive('heading', { level: 3 })} title="Titre 3">
            <Heading3 size={15} />
          </ToolbarButton>

          <Divider />

          {/* Formatage */}
          <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Gras (Ctrl+B)">
            <Bold size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italique (Ctrl+I)">
            <Italic size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')} title="Souligné (Ctrl+U)">
            <UnderlineIcon size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive('code')} title="Code inline">
            <Code size={15} />
          </ToolbarButton>

          <Divider />

          {/* Alignement */}
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })} title="Aligner à gauche">
            <AlignLeft size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })} title="Centrer">
            <AlignCenter size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('right').run()} active={editor.isActive({ textAlign: 'right' })} title="Aligner à droite">
            <AlignRight size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('justify').run()} active={editor.isActive({ textAlign: 'justify' })} title="Justifier">
            <AlignJustify size={15} />
          </ToolbarButton>

          <Divider />

          {/* Listes */}
          <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Liste à puces">
            <List size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Liste numérotée">
            <ListOrdered size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')} title="Citation">
            <Quote size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Ligne horizontale">
            <Minus size={15} />
          </ToolbarButton>

          <Divider />

          {/* Lien & Image */}
          <ToolbarButton onClick={insertLink} active={editor.isActive('link')} title="Insérer un lien">
            <LinkIcon size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => fileInputRef.current?.click()} title="Insérer une image depuis l'ordinateur">
            <ImageIcon size={15} />
          </ToolbarButton>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageFileChange}
          />

          <Divider />

          {/* Historique */}
          <ToolbarButton onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Annuler (Ctrl+Z)">
            <Undo size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Rétablir (Ctrl+Y)">
            <Redo size={15} />
          </ToolbarButton>
        </div>
      )}

      <EditorContent
        editor={editor}
        className={cn(
          'prose prose-sm max-w-none p-4 min-h-[300px]',
          '[&_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]',
          '[&_.is-editor-empty:first-child::before]:text-slate-400',
          '[&_.is-editor-empty:first-child::before]:float-left',
          '[&_.is-editor-empty:first-child::before]:pointer-events-none',
          '[&_.is-editor-empty:first-child::before]:h-0',
          '[&_img]:max-w-full [&_img]:rounded-md [&_img]:my-2',
          'focus-within:outline-none',
        )}
      />
    </div>
  );
}
