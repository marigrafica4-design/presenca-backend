const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/historicoController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', ctrl.listar);
router.put('/presenca/:id', ctrl.editarPresenca);
router.delete('/chamada/:id', ctrl.excluirChamada);

module.exports = router;
