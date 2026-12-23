import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TransactionItem } from '@/components/features/transaction-card';

interface ExportStatementParams {
  transactions: TransactionItem[];
  user?: {
    name?: string;
    email?: string;
    phone?: string;
  } | null;
  wallet?: {
    id?: string;
    balance?: number;
    currency?: string;
  } | null;
  filterType: string;
  searchQuery?: string;
}

function formatPdfAmount(amount: number, currency = 'INR'): string {
  const num = Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${currency} ${num}`;
}

function formatPdfDate(dateInput: string | Date): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function downloadTransactionStatementPdf({
  transactions,
  user,
  wallet,
  filterType,
  searchQuery,
}: ExportStatementParams): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const currency = wallet?.currency || 'INR';

  // Single O(N) pass to compute credits, debits, and table rows simultaneously
  let totalCredits = 0;
  let totalDebits = 0;

  const rows = transactions.map((tx) => {
    const isCredit =
      typeof tx.isCredit === 'boolean'
        ? tx.isCredit
        : tx.type === 'TOP_UP' || tx.type === 'REFUND';
    const amt = Number(tx.amount || 0);

    if (tx.status === 'COMPLETED') {
      if (isCredit) totalCredits += amt;
      else totalDebits += amt;
    }

    const counterparty = isCredit
      ? tx.senderName
        ? `From ${tx.senderName}`
        : tx.type === 'TOP_UP'
          ? 'Bank Deposit / Top-Up'
          : tx.description || 'Incoming Credit'
      : tx.recipientName
        ? `To ${tx.recipientName}`
        : tx.type === 'WITHDRAWAL'
          ? 'Bank Withdrawal'
          : tx.description || 'Outgoing Transfer';

    const noteLine =
      tx.description && !counterparty.includes(tx.description)
        ? `${counterparty}\n${tx.description}`
        : counterparty;

    return [
      formatPdfDate(tx.createdAt),
      tx.referenceId || tx.id.slice(0, 14),
      tx.type.replace(/_/g, ' '),
      noteLine,
      tx.status,
      `${isCredit ? '+' : '-'} ${formatPdfAmount(amt, currency)}`,
    ];
  });

  const netFlow = totalCredits - totalDebits;

  // Header Banner
  doc.setFillColor(18, 18, 26);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setFillColor(99, 102, 241);
  doc.rect(0, 32, pageWidth, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('PayFlow', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(199, 210, 254);
  doc.text('OFFICIAL TRANSACTION STATEMENT', 14, 22);

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(8.5);
  const generatedLabel = `Generated: ${formatPdfDate(new Date().toISOString())}`;
  doc.text(generatedLabel, pageWidth - 14, 15, { align: 'right' });
  doc.text(
    `Filter: ${filterType}${searchQuery ? ` | Search: "${searchQuery}"` : ''}`,
    pageWidth - 14,
    22,
    { align: 'right' },
  );

  // Account Details Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 40, pageWidth - 28, 24, 2, 2, 'FD');

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Account Holder', 18, 47);
  doc.text('Wallet Details', pageWidth / 2 + 4, 47);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Name: ${user?.name || 'PayFlow User'}`, 18, 53);
  doc.text(
    `Email: ${user?.email || 'N/A'} | Phone: ${user?.phone ? `+91 ${user.phone}` : 'Not Linked'}`,
    18,
    59,
  );

  doc.text(`Wallet ID: ${wallet?.id || 'N/A'}`, pageWidth / 2 + 4, 53);
  doc.text(
    `Current Balance: ${formatPdfAmount(wallet?.balance ?? 0, currency)}`,
    pageWidth / 2 + 4,
    59,
  );

  // Summary Strip
  const boxY = 69;
  const boxW = (pageWidth - 28 - 9) / 4;
  const summaryCards = [
    { label: 'Total Transactions', value: String(transactions.length), color: [79, 70, 229] as const },
    { label: 'Total Credits (+)', value: formatPdfAmount(totalCredits, currency), color: [16, 185, 129] as const },
    { label: 'Total Debits (-)', value: formatPdfAmount(totalDebits, currency), color: [225, 29, 72] as const },
    {
      label: 'Net Flow',
      value: `${netFlow >= 0 ? '+' : '-'} ${formatPdfAmount(Math.abs(netFlow), currency)}`,
      color: netFlow >= 0 ? ([16, 185, 129] as const) : ([225, 29, 72] as const),
    },
  ];

  summaryCards.forEach((item, idx) => {
    const x = 14 + idx * (boxW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, boxY, boxW, 15, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(item.label, x + 3, boxY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(item.color[0], item.color[1], item.color[2]);
    doc.text(item.value, x + 3, boxY + 11.5);
  });

  // Statement Table
  autoTable(doc, {
    startY: 90,
    head: [['Date & Time', 'Reference ID', 'Type', 'Counterparty / Note', 'Status', 'Amount']],
    body: rows,
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      valign: 'middle',
    },
    headStyles: {
      fillColor: [30, 27, 75],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 32, font: 'courier', fontSize: 6.8 },
      2: { cellWidth: 22 },
      3: { cellWidth: 50 },
      4: { cellWidth: 21 },
      5: { cellWidth: 29, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && hookData.column.index === 5) {
        const val = String(hookData.cell.raw || '');
        hookData.cell.styles.textColor = val.startsWith('+')
          ? [5, 150, 105]
          : [225, 29, 72];
      }
    },
    didDrawPage: () => {
      const pageCount = doc.getNumberOfPages();
      const pageNumber = doc.getCurrentPageInfo().pageNumber;
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        'PayFlow Digital Wallet Statement • Electronically Generated Document',
        14,
        pageHeight - 8,
      );
      doc.text(
        `Page ${pageNumber} of ${pageCount}`,
        pageWidth - 14,
        pageHeight - 8,
        { align: 'right' },
      );
    },
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`PayFlow_Statement_${dateTag}.pdf`);
}
