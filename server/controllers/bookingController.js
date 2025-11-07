const db = require('../config/db');

const getBookings = async (req, res) => {
  try {
    const { status } = req.query;
    let query;
    let params = [];

    if (req.user.userType === 'customer') {
      query = `
        SELECT 
          b.Booking_ID,
          b.Status,
          b.Booking_Date,
          b.Quantity,
          b.Origin_Port_ID,
          b.Dest_Port_ID,
          (p.PricePerItem * b.Quantity) as Amount,
          p.Product_Name,
          p.Product_Type,
          p.PricePerItem,
          op.Port_Name as Origin_Port,
          dp.Port_Name as Dest_Port,
          i.Payment_Status
        FROM booking b
        JOIN product p ON b.Product_ID = p.Product_ID
        LEFT JOIN port op ON b.Origin_Port_ID = op.Port_ID
        LEFT JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
        LEFT JOIN invoice i ON b.Booking_ID = i.Booking_ID
        WHERE b.Customer_ID = ?
        ${status ? 'AND b.Status = ?' : ''}
        ORDER BY b.Booking_Date DESC
      `;
      params = status ? [req.user.id, status] : [req.user.id];
    } else {
      query = `
        SELECT 
          b.Booking_ID,
          b.Status,
          b.Booking_Date,
          b.Quantity,
          b.Origin_Port_ID,
          b.Dest_Port_ID,
          (p.PricePerItem * b.Quantity) as Amount,
          CONCAT(c.First_Name, ' ', c.Last_Name) as Customer_Name,
          c.Email as Customer_Email,
          p.Product_Name,
          p.Product_Type,
          p.PricePerItem,
          op.Port_Name as Origin_Port,
          dp.Port_Name as Dest_Port,
          i.Payment_Status
        FROM booking b
        JOIN customer c ON b.Customer_ID = c.Customer_ID
        JOIN product p ON b.Product_ID = p.Product_ID
        LEFT JOIN port op ON b.Origin_Port_ID = op.Port_ID
        LEFT JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
        LEFT JOIN invoice i ON b.Booking_ID = i.Booking_ID
        ${status ? 'WHERE b.Status = ?' : ''}
        ORDER BY b.Booking_Date DESC
      `;
      params = status ? [status] : [];
    }

    const [bookings] = await db.execute(query, params);
    res.json(bookings);
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getBookingById = async (req, res) => {
  try {
    const { bookingId } = req.params;

    const query = `
      SELECT 
        b.Booking_ID,
        b.Status,
        b.Booking_Date,
        b.Expected_Delivery,
        b.Quantity,
        b.Origin_Port_ID,
        b.Dest_Port_ID,
        b.Notes,
        COALESCE(b.Amount, p.PricePerItem * b.Quantity) as Amount,
        CONCAT(c.First_Name, ' ', c.Last_Name) as Customer_Name,
        c.Email as Customer_Email,
        p.Product_Name,
        p.Product_Type,
        p.PricePerItem,
        op.Port_Name as Origin_Port,
        dp.Port_Name as Dest_Port,
        i.Payment_Status
      FROM booking b
      JOIN customer c ON b.Customer_ID = c.Customer_ID
      JOIN product p ON b.Product_ID = p.Product_ID
      LEFT JOIN port op ON b.Origin_Port_ID = op.Port_ID
      LEFT JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
      LEFT JOIN invoice i ON b.Booking_ID = i.Booking_ID
      WHERE b.Booking_ID = ?
    `;

    const [bookings] = await db.execute(query, [bookingId]);
    
    if (bookings.length === 0) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    res.json(bookings[0]);
  } catch (error) {
    console.error('Get booking by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createBooking = async (req, res) => {
  try {
    const { productId, originPortId, destPortId, quantity, paidAmount = 0 } = req.body;
    const customerId = req.user.id;
    const initialPayment = parseFloat(paidAmount) || 0;

    if (!productId || !originPortId || !destPortId || !quantity) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Validate that origin and destination ports are different
    if (originPortId === destPortId) {
      return res.status(400).json({ message: 'Origin and Destination ports cannot be the same.' });
    }

    // Check product availability and get price
    const [product] = await db.execute(
      'SELECT Quantity, PricePerItem FROM product WHERE Product_ID = ?',
      [productId]
    );

    if (product.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product[0].Quantity < quantity) {
      return res.status(400).json({ message: 'Insufficient product quantity' });
    }

    // Calculate total amount
    const totalAmount = product[0].PricePerItem * quantity;

    // Validate initial payment doesn't exceed total amount
    if (initialPayment > totalAmount) {
      return res.status(400).json({ message: 'Initial payment cannot exceed total amount' });
    }

    // Set the paid amount for the trigger to use
    await db.execute('SET @paid_amt = ?', [initialPayment]);

    // Insert booking with amount - triggers will handle invoice creation
    const [result] = await db.execute(
      'INSERT INTO booking (Customer_ID, Product_ID, Origin_Port_ID, Dest_Port_ID, Quantity, Amount, Status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [customerId, productId, originPortId, destPortId, quantity, totalAmount, 'Pending']
    );

    // Create invoice manually since we don't have triggers in Node.js setup
    await db.execute(
      'INSERT INTO invoice (Booking_ID, Amount, Payment_Status) VALUES (?, ?, ?)',
      [result.insertId, totalAmount, 'Pending']
    );

    // If initial payment is provided, update the invoice
    if (initialPayment > 0) {
      const paymentStatus = initialPayment >= totalAmount ? 'Paid' : 'Partial';
      await db.execute(
        'UPDATE invoice SET Paid_Amount = ?, Payment_Status = ? WHERE Booking_ID = ?',
        [initialPayment, paymentStatus, result.insertId]
      );

      // Update booking status if fully paid
      if (paymentStatus === 'Paid') {
        await db.execute(
          'UPDATE booking SET Status = ? WHERE Booking_ID = ?',
          ['Confirmed', result.insertId]
        );
      }
    }

    res.status(201).json({
      message: 'Booking created successfully',
      bookingId: result.insertId,
      totalAmount,
      initialPayment
    });

  } catch (error) {
    console.error('Create booking error:', error);
    if (error.sqlMessage && error.sqlMessage.includes('Product price must be greater than 0')) {
      return res.status(400).json({ message: 'Invalid product or pricing' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

const updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status, expectedDelivery, notes } = req.body;

    // Verify user has authorized role
    const authorizedRoles = ['Port Authority', 'Operations Manager', 'Admin'];
    if (!authorizedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Access denied. Required roles: ${authorizedRoles.join(', ')}. Your role: ${req.user.role}` 
      });
    }

    console.log(`✅ Booking status update authorized: User ${req.user.name} (${req.user.role}) updating booking ${bookingId} to ${status}`);

    // Validate status values
    const validStatuses = ['Pending', 'Confirmed', 'Cargo Allocated', 'Shipped', 'Delivered', 'Cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', ') 
      });
    }

    // Update booking with status and expected delivery
    let updateQuery = 'UPDATE booking SET Status = ?';
    let updateParams = [status];

    if (expectedDelivery) {
      updateQuery += ', Expected_Delivery = ?';
      updateParams.push(expectedDelivery);
    }

    if (notes) {
      updateQuery += ', Notes = ?';
      updateParams.push(notes);
    }

    updateQuery += ' WHERE Booking_ID = ?';
    updateParams.push(bookingId);

    const [result] = await db.execute(updateQuery, updateParams);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Add note to booking_notes table if notes provided
    if (notes && notes.trim()) {
      try {
        await db.execute(
          'INSERT INTO booking_notes (Booking_ID, Note_Text, Created_By) VALUES (?, ?, ?)',
          [bookingId, notes.trim(), req.user.name]
        );
      } catch (noteError) {
        console.warn('Failed to save booking note:', noteError);
        // Don't fail the main update if note saving fails
      }
    }

    res.json({ 
      message: 'Booking updated successfully',
      newStatus: status,
      updatedBy: req.user.name
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Valid quantity is required' });
    }

    // Get current booking and product info
    const [booking] = await db.execute(
      'SELECT b.Product_ID, b.Quantity as Current_Quantity, p.PricePerItem FROM booking b JOIN product p ON b.Product_ID = p.Product_ID WHERE b.Booking_ID = ?',
      [bookingId]
    );

    if (booking.length === 0) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const { Product_ID, Current_Quantity, PricePerItem } = booking[0];
    const newAmount = PricePerItem * quantity;

    // Update booking with new quantity and recalculated amount
    const [result] = await db.execute(
      'UPDATE booking SET Quantity = ?, Amount = ? WHERE Booking_ID = ?',
      [quantity, newAmount, bookingId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Update product quantity (add back old quantity, subtract new quantity)
    const quantityDifference = Current_Quantity - quantity;
    await db.execute(
      'UPDATE product SET Quantity = Quantity + ? WHERE Product_ID = ?',
      [quantityDifference, Product_ID]
    );

    // Update invoice amount if exists
    await db.execute(
      'UPDATE invoice SET Amount = ? WHERE Booking_ID = ?',
      [newAmount, bookingId]
    );

    res.json({ 
      message: 'Booking updated successfully',
      newAmount: newAmount
    });
  } catch (error) {
    console.error('Update booking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteBooking = async (req, res) => {
  const connection = await db.getConnection();
  
  try {
    const { bookingId } = req.params;
    const customerId = req.user.id;

    // Start transaction for data consistency
    await connection.beginTransaction();

    // Get booking details including product info and quantity
    const [booking] = await connection.execute(
      'SELECT b.Booking_ID, b.Status, b.Product_ID, b.Quantity FROM booking b WHERE b.Booking_ID = ? AND b.Customer_ID = ?',
      [bookingId, customerId]
    );

    if (booking.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Booking not found' });
    }

    const { Status, Product_ID, Quantity } = booking[0];

    // Check if booking can be canceled (only Pending bookings)
    if (Status !== 'Pending') {
      await connection.rollback();
      return res.status(400).json({ 
        message: 'Booking cannot be canceled — order is already placed.' 
      });
    }

    // Restore product quantity before deleting booking
    await connection.execute(
      'UPDATE product SET Quantity = Quantity + ? WHERE Product_ID = ?',
      [Quantity, Product_ID]
    );

    // Delete related records in the correct order (child tables first)
    // Use try-catch for each deletion to handle cases where tables might not exist
    
    try {
      // Delete tracking records
      await connection.execute(
        'DELETE FROM tracking WHERE Booking_ID = ?',
        [bookingId]
      );
    } catch (trackingError) {
      console.log('Tracking deletion error (might be expected):', trackingError.message);
    }

    try {
      // Delete cargo allocations
      await connection.execute(
        'DELETE FROM cargo_allocation WHERE Booking_ID = ?',
        [bookingId]
      );
    } catch (cargoError) {
      console.log('Cargo allocation deletion error (might be expected):', cargoError.message);
    }

    try {
      // Delete simple cargo allocations
      await connection.execute(
        'DELETE FROM simple_cargo_allocation WHERE Booking_ID = ?',
        [bookingId]
      );
    } catch (simpleCargoError) {
      console.log('Simple cargo allocation deletion error (might be expected):', simpleCargoError.message);
    }

    try {
      // Delete related invoice
      await connection.execute(
        'DELETE FROM invoice WHERE Booking_ID = ?',
        [bookingId]
      );
    } catch (invoiceError) {
      console.log('Invoice deletion error (might be expected):', invoiceError.message);
    }

    // Finally delete the booking
    const [result] = await connection.execute(
      'DELETE FROM booking WHERE Booking_ID = ? AND Customer_ID = ?',
      [bookingId, customerId]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Commit transaction
    await connection.commit();

    res.json({ message: 'Booking canceled successfully' });
  } catch (error) {
    // Rollback transaction on error
    await connection.rollback();
    console.error('Delete booking error:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    // Release connection back to pool
    connection.release();
  }
};

const getProducts = async (req, res) => {
  try {
    const [products] = await db.execute(`
      SELECT 
        p.Product_ID,
        p.Product_Name,
        p.Product_Type,
        p.Quantity,
        p.PricePerItem,
        s.Company_Name as Supplier_Name
      FROM product p
      LEFT JOIN supplier s ON p.Supplier_ID = s.Supplier_ID
      WHERE p.Quantity > 0
    `);

    res.json(products);
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getPorts = async (req, res) => {
  try {
    const [ports] = await db.execute('SELECT * FROM port ORDER BY Port_Name');
    res.json(ports);
  } catch (error) {
    console.error('Get ports error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getBookings,
  getBookingById,
  createBooking,
  updateBookingStatus,
  updateBooking,
  deleteBooking,
  getProducts,
  getPorts
};