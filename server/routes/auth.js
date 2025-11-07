const express = require('express');
const { login, register, createAdminUser, logout, getProfile, getAdminUsers, updateAdminUser, deleteAdminUser } = require('../controllers/authController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/login', login);
router.post('/register', register);
router.post('/admin/create', createAdminUser);
router.post('/logout', logout);
router.get('/profile', authMiddleware, getProfile);
router.get('/admin-users', authMiddleware, getAdminUsers);
router.put('/admin-users/:id', authMiddleware, updateAdminUser);
router.delete('/admin-users/:id', authMiddleware, deleteAdminUser);

module.exports = router;