const PDFDocument = require('pdfkit');

/**
 * Generates a professional invoice PDF
 * @param {Object} invoiceData - Invoice data object
 * @returns {Promise<Buffer>} - PDF buffer
 */
const generateInvoicePDF = async (invoiceData) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ 
        margin: 50,
        size: 'A4',
        info: {
          Title: `Invoice #${invoiceData.Invoice_ID}`,
          Author: 'LogiPro Port Management System',
          Subject: 'Invoice Document'
        }
      });
      const chunks = [];

      // Collect PDF data
      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Safe value extraction with null checks
      const safeValue = (value, defaultValue = 'N/A') => {
        return value !== null && value !== undefined ? String(value) : defaultValue;
      };

      const safeNumber = (value, defaultValue = 0) => {
        const num = Number(value);
        return isNaN(num) ? defaultValue : num;
      };

      // Calculate amounts safely
      const unitPrice = safeNumber(invoiceData.PricePerItem);
      const quantity = safeNumber(invoiceData.Quantity, 1);
      const totalAmount = safeNumber(invoiceData.Amount, unitPrice * quantity);
      const paidAmount = safeNumber(invoiceData.Paid_Amount);
      const remainingAmount = totalAmount - paidAmount;

      // Safe date handling
      const formatDate = (dateValue) => {
        if (!dateValue) return 'N/A';
        try {
          return new Date(dateValue).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          });
        } catch (e) {
          return 'Invalid Date';
        }
      };

      // Colors and styling
      const primaryColor = '#2563eb';
      const secondaryColor = '#64748b';
      const lightGray = '#f1f5f9';

      // HEADER SECTION
      doc.fontSize(22)
         .fillColor(primaryColor)
         .text('PORT MANAGEMENT SYSTEM', 50, 50);
      
      doc.fontSize(10)
         .fillColor(secondaryColor)
         .text('123 Marine Drive, Global Port City', 50, 80)
         .text('Phone: +1 (555) 123-4567', 50, 95)
         .text('Email: support@logipro.com', 50, 110);

      // INVOICE title (right aligned)
      doc.fontSize(28)
         .fillColor(primaryColor)
         .text('INVOICE', 400, 50, { align: 'right' });

      // Invoice details box
      doc.rect(400, 80, 145, 80)
         .fillAndStroke(lightGray, secondaryColor);
      
      doc.fontSize(10)
         .fillColor('#000000')
         .text(`Invoice ID: #${safeValue(invoiceData.Invoice_ID)}`, 410, 90)
         .text(`Date: ${formatDate(invoiceData.Booking_Date)}`, 410, 105)
         .text(`Status: ${safeValue(invoiceData.Payment_Status)}`, 410, 120);

      // Payment date if available
      if (invoiceData.Payment_Date) {
        doc.text(`Paid: ${formatDate(invoiceData.Payment_Date)}`, 410, 135);
      }

      // CUSTOMER SECTION
      doc.fontSize(14)
         .fillColor(primaryColor)
         .text('BILL TO:', 50, 180);

      doc.fontSize(12)
         .fillColor('#000000')
         .text(safeValue(invoiceData.Customer_Name), 50, 200)
         .text(safeValue(invoiceData.Customer_Email), 50, 215);

      if (invoiceData.Customer_Phone && invoiceData.Customer_Phone !== 'N/A') {
        doc.text(safeValue(invoiceData.Customer_Phone), 50, 230);
      }
      if (invoiceData.Customer_Address && invoiceData.Customer_Address !== 'N/A') {
        doc.text(safeValue(invoiceData.Customer_Address), 50, 245);
      }

      // SHIPPING ROUTE
      doc.fontSize(14)
         .fillColor(primaryColor)
         .text('SHIPPING ROUTE:', 300, 180);

      doc.fontSize(12)
         .fillColor('#000000')
         .text(`${safeValue(invoiceData.Origin_Port)} → ${safeValue(invoiceData.Dest_Port)}`, 300, 200)
         .text(`Product Type: ${safeValue(invoiceData.Product_Type)}`, 300, 215);

      // INVOICE DETAILS TABLE
      const tableTop = 300;
      const tableLeft = 50;
      const tableWidth = 495;

      // Table header
      doc.rect(tableLeft, tableTop, tableWidth, 25)
         .fillAndStroke(primaryColor, primaryColor);

      doc.fontSize(11)
         .fillColor('#ffffff')
         .text('PRODUCT', tableLeft + 10, tableTop + 8)
         .text('QTY', tableLeft + 250, tableTop + 8)
         .text('UNIT PRICE', tableLeft + 320, tableTop + 8)
         .text('TOTAL', tableLeft + 420, tableTop + 8);

      // Table content
      const rowTop = tableTop + 25;
      doc.rect(tableLeft, rowTop, tableWidth, 30)
         .stroke(secondaryColor);

      doc.fontSize(10)
         .fillColor('#000000')
         .text(safeValue(invoiceData.Product_Name), tableLeft + 10, rowTop + 10)
         .text(quantity.toString(), tableLeft + 250, rowTop + 10)
         .text(`₹${unitPrice.toFixed(2)}`, tableLeft + 320, rowTop + 10)
         .text(`₹${totalAmount.toFixed(2)}`, tableLeft + 420, rowTop + 10);

      // SUMMARY SECTION
      const summaryTop = rowTop + 60;
      const summaryLeft = 350;

      // Summary box
      doc.rect(summaryLeft, summaryTop, 195, 90)
         .fillAndStroke('#f8fafc', secondaryColor);

      doc.fontSize(12)
         .fillColor(primaryColor)
         .text('PAYMENT SUMMARY', summaryLeft + 10, summaryTop + 10);

      doc.fontSize(10)
         .fillColor('#000000')
         .text(`Paid Amount:`, summaryLeft + 10, summaryTop + 30)
         .text(`₹${paidAmount.toFixed(2)}`, summaryLeft + 120, summaryTop + 30)
         .text(`Remaining Amount:`, summaryLeft + 10, summaryTop + 45)
         .text(`₹${remainingAmount.toFixed(2)}`, summaryLeft + 120, summaryTop + 45);

      // Grand total line
      doc.moveTo(summaryLeft + 10, summaryTop + 60)
         .lineTo(summaryLeft + 185, summaryTop + 60)
         .stroke(secondaryColor);

      doc.fontSize(12)
         .fillColor(primaryColor)
         .text(`GRAND TOTAL:`, summaryLeft + 10, summaryTop + 65)
         .text(`₹${totalAmount.toFixed(2)}`, summaryLeft + 120, summaryTop + 65);

      // FOOTER SECTION
      const footerTop = summaryTop + 120;
      
      // Thank you message
      doc.fontSize(14)
         .fillColor(primaryColor)
         .text('Thank you for your business!', 50, footerTop, { align: 'center', width: 495 });

      doc.fontSize(10)
         .fillColor(secondaryColor)
         .text('For questions about this invoice, please contact us at support@logipro.com', 50, footerTop + 25, { align: 'center', width: 495 });

      // Terms and conditions
      doc.fontSize(8)
         .fillColor(secondaryColor)
         .text('Payment terms: Net 30 days. Late payments may incur additional charges.', 50, footerTop + 50, { align: 'center', width: 495 });

      // Page number (if multiple pages)
      const pageCount = doc.bufferedPageRange().count;
      if (pageCount > 1) {
        doc.fontSize(8)
           .fillColor(secondaryColor)
           .text(`Page 1 of ${pageCount}`, 50, 750, { align: 'right', width: 495 });
      }

      // Finalize PDF
      doc.end();

    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generateInvoicePDF
};