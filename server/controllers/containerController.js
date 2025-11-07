const db = require('../config/db');

// Get all containers
const getAllContainers = async (req, res) => {
  try {
    console.log('Getting containers...');
    const query = `
      SELECT 
        c.Container_ID,
        c.Container_No,
        c.Type,
        c.Capacity_Tons,
        c.Status,
        c.Current_Ship_ID,
        c.Created_At,
        s.Ship_Name
      FROM container c
      LEFT JOIN ship s ON c.Current_Ship_ID = s.Ship_ID
      ORDER BY c.Container_ID ASC
    `;
    
    const [containers] = await db.execute(query);
    console.log('Containers fetched:', containers.length);
    res.status(200).json(containers);
  } catch (err) {
    console.error('Error fetching containers:', err);
    res.status(500).json({ message: 'Error fetching containers' });
  }
};

// Add new container
const addContainer = async (req, res) => {
  try {
    const { Container_No, Type, Capacity_Tons, Status, Current_Ship_ID } = req.body;
    console.log('Adding container:', { Container_No, Type, Capacity_Tons, Status, Current_Ship_ID });
    
    const query = `
      INSERT INTO container (Container_No, Type, Capacity_Tons, Status, Current_Ship_ID, Created_At)
      VALUES (?, ?, ?, ?, ?, NOW())
    `;
    
    const [result] = await db.execute(query, [
      Container_No, 
      Type, 
      Capacity_Tons, 
      Status, 
      Current_Ship_ID || null
    ]);
    
    console.log('Container added with ID:', result.insertId);
    res.status(201).json({ 
      message: 'Container added successfully',
      containerId: result.insertId
    });
  } catch (err) {
    console.error('Error adding container:', err);
    res.status(500).json({ message: 'Error adding container' });
  }
};

// Update container
const updateContainer = async (req, res) => {
  try {
    const { id } = req.params;
    const { Container_No, Type, Capacity_Tons, Status, Current_Ship_ID } = req.body;
    console.log('Updating container:', id, { Container_No, Type, Capacity_Tons, Status, Current_Ship_ID });
    
    const query = `
      UPDATE container 
      SET Container_No=?, Type=?, Capacity_Tons=?, Status=?, Current_Ship_ID=? 
      WHERE Container_ID=?
    `;
    
    const [result] = await db.execute(query, [
      Container_No, 
      Type, 
      Capacity_Tons, 
      Status, 
      Current_Ship_ID || null, 
      id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Container not found' });
    }
    
    console.log('Container updated successfully');
    res.json({ message: 'Container updated successfully' });
  } catch (err) {
    console.error('Error updating container:', err);
    res.status(500).json({ message: 'Error updating container' });
  }
};

module.exports = {
  getAllContainers,
  addContainer,
  updateContainer
};