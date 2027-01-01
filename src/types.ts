export interface DenominationItem {
  id: string;
  value: number;
  label?: string;
  isCustom?: boolean;
}

export type QuantityMap = Record<string, number>; // denom id -> quantity

export interface CashCalculationSummary {
  totalNotes: number;
  grandTotal: number;
  items: {
    denomination: number;
    quantity: number;
    amount: number;
  }[];
  timestamp: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  cashSnapshot?: {
    totalNotes: number;
    grandTotal: number;
    entries: { denom: number; qty: number; amount: number }[];
    timestamp?: number;
  };
}

export interface AppSettings {
  theme: 'light' | 'dark';
  currencySymbol: '₹';
  showNumberWords: boolean;
  includeDateTimeInShare: boolean;
  includeNoteInShare: boolean;
  useAutomaticNoteName: boolean;
}

export type ActiveTab = 'cash' | 'calc' | 'notes' | 'settings';

export type ReleaseStatus = 'published' | 'draft' | 'development' | 'withdrawn';

export interface ReleaseMetadataEntry {
  versionName: string;
  versionCode: number;
  releaseDate: string;
  status: ReleaseStatus;
  changelog: string[];
  downloadUrl: string;
  assetSizeBytes?: number;
  sha256?: string;
  mandatory?: boolean;
}
