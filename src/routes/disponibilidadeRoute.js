import express from 'express';
import * as controller from '../controllers/disponibilidadeController.js';
import {
    carregarBarbearia,
    exigirDonoBarbearia,
    exigirUsuario,
} from '../utils/clerkAuth.js';

const router = express.Router({ mergeParams: true });

router.get('/', carregarBarbearia, controller.buscarTodas);
router.post('/', exigirUsuario, exigirDonoBarbearia, controller.criar);
router.put('/:id', exigirUsuario, exigirDonoBarbearia, controller.atualizar);
router.delete('/:id', exigirUsuario, exigirDonoBarbearia, controller.deletar);

export default router;
