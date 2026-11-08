/**
 * Format numbers with comma grouping (Indian or International based on currency)
 */
export function formatCurrency(amount: number, symbol: string = '₹'): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return `${symbol}0`;
  }
  
  const isNegative = amount < 0;
  const absVal = Math.abs(amount);
  
  let formatted = '';
  if (symbol === '₹') {
    // Indian numbering format: 12,34,567
    const parts = absVal.toString().split('.');
    let intPart = parts[0];
    const decPart = parts.length > 1 ? '.' + parts[1] : '';
    
    if (intPart.length > 3) {
      const lastThree = intPart.substring(intPart.length - 3);
      const remaining = intPart.substring(0, intPart.length - 3);
      formatted = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + lastThree + decPart;
    } else {
      formatted = intPart + decPart;
    }
  } else {
    formatted = absVal.toLocaleString('en-US');
  }

  return `${isNegative ? '-' : ''}${symbol}${formatted}`;
}

export function formatNumberOnly(num: number): string {
  if (isNaN(num)) return '0';
  return num.toLocaleString('en-IN');
}

/**
 * Format date & time as: "08 Nov 2026 at 12:03 pm"
 */
export function formatSummaryDateTime(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleString('en-US', { month: 'short' });
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12;
  hours = hours ? hours : 12; // 0 becomes 12
  const formattedHours = String(hours).padStart(2, '0');
  return `${day} ${month} ${year} at ${formattedHours}:${minutes} ${ampm}`;
}

/**
 * Convert number to words (English / Indian numbering system: Lakhs, Crores)
 */
export function numberToWords(amount: number): string {
  if (amount === 0) return 'Zero Rupees Only';
  if (isNaN(amount) || amount < 0) return '';

  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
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
  return words ? words + ' Rupees Only' : '';
}

/**
 * Format Cash Summary Text according to the exact updated specification:
 * 
 * *CASH SUMMARY*
 * 
 * Date: 08 Nov 2026 at 12:03 pm
 * 
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 
 * ₹10 × 2 = ₹20
 * ₹100 × 5 = ₹500
 * ₹500 × 2 = ₹1,000
 * 
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 
 * Total Notes: 9
 * 
 * GRAND TOTAL: ₹1,520
 * 
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */
export function generateTextSummary(
  items: { denomination: number; quantity: number; amount: number }[],
  totalNotes: number,
  grandTotal: number,
  currencySymbol: string = '₹',
  includeDateTime: boolean = true,
  date: Date = new Date()
): string {
  const line = '━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  const filtered = items.filter(i => i.quantity > 0);

  let rowsText = '';
  if (filtered.length === 0) {
    rowsText = 'No cash entered.';
  } else {
    rowsText = filtered
      .map(
        i =>
          `${currencySymbol}${formatNumberOnly(i.denomination)} × ${formatNumberOnly(i.quantity)} = ${currencySymbol}${formatNumberOnly(i.amount)}`
      )
      .join('\n');
  }

  const dateBlock = includeDateTime
    ? `\n\nDate: ${formatSummaryDateTime(date)}`
    : '';

  return `*CASH SUMMARY*${dateBlock}

${line}

${rowsText}

${line}

Total Notes: ${formatNumberOnly(totalNotes)}

GRAND TOTAL: ${currencySymbol}${formatNumberOnly(grandTotal)}

${line}`;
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
