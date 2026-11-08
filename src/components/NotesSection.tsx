import React, { useState } from 'react';
import { Plus, Trash2, Edit2, FileText, X, Check, Calendar, Banknote, Share2, Image as ImageIcon } from 'lucide-react';
import { NoteItem } from '../types';
import { formatDate, formatCurrency, formatNumberOnly, generateTextSummary } from '../utils/formatters';
import { generateReceiptImage } from '../utils/imageGenerator';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

interface NotesSectionProps {
  notes: NoteItem[];
  onSaveNote: (note: Partial<NoteItem> & { id?: string }) => void;
  onDeleteNote: (id: string) => void;
  onLoadCalculation?: (note: NoteItem) => void;
  currencySymbol: string;
  includeDateTime: boolean;
  onShowToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const NotesSection: React.FC<NotesSectionProps> = ({
  notes,
  onSaveNote,
  onDeleteNote,
  onLoadCalculation,
  currencySymbol,
  includeDateTime,
  onShowToast,
}) => {
  const [activeNote, setActiveNote] = useState<NoteItem | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [isSharingImage, setIsSharingImage] = useState(false);

  const handleStartNewNote = () => {
    setActiveNote(null);
    setEditTitle('');
    setEditContent('');
    setIsEditing(true);
  };

  const handleStartEdit = (note: NoteItem) => {
    setActiveNote(note);
    setEditTitle(note.title);
    setEditContent(note.content);
    setIsEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() && !editContent.trim()) {
      setIsEditing(false);
      return;
    }

    onSaveNote({
      id: activeNote?.id,
      title: editTitle.trim() || 'Untitled Note',
      content: editContent.trim(),
    });

    setIsEditing(false);
    if (activeNote) {
      setActiveNote((prev) =>
        prev
          ? {
              ...prev,
              title: editTitle.trim() || 'Untitled Note',
              content: editContent.trim(),
              updatedAt: Date.now(),
            }
          : null
      );
    }
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this saved note?')) {
      onDeleteNote(id);
      if (activeNote?.id === id) {
        setActiveNote(null);
        setIsEditing(false);
      }
    }
  };

  // Share Saved Note as Text
  const handleShareSavedNoteText = async (note: NoteItem) => {
    if (!note.cashSnapshot) {
      // Standalone text note
      try {
        const text = `${note.title}\n\n${note.content}\n\nSaved: ${formatDate(note.createdAt)}`;
        if (Capacitor.isNativePlatform()) {
          await Share.share({ title: note.title, text });
        } else if (navigator.share) {
          await navigator.share({ title: note.title, text });
        } else {
          await navigator.clipboard.writeText(text);
          onShowToast('success', 'Note copied to clipboard');
        }
      } catch (e: any) {
        if (e?.name !== 'AbortError') onShowToast('error', 'Could not share note');
      }
      return;
    }

    // Cash calculation note: use exact Section 15 structure
    const items = note.cashSnapshot.entries.map((e) => ({
      denomination: e.denom,
      quantity: e.qty,
      amount: e.amount,
    }));

    const text = generateTextSummary(
      items,
      note.cashSnapshot.totalNotes,
      note.cashSnapshot.grandTotal,
      includeDateTime,
      Boolean(note.content),
      note.content,
      new Date(note.createdAt)
    );

    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: note.title,
          text,
          dialogTitle: 'Share Saved Cash Summary',
        });
        onShowToast('success', 'Shared note text');
      } else if (navigator.share) {
        await navigator.share({ title: note.title, text });
        onShowToast('success', 'Shared note text');
      } else {
        await navigator.clipboard.writeText(text);
        onShowToast('success', 'Summary copied to clipboard');
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') onShowToast('error', 'Could not share note text');
    }
  };

  // Share Saved Note as Image (PNG attachment)
  const handleShareSavedNoteImage = async (note: NoteItem) => {
    if (!note.cashSnapshot) return;

    setIsSharingImage(true);
    try {
      const items = note.cashSnapshot.entries.map((e) => ({
        denomination: e.denom,
        quantity: e.qty,
        amount: e.amount,
      }));

      const { dataUrl, blob, base64 } = await generateReceiptImage({
        items,
        totalNotes: note.cashSnapshot.totalNotes,
        grandTotal: note.cashSnapshot.grandTotal,
        includeDateTime,
        includeNote: Boolean(note.content),
        noteText: note.content,
        date: new Date(note.createdAt),
      });

      const fileName = `Saved_Summary_${note.id}.png`;

      if (Capacitor.isNativePlatform()) {
        await Filesystem.writeFile({
          path: fileName,
          data: base64,
          directory: Directory.Cache,
        });

        const uriResult = await Filesystem.getUri({
          path: fileName,
          directory: Directory.Cache,
        });

        await Share.share({
          title: note.title,
          files: [uriResult.uri],
          dialogTitle: 'Share Cash Summary Image',
        });
        onShowToast('success', 'Image shared successfully');
      } else {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: note.title });
          onShowToast('success', 'Image shared successfully');
        } else {
          // Download fallback
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          onShowToast('info', 'Image downloaded to device');
        }
      }
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        console.error('Failed to share saved note image', e);
        onShowToast('error', `Could not share image: ${e?.message || 'Error'}`);
      }
    } finally {
      setIsSharingImage(false);
    }
  };

  return (
    <div className="max-w-md mx-auto w-full px-3 sm:px-4 pt-3 pb-24 min-h-[calc(100vh-3.5rem-3.5rem)]">
      {/* Top Action Bar */}
      <div className="flex items-center justify-between mb-3.5">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-navy dark:text-white">Cash & Utility Notes</h2>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            {notes.length} {notes.length === 1 ? 'note' : 'notes'} saved
          </p>
        </div>
        <button
          onClick={handleStartNewNote}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-teal text-white text-xs font-semibold hover:bg-teal-dark active:scale-95 transition-all shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Note</span>
        </button>
      </div>

      {/* Editor Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div
            className="w-full max-w-md bg-white dark:bg-navy rounded-xl shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden flex flex-col max-h-[85vh]"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-lightGray dark:border-navy-light">
              <h3 className="text-sm font-bold text-navy dark:text-white">
                {activeNote ? 'Edit Note' : 'Create New Note'}
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-4 flex-1 flex flex-col gap-3">
              <input
                type="text"
                placeholder="Note Title (e.g. Daily Closing, Branch Transfer...)"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm font-bold rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-navy dark:text-white focus:outline-none focus:border-teal"
                autoFocus
              />

              <textarea
                placeholder="Write your note remarks or cashier details..."
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={6}
                className="w-full p-3 text-xs leading-relaxed rounded border border-lightGray-border dark:border-navy-light bg-warmWhite dark:bg-navy-dark text-darkText dark:text-gray-200 focus:outline-none focus:border-teal resize-none flex-1"
              />

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-lightGray dark:border-navy-light">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-lightGray-bg dark:hover:bg-navy-card rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded bg-teal text-white hover:bg-teal-dark active:scale-95"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Note</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Note Detail Modal with Original Calculation & Sharing */}
      {activeNote && !isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div
            className="w-full max-w-md bg-white dark:bg-navy rounded-xl shadow-2xl border border-lightGray dark:border-navy-light overflow-hidden flex flex-col max-h-[88vh]"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-lightGray dark:border-navy-light">
              <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                {formatDate(activeNote.updatedAt || activeNote.createdAt)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleStartEdit(activeNote)}
                  className="p-1.5 text-gray-500 hover:text-teal rounded"
                  title="Edit Title"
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

            {/* Note Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1">
              <h2 className="text-base font-bold text-navy dark:text-white leading-snug">
                {activeNote.title}
              </h2>

              {activeNote.content && (
                <p className="text-xs leading-relaxed text-darkText dark:text-gray-300 whitespace-pre-wrap">
                  {activeNote.content}
                </p>
              )}

              {/* Original Saved Cash Calculation Breakdown */}
              {activeNote.cashSnapshot && (
                <div className="mt-2 p-3 rounded-lg border border-teal/25 bg-teal-subtle/30 dark:bg-teal-subtleDark/30">
                  <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-teal/20">
                    <span className="text-[11px] font-bold text-teal flex items-center gap-1 uppercase tracking-wide">
                      <Banknote className="w-3.5 h-3.5" /> Saved Cash Breakdown
                    </span>
                    <span className="text-xs font-mono font-bold text-totalGreen dark:text-emerald-400">
                      {formatCurrency(activeNote.cashSnapshot.grandTotal, currencySymbol)}
                    </span>
                  </div>

                  {/* 3-Column Original Calculation Table */}
                  <div className="text-xs font-mono space-y-1.5">
                    {activeNote.cashSnapshot.entries.map((e, idx) => (
                      <div key={idx} className="flex justify-between items-center text-gray-700 dark:text-gray-200">
                        <span className="w-1/3 text-left font-semibold">
                          {currencySymbol}{formatNumberOnly(e.denom)}
                        </span>
                        <span className="w-1/3 text-center text-gray-500">
                          × {formatNumberOnly(e.qty)}
                        </span>
                        <span className="w-1/3 text-right font-semibold">
                          {currencySymbol}{formatNumberOnly(e.amount)}
                        </span>
                      </div>
                    ))}

                    <div className="pt-2 mt-2 border-t border-teal/20 flex justify-between font-bold text-navy dark:text-white text-xs">
                      <span>Total Notes: {formatNumberOnly(activeNote.cashSnapshot.totalNotes)}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(activeNote.cashSnapshot.grandTotal, currencySymbol)}
                      </span>
                    </div>

                    {onLoadCalculation && (
                      <button
                        onClick={() => {
                          onLoadCalculation(activeNote);
                          setActiveNote(null);
                          onShowToast('success', 'Loaded calculation into calculator');
                        }}
                        className="w-full mt-2.5 py-1.5 px-3 rounded border border-teal text-teal hover:bg-teal hover:text-white dark:border-teal-light dark:text-teal-light text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        <span>Load into Calculator</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Note Share Actions Footer */}
            <div className="p-3 border-t border-lightGray dark:border-navy-light bg-warmWhite dark:bg-navy-dark flex items-center gap-2">
              <button
                onClick={() => handleShareSavedNoteText(activeNote)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded bg-teal text-white text-xs font-bold hover:bg-teal-dark active:scale-[0.98] transition-all"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Text</span>
              </button>

              {activeNote.cashSnapshot && (
                <button
                  onClick={() => handleShareSavedNoteImage(activeNote)}
                  disabled={isSharingImage}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded border border-lightGray-border dark:border-navy-light bg-white dark:bg-navy text-darkText dark:text-white text-xs font-bold hover:border-teal active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-teal" />
                  <span>{isSharingImage ? 'Sharing...' : 'Share Image'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notes List */}
      {notes.length === 0 ? (
        <div className="py-14 text-center">
          <div className="w-12 h-12 rounded-full bg-lightGray dark:bg-navy-card flex items-center justify-center mx-auto text-gray-400 mb-3">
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
            Create First Note
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {notes.map((note) => (
            <div
              key={note.id}
              onClick={() => setActiveNote(note)}
              className="p-3 sm:p-3.5 rounded-lg border border-lightGray dark:border-navy-light bg-white dark:bg-navy hover:border-teal transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <h4 className="text-xs font-bold text-navy dark:text-white truncate">
                  {note.title}
                </h4>
                <span className="text-[10px] text-gray-400 shrink-0 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(note.updatedAt || note.createdAt)}
                </span>
              </div>

              {note.content && (
                <p className="text-[11px] text-gray-600 dark:text-gray-300 line-clamp-2 leading-relaxed">
                  {note.content}
                </p>
              )}

              {/* Cash Snapshot Preview Badge */}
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
