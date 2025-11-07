const db = require('../config/db');
const { generateInvoicePDF } = require('../utils/invoicePDF');

const getInvoices = async (req, res) => {
  try {
    let query;
    let params = [];

    if (req.user.userType === 'customer') {
      query = `
        SELECT 
          i.Invoice_ID,
          i.Amount,
          i.Paid_Amount,
          i.Payment_Status,
          i.Payment_Date,
          b.Booking_ID,
          b.Booking_Date,
          p.Product_Name,
          op.Port_Name as Origin_Port,
          dp.Port_Name as Dest_Port
        FROM invoice i
        JOIN booking b ON i.Booking_ID = b.Booking_ID
        JOIN product p ON b.Product_ID = p.Product_ID
        JOIN port op ON b.Origin_Port_ID = op.Port_ID
        JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
        WHERE b.Customer_ID = ?
        ORDER BY i.Invoice_ID DESC
      `;
      params = [req.user.id];
    } else {
      query = `
        SELECT 
          i.Invoice_ID,
          i.Amount,
          i.Paid_Amount,
          i.Payment_Status,
          i.Payment_Date,
          b.Booking_ID,
          b.Booking_Date,
          CONCAT(c.First_Name, ' ', c.Last_Name) as Customer_Name,
          c.Email as Customer_Email,
          p.Product_Name,
          op.Port_Name as Origin_Port,
          dp.Port_Name as Dest_Port
        FROM invoice i
        JOIN booking b ON i.Booking_ID = b.Booking_ID
        JOIN customer c ON b.Customer_ID = c.Customer_ID
        JOIN product p ON b.Product_ID = p.Product_ID
        JOIN port op ON b.Origin_Port_ID = op.Port_ID
        JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
        ORDER BY i.Invoice_ID DESC
      `;
    }

    const [invoices] = await db.execute(query, params);
    res.json(invoices);
  } catch (error) {
    console.error('Get invoices error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updatePaymentStatus = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { invoiceId } = req.params;
    const { paymentAmount } = req.body;

    if (!paymentAmount || paymentAmount <= 0) {
      return res.status(400).json({ message: 'Payment amount must be greater than 0' });
    }

    await connection.beginTransaction();

    // Get invoice details including booking ID
    let invoiceQuery;
    let invoiceParams;

    if (req.user.userType === 'customer') {
      invoiceQuery = `
        SELECT i.Invoice_ID, i.Amount, i.Paid_Amount, i.Payment_Status, i.Booking_ID
        FROM invoice i
        JOIN booking b ON i.Booking_ID = b.Booking_ID
        WHERE i.Invoice_ID = ? AND b.Customer_ID = ?
      `;
      invoiceParams = [invoiceId, req.user.id];
    } else {
      invoiceQuery = `
        SELECT i.Invoice_ID, i.Amount, i.Paid_Amount, i.Payment_Status, i.Booking_ID
        FROM invoice i
        WHERE i.Invoice_ID = ?
      `;
      invoiceParams = [invoiceId];
    }

    const [invoice] = await connection.execute(invoiceQuery, invoiceParams);

    if (invoice.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const { Amount, Paid_Amount, Payment_Status, Booking_ID } = invoice[0];
    const newPaidAmount = parseFloat(Paid_Amount) + parseFloat(paymentAmount);

    // Check for overpayment
    if (newPaidAmount > parseFloat(Amount)) {
      await connection.rollback();
      return res.status(400).json({ 
        message: `Overpayment detected. Amount due: ${(parseFloat(Amount) - parseFloat(Paid_Amount)).toFixed(2)}` 
      });
    }

    // Determine new payment status
    let newPaymentStatus;
    if (newPaidAmount >= parseFloat(Amount)) {
      newPaymentStatus = 'Paid';
    } else if (newPaidAmount > 0) {
      newPaymentStatus = 'Partial';
    } else {
      newPaymentStatus = 'Pending';
    }

    // Update invoice with new payment information
    // Set Payment_Date for both Partial and Paid statuses (any payment made)
    const updateInvoiceQuery = (newPaymentStatus === 'Paid' || newPaymentStatus === 'Partial')
      ? 'UPDATE invoice SET Paid_Amount = ?, Payment_Status = ?, Payment_Date = CURDATE() WHERE Invoice_ID = ?'
      : 'UPDATE invoice SET Paid_Amount = ?, Payment_Status = ?, Payment_Date = NULL WHERE Invoice_ID = ?';
    
    const updateInvoiceParams = [newPaidAmount, newPaymentStatus, invoiceId];

    const [result] = await connection.execute(updateInvoiceQuery, updateInvoiceParams);

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Note: We do NOT automatically update booking status anymore
    // Booking status updates are now exclusively handled by Port Authority users
    // This maintains the new access control requirements

    await connection.commit();

    res.json({ 
      message: 'Payment processed successfully',
      newPaidAmount: newPaidAmount,
      paymentStatus: newPaymentStatus,
      note: newPaymentStatus === 'Paid' ? 'Payment completed. Booking status updates are handled by Port Authority.' : undefined
    });
  } catch (error) {
    await connection.rollback();
    console.error('Update payment status error:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    connection.release();
  }
};

const getInvoiceById = async (req, res) => {
  try {
    const { invoiceId } = req.params;
    let query;
    let params;

    if (req.user.userType === 'customer') {
      query = `
        SELECT 
          i.Invoice_ID,
          i.Amount,
          i.Paid_Amount,
          i.Payment_Status,
          i.Payment_Date,
          b.Booking_ID,
          b.Booking_Date,
          b.Quantity,
          p.Product_Name,
          p.Product_Type,
          p.PricePerItem,
          op.Port_Name as Origin_Port,
          dp.Port_Name as Dest_Port,
          CONCAT(c.First_Name, ' ', c.Last_Name) as Customer_Name,
          c.Email as Customer_Email,
          c.Phone as Customer_Phone,
          c.Address as Customer_Address
        FROM invoice i
        JOIN booking b ON i.Booking_ID = b.Booking_ID
        JOIN customer c ON b.Customer_ID = c.Customer_ID
        JOIN product p ON b.Product_ID = p.Product_ID
        JOIN port op ON b.Origin_Port_ID = op.Port_ID
        JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
        WHERE i.Invoice_ID = ? AND b.Customer_ID = ?
      `;
      params = [invoiceId, req.user.id];
    } else {
      query = `
        SELECT 
          i.Invoice_ID,
          i.Amount,
          i.Paid_Amount,
          i.Payment_Status,
          i.Payment_Date,
          b.Booking_ID,
          b.Booking_Date,
          b.Quantity,
          p.Product_Name,
          p.Product_Type,
          p.PricePerItem,
          op.Port_Name as Origin_Port,
          dp.Port_Name as Dest_Port,
          CONCAT(c.First_Name, ' ', c.Last_Name) as Customer_Name,
          c.Email as Customer_Email,
          c.Phone as Customer_Phone,
          c.Address as Customer_Address
        FROM invoice i
        JOIN booking b ON i.Booking_ID = b.Booking_ID
        JOIN customer c ON b.Customer_ID = c.Customer_ID
        JOIN product p ON b.Product_ID = p.Product_ID
        JOIN port op ON b.Origin_Port_ID = op.Port_ID
        JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
        WHERE i.Invoice_ID = ?
      `;
      params = [invoiceId];
    }

    const [invoice] = await db.execute(query, params);

    if (invoice.length === 0) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const invoiceData = invoice[0];
    
    // Debug logging to help troubleshoot Payment_Date issues
    console.log(`Invoice ${invoiceData.Invoice_ID} details:`, {
      Paid_Amount: invoiceData.Paid_Amount,
      Payment_Status: invoiceData.Payment_Status,
      Payment_Date: invoiceData.Payment_Date
    });

    // If there's a payment but no Payment_Date, fix it immediately
    if ((invoiceData.Paid_Amount > 0) && 
        (invoiceData.Payment_Status === 'Partial' || invoiceData.Payment_Status === 'Paid') && 
        !invoiceData.Payment_Date) {
      
      console.log(`Fixing missing Payment_Date for Invoice ${invoiceData.Invoice_ID}`);
      
      // Update the database to set Payment_Date
      await db.execute(
        'UPDATE invoice SET Payment_Date = CURDATE() WHERE Invoice_ID = ?',
        [invoiceData.Invoice_ID]
      );
      
      // Update the response data
      invoiceData.Payment_Date = new Date().toISOString().split('T')[0];
    }

    res.json(invoiceData);
  } catch (error) {
    console.error('Get invoice by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};



const downloadInvoice = async (req, res) => {
  const { invoiceId } = req.params;

  try {
    // Validate invoice ID
    if (!invoiceId || isNaN(parseInt(invoiceId))) {
      return res.status(400).json({ error: 'Invalid invoice ID' });
    }

    const id = parseInt(invoiceId);

    // Get invoice details
    let query = `
      SELECT 
        i.Invoice_ID,
        i.Amount,
        i.Paid_Amount,
        i.Payment_Status,
        i.Payment_Date,
        b.Booking_ID,
        b.Booking_Date,
        b.Quantity,
        p.Product_Name,
        p.Product_Type,
        p.PricePerItem,
        op.Port_Name as Origin_Port,
        dp.Port_Name as Dest_Port,
        CONCAT(c.First_Name, ' ', c.Last_Name) as Customer_Name,
        c.Email as Customer_Email,
        c.Phone as Customer_Phone,
        c.Address as Customer_Address
      FROM invoice i
      JOIN booking b ON i.Booking_ID = b.Booking_ID
      JOIN customer c ON b.Customer_ID = c.Customer_ID
      JOIN product p ON b.Product_ID = p.Product_ID
      JOIN port op ON b.Origin_Port_ID = op.Port_ID
      JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
      WHERE i.Invoice_ID = ?
    `;
    
    let params = [id];
    
    // If customer, verify they own this invoice
    if (req.user && req.user.userType === 'customer') {
      query += ' AND b.Customer_ID = ?';
      params.push(req.user.id);
    }

    const [rows] = await db.execute(query, params);

    if (!rows.length) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const invoice = rows[0];

    // Generate PDF
    const pdfBuffer = await generateInvoicePDF(invoice);

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice_${id}.pdf`);
    
    // Send PDF buffer
    res.send(pdfBuffer);

  } catch (error) {
    console.error('Error downloading invoice:', error.message);
    
    // Check if headers were already sent
    if (res.headersSent) {
      return res.end();
    }
    
    res.status(500).json({ error: 'Failed to generate or download invoice.' });
  }
};

const updateInvoice = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { invoiceId } = req.params;
    const { Amount, Paid_Amount, Payment_Status } = req.body;

    // Validate required fields
    if (Amount === undefined || Paid_Amount === undefined || !Payment_Status) {
      return res.status(400).json({ message: 'Amount, Paid_Amount, and Payment_Status are required' });
    }

    // Validate amounts are positive numbers
    if (Amount <= 0 || Paid_Amount < 0) {
      return res.status(400).json({ message: 'Amount must be positive and Paid_Amount cannot be negative' });
    }

    // Validate Payment_Status values
    const validStatuses = ['Pending', 'Partial', 'Paid'];
    if (!validStatuses.includes(Payment_Status)) {
      return res.status(400).json({ message: 'Payment_Status must be one of: Pending, Partial, Paid' });
    }

    // If status is Paid, validate that payment is full
    if (Payment_Status === 'Paid' && parseFloat(Paid_Amount) < parseFloat(Amount)) {
      return res.status(400).json({ message: 'Cannot mark as paid — customer hasn\'t paid full amount' });
    }

    await connection.beginTransaction();

    // Check if invoice exists and get current status
    const [existingInvoice] = await connection.execute(
      'SELECT Invoice_ID, Amount, Paid_Amount, Payment_Status, Booking_ID FROM invoice WHERE Invoice_ID = ?',
      [invoiceId]
    );

    if (existingInvoice.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Invoice not found' });
    }

    const oldPaymentStatus = existingInvoice[0].Payment_Status;

    // Determine if we need to set payment date (for Partial or Paid status with payment amount > 0)
    const shouldSetPaymentDate = (Payment_Status === 'Paid' || Payment_Status === 'Partial') && parseFloat(Paid_Amount) > 0;
    
    // Update the invoice with explicit payment date handling
    let updateQuery, updateParams;
    if (shouldSetPaymentDate) {
      updateQuery = `UPDATE invoice 
                     SET Amount = ?, Paid_Amount = ?, Payment_Status = ?, Payment_Date = CURDATE() 
                     WHERE Invoice_ID = ?`;
      updateParams = [Amount, Paid_Amount, Payment_Status, invoiceId];
    } else if (Payment_Status === 'Pending' || parseFloat(Paid_Amount) === 0) {
      // Clear payment date for pending status or zero payment
      updateQuery = `UPDATE invoice 
                     SET Amount = ?, Paid_Amount = ?, Payment_Status = ?, Payment_Date = NULL 
                     WHERE Invoice_ID = ?`;
      updateParams = [Amount, Paid_Amount, Payment_Status, invoiceId];
    } else {
      updateQuery = `UPDATE invoice 
                     SET Amount = ?, Paid_Amount = ?, Payment_Status = ? 
                     WHERE Invoice_ID = ?`;
      updateParams = [Amount, Paid_Amount, Payment_Status, invoiceId];
    }

    const [result] = await connection.execute(updateQuery, updateParams);

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Invoice not found' });
    }

    // Note: We do NOT automatically update booking status anymore
    // Booking status updates are now exclusively handled by Port Authority users

    await connection.commit();

    res.json({ 
      message: 'Invoice updated successfully',
      note: shouldSetPaymentDate ? 'Payment completed. Booking status updates are handled by Port Authority.' : undefined
    });
  } catch (error) {
    await connection.rollback();
    console.error('Update invoice error:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    connection.release();
  }
};

module.exports = {
  getInvoices,
  updatePaymentStatus,
  getInvoiceById,
  downloadInvoice,
  updateInvoice
};