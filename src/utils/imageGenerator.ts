import { formatCurrency, formatNumberOnly, numberToWords } from './formatters';

interface ReceiptData {
  items: { denomination: number; quantity: number; amount: number }[];
  totalNotes: number;
  grandTotal: number;
  currencySymbol: string;
  includeZero: boolean;
  date?: Date;
}

/**
 * Dynamically draws a high-resolution, razor-sharp receipt card using HTML5 Canvas.
 * Produces a PNG Blob & Data URL ready for sharing via WhatsApp or downloading.
 */
export async function generateReceiptImage(data: ReceiptData): Promise<{ dataUrl: string; blob: Blob }> {
  const { items, totalNotes, grandTotal, currencySymbol, includeZero, date = new Date() } = data;

  const filteredItems = includeZero ? items : items.filter((i) => i.quantity > 0);
  const displayItems = filteredItems.length > 0 ? filteredItems : items;

  // High resolution scale
  const scale = 2;
  const width = 800;
  
  // Calculate dynamic height based on row count
  const headerHeight = 160;
  const tableHeaderHeight = 44;
  const rowHeight = 48;
  const tableHeight = displayItems.length * rowHeight;
  const totalBoxHeight = 150;
  const footerHeight = 60;
  const padding = 40;
  const totalHeight = headerHeight + tableHeaderHeight + tableHeight + totalBoxHeight + footerHeight + padding * 2;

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

  // Card Container with crisp subtle border
  const cardX = padding;
  const cardY = padding;
  const cardW = width - padding * 2;
  const cardH = totalHeight - padding * 2;

  // Card Background - White
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();

  // Card Border - Light Gray (#E8EAED)
  ctx.strokeStyle = '#E8EAED';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.stroke();

  // Top Accent Bar - Teal (#087F8C)
  ctx.fillStyle = '#087F8C';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, 8, [16, 16, 0, 0]);
  ctx.fill();

  let currentY = cardY + 36;

  // Header: SumNote Branding
  ctx.fillStyle = '#172033'; // Deep Navy
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SumNote', cardX + 28, currentY);

  // Tagline
  ctx.fillStyle = '#087F8C'; // Teal
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CASH DENOMINATION SUMMARY', cardX + 28, currentY + 22);

  // Timestamp on the right
  const dateFormatted = date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeFormatted = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = '#525B6C';
  ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(dateFormatted, cardX + cardW - 28, currentY);
  ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(timeFormatted, cardX + cardW - 28, currentY + 20);

  currentY += 56;

  // Subtle Header Divider
  ctx.strokeStyle = '#E8EAED';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + 28, currentY);
  ctx.lineTo(cardX + cardW - 28, currentY);
  ctx.stroke();

  currentY += 20;

  // Table Columns Setup
  const col1X = cardX + 28;
  const col2X = cardX + cardW * 0.52;
  const col3X = cardX + cardW - 28;

  // Table Header Background (#DDF5ED - Soft Mint)
  const thY = currentY;
  ctx.fillStyle = '#DDF5ED';
  ctx.beginPath();
  ctx.roundRect(cardX + 24, thY, cardW - 48, tableHeaderHeight, 8);
  ctx.fill();

  // Table Header Labels
  ctx.fillStyle = '#172033';
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  
  ctx.textAlign = 'left';
  ctx.fillText('DENOMINATION', col1X + 10, thY + 27);

  ctx.textAlign = 'center';
  ctx.fillText('QUANTITY', col2X, thY + 27);

  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT', col3X - 10, thY + 27);

  currentY = thY + tableHeaderHeight;

  // Table Rows
  displayItems.forEach((item, index) => {
    const rowY = currentY + index * rowHeight;

    // Row alternating background
    if (index % 2 === 1) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(cardX + 24, rowY, cardW - 48, rowHeight);
    }

    // Row Bottom Border
    ctx.strokeStyle = '#F1F3F5';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cardX + 28, rowY + rowHeight);
    ctx.lineTo(cardX + cardW - 28, rowY + rowHeight);
    ctx.stroke();

    const textY = rowY + 30;

    // Denomination (Bold Deep Navy)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#172033';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(`${currencySymbol} ${formatNumberOnly(item.denomination)}`, col1X + 10, textY);

    // Quantity (Centered, muted dark)
    ctx.textAlign = 'center';
    ctx.fillStyle = item.quantity > 0 ? '#172033' : '#9CA3AF';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(formatNumberOnly(item.quantity), col2X, textY);

    // Amount (Right-aligned, bold)
    ctx.textAlign = 'right';
    ctx.fillStyle = item.amount > 0 ? '#16865C' : '#9CA3AF';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(`${currencySymbol} ${formatNumberOnly(item.amount)}`, col3X - 10, textY);
  });

  currentY += displayItems.length * rowHeight + 16;

  // Grand Total & Total Notes Box (Deep Navy #172033)
  const totalBoxY = currentY;
  const totalBoxW = cardW - 48;
  const totalBoxH = 120;

  ctx.fillStyle = '#172033';
  ctx.beginPath();
  ctx.roundRect(cardX + 24, totalBoxY, totalBoxW, totalBoxH, 12);
  ctx.fill();

  // Inside Total Box: Left side - Total Notes Count
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TOTAL PIECES (NOTES)', cardX + 44, totalBoxY + 34);

  ctx.fillStyle = '#FAFAF7';
  ctx.font = 'bold 26px "JetBrains Mono", monospace';
  ctx.fillText(formatNumberOnly(totalNotes), cardX + 44, totalBoxY + 68);

  // Inside Total Box: Right side - Grand Total
  ctx.textAlign = 'right';
  ctx.fillStyle = '#DDF5ED';
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('GRAND TOTAL', cardX + cardW - 44, totalBoxY + 34);

  ctx.fillStyle = '#34D399'; // Vibrant positive green
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText(formatCurrency(grandTotal, currencySymbol), cardX + cardW - 44, totalBoxY + 70);

  // Amount in words at the bottom of the total box
  const words = numberToWords(grandTotal);
  if (words) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E5E7EB';
    ctx.font = 'italic 12px "Plus Jakarta Sans", sans-serif';
    // Truncate if too long
    const maxWordsWidth = totalBoxW - 40;
    let dispWords = words;
    if (ctx.measureText(dispWords).width > maxWordsWidth) {
      dispWords = dispWords.substring(0, 75) + '...';
    }
    ctx.fillText(dispWords, cardX + 44, totalBoxY + 102);
  }

  currentY = totalBoxY + totalBoxH + 20;

  // Footer Branding & Authenticity
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6B7280';
  ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SumNote Mobile Financial Utility • Verified Accurate Calculation', cardX + cardW / 2, currentY + 14);

  // Convert canvas to Data URL and Blob
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to create Blob from canvas'));
    }, 'image/png', 1.0);
  });

  return { dataUrl, blob };
}
