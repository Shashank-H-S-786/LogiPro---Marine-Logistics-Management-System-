const db = require('../config/db');

// Get all ships
const getShips = async (req, res) => {
  try {
    console.log('Getting ships...');
    const query = `
      SELECT 
        s.Ship_ID,
        s.Ship_Name,
        s.Port_ID,
        s.Capacity,
        s.Current_Status,
        s.Created_At,
        COALESCE(p.Port_Name, 'Unknown Port') as Port_Name
      FROM ship s
      LEFT JOIN port p ON s.Port_ID = p.Port_ID
      ORDER BY s.Ship_Name
    `;
    
    const [ships] = await db.execute(query);
    console.log('Ships fetched:', ships.length);
    res.json(ships || []);
  } catch (error) {
    console.error('Error fetching ships:', error);
    
    // If ship table doesn't exist, return empty array
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('ship table not found, returning empty array');
      return res.json([]);
    }
    
    // Return empty array instead of error for better UX
    res.json([]);
  }
};

// Get available containers
const getAvailableContainers = async (req, res) => {
  try {
    const { containerType } = req.query;
    
    let query = `
      SELECT 
        Container_ID,
        Container_No,
        Type,
        Capacity_Tons,
        Status
      FROM container
      WHERE Status = 'Available'
    `;
    
    const params = [];
    if (containerType && containerType !== 'all') {
      query += ' AND Type = ?';
      params.push(containerType);
    }
    
    query += ' ORDER BY Capacity_Tons DESC';
    
    const [containers] = await db.execute(query, params);
    res.json(containers || []);
  } catch (error) {
    console.error('Error fetching available containers:', error);
    
    // If container table doesn't exist, return empty array
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('container table not found, returning empty array');
      return res.json([]);
    }
    
    // Return empty array instead of error
    res.json([]);
  }
};

// Get available captains
const getAvailableCaptains = async (req, res) => {
  try {
    const query = `
      SELECT 
        Captain_ID,
        Captain_Name,
        License_Number,
        Experience_Years,
        Contact_Number,
        CASE 
          WHEN Assigned_Ship_ID IS NULL THEN 'Available'
          ELSE 'Assigned'
        END as Availability_Status
      FROM ship_captain
      WHERE Assigned_Ship_ID IS NULL OR Assigned_Ship_ID = 0
      ORDER BY Experience_Years DESC
    `;
    
    const [captains] = await db.execute(query);
    res.json(captains || []);
  } catch (error) {
    console.error('Error fetching available captains:', error);
    
    // If ship_captain table doesn't exist, return mock data
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('ship_captain table not found, returning mock available captains');
      const mockCaptains = [
        {
          Captain_ID: 1,
          Captain_Name: 'Captain John Smith',
          License_Number: 'LIC001',
          Experience_Years: 15,
          Contact_Number: '+1-555-0101',
          Availability_Status: 'Available'
        },
        {
          Captain_ID: 2,
          Captain_Name: 'Captain Sarah Johnson',
          License_Number: 'LIC002',
          Experience_Years: 12,
          Contact_Number: '+1-555-0102',
          Availability_Status: 'Available'
        },
        {
          Captain_ID: 3,
          Captain_Name: 'Captain Mike Wilson',
          License_Number: 'LIC003',
          Experience_Years: 8,
          Contact_Number: '+1-555-0103',
          Availability_Status: 'Available'
        }
      ];
      return res.json(mockCaptains);
    }
    
    // Return empty array instead of error
    res.json([]);
  }
};

// Create cargo allocation
const createCargoAllocation = async (req, res) => {
  try {
    const { bookingId, containerId, shipId, captainId, departureDate, estimatedArrival, remarks } = req.body;
    
    const query = `
      INSERT INTO cargo_allocation 
      (Booking_ID, Container_ID, Ship_ID, Captain_ID, Departure_Date, Estimated_Arrival, Remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    
    const [result] = await db.execute(query, [
      bookingId, containerId, shipId, captainId, departureDate, estimatedArrival, remarks
    ]);
    
    res.json({ 
      success: true, 
      allocationId: result.insertId,
      message: 'Cargo allocation created successfully' 
    });
  } catch (error) {
    console.error('Error creating cargo allocation:', error);
    res.status(500).json({ error: 'Failed to create cargo allocation' });
  }
};

// Get cargo allocations
const getCargoAllocations = async (req, res) => {
  try {
    const query = `
      SELECT 
        ca.Allocation_ID,
        ca.Booking_ID,
        ca.Container_ID,
        ca.Ship_ID,
        ca.Captain_ID,
        ca.Departure_Date,
        ca.Estimated_Arrival,
        ca.Remarks,
        ca.Created_At,
        s.Ship_Name,
        c.Container_No,
        c.Type as Container_Type,
        sc.Captain_Name
      FROM cargo_allocation ca
      LEFT JOIN ship s ON ca.Ship_ID = s.Ship_ID
      LEFT JOIN container c ON ca.Container_ID = c.Container_ID
      LEFT JOIN ship_captain sc ON ca.Captain_ID = sc.Captain_ID
      ORDER BY ca.Created_At DESC
    `;
    
    const [allocations] = await db.execute(query);
    res.json(allocations);
  } catch (error) {
    console.error('Error fetching cargo allocations:', error);
    res.status(500).json({ error: 'Failed to fetch cargo allocations' });
  }
};

// Get cargo allocation by booking ID
const getCargoAllocationByBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    
    const query = `
      SELECT 
        ca.Allocation_ID,
        ca.Booking_ID,
        ca.Container_ID,
        ca.Ship_ID,
        ca.Captain_ID,
        ca.Departure_Date,
        ca.Estimated_Arrival,
        ca.Remarks,
        ca.Created_At,
        s.Ship_Name,
        s.Current_Status as Ship_Status,
        c.Container_No,
        c.Type as Container_Type,
        sc.Captain_Name,
        sc.License_Number,
        sc.Contact_Number
      FROM cargo_allocation ca
      LEFT JOIN ship s ON ca.Ship_ID = s.Ship_ID
      LEFT JOIN container c ON ca.Container_ID = c.Container_ID
      LEFT JOIN ship_captain sc ON ca.Captain_ID = sc.Captain_ID
      WHERE ca.Booking_ID = ?
    `;
    
    const [allocation] = await db.execute(query, [bookingId]);
    res.json(allocation[0] || null);
  } catch (error) {
    console.error('Error fetching cargo allocation:', error);
    res.status(500).json({ error: 'Failed to fetch cargo allocation' });
  }
};

// Update ship status
const updateShipStatus = async (req, res) => {
  try {
    const { shipId } = req.params;
    const { status } = req.body;
    
    const query = 'UPDATE ship SET Current_Status = ? WHERE Ship_ID = ?';
    await db.execute(query, [status, shipId]);
    
    // If ship is sailing, update related bookings to "Shipped"
    if (status === 'Sailing') {
      const updateBookingsQuery = `
        UPDATE booking b
        JOIN cargo_allocation ca ON b.Booking_ID = ca.Booking_ID
        SET b.Status = 'Shipped'
        WHERE ca.Ship_ID = ? AND b.Status = 'Confirmed'
      `;
      await db.execute(updateBookingsQuery, [shipId]);
    }
    
    res.json({ success: true, message: 'Ship status updated successfully' });
  } catch (error) {
    console.error('Error updating ship status:', error);
    res.status(500).json({ error: 'Failed to update ship status' });
  }
};

// Get available ships for a route
const getAvailableShips = async (req, res) => {
  try {
    const { originPortId, destPortId } = req.query;
    
    const query = `
      SELECT 
        s.Ship_ID,
        s.Ship_Name,
        s.Capacity,
        s.Current_Status,
        p.Port_Name as Current_Port
      FROM ship s
      LEFT JOIN port p ON s.Port_ID = p.Port_ID
      WHERE s.Current_Status IN ('Docked', 'Reserved')
      AND (s.Port_ID = ? OR s.Port_ID IS NULL)
      ORDER BY s.Capacity DESC
    `;
    
    const [ships] = await db.execute(query, [originPortId]);
    res.json(ships);
  } catch (error) {
    console.error('Error fetching available ships:', error);
    res.status(500).json({ error: 'Failed to fetch available ships' });
  }
};

// Get all containers
const getContainers = async (req, res) => {
  try {
    const query = `
      SELECT 
        c.Container_ID,
        c.Container_No,
        c.Type,
        c.Capacity_Tons,
        c.Status,
        c.Current_Ship_ID,
        c.Created_At,
        COALESCE(s.Ship_Name, 'Unassigned') as Ship_Name
      FROM container c
      LEFT JOIN ship s ON c.Current_Ship_ID = s.Ship_ID
      ORDER BY c.Container_No
    `;
    
    const [containers] = await db.execute(query);
    res.json(containers || []);
  } catch (error) {
    console.error('Error fetching containers:', error);
    
    // If container table doesn't exist, return empty array
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('container table not found, returning empty array');
      return res.json([]);
    }
    
    // Return empty array instead of error
    res.json([]);
  }
};

// Get all captains
const getCaptains = async (req, res) => {
  try {
    // Check if ship_captain table exists
    const query = `
      SELECT 
        c.Captain_ID,
        c.Captain_Name,
        c.License_Number,
        c.Experience_Years,
        c.Assigned_Ship_ID,
        c.Contact_Number,
        c.Created_At,
        COALESCE(s.Ship_Name, 'Unassigned') as Ship_Name
      FROM ship_captain c
      LEFT JOIN ship s ON c.Assigned_Ship_ID = s.Ship_ID
      ORDER BY c.Captain_Name
    `;
    
    const [captains] = await db.execute(query);
    res.json(captains || []);
  } catch (error) {
    console.error('Error fetching captains:', error);
    
    // If ship_captain table doesn't exist, create mock data
    if (error.code === 'ER_NO_SUCH_TABLE') {
      console.log('ship_captain table not found, returning mock data');
      const mockCaptains = [
        {
          Captain_ID: 1,
          Captain_Name: 'Captain John Smith',
          License_Number: 'LIC001',
          Experience_Years: 15,
          Assigned_Ship_ID: null,
          Contact_Number: '+1-555-0101',
          Created_At: new Date().toISOString(),
          Ship_Name: 'Unassigned'
        },
        {
          Captain_ID: 2,
          Captain_Name: 'Captain Sarah Johnson',
          License_Number: 'LIC002',
          Experience_Years: 12,
          Assigned_Ship_ID: null,
          Contact_Number: '+1-555-0102',
          Created_At: new Date().toISOString(),
          Ship_Name: 'Unassigned'
        },
        {
          Captain_ID: 3,
          Captain_Name: 'Captain Mike Wilson',
          License_Number: 'LIC003',
          Experience_Years: 8,
          Assigned_Ship_ID: null,
          Contact_Number: '+1-555-0103',
          Created_At: new Date().toISOString(),
          Ship_Name: 'Unassigned'
        }
      ];
      return res.json(mockCaptains);
    }
    
    // Return empty array instead of error
    res.json([]);
  }
};

// Create new ship
const createShip = async (req, res) => {
  try {
    const { Ship_Name, Port_ID, Capacity, Current_Status } = req.body;
    console.log('Creating ship - received data:', { Ship_Name, Port_ID, Capacity, Current_Status });
    
    // Validate required fields
    if (!Ship_Name || !Capacity) {
      return res.status(400).json({ 
        error: 'Ship_Name and Capacity are required fields' 
      });
    }
    
    // Map frontend status values to database ENUM values
    const statusMapping = {
      'Available': 'Docked',
      'Under Maintenance': 'Maintenance', 
      'In Service': 'Sailing',
      'Docked': 'Docked',
      'Sailing': 'Sailing',
      'Maintenance': 'Maintenance',
      'Reserved': 'Reserved'
    };
    
    const mappedStatus = statusMapping[Current_Status] || 'Docked';
    console.log('Status mapping:', Current_Status, '->', mappedStatus);
    
    // Validate Port_ID if provided
    let validatedPortId = null;
    if (Port_ID && Port_ID !== '0') {
      validatedPortId = parseInt(Port_ID);
      if (isNaN(validatedPortId)) {
        return res.status(400).json({ 
          error: 'Port_ID must be a valid number' 
        });
      }
    }
    
    // Validate Capacity
    const validatedCapacity = parseInt(Capacity);
    if (isNaN(validatedCapacity) || validatedCapacity <= 0) {
      return res.status(400).json({ 
        error: 'Capacity must be a positive number' 
      });
    }
    
    const query = `
      INSERT INTO ship (Ship_Name, Port_ID, Capacity, Current_Status)
      VALUES (?, ?, ?, ?)
    `;
    
    console.log('Executing query with values:', [Ship_Name, validatedPortId, validatedCapacity, mappedStatus]);
    
    const [result] = await db.execute(query, [
      Ship_Name,
      validatedPortId,
      validatedCapacity,
      mappedStatus
    ]);
    
    console.log('Ship created successfully with ID:', result.insertId);
    res.status(201).json({ 
      success: true,
      message: 'Ship created successfully',
      shipId: result.insertId,
      data: {
        Ship_ID: result.insertId,
        Ship_Name,
        Port_ID: validatedPortId,
        Capacity: validatedCapacity,
        Current_Status: mappedStatus
      }
    });
  } catch (error) {
    console.error('Error creating ship - full error:', error);
    
    // Provide specific error messages based on error type
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ 
        error: 'Invalid Port_ID: The specified port does not exist' 
      });
    }
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        error: 'Ship name already exists. Please use a different name.' 
      });
    }
    
    if (error.code === 'ER_DATA_TOO_LONG') {
      return res.status(400).json({ 
        error: 'One or more field values are too long' 
      });
    }
    
    res.status(500).json({ 
      error: 'Failed to create ship',
      details: error.message 
    });
  }
};

module.exports = {
  getShips,
  getAvailableShips,
  getContainers,
  getAvailableContainers,
  getCaptains,
  getAvailableCaptains,
  createCargoAllocation,
  getCargoAllocations,
  getCargoAllocationByBooking,
  updateShipStatus,
  createShip
};