import express from 'express';
import * as controller from '../controllers/agendamentoController.js';
import { exigirDonoBarbearia, exigirUsuario } from '../utils/clerkAuth.js';

const router = express.Router();

router.get('/barbearia/:barbeariaId', exigirUsuario, exigirDonoBarbearia, controller.buscarDaBarbearia);
router.use(exigirUsuario);
router.post('/', controller.criar);
router.get('/', controller.buscarTodos);
router.get('/:id', controller.buscarPorId);
router.put('/:id', controller.atualizar);
router.delete('/:id', controller.deletar);

export default router;
