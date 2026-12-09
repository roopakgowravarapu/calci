import React, { useState, useEffect, useCallback } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

import { ActiveTab, AppSettings, DenominationItem, NoteItem, QuantityMap } from './types';
import { storage, DEFAULT_DENOMINATIONS } from './utils/storage';
import { formatCurrency, formatDateLabel } from './utils/formatters';
import { Header } from './components/Header';
import { CashCalculator } from './components/CashCalculator';
import { StandardCalculator } from './components/StandardCalculator';
import { NotesSection } from './components/NotesSection';
import { SettingsSection } from './components/SettingsSection';
import { BottomNavigation } from './components/BottomNavigation';
import { AddDenominationModal } from './components/AddDenominationModal';
import { ShareSheet } from './components/ShareSheet';
import { SaveNoteDialog } from './components/SaveNoteDialog';
import { ShareAppModal } from './components/ShareAppModal';
import { UpdateModal } from './components/UpdateModal';
import { AnnouncementModal } from './components/AnnouncementModal';
import { Toast, ToastMessage } from './components/Toast';
import { checkAndNotifyForUpdate } from './utils/appUpdater';
import {
  AnnouncementData,
  fetchAnnouncement,
  markAnnouncementDismissed,
  shouldShowAnnouncement,
} from './utils/announcement';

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

  // UI Overlays
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);
  const [isSaveNoteDialogOpen, setIsSaveNoteDialogOpen] = useState<boolean>(false);
  const [isShareAppModalOpen, setIsShareAppModalOpen] = useState<boolean>(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState<boolean>(false);
  const [activeAnnouncement, setActiveAnnouncement] = useState<AnnouncementData | null>(null);
  const [dismissedSessionAnnId, setDismissedSessionAnnId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Apply Theme & Native Status Bar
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

  // Sync with Local Storage
  useEffect(() => {
    storage.setDenominations(denominations);
  }, [denominations]);

  // Live check for remote Announcement on launch, resume, and every 10 seconds while open
  const checkAnnouncement = useCallback(async () => {
    const ann = await fetchAnnouncement();
    if (!ann || !ann.enabled) {
      setActiveAnnouncement(null);
      return;
    }
    if (shouldShowAnnouncement(ann, dismissedSessionAnnId)) {
      setActiveAnnouncement(ann);
    }
  }, [dismissedSessionAnnId]);

  useEffect(() => {
    checkAnnouncement();

    const pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkAnnouncement();
      }
    }, 10000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkAnnouncement();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let stateListener: Promise<{ remove: () => Promise<void> }> | null = null;
    if (Capacitor.isNativePlatform()) {
      stateListener = CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          checkAnnouncement();
        }
      });
    }

    return () => {
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (stateListener) {
        stateListener.then((sub) => sub.remove()).catch(() => {});
      }
    };
  }, [checkAnnouncement]);

  const handleDismissAnnouncement = useCallback(() => {
    if (activeAnnouncement && !activeAnnouncement.allowDismiss) {
      return;
    }
    if (activeAnnouncement) {
      markAnnouncementDismissed(activeAnnouncement);
      setDismissedSessionAnnId(activeAnnouncement.id);
    }
    setActiveAnnouncement(null);
  }, [activeAnnouncement]);

  // Background check for app updates on startup (sends Android notification if update available)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const timer = setTimeout(() => {
      checkAndNotifyForUpdate().then((res) => {
        if (res?.updateAvailable) {
          showToast('info', `Update v${res.latestVersion} available in Settings`);
        }
      });
    }, 2500);
    return () => clearTimeout(timer);
  }, [showToast]);

  useEffect(() => {
    storage.setQuantities(quantities);
  }, [quantities]);

  useEffect(() => {
    storage.setNotes(notes);
  }, [notes]);

  useEffect(() => {
    storage.setSettings(settings);
  }, [settings]);

  // Android Hardware Back Button Listener
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const backListener = CapApp.addListener('backButton', () => {
      if (activeAnnouncement) {
        if (activeAnnouncement.allowDismiss) {
          handleDismissAnnouncement();
        }
      } else if (isUpdateModalOpen) {
        setIsUpdateModalOpen(false);
      } else if (isShareAppModalOpen) {
        setIsShareAppModalOpen(false);
      } else if (isSaveNoteDialogOpen) {
        setIsSaveNoteDialogOpen(false);
      } else if (isAddModalOpen) {
        setIsAddModalOpen(false);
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
  }, [
    activeAnnouncement,
    handleDismissAnnouncement,
    isUpdateModalOpen,
    isShareAppModalOpen,
    isSaveNoteDialogOpen,
    isAddModalOpen,
    isShareOpen,
    isEditMode,
    activeTab,
  ]);

  // Denominations & Quantity Handlers
  const handleQuantityChange = useCallback((denomId: string, qty: number) => {
    setQuantities((prev) => ({
      ...prev,
      [denomId]: Math.max(0, qty),
    }));
  }, []);

  const handleAddDenomination = (value: number): { success: boolean; error?: string } => {
    const exists = denominations.some((d) => d.value === value);
    if (exists) {
      return { success: false, error: `Denomination ₹${value} already exists.` };
    }

    const newId = `d_${value}_${Date.now()}`;
    const newItem: DenominationItem = {
      id: newId,
      value,
      isCustom: true,
    };

    const updated = [...denominations, newItem].sort((a, b) => b.value - a.value);
    setDenominations(updated);
    showToast('success', `Added ₹${value} denomination`);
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
      showToast('info', `Removed ₹${item.value}`);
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

  // Save Note with Automatic or Custom Name (Section 3)
  const handleConfirmSaveNote = (title: string) => {
    const entries = denominations
      .filter((d) => (quantities[d.id] || 0) > 0)
      .map((d) => ({
        denom: d.value,
        qty: quantities[d.id] || 0,
        amount: d.value * (quantities[d.id] || 0),
      }));

    if (entries.length === 0) {
      showToast('info', 'Please enter cash quantities first');
      return;
    }

    const totalNotes = entries.reduce((acc, e) => acc + e.qty, 0);
    const grandTotal = entries.reduce((acc, e) => acc + e.amount, 0);

    const newNote: NoteItem = {
      id: Date.now().toString(),
      title: title.trim(),
      content: `Total Notes: ${totalNotes} • Grand Total: ₹${grandTotal.toLocaleString('en-IN')}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      cashSnapshot: {
        totalNotes,
        grandTotal,
        entries,
        timestamp: Date.now(),
      },
    };

    setNotes((prev) => [newNote, ...prev]);
    showToast('success', `Saved: "${title.trim()}"`);
  };

  // Notes CRUD & Load into Calculator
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
        title: noteData.title || `Cash Summary ${formatDateLabel()}`,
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

  // Load a saved calculation back into active calculator
  const handleLoadNoteCalculation = (note: NoteItem) => {
    if (!note.cashSnapshot) return;

    const newQuantities: QuantityMap = {};
    const missingDenoms: DenominationItem[] = [];

    note.cashSnapshot.entries.forEach((e) => {
      const match = denominations.find((d) => d.value === e.denom);
      if (match) {
        newQuantities[match.id] = e.qty;
      } else {
        const customId = `d_${e.denom}_${Date.now()}`;
        missingDenoms.push({ id: customId, value: e.denom, isCustom: true });
        newQuantities[customId] = e.qty;
      }
    });

    if (missingDenoms.length > 0) {
      setDenominations((prev) => [...prev, ...missingDenoms].sort((a, b) => b.value - a.value));
    }

    setQuantities(newQuantities);
    setActiveTab('cash');
    showToast('success', `Loaded "${note.title}" into calculator`);
  };

  const handleClearAllData = () => {
    storage.clearAllData();
    setQuantities({});
    setNotes([]);
    setDenominations(DEFAULT_DENOMINATIONS);
    setSettings(storage.getSettings());
    showToast('info', 'All data reset to initial state');
  };

  // Live calculation totals
  const calculationItems = denominations.map((d) => ({
    denomination: d.value,
    quantity: quantities[d.id] || 0,
    amount: d.value * (quantities[d.id] || 0),
  }));

  const totalNotes = calculationItems.reduce((acc, i) => acc + i.quantity, 0);
  const grandTotal = calculationItems.reduce((acc, i) => acc + i.amount, 0);
  const hasQuantities = totalNotes > 0;

  return (
    <div className="min-h-screen bg-warmWhite dark:bg-navy-dark text-darkText dark:text-gray-100 font-sans selection:bg-teal selection:text-white flex flex-col w-full overflow-x-hidden">
      {/* Toast Alerts */}
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Top Header */}
      <Header
        activeTab={activeTab}
        isEditMode={isEditMode}
        onToggleEditMode={() => setIsEditMode((prev) => !prev)}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        onResetQuantities={handleResetQuantities}
        onOpenShare={() => setIsShareOpen(true)}
        hasQuantities={hasQuantities}
      />

      {/* Main Tab Views */}
      <main className="w-full flex-1">
        {activeTab === 'cash' && (
          <CashCalculator
            denominations={denominations}
            quantities={quantities}
            onChangeQuantity={handleQuantityChange}
            onRemoveDenomination={handleRemoveDenomination}
            isEditMode={isEditMode}
            onOpenAddModal={() => setIsAddModalOpen(true)}
            currencySymbol="₹"
            showNumberWords={settings.showNumberWords}
            onOpenShare={() => setIsShareOpen(true)}
            onOpenSaveNoteDialog={() => setIsSaveNoteDialogOpen(true)}
            onResetQuantities={handleResetQuantities}
          />
        )}

        {activeTab === 'calc' && <StandardCalculator />}

        {activeTab === 'notes' && (
          <NotesSection
            notes={notes}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onLoadCalculation={handleLoadNoteCalculation}
            currencySymbol="₹"
            includeDateTime={settings.includeDateTimeInShare}
            onShowToast={showToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsSection
            settings={settings}
            onUpdateSettings={(newSet) => setSettings((prev) => ({ ...prev, ...newSet }))}
            onRestoreDefaultDenominations={handleRestoreDefaultDenominations}
            onClearAllData={handleClearAllData}
            onOpenShareApp={() => setIsShareAppModalOpen(true)}
            onOpenCheckUpdate={() => setIsUpdateModalOpen(true)}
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
        currencySymbol="₹"
      />

      {/* Save Note Dialog (Section 3: Use Automatic Name Checkbox) */}
      <SaveNoteDialog
        isOpen={isSaveNoteDialogOpen}
        onClose={() => setIsSaveNoteDialogOpen(false)}
        onSave={handleConfirmSaveNote}
        totalNotes={totalNotes}
        grandTotalFormatted={formatCurrency(grandTotal)}
        useAutomaticName={settings.useAutomaticNoteName}
        onToggleUseAutomaticName={(useAuto) =>
          setSettings((prev) => ({ ...prev, useAutomaticNoteName: useAuto }))
        }
      />

      {/* Share Bottom Sheet (Section 1 & 2: Checkboxes for Date/Time & Note) */}
      <ShareSheet
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        items={calculationItems}
        totalNotes={totalNotes}
        grandTotal={grandTotal}
        savedNotes={notes}
        includeDateTime={settings.includeDateTimeInShare}
        includeNote={settings.includeNoteInShare}
        onToggleDateTime={(include) =>
          setSettings((prev) => ({ ...prev, includeDateTimeInShare: include }))
        }
        onToggleNote={(include) =>
          setSettings((prev) => ({ ...prev, includeNoteInShare: include }))
        }
        onShowToast={showToast}
      />

      {/* Share SumNote App Modal (Direct WhatsApp & System Chooser) */}
      <ShareAppModal
        isOpen={isShareAppModalOpen}
        onClose={() => setIsShareAppModalOpen(false)}
        onShowToast={showToast}
      />

      {/* In-App Update Modal */}
      <UpdateModal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        onShowToast={showToast}
      />

      {/* Announcement Modal */}
      <AnnouncementModal
        announcement={activeAnnouncement}
        onDismiss={handleDismissAnnouncement}
      />
    </div>
  );
};
export default App;
