const express = require('express');
const { getDashboardStats, getRecentActivity } = require('../controllers/dashboardController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/stats', getDashboardStats);
router.get('/activity', getRecentActivity);

module.exports = router;