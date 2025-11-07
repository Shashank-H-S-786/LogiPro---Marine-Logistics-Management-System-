const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const {
  getAllPorts,
  getPortById,
  createPort,
  updatePort,
  deletePort
} = require('../controllers/portController');

// All port routes require authentication and Port Authority or Admin role
router.use(authMiddleware);
router.use(requireRole(['Port Authority', 'Admin']));

// GET /api/ports - Get all ports
router.get('/', getAllPorts);

// GET /api/ports/:id - Get port by ID
router.get('/:id', getPortById);

// POST /api/ports - Create new port
router.post('/', createPort);

// PUT /api/ports/:id - Update port
router.put('/:id', updatePort);

// DELETE /api/ports/:id - Delete port
router.delete('/:id', deletePort);

module.exports = router;