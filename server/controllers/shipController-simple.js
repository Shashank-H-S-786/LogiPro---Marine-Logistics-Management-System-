// Simple test version of ship controller
const db = require('../config/db');

const getShips = async (req, res) => {
  try {
    console.log('Getting ships - simple version');
    res.json([{ message: 'Ships endpoint working' }]);
  } catch (error) {
    console.error('Error in getShips:', error);
    res.status(500).json({ error: 'Failed to fetch ships' });
  }
};

module.exports = {
  getShips
};