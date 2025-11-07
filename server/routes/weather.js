const express = require('express');
const { addWeatherRecord, getWeatherRecords, updateWeatherRecord } = require('../controllers/weatherController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', getWeatherRecords);
router.get('/:portId', getWeatherRecords);
router.post('/', requireRole(['Admin', 'Port Authority']), addWeatherRecord);
router.put('/:portId', requireRole(['Admin', 'Port Authority']), updateWeatherRecord);

module.exports = router;