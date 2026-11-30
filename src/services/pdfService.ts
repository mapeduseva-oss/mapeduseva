import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { Certificate, Order } from '../types/academy';

export async function generateCertificatePdf(
  cert: Certificate,
  signerName = 'Dr. Arvind Raghavan',
  signerTitle = 'Academic Director, Professional\'s Academy'
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  // Ivory backdrop & navy double border
  doc.setFillColor(252, 252, 250);
  doc.rect(0, 0, width, height, 'F');

  doc.setDrawColor(11, 31, 58); // Navy
  doc.setLineWidth(2.2);
  doc.rect(10, 10, width - 20, height - 20);

  doc.setDrawColor(217, 119, 6); // Gold accent
  doc.setLineWidth(0.7);
  doc.rect(14, 14, width - 28, height - 28);

  // Header
  doc.setTextColor(11, 31, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text("PROFESSIONAL'S ACADEMY", width / 2, 30, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(180, 83, 9);
  doc.text('A UNIT OF M.A.P. ENTERPRISES', width / 2, 35.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('LEARN TODAY, LEAD TOMORROW', width / 2, 41, { align: 'center' });

  doc.setTextColor(29, 78, 216); // Royal Blue
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.text('Certificate of Completion', width / 2, 60, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('This is to certify that', width / 2, 78, { align: 'center' });

  // Student Name
  doc.setTextColor(11, 31, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text(cert.studentName, width / 2, 95, { align: 'center' });

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(width / 2 - 65, 99, width / 2 + 65, 99);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('has successfully fulfilled all curriculum requirements for the program', width / 2, 112, {
    align: 'center',
  });

  // Course Title
  doc.setTextColor(11, 31, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  const titleLines = doc.splitTextToSize(cert.courseTitle, 210);
  doc.text(titleLines, width / 2, 126, { align: 'center' });

  // Issue Date & Certificate Number
  const issuedStr = cert.issueDate?.toDate
    ? cert.issueDate.toDate().toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Issued on: ${issuedStr}`, 28, 168);
  doc.text(`Certificate ID: ${cert.certificateNumber}`, 28, 174);
  doc.text(`Verify: ${cert.verificationURL}`, 28, 180);

  // Signature line
  doc.setDrawColor(11, 31, 58);
  doc.line(width - 98, 166, width - 32, 166);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(11, 31, 58);
  doc.text(signerName, width - 65, 172, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(signerTitle, width - 65, 178, { align: 'center' });

  // QR Code
  try {
    const qrDataUrl = await QRCode.toDataURL(cert.verificationURL, {
      width: 120,
      margin: 1,
      color: { dark: '#0B1F3A', light: '#FCFCFA' },
    });
    doc.addImage(qrDataUrl, 'PNG', width / 2 - 14, 152, 28, 28);
  } catch {
    // Fallback if QR generation fails
  }

  doc.save(`${cert.certificateNumber}.pdf`);
}

export interface InvoiceGstMetadata {
  gstEnabled?: boolean;
  gstRate?: number;
  gstMode?: 'inclusive' | 'exclusive';
  gstin?: string;
  gstLegalName?: string;
  gstSacCode?: string;
  gstState?: string;
}

export function generateInvoicePdf(
  order: Order,
  siteName = "Professional's Academy",
  gstMeta?: InvoiceGstMetadata
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, 210, 38, 'F');

  const legalName = gstMeta?.gstLegalName?.trim() || 'M.A.P. Enterprises';
  const sellerGstin = (order.sellerGstin || gstMeta?.gstin || '').trim();
  const sacCode = (order.sacCode || gstMeta?.gstSacCode || '999293').trim();
  const placeOfSupply = gstMeta?.gstState?.trim() || '';

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(siteName.toUpperCase(), 16, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`TAX INVOICE & ENROLLMENT RECEIPT · ${legalName}`, 16, 23);
  doc.setFontSize(8.5);
  doc.text(
    [
      sellerGstin ? `GSTIN: ${sellerGstin}` : null,
      sacCode ? `SAC: ${sacCode}` : null,
      placeOfSupply ? `Place of Supply: ${placeOfSupply}` : null,
    ]
      .filter(Boolean)
      .join('  |  '),
    16,
    30
  );

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Invoice / Order ID: ${order.orderId}`, 16, 52);

  const dateStr = order.createdAt?.toDate
    ? order.createdAt.toDate().toLocaleDateString('en-IN')
    : new Date().toLocaleDateString('en-IN');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Date: ${dateStr}`, 16, 58);
  doc.text(`Payment Status: ${order.paymentStatus.toUpperCase()}`, 16, 64);

  // Billed To
  doc.setFont('helvetica', 'bold');
  doc.text('Billed To:', 125, 52);
  doc.setFont('helvetica', 'normal');
  doc.text(order.studentName, 125, 58);
  doc.text(order.studentEmail, 125, 64);
  if (order.studentMobile) doc.text(`Mobile: ${order.studentMobile}`, 125, 70);
  if (order.billingAddress) {
    const addr = doc.splitTextToSize(order.billingAddress, 68);
    doc.text(addr, 125, 76);
  }

  // Table header
  let y = 98;
  doc.setFillColor(241, 245, 249);
  doc.rect(16, y, 178, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Course Description', 20, y + 6);
  doc.text('Price (INR)', 188, y + 6, { align: 'right' });

  y += 14;
  doc.setFont('helvetica', 'normal');
  order.items.forEach((item, idx) => {
    doc.text(`${idx + 1}. ${item.title}`, 20, y);
    doc.text(`INR ${item.discountedPrice.toLocaleString('en-IN')}`, 188, y, { align: 'right' });
    y += 8;
  });

  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.line(16, y, 194, y);
  y += 8;

  const netAfterDiscount = Math.max(0, order.subtotal - order.discount);
  const resolvedMode =
    order.gstMode || (order.totalAmount > netAfterDiscount ? 'exclusive' : 'inclusive');
  const isInclusiveOrder = resolvedMode === 'inclusive';
  const resolvedRate =
    typeof order.gstRate === 'number'
      ? order.gstRate
      : typeof gstMeta?.gstRate === 'number' && order.tax > 0
      ? gstMeta.gstRate
      : undefined;
  const gstLabelSuffix = typeof resolvedRate === 'number' && resolvedRate > 0 ? ` (${resolvedRate}%)` : '';

  doc.text(isInclusiveOrder && order.tax > 0 ? 'Subtotal (Incl. GST):' : 'Subtotal:', 126, y);
  doc.text(`INR ${order.subtotal.toLocaleString('en-IN')}`, 188, y, { align: 'right' });
  y += 7;

  doc.text('Discount:', 126, y);
  doc.text(`- INR ${order.discount.toLocaleString('en-IN')}`, 188, y, { align: 'right' });
  y += 7;

  if (order.tax > 0) {
    const taxableValue =
      typeof order.taxableAmount === 'number'
        ? order.taxableAmount
        : isInclusiveOrder
        ? Math.max(0, order.totalAmount - order.tax)
        : netAfterDiscount;
    doc.text('Taxable Value:', 126, y);
    doc.text(`INR ${taxableValue.toLocaleString('en-IN')}`, 188, y, { align: 'right' });
    y += 7;
    doc.text(
      `${isInclusiveOrder ? 'Included GST' : 'Added GST'}${gstLabelSuffix}:`,
      126,
      y
    );
    doc.text(`INR ${order.tax.toLocaleString('en-IN')}`, 188, y, { align: 'right' });
    y += 9;
  } else {
    doc.text('GST / Tax:', 126, y);
    doc.text('INR 0', 188, y, { align: 'right' });
    y += 9;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(order.tax > 0 ? 'Total Paid (Incl. GST):' : 'Total Paid:', 126, y);
  doc.text(`INR ${order.totalAmount.toLocaleString('en-IN')}`, 188, y, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `This is a computer-generated invoice issued by ${siteName} (${legalName}).`,
    105,
    278,
    { align: 'center' }
  );

  doc.save(`Invoice_${order.orderId}.pdf`);
}
