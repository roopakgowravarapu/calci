/**
 * Format numbers with Indian comma grouping: 1,00,000
 */
export function formatCurrency(amount: number, _currencySymbol?: string): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return '₹0';
  }

  const isNegative = amount < 0;
  const absVal = Math.abs(amount);

  const parts = absVal.toString().split('.');
  const intPart = parts[0];
  const decPart = parts.length > 1 ? '.' + parts[1] : '';

  let formatted = '';
  if (intPart.length > 3) {
    const lastThree = intPart.substring(intPart.length - 3);
    const remaining = intPart.substring(0, intPart.length - 3);
    formatted = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree + decPart;
  } else {
    formatted = intPart + decPart;
  }

  return `${isNegative ? '-' : ''}₹${formatted}`;
}

export function formatNumberOnly(num: number): string {
  if (isNaN(num)) return '0';
  return num.toLocaleString('en-IN');
}

/**
 * Convert number to Indian words: Lakhs, Crores, Rupees Only
 */
export function numberToWords(amount: number, _currencySymbol?: string): string {
  if (amount === 0) return 'Zero Rupees Only';
  if (isNaN(amount) || amount < 0) return '';

  const units = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertTwoDigits(n: number): string {
    if (n < 20) return units[n];
    const unit = n % 10;
    return tens[Math.floor(n / 10)] + (unit > 0 ? ' ' + units[unit] : '');
  }

  function convertThreeDigits(n: number): string {
    const hundred = Math.floor(n / 100);
    const remainder = n % 100;
    let res = '';
    if (hundred > 0) {
      res += units[hundred] + ' Hundred';
      if (remainder > 0) res += ' ';
    }
    if (remainder > 0) {
      res += convertTwoDigits(remainder);
    }
    return res;
  }

  const crores = Math.floor(amount / 10000000);
  let rem = amount % 10000000;
  const lakhs = Math.floor(rem / 100000);
  rem = rem % 100000;
  const thousands = Math.floor(rem / 1000);
  rem = rem % 1000;
  const hundreds = rem;

  let words = '';

  if (crores > 0) {
    words += convertThreeDigits(crores) + ' Crore ';
  }
  if (lakhs > 0) {
    words += convertThreeDigits(lakhs) + ' Lakh ';
  }
  if (thousands > 0) {
    words += convertThreeDigits(thousands) + ' Thousand ';
  }
  if (hundreds > 0) {
    words += convertThreeDigits(hundreds) + ' ';
  }

  words = words.trim();
  return words ? `${words} Rupees Only` : '';
}

/**
 * Format date like "08 Nov 2026 at 12:03 pm"
 */
export function formatSummaryDateTime(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const strHours = String(hours).padStart(2, '0');
  return `${day} ${month} ${year} at ${strHours}:${minutes} ${ampm}`;
}

export function formatDateLabel(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Generates exact CASH SUMMARY text format with independent Date/Time & Note controls:
 *
 *         *CASH SUMMARY*
 *
 * ────────────────────────
 * ```
 * ₹2,000  ×  3  =  ₹6,000
 * ₹10     ×  2  =     ₹20
 * ```
 * ────────────────────────
 * Total Notes: 5
 *
 * *GRAND TOTAL: ₹6,020*
 */
export function generateTextSummary(
  items: { denomination: number; quantity: number; amount: number }[],
  totalNotes: number,
  grandTotal: number,
  includeDateTime: boolean = false,
  includeNote: boolean = false,
  noteText?: string | null,
  date: Date = new Date()
): string {
  const filtered = items
    .filter((i) => i.quantity > 0)
    .sort((a, b) => b.denomination - a.denomination);

  const formattedRows = filtered.map((i) => ({
    denomStr: formatCurrency(i.denomination),
    qtyStr: formatNumberOnly(i.quantity),
    amountStr: formatCurrency(i.amount),
  }));

  const maxDenomLen = formattedRows.length > 0 ? Math.max(...formattedRows.map((r) => r.denomStr.length)) : 0;
  const maxQtyLen = formattedRows.length > 0 ? Math.max(...formattedRows.map((r) => r.qtyStr.length)) : 0;
  const maxAmountLen = formattedRows.length > 0 ? Math.max(...formattedRows.map((r) => r.amountStr.length)) : 0;

  // Adapt column spacing so rows stay aligned on one line on small screens & large font scaling
  const contentLen = maxDenomLen + maxQtyLen + maxAmountLen;
  let mulSep = '  ×  ';
  let eqSep = '  =  ';
  if (contentLen + 10 > 24 && contentLen + 6 <= 27) {
    mulSep = ' × ';
    eqSep = ' = ';
  } else if (contentLen + 10 > 24) {
    mulSep = '×';
    eqSep = '=';
  }

  const rowWidth = formattedRows.length > 0
    ? contentLen + mulSep.length + eqSep.length
    : 20;
  // Cap thin separator at 22 chars so it never wraps onto a second line on 320dp–360dp / scaled fonts
  const separatorLen = Math.min(22, Math.max(18, rowWidth));
  const separator = '─'.repeat(separatorLen);

  const heading = 'CASH SUMMARY';
  const headingSpaces = ' '.repeat(Math.max(4, Math.round((separatorLen - heading.length) * 0.7)));

  const lines: string[] = [`${headingSpaces}*${heading}*`, ''];

  if (includeDateTime) {
    lines.push(`Date: ${formatSummaryDateTime(date)}`);
    lines.push('');
  }

  lines.push(separator);

  if (filtered.length === 0) {
    lines.push('No cash entered.');
  } else {
    lines.push('```');
    formattedRows.forEach((r) => {
      const paddedDenom = r.denomStr.padEnd(maxDenomLen, ' ');
      const paddedQty = r.qtyStr.padEnd(maxQtyLen, ' ');
      const paddedAmount = r.amountStr.padStart(maxAmountLen, ' ');
      lines.push(`${paddedDenom}${mulSep}${paddedQty}${eqSep}${paddedAmount}`);
    });
    lines.push('```');
  }

  lines.push(separator);

  if (includeNote && noteText && noteText.trim().length > 0) {
    lines.push(`Note: ${noteText.trim()}`);
    lines.push(separator);
  }

  lines.push(`Total Notes: ${formatNumberOnly(totalNotes)}`);
  lines.push('');
  lines.push(`*GRAND TOTAL: ${formatCurrency(grandTotal)}*`);

  return lines.join('\n');
}

export function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
