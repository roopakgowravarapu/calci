import { formatCurrency, formatNumberOnly, formatSummaryDateTime } from './formatters';

interface ReceiptData {
  items: { denomination: number; quantity: number; amount: number }[];
  totalNotes: number;
  grandTotal: number;
  includeDateTime?: boolean;
  includeNote?: boolean;
  noteText?: string | null;
  date?: Date;
}

/**
 * Dynamically draws a high-resolution, razor-sharp receipt card matching the user's reference:
 * - CASH SUMMARY heading in bold
 * - Thin horizontal divider
 * - Denominations: ₹2,000 × 3 = ₹6,000 (centered/aligned tabular format)
 * - Thin horizontal divider
 * - Note if enabled
 * - Total Notes
 * - GRAND TOTAL in bold green (#16865C)
 * - Graphical thin dividers, no overflowing characters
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
    includeDateTime = false,
    includeNote = false,
    noteText = null,
    date = new Date(),
  } = data;

  const positiveItems = items.filter((i) => i.quantity > 0);
  const displayItems = positiveItems.length > 0 ? positiveItems : items.slice(0, 3);

  // High-DPI 2x scale
  const scale = 2;
  const width = 680;

  // Calculate dynamic dimensions
  const headerHeight = includeDateTime ? 84 : 60;
  const rowHeight = 44;
  const itemsHeight = displayItems.length * rowHeight;
  const noteHeight = includeNote && noteText && noteText.trim() ? 52 : 0;
  const totalsHeight = 92;
  const footerHeight = 16;
  const padding = 28;

  const totalHeight =
    headerHeight + itemsHeight + noteHeight + totalsHeight + footerHeight + padding * 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context not available');
  }

  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = '#FAFAF7';
  ctx.fillRect(0, 0, width, totalHeight);

  // Card Outer Container
  const cardX = padding;
  const cardY = padding;
  const cardW = width - padding * 2;
  const cardH = totalHeight - padding * 2;

  // White Card Surface with subtle rounded corners
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 12);
  ctx.fill();

  // Subtle Border
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 12);
  ctx.stroke();

  let currentY = cardY + 36;

  // CASH SUMMARY Header (Centered, Bold)
  ctx.fillStyle = '#172033';
  ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CASH SUMMARY', cardX + cardW / 2, currentY);

  if (includeDateTime) {
    currentY += 22;
    ctx.fillStyle = '#6B7280';
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Date: ${formatSummaryDateTime(date)}`, cardX + cardW / 2, currentY);
  }

  currentY += 20;

  // Thin Divider 1
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + 20, currentY);
  ctx.lineTo(cardX + cardW - 20, currentY);
  ctx.stroke();

  currentY += 12;

  // Rows: ₹2,000 × 3 = ₹6,000 (Centered, Clean JetBrains Mono)
  displayItems.forEach((item) => {
    const rowCenterY = currentY + rowHeight / 2 + 5;

    ctx.fillStyle = '#172033';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `₹${formatNumberOnly(item.denomination)} × ${formatNumberOnly(item.quantity)} = ₹${formatNumberOnly(item.amount)}`,
      cardX + cardW / 2,
      rowCenterY
    );

    currentY += rowHeight;
  });

  currentY += 4;

  // Thin Divider 2
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + 20, currentY);
  ctx.lineTo(cardX + cardW - 20, currentY);
  ctx.stroke();

  // Optional Note Section
  if (includeNote && noteText && noteText.trim()) {
    currentY += 28;
    ctx.fillStyle = '#374151';
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Note: ${noteText.trim()}`, cardX + 24, currentY);

    currentY += 16;
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX + 20, currentY);
    ctx.lineTo(cardX + cardW - 20, currentY);
    ctx.stroke();
  }

  currentY += 28;

  // Total Notes (Left Aligned)
  ctx.fillStyle = '#374151';
  ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Total Notes: ${formatNumberOnly(totalNotes)}`, cardX + 24, currentY);

  currentY += 30;

  // GRAND TOTAL: ₹6,000 (Bold Green #16865C)
  ctx.fillStyle = '#16865C';
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`GRAND TOTAL: ₹${formatNumberOnly(grandTotal)}`, cardX + 24, currentY);

  currentY += 20;

  // Thin Divider 3 (Bottom)
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + 20, currentY);
  ctx.lineTo(cardX + cardW - 20, currentY);
  ctx.stroke();

  // Convert to Data URL, Blob, and Base64
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to create Blob from canvas'));
    }, 'image/png', 1.0);
  });

  return { dataUrl, blob, base64 };
}
