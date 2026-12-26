import UserModel from '../model/userModel.js';
import { tratarErroPrisma } from '../utils/prismaErrors.js';

export const me = async (req, res) => {
    const { id, nome, email, telefone } = req.usuario;
    return res.status(200).json({ data: { id, nome, email, telefone } });
};

const obterId = (valor) => {
    const id = Number(valor);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const normalizarTextoOpcional = (valor) => {
    if (valor === undefined || valor === null) return null;
    return valor.trim() || null;
};

const validarCampoOpcional = (valor, campo, limite) => {
    if (valor !== undefined && valor !== null && typeof valor !== 'string') {
        return `O campo "${campo}" deve ser texto.`;
    }

    if (typeof valor === 'string' && valor.trim().length > limite) {
        return `O campo "${campo}" deve ter no máximo ${limite} caracteres.`;
    }

    return null;
};

const validarCorpo = (body) => (
    body !== null
    && typeof body === 'object'
    && !Array.isArray(body)
);

export const criar = async (req, res) => {
    try {
        if (!validarCorpo(req.body)) {
            return res.status(400).json({ error: 'Envie os dados do usuário no corpo da requisição.' });
        }

        const { nome, email, telefone } = req.body;

        if (typeof nome !== 'string' || !nome.trim()) {
            return res.status(400).json({ error: 'O campo "nome" é obrigatório.' });
        }

        if (nome.trim().length > 150) {
            return res.status(400).json({ error: 'O campo "nome" deve ter no máximo 150 caracteres.' });
        }

        const erroEmail = validarCampoOpcional(email, 'email', 150);
        if (erroEmail) return res.status(400).json({ error: erroEmail });

        const erroTelefone = validarCampoOpcional(telefone, 'telefone', 20);
        if (erroTelefone) return res.status(400).json({ error: erroTelefone });

        const user = new UserModel({
            nome: nome.trim(),
            email: normalizarTextoOpcional(email)?.toLowerCase() ?? null,
            telefone: normalizarTextoOpcional(telefone),
        });
        const data = await user.criar();

        return res.status(201).json({
            message: 'Usuário criado com sucesso.',
            data,
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao criar usuário:', error);
        return res.status(500).json({ error: 'Erro interno ao salvar o usuário.' });
    }
};

export const buscarTodos = async (req, res) => {
    try {
        const registros = await UserModel.buscarTodos(req.query);
        return res.status(200).json(registros);
    } catch (error) {
        console.error('Erro ao buscar usuários:', error);
        return res.status(500).json({ error: 'Erro ao buscar usuários.' });
    }
};

export const buscarPorId = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        const user = await UserModel.buscarPorId(id);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado.' });
        }

        return res.status(200).json({ data: user });
    } catch (error) {
        console.error('Erro ao buscar usuário:', error);
        return res.status(500).json({ error: 'Erro ao buscar usuário.' });
    }
};

export const atualizar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        if (!validarCorpo(req.body)) {
            return res.status(400).json({ error: 'Envie os campos que deseja atualizar.' });
        }

        const user = await UserModel.buscarPorId(id);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado para atualizar.' });
        }

        if (Object.hasOwn(req.body, 'nome')) {
            if (typeof req.body.nome !== 'string' || !req.body.nome.trim()) {
                return res.status(400).json({ error: 'O campo "nome" não pode ser vazio.' });
            }
            if (req.body.nome.trim().length > 150) {
                return res.status(400).json({ error: 'O campo "nome" deve ter no máximo 150 caracteres.' });
            }
            user.nome = req.body.nome.trim();
        }

        if (Object.hasOwn(req.body, 'email')) {
            const erroEmail = validarCampoOpcional(req.body.email, 'email', 150);
            if (erroEmail) return res.status(400).json({ error: erroEmail });
            user.email = normalizarTextoOpcional(req.body.email)?.toLowerCase() ?? null;
        }

        if (Object.hasOwn(req.body, 'telefone')) {
            const erroTelefone = validarCampoOpcional(req.body.telefone, 'telefone', 20);
            if (erroTelefone) return res.status(400).json({ error: erroTelefone });
            user.telefone = normalizarTextoOpcional(req.body.telefone);
        }

        const data = await user.atualizar();
        return res.status(200).json({
            message: `O usuário "${data.nome}" foi atualizado com sucesso.`,
            data,
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao atualizar usuário:', error);
        return res.status(500).json({ error: 'Erro ao atualizar usuário.' });
    }
};

export const deletar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        const user = await UserModel.buscarPorId(id);
        if (!user) {
            return res.status(404).json({ error: 'Usuário não encontrado para exclusão.' });
        }

        const deletado = await user.deletar();
        return res.status(200).json({
            message: `O usuário "${user.nome}" foi excluído com sucesso.`,
            deletado,
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao excluir usuário:', error);
        return res.status(500).json({ error: 'Erro ao excluir usuário.' });
    }
};
