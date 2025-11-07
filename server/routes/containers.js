const express = require('express');
const router = express.Router();
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const { getAllContainers, addContainer, updateContainer } = require('../controllers/containerController');

// Apply authentication middleware to all routes
router.use(authMiddleware);

// Get all containers
router.get('/', getAllContainers);

// Add new container (Operations Manager and Admin only)
router.post('/', requireRole(['Operations Manager', 'Admin']), addContainer);

// Update container (Operations Manager and Admin only)
router.put('/:id', requireRole(['Operations Manager', 'Admin']), updateContainer);

module.exports = router;