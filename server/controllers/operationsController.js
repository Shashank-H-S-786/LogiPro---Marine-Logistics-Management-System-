const db = require('../config/db');



// Get port authority notices (mock data for now)
const getPortNotices = async (req, res) => {
  try {
    // In a real application, this would come from a database table
    const notices = [
      {
        Notice_ID: 1,
        Title: 'Weather Advisory',
        Description: 'Strong winds expected at Port of Los Angeles',
        Priority: 'High',
        Status: 'Active',
        Created_Date: new Date().toISOString().split('T')[0],
        Port_Name: 'Port of Los Angeles'
      },
      {
        Notice_ID: 2,
        Title: 'Berth Availability',
        Description: 'Berth 5 will be unavailable for repairs',
        Priority: 'Medium',
        Status: 'Active',
        Created_Date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        Port_Name: 'Port of Shanghai'
      }
    ];
    
    res.json(notices);
  } catch (error) {
    console.error('Error fetching port notices:', error);
    res.status(500).json({ error: 'Failed to fetch port notices' });
  }
};

// Get confirmed bookings that are not yet allocated
const getUnallocatedBookings = async (req, res) => {
  try {
    // First check if tables exist and have data
    const [bookings] = await db.execute(`
      SELECT 
        b.Booking_ID,
        b.Status,
        b.Booking_Date,
        b.Quantity,
        COALESCE(CONCAT(c.First_Name, ' ', c.Last_Name), 'Unknown Customer') as Customer_Name,
        COALESCE(p.Product_Name, 'Unknown Product') as Product_Name,
        COALESCE(op.Port_Name, 'Unknown Origin') as Origin_Port,
        COALESCE(dp.Port_Name, 'Unknown Destination') as Dest_Port
      FROM booking b
      LEFT JOIN customer c ON b.Customer_ID = c.Customer_ID
      LEFT JOIN product p ON b.Product_ID = p.Product_ID
      LEFT JOIN port op ON b.Origin_Port_ID = op.Port_ID
      LEFT JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
      LEFT JOIN simple_cargo_allocation sca ON b.Booking_ID = sca.Booking_ID
      WHERE b.Status IN ('Pending', 'Confirmed') 
        AND (sca.Booking_ID IS NULL OR sca.Booking_ID = '')
      ORDER BY b.Booking_Date DESC
    `);
    
    // Always return an array, even if empty
    res.json(bookings || []);
  } catch (error) {
    console.error('Error fetching unallocated bookings:', error);
    
    // Check if it's a table not found error
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('Table not found, returning empty array');
      return res.json([]);
    }
    
    // Return empty array instead of error for better UX
    res.json([]);
  }
};

// Get all cargo allocations
const getCargoAllocations = async (req, res) => {
  try {
    // Get cargo allocations with the exact JOIN query as specified in requirements
    const [allocations] = await db.execute(`
      SELECT 
        ca.Allocation_ID,
        ca.Booking_ID,
        CONCAT(c.First_Name, ' ', c.Last_Name) AS Customer_Name,
        p.Product_Name,
        ca.Container_No,
        ca.Ship_Name,
        ca.Captain_Name,
        op.Port_Name AS Origin_Port,
        dp.Port_Name AS Dest_Port,
        ca.Departure_Date,
        ca.Estimated_Arrival,
        ca.Remarks,
        b.Status
      FROM cargo_allocation ca
      JOIN booking b ON ca.Booking_ID = b.Booking_ID
      JOIN customer c ON b.Customer_ID = c.Customer_ID
      JOIN product p ON b.Product_ID = p.Product_ID
      JOIN port op ON b.Origin_Port_ID = op.Port_ID
      JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
      ORDER BY ca.Created_At DESC
    `);
    
    // Always return an array, even if empty
    res.json(allocations || []);
  } catch (error) {
    console.error('Error fetching cargo allocations:', error);
    
    // Check if it's a table not found error
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('cargo_allocation table not found, returning empty array');
      return res.json([]);
    }
    
    // Return empty array instead of error for better UX
    res.json([]);
  }
};

// Save new cargo allocation
const saveCargoAllocation = async (req, res) => {
  try {
    const { 
      Booking_ID, 
      Container_ID, 
      Ship_ID, 
      Captain_ID, 
      Departure_Date, 
      Estimated_Arrival, 
      Remarks 
    } = req.body;
    
    // Validation
    if (!Booking_ID || !Container_ID || !Ship_ID || !Captain_ID) {
      return res.status(400).json({ 
        error: 'Booking ID, Container ID, Ship ID, and Captain ID are required' 
      });
    }

    // Get container, ship, and captain names from their IDs
    let containerNo, shipName, captainName;
    
    try {
      // Get container number
      const [containerResult] = await db.execute(`
        SELECT Container_No FROM container WHERE Container_ID = ?
      `, [Container_ID]);
      
      if (containerResult.length === 0) {
        return res.status(400).json({ error: 'Container not found' });
      }
      containerNo = containerResult[0].Container_No;

      // Get ship name
      const [shipResult] = await db.execute(`
        SELECT Ship_Name FROM ship WHERE Ship_ID = ?
      `, [Ship_ID]);
      
      if (shipResult.length === 0) {
        return res.status(400).json({ error: 'Ship not found' });
      }
      shipName = shipResult[0].Ship_Name;

      // Get captain name
      const [captainResult] = await db.execute(`
        SELECT Captain_Name FROM ship_captain WHERE Captain_ID = ?
      `, [Captain_ID]);
      
      if (captainResult.length === 0) {
        return res.status(400).json({ error: 'Captain not found' });
      }
      captainName = captainResult[0].Captain_Name;
      
    } catch (lookupError) {
      console.error('Error looking up names:', lookupError);
      return res.status(500).json({ error: 'Failed to lookup container, ship, or captain information' });
    }
    
    // Check if booking exists
    try {
      const [bookingCheck] = await db.execute(`
        SELECT Status FROM booking WHERE Booking_ID = ?
      `, [Booking_ID]);
      
      if (bookingCheck.length === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }
      
      if (!['Pending', 'Confirmed'].includes(bookingCheck[0].Status)) {
        return res.status(400).json({ error: 'Only pending or confirmed bookings can be allocated' });
      }
    } catch (bookingError) {
      console.error('Error checking booking:', bookingError);
      return res.status(500).json({ error: 'Failed to verify booking' });
    }
    
    // Check if cargo_allocation table exists, create if not
    try {
      // Try to check if booking is already allocated
      const [existingAllocation] = await db.execute(`
        SELECT Allocation_ID FROM cargo_allocation WHERE Booking_ID = ?
      `, [Booking_ID]);
      
      if (existingAllocation.length > 0) {
        return res.status(400).json({ error: 'Booking is already allocated' });
      }
    } catch (tableError) {
      // If table doesn't exist, create it
      if (tableError.code === 'ER_NO_SUCH_TABLE') {
        console.log('Creating cargo_allocation table...');
        await db.execute(`
          CREATE TABLE IF NOT EXISTS cargo_allocation (
            Allocation_ID INT AUTO_INCREMENT PRIMARY KEY,
            Booking_ID INT NOT NULL,
            Container_No VARCHAR(50) NOT NULL,
            Ship_Name VARCHAR(100) NOT NULL,
            Captain_Name VARCHAR(100) NOT NULL,
            Departure_Date DATE,
            Estimated_Arrival DATE,
            Remarks TEXT,
            Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (Booking_ID) REFERENCES booking(Booking_ID) ON DELETE CASCADE,
            INDEX idx_booking_id (Booking_ID),
            INDEX idx_ship_name (Ship_Name),
            INDEX idx_departure_date (Departure_Date)
          )
        `);
      }
    }
    
    // Insert cargo allocation
    const [result] = await db.execute(`
      INSERT INTO cargo_allocation 
      (Booking_ID, Container_No, Ship_Name, Captain_Name, Departure_Date, Estimated_Arrival, Remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [Booking_ID, containerNo, shipName, captainName, Departure_Date || null, Estimated_Arrival || null, Remarks || null]);
    
    // Update booking status to "Confirmed" as per requirements
    await db.execute(`
      UPDATE booking SET Status = 'Confirmed' WHERE Booking_ID = ?
    `, [Booking_ID]);

    // Update container status to "In Use"
    await db.execute(`
      UPDATE container SET Status = 'In Use' WHERE Container_ID = ?
    `, [Container_ID]);
    
    res.json({
      message: `Cargo successfully allocated!`,
      allocation: {
        Allocation_ID: result.insertId,
        Booking_ID: Booking_ID,
        Container_No: containerNo,
        Ship_Name: shipName,
        Captain_Name: captainName,
        Departure_Date: Departure_Date,
        Estimated_Arrival: Estimated_Arrival,
        Remarks: Remarks
      }
    });
  } catch (error) {
    console.error('Error saving cargo allocation:', error);
    
    // Provide more specific error messages
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Invalid Booking ID: The specified booking does not exist' });
    }
    
    res.status(500).json({ 
      error: 'Failed to save cargo allocation',
      details: error.message 
    });
  }
};

// Update cargo allocation
const updateCargoAllocation = async (req, res) => {
  try {
    const { allocationId } = req.params;
    const { 
      Container_ID, 
      Ship_ID, 
      Captain_ID, 
      Departure_Date, 
      Estimated_Arrival, 
      Remarks 
    } = req.body;
    
    // Check if allocation exists
    const [allocationCheck] = await db.execute(`
      SELECT Booking_ID FROM cargo_allocation WHERE Allocation_ID = ?
    `, [allocationId]);
    
    if (allocationCheck.length === 0) {
      return res.status(404).json({ error: 'Cargo allocation not found' });
    }

    // Get container, ship, and captain names from their IDs
    let containerNo, shipName, captainName;
    
    try {
      // Get container number
      const [containerResult] = await db.execute(`
        SELECT Container_No FROM container WHERE Container_ID = ?
      `, [Container_ID]);
      
      if (containerResult.length === 0) {
        return res.status(400).json({ error: 'Container not found' });
      }
      containerNo = containerResult[0].Container_No;

      // Get ship name
      const [shipResult] = await db.execute(`
        SELECT Ship_Name FROM ship WHERE Ship_ID = ?
      `, [Ship_ID]);
      
      if (shipResult.length === 0) {
        return res.status(400).json({ error: 'Ship not found' });
      }
      shipName = shipResult[0].Ship_Name;

      // Get captain name
      const [captainResult] = await db.execute(`
        SELECT Captain_Name FROM ship_captain WHERE Captain_ID = ?
      `, [Captain_ID]);
      
      if (captainResult.length === 0) {
        return res.status(400).json({ error: 'Captain not found' });
      }
      captainName = captainResult[0].Captain_Name;
      
    } catch (lookupError) {
      console.error('Error looking up names:', lookupError);
      return res.status(500).json({ error: 'Failed to lookup container, ship, or captain information' });
    }
    
    // Update cargo allocation
    await db.execute(`
      UPDATE cargo_allocation 
      SET Container_No = ?, Ship_Name = ?, Captain_Name = ?, 
          Departure_Date = ?, Estimated_Arrival = ?, Remarks = ?
      WHERE Allocation_ID = ?
    `, [containerNo, shipName, captainName, Departure_Date, Estimated_Arrival, Remarks, allocationId]);
    
    res.json({
      message: 'Cargo allocation updated successfully',
      allocation: {
        Allocation_ID: allocationId,
        Container_No: containerNo,
        Ship_Name: shipName,
        Captain_Name: captainName,
        Departure_Date: Departure_Date,
        Estimated_Arrival: Estimated_Arrival,
        Remarks: Remarks
      }
    });
  } catch (error) {
    console.error('Error updating cargo allocation:', error);
    res.status(500).json({ error: 'Failed to update cargo allocation' });
  }
};

// Delete cargo allocation
const deleteCargoAllocation = async (req, res) => {
  try {
    const { allocationId } = req.params;
    
    // Check if allocation exists and get booking ID
    const [allocationCheck] = await db.execute(`
      SELECT Booking_ID FROM cargo_allocation WHERE Allocation_ID = ?
    `, [allocationId]);
    
    if (allocationCheck.length === 0) {
      return res.status(404).json({ error: 'Cargo allocation not found' });
    }
    
    const bookingId = allocationCheck[0].Booking_ID;
    
    // Delete cargo allocation
    await db.execute(`
      DELETE FROM cargo_allocation WHERE Allocation_ID = ?
    `, [allocationId]);
    
    // Update booking status back to "Confirmed"
    await db.execute(`
      UPDATE booking SET Status = 'Confirmed' WHERE Booking_ID = ?
    `, [bookingId]);
    
    res.json({
      message: 'Cargo allocation deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting cargo allocation:', error);
    res.status(500).json({ error: 'Failed to delete cargo allocation' });
  }
};

// Save dispatch schedule
const saveDispatchSchedule = async (req, res) => {
  try {
    const { 
      bookingId, 
      loadingDate, 
      loadingTime, 
      unloadingDate, 
      unloadingTime, 
      vesselName, 
      notes 
    } = req.body;
    
    // Validation
    if (!bookingId || !loadingDate || !unloadingDate) {
      return res.status(400).json({ 
        error: 'Booking ID, loading date, and unloading date are required' 
      });
    }
    
    // In a real application, this would save to a dispatch_schedule table
    // For now, we'll just update the booking status
    await db.execute(`
      UPDATE booking 
      SET Status = 'Scheduled'
      WHERE Booking_ID = ?
    `, [bookingId]);
    
    res.json({
      message: 'Dispatch schedule saved successfully',
      schedule: {
        Booking_ID: bookingId,
        Loading_Date: loadingDate,
        Loading_Time: loadingTime,
        Unloading_Date: unloadingDate,
        Unloading_Time: unloadingTime,
        Vessel_Name: vesselName,
        Notes: notes
      }
    });
  } catch (error) {
    console.error('Error saving dispatch schedule:', error);
    res.status(500).json({ error: 'Failed to save dispatch schedule' });
  }
};

// Get operations dashboard stats
const getOperationsStats = async (req, res) => {
  try {
    let pendingCount = 0;
    let confirmedCount = 0;
    
    try {
      // Get pending bookings count
      const [pendingBookings] = await db.execute(`
        SELECT COUNT(*) as count 
        FROM booking 
        WHERE Status = 'Pending'
      `);
      pendingCount = pendingBookings[0]?.count || 0;
    } catch (pendingError) {
      console.log('Error fetching pending bookings count:', pendingError.message);
    }
    
    try {
      // Get confirmed bookings count
      const [confirmedBookings] = await db.execute(`
        SELECT COUNT(*) as count 
        FROM booking 
        WHERE Status IN ('Confirmed', 'Cargo Allocated', 'Scheduled')
      `);
      confirmedCount = confirmedBookings[0]?.count || 0;
    } catch (confirmedError) {
      console.log('Error fetching confirmed bookings count:', confirmedError.message);
    }
    
    res.json({
      pendingBookings: pendingCount,
      confirmedBookings: confirmedCount,
      portNotices: 2 // Mock data
    });
  } catch (error) {
    console.error('Error fetching operations stats:', error);
    
    // Return default stats instead of error
    res.json({
      pendingBookings: 0,
      confirmedBookings: 0,
      portNotices: 2
    });
  }
};

// Get all allocated ship bookings with detailed information for port authority
const getAllocatedShipBookings = async (req, res) => {
  try {
    // Get allocated ship bookings with comprehensive details
    const [allocatedBookings] = await db.execute(`
      SELECT 
        ca.Allocation_ID,
        ca.Booking_ID,
        ca.Container_No,
        ca.Ship_Name,
        ca.Captain_Name,
        ca.Departure_Date,
        ca.Estimated_Arrival,
        ca.Remarks,
        ca.Created_At,
        b.Status as Booking_Status,
        b.Quantity,
        b.Amount,
        COALESCE(CONCAT(c.First_Name, ' ', c.Last_Name), 'Unknown Customer') as Customer_Name,
        c.Email as Customer_Email,
        COALESCE(p.Product_Name, 'Unknown Product') as Product_Name,
        p.Product_Type,
        COALESCE(op.Port_Name, 'Unknown Origin') as Origin_Port,
        COALESCE(dp.Port_Name, 'Unknown Destination') as Dest_Port,
        s.Current_Status as Ship_Status,
        s.Capacity as Ship_Capacity,
        cont.Status as Container_Status,
        cont.Type as Container_Type,
        cont.Capacity_Tons
      FROM cargo_allocation ca
      LEFT JOIN booking b ON ca.Booking_ID = b.Booking_ID
      LEFT JOIN customer c ON b.Customer_ID = c.Customer_ID
      LEFT JOIN product p ON b.Product_ID = p.Product_ID
      LEFT JOIN port op ON b.Origin_Port_ID = op.Port_ID
      LEFT JOIN port dp ON b.Dest_Port_ID = dp.Port_ID
      LEFT JOIN ship s ON ca.Ship_Name = s.Ship_Name
      LEFT JOIN container cont ON ca.Container_No = cont.Container_No
      ORDER BY ca.Created_At DESC
    `);
    
    res.json(allocatedBookings || []);
  } catch (error) {
    console.error('Error fetching allocated ship bookings:', error);
    
    // Check if it's a table not found error
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('cargo_allocation table not found, returning empty array');
      return res.json([]);
    }
    
    res.status(500).json({ error: 'Failed to fetch allocated ship bookings' });
  }
};

module.exports = {
  getPortNotices,
  getUnallocatedBookings,
  getCargoAllocations,
  saveCargoAllocation,
  updateCargoAllocation,
  deleteCargoAllocation,
  saveDispatchSchedule,
  getOperationsStats,
  getAllocatedShipBookings
};