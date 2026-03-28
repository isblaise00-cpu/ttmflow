'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Quote,
  Undo,
  Redo,
} from 'lucide-react';
import { cn } from '@/lib/utils';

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
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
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

export function DeliverableEditor({
  content = '',
  onChange,
  editable = true,
}: DeliverableEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: {
          HTMLAttributes: { class: 'list-disc pl-5' },
        },
        orderedList: {
          HTMLAttributes: { class: 'list-decimal pl-5' },
        },
        blockquote: {
          HTMLAttributes: {
            class: 'border-l-4 border-[#2E75B6] pl-4 italic text-slate-600',
          },
        },
      }),
      Underline,
      Placeholder.configure({
        placeholder: 'Rédigez le contenu du livrable…',
        emptyEditorClass: 'is-editor-empty',
      }),
    ],
    content: content || '',
    editable,
    onUpdate: ({ editor: ed }: { editor: import('@tiptap/react').Editor }) => {
      onChange(ed.getHTML(), ed.getJSON());
    },
  });

  if (!editor) return null;

  return (
    <div
      className={cn(
        'border border-slate-200 rounded-lg overflow-hidden bg-white',
        !editable && 'opacity-70',
      )}
    >
      {editable && (
        <div className="flex flex-wrap items-center gap-0.5 p-2 border-b border-slate-100 bg-slate-50">
          {/* Text formatting */}
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBold().run()}
            active={editor.isActive('bold')}
            title="Gras"
          >
            <Bold size={15} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleItalic().run()}
            active={editor.isActive('italic')}
            title="Italique"
          >
            <Italic size={15} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            active={editor.isActive('underline')}
            title="Souligné"
          >
            <UnderlineIcon size={15} />
          </ToolbarButton>

          <div className="w-px h-5 bg-slate-200 mx-1" />

          {/* Lists */}
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            active={editor.isActive('bulletList')}
            title="Liste à puces"
          >
            <List size={15} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            active={editor.isActive('orderedList')}
            title="Liste numérotée"
          >
            <ListOrdered size={15} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            active={editor.isActive('blockquote')}
            title="Citation"
          >
            <Quote size={15} />
          </ToolbarButton>

          <div className="w-px h-5 bg-slate-200 mx-1" />

          {/* History */}
          <ToolbarButton
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            title="Annuler"
          >
            <Undo size={15} />
          </ToolbarButton>
          <ToolbarButton
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            title="Rétablir"
          >
            <Redo size={15} />
          </ToolbarButton>
        </div>
      )}

      <EditorContent
        editor={editor}
        className={cn(
          'prose prose-sm max-w-none p-4 min-h-[200px]',
          '[&_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]',
          '[&_.is-editor-empty:first-child::before]:text-slate-400',
          '[&_.is-editor-empty:first-child::before]:float-left',
          '[&_.is-editor-empty:first-child::before]:pointer-events-none',
          '[&_.is-editor-empty:first-child::before]:h-0',
          'focus-within:outline-none',
        )}
      />
    </div>
  );
}
