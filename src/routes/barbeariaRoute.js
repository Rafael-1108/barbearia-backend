import express from 'express';
import * as controller from '../controllers/barbeariaController.js';
import {
    carregarBarbearia,
    exigirDonoBarbearia,
    exigirUsuario,
} from '../utils/clerkAuth.js';

const router = express.Router();

router.get('/', controller.buscarTodas);
router.post('/', exigirUsuario, controller.criar);
router.get('/:barbeariaId', carregarBarbearia, controller.buscarPorId);
router.put('/:barbeariaId', exigirUsuario, exigirDonoBarbearia, controller.atualizar);
router.delete('/:barbeariaId', exigirUsuario, exigirDonoBarbearia, controller.deletar);

export default router;
