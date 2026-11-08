import { AppSettings, DenominationItem, NoteItem, QuantityMap } from '../types';

export const DEFAULT_DENOMINATIONS: DenominationItem[] = [
  { id: 'd2000', value: 2000 },
  { id: 'd500', value: 500 },
  { id: 'd200', value: 200 },
  { id: 'd100', value: 100 },
  { id: 'd50', value: 50 },
  { id: 'd20', value: 20 },
  { id: 'd10', value: 10 },
  { id: 'd5', value: 5 },
  { id: 'd2', value: 2 },
  { id: 'd1', value: 1 },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  currencySymbol: '₹',
  showNumberWords: true,
  includeDateTimeInShare: false,
  includeNoteInShare: false,
  useAutomaticNoteName: true,
};

const STORAGE_KEYS = {
  DENOMINATIONS: 'sumnote_denominations',
  QUANTITIES: 'sumnote_quantities',
  NOTES: 'sumnote_notes',
  SETTINGS: 'sumnote_settings',
};

export const storage = {
  getDenominations(): DenominationItem[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.DENOMINATIONS);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load denominations from storage', e);
    }
    return DEFAULT_DENOMINATIONS;
  },

  setDenominations(denominations: DenominationItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.DENOMINATIONS, JSON.stringify(denominations));
    } catch (e) {
      console.error('Failed to save denominations to storage', e);
    }
  },

  getQuantities(): QuantityMap {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.QUANTITIES);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Failed to load quantities from storage', e);
    }
    return {};
  },

  setQuantities(quantities: QuantityMap): void {
    try {
      localStorage.setItem(STORAGE_KEYS.QUANTITIES, JSON.stringify(quantities));
    } catch (e) {
      console.error('Failed to save quantities to storage', e);
    }
  },

  getNotes(): NoteItem[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.NOTES);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Failed to load notes from storage', e);
    }
    return [];
  },

  setNotes(notes: NoteItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
    } catch (e) {
      console.error('Failed to save notes to storage', e);
    }
  },

  getSettings(): AppSettings {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) {
        const parsed = JSON.parse(data);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          currencySymbol: '₹', // strictly INR only
        };
      }
    } catch (e) {
      console.error('Failed to load settings from storage', e);
    }
    return DEFAULT_SETTINGS;
  },

  setSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings to storage', e);
    }
  },

  clearAllData(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.DENOMINATIONS);
      localStorage.removeItem(STORAGE_KEYS.QUANTITIES);
      localStorage.removeItem(STORAGE_KEYS.NOTES);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    } catch (e) {
      console.error('Failed to clear storage data', e);
    }
  },
};
