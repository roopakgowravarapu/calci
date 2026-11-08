import React, { useState } from 'react';
import { Plus, Trash2, Edit2, FileText, X, Check, Calendar, Banknote, AlertCircle } from 'lucide-react';
import { NoteItem } from '../types';
import { formatDate, formatCurrency, formatNumberOnly } from '../utils/formatters';

interface NotesSectionProps {
  notes: NoteItem[];
  onSaveNote: (note: Partial<NoteItem> & { id?: string }) => void;
  onDeleteNote: (id: string) => void;
  currencySymbol: string;
}

export const NotesSection: React.FC<NotesSectionProps> = ({
  notes,
  onSaveNote,
  onDeleteNote,
  currencySymbol,
}) => {
  const [activeNote, setActiveNote] = useState<NoteItem | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleStartNewNote = () => {
    setActiveNote(null);
    setEditTitle('');
    setEditContent('');
    setError(null);
    setIsEditing(true);
  };

  const handleStartEdit = (note: NoteItem) => {
    setActiveNote(note);
    setEditTitle(note.title);
    setEditContent(note.content);
    setError(null);
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = editTitle.trim();
    if (!cleanTitle) {
      setError('Note Title is required before saving.');
      return;
    }

    onSaveNote({
      id: activeNote?.id,
      title: cleanTitle,
      content: editContent.trim(),
    });

    setIsEditing(false);
    setActiveNote(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this note?')) {
      onDeleteNote(id);
      if (activeNote?.id === id) {
        setActiveNote(null);
        setIsEditing(false);
      }
    }
  };

  return (
    <div className="max-w-md mx-auto w-full px-4 pt-3 pb-24 min-h-[calc(100vh-3.5rem-3.5rem)]">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-navy dark:text-white">Cash & Utility Notes</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {notes.length} {notes.length === 1 ? 'note' : 'notes'} saved
          </p>
        </div>
        <button
          onClick={handleStartNewNote}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-teal text-white text-xs font-semibold hover:bg-teal-dark active:scale-95 transition-all shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Note</span>
        </button>
      </div>

      {/* Editor Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-sm bg-white dark:bg-navy rounded-lg shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden flex flex-col"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-lightGray dark:border-navy-light">
              <h3 className="text-sm font-bold text-navy dark:text-white">
                {activeNote ? 'Edit Note' : 'Add Note'}
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy dark:text-white mb-1.5">
                  Note Title <span className="text-actionRed">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. November Cash Collection"
                  value={editTitle}
                  onChange={(e) => {
                    setEditTitle(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full px-3 py-2 text-sm font-medium rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-darkText dark:text-white focus:outline-none focus:border-teal"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-navy dark:text-white mb-1.5">
                  Note Content
                </label>
                <textarea
                  placeholder="e.g. Received ₹8,000 from today's collection."
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  rows={4}
                  className="w-full p-3 text-xs leading-relaxed rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-darkText dark:text-white focus:outline-none focus:border-teal resize-none"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 p-2.5 rounded bg-red-50 dark:bg-red-950/40 text-actionRed text-xs font-medium border border-red-200 dark:border-red-900/50">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-lightGray dark:border-navy-light">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 text-xs font-semibold rounded border border-lightGray-border dark:border-navy-light text-gray-600 dark:text-gray-300 hover:bg-lightGray-bg dark:hover:bg-navy-card transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded bg-teal text-white hover:bg-teal-dark active:scale-95 transition-all shadow-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Note</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Note Detail Modal */}
      {activeNote && !isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div
            className="w-full max-w-sm bg-white dark:bg-navy rounded-lg shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden flex flex-col max-h-[85vh]"
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-lightGray dark:border-navy-light">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {formatDate(activeNote.updatedAt || activeNote.createdAt)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleStartEdit(activeNote)}
                  className="p-1.5 text-gray-500 hover:text-teal rounded"
                  title="Edit Note"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(activeNote.id)}
                  className="p-1.5 text-gray-500 hover:text-actionRed rounded"
                  title="Delete Note"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setActiveNote(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Note Content */}
            <div className="p-5 overflow-y-auto space-y-3">
              <h2 className="text-base font-bold text-navy dark:text-white leading-snug">
                {activeNote.title}
              </h2>
              {activeNote.content && (
                <p className="text-xs leading-relaxed text-darkText dark:text-gray-300 whitespace-pre-wrap">
                  {activeNote.content}
                </p>
              )}

              {/* Cash Snapshot if attached */}
              {activeNote.cashSnapshot && (
                <div className="mt-3 p-3 rounded border border-teal/20 bg-teal-subtle/40 dark:bg-teal-subtleDark/40">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold text-teal flex items-center gap-1">
                      <Banknote className="w-3.5 h-3.5" /> Cash Breakdown
                    </span>
                    <span className="text-[11px] font-mono font-bold text-totalGreen dark:text-emerald-400">
                      {formatCurrency(activeNote.cashSnapshot.grandTotal, currencySymbol)}
                    </span>
                  </div>

                  <div className="text-[11px] font-mono space-y-1 text-gray-600 dark:text-gray-300">
                    {activeNote.cashSnapshot.entries.map((e, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {currencySymbol}{e.denom} × {e.qty}
                        </span>
                        <span>
                          {currencySymbol}{formatNumberOnly(e.amount)}
                        </span>
                      </div>
                    ))}
                    <div className="pt-1.5 border-t border-teal/20 flex justify-between font-bold text-navy dark:text-white">
                      <span>Total Notes: {activeNote.cashSnapshot.totalNotes}</span>
                      <span>{formatCurrency(activeNote.cashSnapshot.grandTotal, currencySymbol)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notes List */}
      {notes.length === 0 ? (
        <div className="py-16 text-center">
          <div className="w-12 h-12 rounded-lg bg-lightGray dark:bg-navy-card flex items-center justify-center mx-auto text-gray-400 mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-navy dark:text-white mb-1">No Notes Saved Yet</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 max-w-xs mx-auto mb-4">
            Record closing balances, cashier shift tallies, or any financial reminders here.
          </p>
          <button
            onClick={handleStartNewNote}
            className="px-4 py-2 rounded bg-teal text-white text-xs font-bold"
          >
            Add Note
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notes.map((note) => (
            <div
              key={note.id}
              onClick={() => setActiveNote(note)}
              className="p-3.5 rounded-lg border border-lightGray dark:border-navy-light bg-white dark:bg-navy hover:border-teal transition-all cursor-pointer shadow-xs"
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <h3 className="text-sm font-bold text-navy dark:text-white leading-snug">
                  {note.title}
                </h3>
                <span className="text-[10px] text-gray-400 shrink-0 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(note.updatedAt || note.createdAt)}
                </span>
              </div>

              {note.content && (
                <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed">
                  {note.content}
                </p>
              )}

              {/* Cash Snapshot Badge */}
              {note.cashSnapshot && (
                <div className="mt-2 pt-2 border-t border-lightGray dark:border-navy-light flex items-center justify-between text-[11px]">
                  <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1 font-medium">
                    <Banknote className="w-3 h-3 text-teal" />
                    {note.cashSnapshot.totalNotes} notes
                  </span>
                  <span className="font-mono font-bold text-totalGreen dark:text-emerald-400">
                    {formatCurrency(note.cashSnapshot.grandTotal, currencySymbol)}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
