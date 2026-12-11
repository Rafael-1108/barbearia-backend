import BarbeiroModel from '../model/barbeiroModel.js';
import { tratarErroPrisma } from '../utils/prismaErrors.js';

const obterId = (valor) => {
    const id = Number(valor);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const corpoValido = (body) => (
    body !== null
    && typeof body === 'object'
    && !Array.isArray(body)
);

const validarTextoOpcional = (valor, campo, limite) => {
    if (valor !== undefined && valor !== null && typeof valor !== 'string') {
        return `O campo "${campo}" deve ser texto.`;
    }
    if (typeof valor === 'string' && valor.trim().length > limite) {
        return `O campo "${campo}" deve ter no máximo ${limite} caracteres.`;
    }
    return null;
};

const normalizarTexto = (valor) => (
    valor === undefined || valor === null ? null : valor.trim() || null
);

const validarIds = (ids, campo) => {
    if (
        !Array.isArray(ids)
        || ids.some((id) => !Number.isSafeInteger(id) || id <= 0)
        || new Set(ids).size !== ids.length
    ) {
        return `O campo "${campo}" deve ser uma lista de IDs inteiros positivos e sem repetição.`;
    }
    return null;
};

export const criar = async (req, res) => {
    try {
        if (!corpoValido(req.body)) {
            return res.status(400).json({ error: 'Envie os dados do barbeiro no corpo da requisição.' });
        }

        const { nome, email, telefone, descricao, ativo, servicoIds } = req.body;
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            return res.status(400).json({ error: 'Informe um nome com até 150 caracteres.' });
        }

        for (const [valor, campo, limite] of [
            [email, 'email', 150],
            [telefone, 'telefone', 20],
            [descricao, 'descricao', Infinity],
        ]) {
            const erro = validarTextoOpcional(valor, campo, limite);
            if (erro) return res.status(400).json({ error: erro });
        }

        if (ativo !== undefined && typeof ativo !== 'boolean') {
            return res.status(400).json({ error: 'O campo "ativo" deve ser booleano.' });
        }
        if (servicoIds !== undefined) {
            const erro = validarIds(servicoIds, 'servicoIds');
            if (erro) return res.status(400).json({ error: erro });
        }

        const barbeiro = new BarbeiroModel({
            nome: nome.trim(),
            email: normalizarTexto(email)?.toLowerCase() ?? null,
            telefone: normalizarTexto(telefone),
            descricao: normalizarTexto(descricao),
            ativo: ativo ?? true,
            servicoIds: servicoIds ?? [],
        });

        return res.status(201).json({
            message: 'Barbeiro criado com sucesso.',
            data: await barbeiro.criar(),
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao criar barbeiro:', error);
        return res.status(500).json({ error: 'Erro interno ao salvar o barbeiro.' });
    }
};

export const buscarTodos = async (req, res) => {
    try {
        return res.status(200).json(await BarbeiroModel.buscarTodos(req.query));
    } catch (error) {
        console.error('Erro ao buscar barbeiros:', error);
        return res.status(500).json({ error: 'Erro ao buscar barbeiros.' });
    }
};

export const buscarPorId = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        const barbeiro = await BarbeiroModel.buscarPorId(id);
        if (!barbeiro) {
            return res.status(404).json({ error: 'Barbeiro não encontrado.' });
        }
        return res.status(200).json({ data: barbeiro });
    } catch (error) {
        console.error('Erro ao buscar barbeiro:', error);
        return res.status(500).json({ error: 'Erro ao buscar barbeiro.' });
    }
};

export const atualizar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }
        if (!corpoValido(req.body)) {
            return res.status(400).json({ error: 'Envie os campos que deseja atualizar.' });
        }

        const atual = await BarbeiroModel.buscarPorId(id);
        if (!atual) {
            return res.status(404).json({ error: 'Barbeiro não encontrado para atualizar.' });
        }

        const body = req.body;
        const nome = Object.hasOwn(body, 'nome') ? body.nome : atual.nome;
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            return res.status(400).json({ error: 'Informe um nome com até 150 caracteres.' });
        }

        const campos = {};
        for (const [campo, limite] of [
            ['email', 150],
            ['telefone', 20],
            ['descricao', Infinity],
        ]) {
            const valor = Object.hasOwn(body, campo) ? body[campo] : atual[campo];
            const erro = validarTextoOpcional(valor, campo, limite);
            if (erro) return res.status(400).json({ error: erro });
            campos[campo] = normalizarTexto(valor);
        }

        if (Object.hasOwn(body, 'ativo') && typeof body.ativo !== 'boolean') {
            return res.status(400).json({ error: 'O campo "ativo" deve ser booleano.' });
        }
        if (Object.hasOwn(body, 'servicoIds')) {
            const erro = validarIds(body.servicoIds, 'servicoIds');
            if (erro) return res.status(400).json({ error: erro });
        }

        const barbeiro = new BarbeiroModel({
            id,
            nome: nome.trim(),
            email: campos.email?.toLowerCase() ?? null,
            telefone: campos.telefone,
            descricao: campos.descricao,
            ativo: Object.hasOwn(body, 'ativo') ? body.ativo : atual.ativo,
            servicoIds: Object.hasOwn(body, 'servicoIds') ? body.servicoIds : undefined,
        });
        const data = await barbeiro.atualizar();

        return res.status(200).json({
            message: `O barbeiro "${data.nome}" foi atualizado com sucesso.`,
            data,
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao atualizar barbeiro:', error);
        return res.status(500).json({ error: 'Erro ao atualizar barbeiro.' });
    }
};

export const deletar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        const barbeiro = await BarbeiroModel.buscarPorId(id);
        if (!barbeiro) {
            return res.status(404).json({ error: 'Barbeiro não encontrado para exclusão.' });
        }

        await new BarbeiroModel({ id }).deletar();
        return res.status(200).json({
            message: `O barbeiro "${barbeiro.nome}" foi excluído com sucesso.`,
            deletado: barbeiro,
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao excluir barbeiro:', error);
        return res.status(500).json({ error: 'Erro ao excluir barbeiro.' });
    }
};
