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
    currencySymbol?: string;
  };
}

export interface AppSettings {
  theme: 'light' | 'dark';
  currencySymbol: string;
  includeZeroInShare: boolean;
  showNumberWords: boolean;
  includeDateTimeInShare: boolean | null; // null if not yet asked
}

export type ActiveTab = 'cash' | 'calc' | 'notes' | 'settings';
