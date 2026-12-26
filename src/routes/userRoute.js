import express from 'express';
import * as controller from '../controllers/userController.js';
import { exigirAdmin, exigirUsuario } from '../utils/clerkAuth.js';

const router = express.Router();

router.get('/me', exigirUsuario, controller.me);
router.post('/', exigirAdmin, controller.criar);
router.get('/', exigirAdmin, controller.buscarTodos);
router.get('/:id', exigirAdmin, controller.buscarPorId);
router.put('/:id', exigirAdmin, controller.atualizar);
router.delete('/:id', exigirAdmin, controller.deletar);

export default router;
