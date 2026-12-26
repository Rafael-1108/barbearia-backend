import BarbeiroModel from '../model/barbeiroModel.js';
import { tratarErroPrisma } from '../utils/prismaErrors.js';

const obterId = (valor) => {
    const id = Number(valor);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const textoOpcionalValido = (valor, limite) => (
    valor === undefined
    || valor === null
    || (typeof valor === 'string' && valor.trim().length <= limite)
);

const valorOpcional = (valor) => (
    valor === undefined || valor === null ? null : valor.trim() || null
);

export const criar = async (req, res) => {
    try {
        const { nome, ativo, email, telefone, descricao } = req.body ?? {};
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            return res.status(400).json({ error: 'Informe um nome com até 150 caracteres.' });
        }
        if (ativo !== undefined && typeof ativo !== 'boolean') {
            return res.status(400).json({ error: 'O campo ativo deve ser booleano.' });
        }
        if (
            !textoOpcionalValido(email, 150)
            || !textoOpcionalValido(telefone, 20)
            || !textoOpcionalValido(descricao, Infinity)
        ) {
            return res.status(400).json({ error: 'E-mail, telefone ou descrição possuem formato inválido.' });
        }

        const data = await new BarbeiroModel({
            barbeariaId: req.barbeariaId,
            nome: nome.trim(),
            ativo: ativo ?? true,
            email: valorOpcional(email)?.toLowerCase() ?? null,
            telefone: valorOpcional(telefone),
            descricao: valorOpcional(descricao),
        }).criar();
        return res.status(201).json({ message: 'Barbeiro criado com sucesso.', data });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao criar barbeiro:', error);
        return res.status(500).json({ error: 'Erro ao criar barbeiro.' });
    }
};

export const buscarTodos = async (req, res) => {
    try {
        const barbeiros = await BarbeiroModel.buscarTodos(req.barbeariaId, req.query);
        return res.status(200).json(barbeiros.map(({ id, barbeariaId, nome, ativo }) => ({
            id,
            barbeariaId,
            nome,
            ativo,
        })));
    } catch (error) {
        console.error('Erro ao buscar barbeiros:', error);
        return res.status(500).json({ error: 'Erro ao buscar barbeiros.' });
    }
};

export const buscarPorId = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) return res.status(400).json({ error: 'ID de barbeiro inválido.' });

        const data = await BarbeiroModel.buscarPorId(req.barbeariaId, id);
        if (!data || !data.ativo) return res.status(404).json({ error: 'Barbeiro não encontrado.' });
        return res.status(200).json({
            data: {
                id: data.id,
                barbeariaId: data.barbeariaId,
                nome: data.nome,
                ativo: data.ativo,
            },
        });
    } catch (error) {
        console.error('Erro ao buscar barbeiro:', error);
        return res.status(500).json({ error: 'Erro ao buscar barbeiro.' });
    }
};

export const atualizar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) return res.status(400).json({ error: 'ID de barbeiro inválido.' });
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({ error: 'Envie os campos que deseja atualizar.' });
        }

        const atual = await BarbeiroModel.buscarPorId(req.barbeariaId, id);
        if (!atual) return res.status(404).json({ error: 'Barbeiro não encontrado.' });

        const nome = Object.hasOwn(req.body, 'nome') ? req.body.nome : atual.nome;
        const ativo = Object.hasOwn(req.body, 'ativo') ? req.body.ativo : atual.ativo;
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            return res.status(400).json({ error: 'Informe um nome com até 150 caracteres.' });
        }
        if (typeof ativo !== 'boolean') {
            return res.status(400).json({ error: 'O campo ativo deve ser booleano.' });
        }

        const opcional = {};
        for (const [campo, limite] of [
            ['email', 150],
            ['telefone', 20],
            ['descricao', Infinity],
        ]) {
            const valor = Object.hasOwn(req.body, campo) ? req.body[campo] : atual[campo];
            if (!textoOpcionalValido(valor, limite)) {
                return res.status(400).json({ error: `O campo ${campo} possui formato inválido.` });
            }
            opcional[campo] = valorOpcional(valor);
        }

        const data = await new BarbeiroModel({
            id,
            barbeariaId: req.barbeariaId,
            nome: nome.trim(),
            ativo,
            ...opcional,
        }).atualizar();
        return res.status(200).json({ message: 'Barbeiro atualizado com sucesso.', data });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao atualizar barbeiro:', error);
        return res.status(500).json({ error: 'Erro ao atualizar barbeiro.' });
    }
};

export const deletar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) return res.status(400).json({ error: 'ID de barbeiro inválido.' });
        const barbeiro = await BarbeiroModel.buscarPorId(req.barbeariaId, id);
        if (!barbeiro) return res.status(404).json({ error: 'Barbeiro não encontrado.' });

        await new BarbeiroModel({ id, barbeariaId: req.barbeariaId }).deletar();
        return res.status(200).json({ message: 'Barbeiro excluído com sucesso.', deletado: barbeiro });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao excluir barbeiro:', error);
        return res.status(500).json({ error: 'Erro ao excluir barbeiro.' });
    }
};
