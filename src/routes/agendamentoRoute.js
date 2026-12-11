import express from 'express';
import * as controller from '../controllers/agendamentoController.js';
import { exigirAdmin } from '../utils/clerkAuth.js';

const router = express.Router();

router.post('/', exigirAdmin, controller.criar);
router.get('/', exigirAdmin, controller.buscarTodos);
router.get('/:id', exigirAdmin, controller.buscarPorId);
router.put('/:id', exigirAdmin, controller.atualizar);
router.delete('/:id', exigirAdmin, controller.deletar);

export default router;
