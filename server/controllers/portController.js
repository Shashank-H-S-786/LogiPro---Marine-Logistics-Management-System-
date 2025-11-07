const db = require('../config/db');

// Get all ports
const getAllPorts = async (req, res) => {
  try {
    const [ports] = await db.execute(`
      SELECT 
        Port_ID,
        Port_Name,
        Location,
        Country,
        Capacity
      FROM port 
      ORDER BY Port_Name
    `);
    
    res.json(ports);
  } catch (error) {
    console.error('Error fetching ports:', error);
    res.status(500).json({ error: 'Failed to fetch ports' });
  }
};

// Get port by ID
const getPortById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [ports] = await db.execute(`
      SELECT 
        Port_ID,
        Port_Name,
        Location,
        Country,
        Capacity
      FROM port 
      WHERE Port_ID = ?
    `, [id]);
    
    if (ports.length === 0) {
      return res.status(404).json({ error: 'Port not found' });
    }
    
    res.json(ports[0]);
  } catch (error) {
    console.error('Error fetching port:', error);
    res.status(500).json({ error: 'Failed to fetch port' });
  }
};

// Create new port
const createPort = async (req, res) => {
  try {
    const { portName, location, country, capacity } = req.body;
    
    // Validation
    if (!portName || !location || !country) {
      return res.status(400).json({ 
        error: 'Port name, location, and country are required' 
      });
    }
    
    // Get next available Port_ID
    const [maxIdResult] = await db.execute('SELECT MAX(Port_ID) as maxId FROM port');
    const nextId = (maxIdResult[0].maxId || 0) + 1;
    
    const [result] = await db.execute(`
      INSERT INTO port (Port_ID, Port_Name, Location, Country, Capacity)
      VALUES (?, ?, ?, ?, ?)
    `, [nextId, portName, location, country, capacity || 0]);
    
    // Fetch the created port
    const [newPort] = await db.execute(`
      SELECT Port_ID, Port_Name, Location, Country, Capacity
      FROM port 
      WHERE Port_ID = ?
    `, [nextId]);
    
    res.status(201).json({
      message: 'Port created successfully',
      port: newPort[0]
    });
  } catch (error) {
    console.error('Error creating port:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ error: 'Port with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create port' });
    }
  }
};

// Update port
const updatePort = async (req, res) => {
  try {
    const { id } = req.params;
    const { portName, location, country, capacity } = req.body;
    
    // Validation
    if (!portName || !location || !country) {
      return res.status(400).json({ 
        error: 'Port name, location, and country are required' 
      });
    }
    
    // Check if port exists
    const [existingPort] = await db.execute('SELECT Port_ID FROM port WHERE Port_ID = ?', [id]);
    if (existingPort.length === 0) {
      return res.status(404).json({ error: 'Port not found' });
    }
    
    await db.execute(`
      UPDATE port 
      SET Port_Name = ?, Location = ?, Country = ?, Capacity = ?
      WHERE Port_ID = ?
    `, [portName, location, country, capacity || 0, id]);
    
    // Fetch the updated port
    const [updatedPort] = await db.execute(`
      SELECT Port_ID, Port_Name, Location, Country, Capacity
      FROM port 
      WHERE Port_ID = ?
    `, [id]);
    
    res.json({
      message: 'Port updated successfully',
      port: updatedPort[0]
    });
  } catch (error) {
    console.error('Error updating port:', error);
    res.status(500).json({ error: 'Failed to update port' });
  }
};

// Delete port
const deletePort = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if port exists
    const [existingPort] = await db.execute('SELECT Port_ID FROM port WHERE Port_ID = ?', [id]);
    if (existingPort.length === 0) {
      return res.status(404).json({ error: 'Port not found' });
    }
    
    // Check if port is being used in bookings
    const [bookings] = await db.execute(`
      SELECT COUNT(*) as count 
      FROM booking 
      WHERE Origin_Port_ID = ? OR Dest_Port_ID = ?
    `, [id, id]);
    
    if (bookings[0].count > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete port. It is being used in existing bookings.' 
      });
    }
    
    await db.execute('DELETE FROM port WHERE Port_ID = ?', [id]);
    
    res.json({ message: 'Port deleted successfully' });
  } catch (error) {
    console.error('Error deleting port:', error);
    res.status(500).json({ error: 'Failed to delete port' });
  }
};

module.exports = {
  getAllPorts,
  getPortById,
  createPort,
  updatePort,
  deletePort
};