import React, { useState, useEffect, useCallback } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

import { ActiveTab, AppSettings, DenominationItem, NoteItem, QuantityMap } from './types';
import { storage, DEFAULT_DENOMINATIONS } from './utils/storage';
import { Header } from './components/Header';
import { CashCalculator } from './components/CashCalculator';
import { StandardCalculator } from './components/StandardCalculator';
import { NotesSection } from './components/NotesSection';
import { SettingsSection } from './components/SettingsSection';
import { BottomNavigation } from './components/BottomNavigation';
import { AddDenominationModal } from './components/AddDenominationModal';
import { ShareSheet } from './components/ShareSheet';
import { DateTimePromptModal } from './components/DateTimePromptModal';
import { AddNoteModal } from './components/AddNoteModal';
import { Toast, ToastMessage } from './components/Toast';

export const App: React.FC = () => {
  // App State
  const [activeTab, setActiveTab] = useState<ActiveTab>('cash');
  const [denominations, setDenominations] = useState<DenominationItem[]>(() =>
    storage.getDenominations()
  );
  const [quantities, setQuantities] = useState<QuantityMap>(() =>
    storage.getQuantities()
  );
  const [notes, setNotes] = useState<NoteItem[]>(() => storage.getNotes());
  const [settings, setSettings] = useState<AppSettings>(() => storage.getSettings());

  // UI Modals & Overlays
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isDateTimePromptOpen, setIsDateTimePromptOpen] = useState<boolean>(false);
  const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState<boolean>(false);
  const [activeCashSnapshot, setActiveCashSnapshot] = useState<{
    totalNotes: number;
    grandTotal: number;
    entries: { denom: number; qty: number; amount: number }[];
  } | null>(null);
  const [noteModalInitialTitle, setNoteModalInitialTitle] = useState<string>('');
  const [noteModalInitialContent, setNoteModalInitialContent] = useState<string>('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Apply Theme
  useEffect(() => {
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({
        style: settings.theme === 'dark' ? Style.Dark : Style.Light,
      }).catch(() => {});
      StatusBar.setBackgroundColor({
        color: settings.theme === 'dark' ? '#172033' : '#FAFAF7',
      }).catch(() => {});
    }
  }, [settings.theme]);

  // Toast Helper
  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, type, message }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync to Storage
  useEffect(() => {
    storage.setDenominations(denominations);
  }, [denominations]);

  useEffect(() => {
    storage.setQuantities(quantities);
  }, [quantities]);

  useEffect(() => {
    storage.setNotes(notes);
  }, [notes]);

  useEffect(() => {
    storage.setSettings(settings);
  }, [settings]);

  // Android Hardware Back-Button Handling
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const backListener = CapApp.addListener('backButton', () => {
      if (isAddModalOpen) {
        setIsAddModalOpen(false);
      } else if (isDateTimePromptOpen) {
        setIsDateTimePromptOpen(false);
      } else if (isAddNoteModalOpen) {
        setIsAddNoteModalOpen(false);
      } else if (isShareOpen) {
        setIsShareOpen(false);
      } else if (isEditMode) {
        setIsEditMode(false);
      } else if (activeTab !== 'cash') {
        setActiveTab('cash');
      } else {
        CapApp.exitApp();
      }
    });

    return () => {
      backListener.then((sub) => sub.remove()).catch(() => {});
    };
  }, [isAddModalOpen, isDateTimePromptOpen, isAddNoteModalOpen, isShareOpen, isEditMode, activeTab]);

  // Denominations Handlers
  const handleQuantityChange = useCallback((denomId: string, qty: number) => {
    setQuantities((prev) => ({
      ...prev,
      [denomId]: Math.max(0, qty),
    }));
  }, []);

  const handleAddDenomination = (value: number): { success: boolean; error?: string } => {
    const exists = denominations.some((d) => d.value === value);
    if (exists) {
      return { success: false, error: `Denomination ${settings.currencySymbol}${value} already exists.` };
    }

    const newId = `d_${value}_${Date.now()}`;
    const newItem: DenominationItem = {
      id: newId,
      value,
      isCustom: true,
    };

    const updated = [...denominations, newItem].sort((a, b) => b.value - a.value);
    setDenominations(updated);
    showToast('success', `Added ${settings.currencySymbol}${value} denomination`);
    return { success: true };
  };

  const handleRemoveDenomination = (denomId: string) => {
    const item = denominations.find((d) => d.id === denomId);
    setDenominations((prev) => prev.filter((d) => d.id !== denomId));
    setQuantities((prev) => {
      const copy = { ...prev };
      delete copy[denomId];
      return copy;
    });
    if (item) {
      showToast('info', `Removed ${settings.currencySymbol}${item.value}`);
    }
  };

  const handleRestoreDefaultDenominations = () => {
    setDenominations(DEFAULT_DENOMINATIONS);
    showToast('success', 'Restored default denominations');
  };

  const handleResetQuantities = () => {
    if (window.confirm('Clear all entered quantities?')) {
      setQuantities({});
      showToast('info', 'Quantities cleared');
    }
  };

  // Open Share Flow with Date & Time Prompt check
  const handleOpenShare = () => {
    if (settings.includeDateTimeInShare === undefined) {
      setIsDateTimePromptOpen(true);
    } else {
      setIsShareOpen(true);
    }
  };

  const handleDateTimeChoice = (include: boolean) => {
    setSettings((prev) => ({ ...prev, includeDateTimeInShare: include }));
    setIsDateTimePromptOpen(false);
    setIsShareOpen(true);
  };

  // Open Add Note Modal from Cash Calculator
  const handleOpenSaveNote = () => {
    const entries = denominations
      .filter((d) => (quantities[d.id] || 0) > 0)
      .map((d) => ({
        denom: d.value,
        qty: quantities[d.id] || 0,
        amount: d.value * (quantities[d.id] || 0),
      }));

    if (entries.length === 0) {
      showToast('info', 'Enter cash quantities before saving');
      return;
    }

    const totalNotes = entries.reduce((acc, e) => acc + e.qty, 0);
    const grandTotal = entries.reduce((acc, e) => acc + e.amount, 0);

    setActiveCashSnapshot({
      totalNotes,
      grandTotal,
      entries,
    });
    setNoteModalInitialTitle('');
    setNoteModalInitialContent(`Received ${settings.currencySymbol}${grandTotal.toLocaleString('en-IN')} from today's collection.`);
    setIsAddNoteModalOpen(true);
  };

  const handleSaveNoteFromModal = (title: string, content: string, cashSnapshot?: any) => {
    const newNote: NoteItem = {
      id: Date.now().toString(),
      title,
      content,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      cashSnapshot,
    };
    setNotes((prev) => [newNote, ...prev]);
    showToast('success', 'Note saved successfully!');
  };

  // Notes CRUD
  const handleSaveNote = (noteData: Partial<NoteItem> & { id?: string }) => {
    if (noteData.id) {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteData.id
            ? { ...n, ...noteData, updatedAt: Date.now() }
            : n
        )
      );
      showToast('success', 'Note updated');
    } else {
      const created: NoteItem = {
        id: Date.now().toString(),
        title: noteData.title || 'Untitled Note',
        content: noteData.content || '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setNotes((prev) => [created, ...prev]);
      showToast('success', 'New note created');
    }
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast('info', 'Note deleted');
  };

  const handleClearAllData = () => {
    storage.clearAllData();
    setQuantities({});
    setNotes([]);
    setDenominations(DEFAULT_DENOMINATIONS);
    showToast('info', 'All data reset to initial state');
  };

  // Calculations for share sheet
  const calculationItems = denominations.map((d) => ({
    denomination: d.value,
    quantity: quantities[d.id] || 0,
    amount: d.value * (quantities[d.id] || 0),
  }));

  const totalNotes = calculationItems.reduce((acc, i) => acc + i.quantity, 0);
  const grandTotal = calculationItems.reduce((acc, i) => acc + i.amount, 0);
  const hasQuantities = totalNotes > 0;

  return (
    <div className="min-h-screen bg-warmWhite dark:bg-navy-dark text-darkText dark:text-gray-100 font-sans selection:bg-teal selection:text-white">
      {/* Toast Alerts */}
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Top Header */}
      <Header
        activeTab={activeTab}
        isEditMode={isEditMode}
        onToggleEditMode={() => setIsEditMode((prev) => !prev)}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onResetQuantities={handleResetQuantities}
        onOpenShare={handleOpenShare}
        hasQuantities={hasQuantities}
      />

      {/* Main Tab Views */}
      <main className="w-full">
        {activeTab === 'cash' && (
          <CashCalculator
            denominations={denominations}
            quantities={quantities}
            onChangeQuantity={handleQuantityChange}
            onRemoveDenomination={handleRemoveDenomination}
            isEditMode={isEditMode}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            currencySymbol={settings.currencySymbol}
            showNumberWords={settings.showNumberWords}
            onOpenShare={handleOpenShare}
            onSaveAsNote={handleOpenSaveNote}
            onResetQuantities={handleResetQuantities}
          />
        )}

        {activeTab === 'calc' && <StandardCalculator />}

        {activeTab === 'notes' && (
          <NotesSection
            notes={notes}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            currencySymbol={settings.currencySymbol}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsSection
            settings={settings}
            onUpdateSettings={(newSet) => setSettings((prev) => ({ ...prev, ...newSet }))}
            onRestoreDefaultDenominations={handleRestoreDefaultDenominations}
            onClearAllData={handleClearAllData}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <BottomNavigation activeTab={activeTab} onChangeTab={setActiveTab} />

      {/* Add Custom Denomination Modal */}
      <AddDenominationModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddDenomination}
        onRestoreDefaults={handleRestoreDefaultDenominations}
        currencySymbol={settings.currencySymbol}
      />

      {/* Date & Time Choice Prompt Modal */}
      <DateTimePromptModal
        isOpen={isDateTimePromptOpen}
        onSelect={handleDateTimeChoice}
        onClose={() => setIsDateTimePromptOpen(false)}
      />

      {/* Add Note Modal (Asks for Title & Content) */}
      <AddNoteModal
        isOpen={isAddNoteModalOpen}
        onClose={() => setIsAddNoteModalOpen(false)}
        onSave={handleSaveNoteFromModal}
        initialTitle={noteModalInitialTitle}
        initialContent={noteModalInitialContent}
        cashSnapshot={activeCashSnapshot}
        currencySymbol={settings.currencySymbol}
      />

      {/* Share Bottom Sheet */}
      <ShareSheet
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        items={calculationItems}
        totalNotes={totalNotes}
        grandTotal={grandTotal}
        currencySymbol={settings.currencySymbol}
        includeDateTime={settings.includeDateTimeInShare ?? true}
        onShowToast={showToast}
      />
    </div>
  );
};
export default App;
