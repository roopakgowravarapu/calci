import { formatCurrency, formatNumberOnly, formatSummaryDateTime } from './formatters';

interface ReceiptData {
  items: { denomination: number; quantity: number; amount: number }[];
  totalNotes: number;
  grandTotal: number;
  currencySymbol?: string;
  includeDateTime?: boolean;
  includeNote?: boolean;
  noteText?: string | null;
  date?: Date;
}

/**
 * Dynamically draws a high-resolution, razor-sharp receipt card using HTML5 Canvas.
 * Restored to previous design:
 * - CASH SUMMARY heading in bold (Plus Jakarta Sans)
 * - SUMNOTE FINANCIAL UTILITY subtitle
 * - Date and time if enabled on top right
 * - Denomination | Quantity | Amount (3 columns with Soft Mint header)
 * - Alternating row backgrounds and row dividers
 * - Optional Note section if enabled
 * - Deep Navy Grand Total & Total Notes Box with vibrant green total
 * - Pure graphical horizontal dividers
 * - SumNote Mobile Financial Utility • Accurate Cash Tally footer
 * - Returns dataUrl, blob, and clean base64 string for Capacitor Filesystem
 */
export async function generateReceiptImage(data: ReceiptData): Promise<{
  dataUrl: string;
  blob: Blob;
  base64: string;
}> {
  const {
    items,
    totalNotes,
    grandTotal,
    currencySymbol = '₹',
    includeDateTime = false,
    includeNote = false,
    noteText = null,
    date = new Date(),
  } = data;

  // Filter to positive quantities; if all zero, show items as zero
  const positiveItems = items.filter((i) => i.quantity > 0);
  const displayItems = positiveItems.length > 0 ? positiveItems : items.slice(0, 5);

  // High resolution scale for retina / messaging crispness
  const scale = 2;
  const width = 760;

  // Dynamic layout calculations
  const headerHeight = includeDateTime ? 150 : 120;
  const tableHeaderHeight = 44;
  const rowHeight = 48;
  const tableHeight = displayItems.length * rowHeight;
  const noteBoxHeight = includeNote && noteText && noteText.trim() ? 56 : 0;
  const totalBoxHeight = 130;
  const footerHeight = 50;
  const padding = 36;
  const totalHeight =
    headerHeight + tableHeaderHeight + tableHeight + noteBoxHeight + totalBoxHeight + footerHeight + padding * 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context not available');
  }

  ctx.scale(scale, scale);

  // Background - Warm White (#FAFAF7)
  ctx.fillStyle = '#FAFAF7';
  ctx.fillRect(0, 0, width, totalHeight);

  // Card Outer Container
  const cardX = padding;
  const cardY = padding;
  const cardW = width - padding * 2;
  const cardH = totalHeight - padding * 2;

  // Card Surface - Crisp White
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 14);
  ctx.fill();

  // Card Border - Light Gray (#E8EAED)
  ctx.strokeStyle = '#E8EAED';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 14);
  ctx.stroke();

  // Top Accent Bar - Teal (#087F8C)
  ctx.fillStyle = '#087F8C';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, 6, [14, 14, 0, 0]);
  ctx.fill();

  let currentY = cardY + 36;

  // Brand Name & CASH SUMMARY Heading
  ctx.fillStyle = '#172033'; // Deep Navy
  ctx.font = '800 24px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CASH SUMMARY', cardX + 28, currentY);

  // SumNote branding tag
  ctx.fillStyle = '#087F8C'; // Teal
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SUMNOTE FINANCIAL UTILITY', cardX + 28, currentY + 22);

  // Date and Time (if enabled)
  if (includeDateTime) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#525B6C';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Date: ${formatSummaryDateTime(date)}`, cardX + cardW - 28, currentY + 12);
  }

  currentY += includeDateTime ? 48 : 38;

  // Graphical Divider Line 1
  ctx.strokeStyle = '#E8EAED';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 24, currentY);
  ctx.lineTo(cardX + cardW - 24, currentY);
  ctx.stroke();

  currentY += 18;

  // Table Columns Setup
  const col1X = cardX + 28;
  const col2X = cardX + cardW * 0.52;
  const col3X = cardX + cardW - 28;

  // Table Header Background (#DDF5ED - Soft Mint)
  const thY = currentY;
  ctx.fillStyle = '#DDF5ED';
  ctx.beginPath();
  ctx.roundRect(cardX + 20, thY, cardW - 40, tableHeaderHeight, 6);
  ctx.fill();

  // Table Header Labels
  ctx.fillStyle = '#172033';
  ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';

  ctx.textAlign = 'left';
  ctx.fillText('DENOMINATION', col1X + 8, thY + 27);

  ctx.textAlign = 'center';
  ctx.fillText('QUANTITY', col2X, thY + 27);

  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT', col3X - 8, thY + 27);

  currentY = thY + tableHeaderHeight;

  // Table Rows
  displayItems.forEach((item, index) => {
    const rowY = currentY + index * rowHeight;

    // Row alternating background
    if (index % 2 === 1) {
      ctx.fillStyle = '#F9FAFB';
      ctx.fillRect(cardX + 20, rowY, cardW - 40, rowHeight);
    }

    // Graphical Row Divider
    ctx.strokeStyle = '#F1F3F5';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX + 24, rowY + rowHeight);
    ctx.lineTo(cardX + cardW - 24, rowY + rowHeight);
    ctx.stroke();

    const textY = rowY + 30;

    // Denomination (Bold Deep Navy)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#172033';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(`${currencySymbol}${formatNumberOnly(item.denomination)}`, col1X + 8, textY);

    // Quantity (Centered)
    ctx.textAlign = 'center';
    ctx.fillStyle = item.quantity > 0 ? '#172033' : '#9CA3AF';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(formatNumberOnly(item.quantity), col2X, textY);

    // Amount (Right-aligned, green for positive)
    ctx.textAlign = 'right';
    ctx.fillStyle = item.amount > 0 ? '#16865C' : '#9CA3AF';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(`${currencySymbol}${formatNumberOnly(item.amount)}`, col3X - 8, textY);
  });

  currentY += displayItems.length * rowHeight + 16;

  // Optional Note Box if enabled
  if (includeNote && noteText && noteText.trim()) {
    const noteY = currentY;
    const noteW = cardW - 40;
    const noteH = 40;

    ctx.fillStyle = '#F4FBF9';
    ctx.beginPath();
    ctx.roundRect(cardX + 20, noteY, noteW, noteH, 6);
    ctx.fill();

    ctx.strokeStyle = '#DDF5ED';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cardX + 20, noteY, noteW, noteH, 6);
    ctx.stroke();

    ctx.fillStyle = '#087F8C';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('NOTE:', cardX + 32, noteY + 25);

    ctx.fillStyle = '#172033';
    ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(noteText.trim(), cardX + 76, noteY + 25);

    currentY += noteH + 16;
  }

  // Grand Total & Total Notes Box (Deep Navy #172033)
  const totalBoxY = currentY;
  const totalBoxW = cardW - 40;
  const totalBoxH = 100;

  ctx.fillStyle = '#172033';
  ctx.beginPath();
  ctx.roundRect(cardX + 20, totalBoxY, totalBoxW, totalBoxH, 10);
  ctx.fill();

  // Inside Total Box: Left - Total Notes
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TOTAL NOTES', cardX + 40, totalBoxY + 36);

  ctx.fillStyle = '#FAFAF7';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.fillText(formatNumberOnly(totalNotes), cardX + 40, totalBoxY + 70);

  // Inside Total Box: Right - GRAND TOTAL
  ctx.textAlign = 'right';
  ctx.fillStyle = '#DDF5ED';
  ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('GRAND TOTAL', cardX + cardW - 40, totalBoxY + 36);

  ctx.fillStyle = '#34D399'; // Vibrant positive green
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText(formatCurrency(grandTotal, currencySymbol), cardX + cardW - 40, totalBoxY + 72);

  currentY = totalBoxY + totalBoxH + 20;

  // Graphical Divider Line 2
  ctx.strokeStyle = '#E8EAED';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + 24, currentY);
  ctx.lineTo(cardX + cardW - 24, currentY);
  ctx.stroke();

  currentY += 16;

  // Footer Branding
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6B7280';
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SumNote Mobile Financial Utility • Accurate Cash Tally', cardX + cardW / 2, currentY + 12);

  // Convert canvas to Data URL, Blob, and Base64
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to generate PNG blob from canvas'));
    }, 'image/png', 1.0);
  });

  return { dataUrl, blob, base64 };
}
