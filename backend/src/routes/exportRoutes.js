const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/exportController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/pdf', ctrl.exportarPdf);
router.get('/excel', ctrl.exportarExcel);

module.exports = router;
