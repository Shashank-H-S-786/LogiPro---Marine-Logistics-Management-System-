const db = require('../config/db');

const addWeatherRecord = async (req, res) => {
  try {
    const { portId, seaCondition, temperature, windSpeed, visibility } = req.body;

    // Validate input parameters
    if (!portId || !seaCondition || temperature === undefined) {
      return res.status(400).json({ 
        error: 'Port ID, sea condition, and temperature are required' 
      });
    }

    // Validate portId is a number
    const id = parseInt(portId);
    if (isNaN(id)) {
      return res.status(400).json({ 
        error: 'Invalid Port ID format' 
      });
    }

    // Validate temperature is a number
    const temp = parseFloat(temperature);
    if (isNaN(temp)) {
      return res.status(400).json({ 
        error: 'Invalid temperature format' 
      });
    }

    try {
      // Try to use the stored procedure first
      await db.execute(
        'CALL AddOrUpdateWeatherFull(?, NOW(), ?, ?)',
        [id, seaCondition, temp]
      );

      res.status(200).json({ 
        message: 'Weather record added successfully'
      });
    } catch (procedureError) {
      console.log('Stored procedure failed, using fallback insert:', procedureError.message);
      
      try {
        // Fallback to regular insert if stored procedure doesn't exist
        await db.execute(
          'INSERT INTO weather (Port_ID, Date_Time, Sea_Condition, Temperature, Wind_Speed, Visibility) VALUES (?, NOW(), ?, ?, ?, ?)',
          [id, seaCondition, temp, windSpeed || null, visibility || null]
        );
        
        res.status(200).json({ 
          message: 'Weather record added successfully'
        });
      } catch (insertError) {
        console.error('Database insert error:', insertError);
        return res.status(500).json({ 
          error: 'Failed to add weather record' 
        });
      }
    }
  } catch (error) {
    console.error('Add weather record error:', error);
    res.status(500).json({ 
      error: 'Failed to add weather record' 
    });
  }
};

const getWeatherRecords = async (req, res) => {
  try {
    const { portId } = req.params;
    
    let query = `
      SELECT 
        w.Port_ID,
        p.Port_Name,
        w.Date_Time,
        w.Sea_Condition,
        w.Temperature,
        w.Wind_Speed,
        w.Visibility
      FROM weather w
      JOIN port p ON w.Port_ID = p.Port_ID
    `;
    
    let params = [];
    
    if (portId) {
      // Validate portId if provided
      const id = parseInt(portId);
      if (isNaN(id)) {
        return res.status(400).json({ 
          error: 'Invalid Port ID format' 
        });
      }
      query += ' WHERE w.Port_ID = ?';
      params.push(id);
    }
    
    query += ' ORDER BY w.Date_Time DESC LIMIT 50';
    
    try {
      const [records] = await db.execute(query, params);
      res.status(200).json(records);
    } catch (dbError) {
      console.error('Database error in getWeatherRecords:', dbError);
      return res.status(500).json({ 
        error: 'Failed to fetch weather records' 
      });
    }
  } catch (error) {
    console.error('Get weather records error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch weather records' 
    });
  }
};

const updateWeatherRecord = async (req, res) => {
  try {
    const { portId } = req.params;
    const { seaCondition, temperature } = req.body;

    // Validate input parameters
    if (!portId || !seaCondition || temperature === undefined) {
      return res.status(400).json({ 
        error: 'Port ID, sea condition, and temperature are required' 
      });
    }

    // Validate portId is a number
    const id = parseInt(portId);
    if (isNaN(id)) {
      return res.status(400).json({ 
        error: 'Invalid Port ID format' 
      });
    }

    // Validate temperature is a number
    const temp = parseFloat(temperature);
    if (isNaN(temp)) {
      return res.status(400).json({ 
        error: 'Invalid temperature format' 
      });
    }

    try {
      // Simple approach: Delete all existing records for this port, then insert new one
      // This ensures we always have the latest weather data with current timestamp
      await db.execute(
        'DELETE FROM weather WHERE Port_ID = ?',
        [id]
      );
      
      // Insert the new record with current timestamp
      await db.execute(
        'INSERT INTO weather (Port_ID, Date_Time, Sea_Condition, Temperature) VALUES (?, NOW(), ?, ?)',
        [id, seaCondition, temp]
      );
      
      // Return success response
      res.status(200).json({ 
        message: 'Weather record updated successfully'
      });
      
    } catch (dbError) {
      console.error('Database error in updateWeatherRecord:', dbError);
      return res.status(500).json({ 
        error: 'Failed to update weather record' 
      });
    }
    
  } catch (error) {
    console.error('Update weather record error:', error);
    res.status(500).json({ 
      error: 'Failed to update weather record' 
    });
  }
};

module.exports = {
  addWeatherRecord,
  getWeatherRecords,
  updateWeatherRecord
};