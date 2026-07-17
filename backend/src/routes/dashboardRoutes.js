const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/dashboardController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', ctrl.estatisticas);

module.exports = router;
