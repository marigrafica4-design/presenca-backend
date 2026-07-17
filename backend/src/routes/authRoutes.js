const express = require('express');
const router = express.Router();
const { login, verificar } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/login', login);
router.get('/verificar', authMiddleware, verificar);

module.exports = router;
