const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/chamadasController');
const authMiddleware = require('../middleware/authMiddleware');

router.use(authMiddleware);
router.get('/mes', ctrl.listarPorMes);
router.get('/data/:data', ctrl.buscarPorData);
router.post('/', ctrl.salvar);
router.delete('/:id', ctrl.excluir);

module.exports = router;
