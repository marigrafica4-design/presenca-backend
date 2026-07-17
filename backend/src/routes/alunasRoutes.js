const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/alunasController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/', ctrl.listar);
router.post('/', ctrl.criar);
router.put('/:id', ctrl.atualizar);
router.delete('/:id', ctrl.remover);

module.exports = router;
