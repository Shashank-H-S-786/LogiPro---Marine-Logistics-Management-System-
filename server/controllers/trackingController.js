const db = require('../config/db');

const trackShipment = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({ success: false, message: 'Booking ID is required' });
    }

    // Build comprehensive query with cargo allocation data
    let query = `
      SELECT 
        b.Booking_ID,
        b.Status as Current_Status,
        b.Booking_Date,
        b.Quantity,
        b.Customer_ID,
        CONCAT(c.First_Name, ' ', c.Last_Name) as Customer_Name,
        p.Product_Name,
        op.Port_Name as Origin_Port,
        dp.Port_Name as Dest_Port,
        ca.Container_No,
        ca.Ship_Name,
        ca.Departure_Date,
        ca.Estimated_Arrival
      FROM booking b
      JOIN customer c ON b.Customer_ID = c.Customer_ID
      JOIN product p ON b.Product_ID = p.Product_ID
      JOIN port op ON b.Origin_Port_ID = op.Port_ID
      JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
      LEFT JOIN cargo_allocation ca ON b.Booking_ID = ca.Booking_ID
      WHERE b.Booking_ID = ?
    `;

    let params = [bookingId];

    // If user is a customer, add customer ID restriction for security
    if (req.user.userType === 'customer') {
      query += ' AND b.Customer_ID = ?';
      params.push(req.user.id);
    }

    // Get booking details with access control
    const [bookingDetails] = await db.execute(query, params);

    if (bookingDetails.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Booking doesn't exist or belongs to a different customer." 
      });
    }

    const result = bookingDetails[0];

    // Remove Customer_ID from response for security
    delete result.Customer_ID;

    // Return successful response with shipment data
    res.json({ 
      success: true, 
      shipment: result 
    });
  } catch (error) {
    console.error('Track shipment error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error' 
    });
  }
};

const getShipmentStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({ message: 'Booking ID is required' });
    }

    // Build query with customer access control
    let query = `
      SELECT 
        b.Booking_ID,
        b.Status,
        b.Booking_Date,
        b.Quantity,
        b.Customer_ID,
        CONCAT(c.First_Name, ' ', c.Last_Name) as Customer_Name,
        p.Product_Name,
        op.Port_Name as Origin_Port,
        dp.Port_Name as Dest_Port,
        i.Payment_Status,
        i.Amount,
        i.Paid_Amount,
        t.Location as Latest_Location
      FROM booking b
      JOIN customer c ON b.Customer_ID = c.Customer_ID
      JOIN product p ON b.Product_ID = p.Product_ID
      JOIN port op ON b.Origin_Port_ID = op.Port_ID
      JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
      LEFT JOIN invoice i ON b.Booking_ID = i.Booking_ID
      LEFT JOIN tracking t ON b.Booking_ID = t.Booking_ID
      WHERE b.Booking_ID = ?
    `;

    let params = [bookingId];

    // If user is a customer, add customer ID restriction for security
    if (req.user.userType === 'customer') {
      query += ' AND b.Customer_ID = ?';
      params.push(req.user.id);
    }

    // Get booking details with access control
    const [bookingDetails] = await db.execute(query, params);

    if (bookingDetails.length === 0) {
      return res.status(404).json({ message: "Booking doesn't exist or you don't have access to this shipment." });
    }

    const result = bookingDetails[0];

    // Try to use the stored procedure for additional data, fallback to regular query
    let statusResult = null;
    try {
      await db.execute('SET @location = ""');
      await db.execute(
        'CALL GetShipmentStatusFull(?, @status, @location)',
        [bookingId]
      );
      [statusResult] = await db.execute('SELECT @status as booking_status, @location as latest_location');
      
      // Use stored procedure result if available
      if (statusResult && statusResult[0]) {
        result.Status = statusResult[0].booking_status || result.Status;
        result.Latest_Location = statusResult[0].latest_location || result.Latest_Location;
      }
    } catch (error) {
      console.log('Stored procedure not available, using fallback query');
    }

    // Remove Customer_ID from response for security
    delete result.Customer_ID;

    res.json(result);
  } catch (error) {
    console.error('Get shipment status error:', error);
    if (error.sqlMessage && error.sqlMessage.includes('Booking ID does not exist')) {
      return res.status(404).json({ message: "Booking doesn't exist or you don't have access to this shipment." });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

const updateTrackingLocation = async (req, res) => {
  try {
    const { trackingId } = req.params;
    const { location, containerNo } = req.body;

    if (!location) {
      return res.status(400).json({ message: 'Location is required' });
    }

    const [result] = await db.execute(
      'UPDATE tracking SET Location = ?, Container_No = COALESCE(?, Container_No) WHERE Tracking_ID = ?',
      [location, containerNo, trackingId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Tracking record not found' });
    }

    res.json({ message: 'Tracking location updated successfully' });
  } catch (error) {
    console.error('Update tracking location error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getTrackingHistory = async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Build query with customer access control
    let query = `
      SELECT 
        t.Tracking_ID,
        t.Location,
        t.Container_No,
        b.Booking_Date,
        b.Status as Booking_Status
      FROM tracking t
      JOIN booking b ON t.Booking_ID = b.Booking_ID
      WHERE t.Booking_ID = ?
    `;

    let params = [bookingId];

    // If user is a customer, add customer ID restriction for security
    if (req.user.userType === 'customer') {
      query += ' AND b.Customer_ID = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY t.Tracking_ID DESC';

    const [tracking] = await db.execute(query, params);

    // If no tracking records found and user is customer, return access denied message
    if (tracking.length === 0 && req.user.userType === 'customer') {
      return res.status(404).json({ message: "Booking doesn't exist or you don't have access to this shipment." });
    }

    res.json(tracking);
  } catch (error) {
    console.error('Get tracking history error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getAllShipments = async (req, res) => {
  try {
    // Build comprehensive query to get all shipments with tracking details
    const query = `
      SELECT 
        b.Booking_ID,
        CONCAT(c.First_Name, ' ', c.Last_Name) AS Customer_Name,
        p.Product_Name,
        op.Port_Name AS Origin_Port,
        dp.Port_Name AS Dest_Port,
        ca.Ship_Name,
        ca.Container_No,
        ca.Departure_Date,
        ca.Estimated_Arrival,
        b.Status AS Current_Status,
        b.Booking_Date
      FROM booking b
      JOIN customer c ON b.Customer_ID = c.Customer_ID
      JOIN product p ON b.Product_ID = p.Product_ID
      JOIN port op ON b.Origin_Port_ID = op.Port_ID
      JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
      LEFT JOIN cargo_allocation ca ON b.Booking_ID = ca.Booking_ID
      ORDER BY b.Booking_ID DESC
    `;

    const [rows] = await db.execute(query);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching all shipments:', error);
    res.status(500).json({ message: 'Error fetching all shipments' });
  }
};

module.exports = {
  getShipmentStatus,
  updateTrackingLocation,
  getTrackingHistory,
  trackShipment,
  getAllShipments
};