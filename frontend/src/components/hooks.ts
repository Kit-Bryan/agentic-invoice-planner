import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

function wrapText(text: string, font: any, fontSize: number, maxWidth: number) {
    const words = text.split(' ');
    let lines: string[] = [];
    let currentLine = '';
    for (let word of words) {
        const testLine = currentLine ? currentLine + ' ' + word : word;
        const width = font.widthOfTextAtSize(testLine, fontSize);
        if (width > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
}

export async function useGenerateInvoicePDF(invoiceState: any) {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]); // A4 size in points
    const { width, height } = page.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    let y = height - 50;
    page.drawText('Invoice', { x: 50, y, size: 24, font, color: rgb(0, 0, 0) });
    y -= 40;

    // Customer Info
    page.drawText(`Customer: ${invoiceState.customer.name}`, { x: 50, y, size: 14, font });
    y -= 20;
    page.drawText(`Company: ${invoiceState.customer.company}`, { x: 50, y, size: 12, font });
    y -= 20;
    page.drawText(`Email: ${invoiceState.customer.email}`, { x: 50, y, size: 12, font });
    y -= 20;
    page.drawText(`Phone: ${invoiceState.customer.phone}`, { x: 50, y, size: 12, font });
    y -= 30;

    // Table Header
    page.drawText('Product', { x: 50, y, size: 12, font });
    page.drawText('Description', { x: 150, y, size: 12, font });
    page.drawText('Qty', { x: 350, y, size: 12, font });
    page.drawText('Amount', { x: 400, y, size: 12, font });
    page.drawText('Total', { x: 480, y, size: 12, font });
    y -= 20;

    // Table Rows with text wrapping for description
    invoiceState.items.forEach((item: any) => {

        // 1. Add a wrap for product names (max ~90pt)
        const prodLines = wrapText(item.name, font, 10, 90);  // 90pt max width
        const descLines = wrapText(item.description, font, 10, 180);

        // 2. Row height = max lines in either column
        const maxLines = Math.max(prodLines.length, descLines.length);

        for (let i = 0; i < maxLines; i++) {
            // Draw product line if it exists
            if (prodLines[i]) {
                page.drawText(prodLines[i], { x: 50, y, size: 10, font });
            }

            // Draw description line if it exists
            if (descLines[i]) {
                page.drawText(descLines[i], { x: 150, y, size: 10, font });
            }

            // Only draw qty/amount/total on the first visual line
            if (i === 0) {
                page.drawText(String(item.qty), { x: 350, y, size: 10, font });
                page.drawText(`$${item.amount.toFixed(2)}`, { x: 400, y, size: 10, font });
                page.drawText(`$${(item.qty * item.amount).toFixed(2)}`, { x: 480, y, size: 10, font });
            }

            y -= 12;  // line height
        }

        y -= 4;  // extra gap after each row

    });

    y -= 20;
    page.drawText(`Tax (${invoiceState.tax_rate}%)`, { x: 400, y, size: 12, font });
    page.drawText(`$${((invoiceState.items.reduce((sum: number, item: any) => sum + item.amount * item.qty, 0) * invoiceState.tax_rate / 100)).toFixed(2)}`, { x: 480, y, size: 12, font });
    y -= 16;
    page.drawText('Total', { x: 400, y, size: 14, font });
    const total = invoiceState.items.reduce((sum: number, item: any) => sum + item.amount * item.qty, 0) * (1 + invoiceState.tax_rate / 100);
    page.drawText(`$${total.toFixed(2)}`, { x: 480, y, size: 14, font });

    // Note with wrapping
    y -= 40;
    page.drawText('Note:', { x: 50, y, size: 12, font });
    y -= 16;
    const noteLines = wrapText(invoiceState.note, font, 10, 500);
    noteLines.forEach((line) => {
        page.drawText(line, { x: 50, y, size: 10, font });
        y -= 12;
    });

    // Download
    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'invoice.pdf';
    link.click();
}