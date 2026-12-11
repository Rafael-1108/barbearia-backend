import ServicoModel from '../model/servicoModel.js';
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

const validarDuracao = (valor) => (
    Number.isSafeInteger(valor) && valor > 0
);

const validarPreco = (valor) => (
    typeof valor === 'number' && Number.isFinite(valor) && valor >= 0
);

export const criar = async (req, res) => {
    try {
        if (!corpoValido(req.body)) {
            return res.status(400).json({ error: 'Envie os dados do serviço no corpo da requisição.' });
        }

        const { nome, descricao, duracaoMinutos, preco, ativo, barbeiroIds } = req.body;
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            return res.status(400).json({ error: 'Informe um nome com até 150 caracteres.' });
        }
        const erroDescricao = validarTextoOpcional(descricao, 'descricao', Infinity);
        if (erroDescricao) return res.status(400).json({ error: erroDescricao });
        if (!validarDuracao(duracaoMinutos)) {
            return res.status(400).json({ error: 'O campo "duracaoMinutos" deve ser um inteiro positivo.' });
        }
        if (!validarPreco(preco)) {
            return res.status(400).json({ error: 'O campo "preco" deve ser um número maior ou igual a zero.' });
        }
        if (ativo !== undefined && typeof ativo !== 'boolean') {
            return res.status(400).json({ error: 'O campo "ativo" deve ser booleano.' });
        }
        if (barbeiroIds !== undefined) {
            const erro = validarIds(barbeiroIds, 'barbeiroIds');
            if (erro) return res.status(400).json({ error: erro });
        }

        const servico = new ServicoModel({
            nome: nome.trim(),
            descricao: normalizarTexto(descricao),
            duracaoMinutos,
            preco,
            ativo: ativo ?? true,
            barbeiroIds: barbeiroIds ?? [],
        });

        return res.status(201).json({
            message: 'Serviço criado com sucesso.',
            data: await servico.criar(),
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao criar serviço:', error);
        return res.status(500).json({ error: 'Erro interno ao salvar o serviço.' });
    }
};

export const buscarTodos = async (req, res) => {
    try {
        return res.status(200).json(await ServicoModel.buscarTodos(req.query));
    } catch (error) {
        console.error('Erro ao buscar serviços:', error);
        return res.status(500).json({ error: 'Erro ao buscar serviços.' });
    }
};

export const buscarPorId = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        const servico = await ServicoModel.buscarPorId(id);
        if (!servico) {
            return res.status(404).json({ error: 'Serviço não encontrado.' });
        }
        return res.status(200).json({ data: servico });
    } catch (error) {
        console.error('Erro ao buscar serviço:', error);
        return res.status(500).json({ error: 'Erro ao buscar serviço.' });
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

        const atual = await ServicoModel.buscarPorId(id);
        if (!atual) {
            return res.status(404).json({ error: 'Serviço não encontrado para atualizar.' });
        }

        const body = req.body;
        const nome = Object.hasOwn(body, 'nome') ? body.nome : atual.nome;
        if (typeof nome !== 'string' || !nome.trim() || nome.trim().length > 150) {
            return res.status(400).json({ error: 'Informe um nome com até 150 caracteres.' });
        }

        const descricao = Object.hasOwn(body, 'descricao') ? body.descricao : atual.descricao;
        const erroDescricao = validarTextoOpcional(descricao, 'descricao', Infinity);
        if (erroDescricao) return res.status(400).json({ error: erroDescricao });

        const duracaoMinutos = Object.hasOwn(body, 'duracaoMinutos')
            ? body.duracaoMinutos
            : atual.duracaoMinutos;
        if (!validarDuracao(duracaoMinutos)) {
            return res.status(400).json({ error: 'O campo "duracaoMinutos" deve ser um inteiro positivo.' });
        }

        const preco = Object.hasOwn(body, 'preco') ? body.preco : Number(atual.preco);
        if (!validarPreco(preco)) {
            return res.status(400).json({ error: 'O campo "preco" deve ser um número maior ou igual a zero.' });
        }

        if (Object.hasOwn(body, 'ativo') && typeof body.ativo !== 'boolean') {
            return res.status(400).json({ error: 'O campo "ativo" deve ser booleano.' });
        }
        if (Object.hasOwn(body, 'barbeiroIds')) {
            const erro = validarIds(body.barbeiroIds, 'barbeiroIds');
            if (erro) return res.status(400).json({ error: erro });
        }

        const servico = new ServicoModel({
            id,
            nome: nome.trim(),
            descricao: normalizarTexto(descricao),
            duracaoMinutos,
            preco,
            ativo: Object.hasOwn(body, 'ativo') ? body.ativo : atual.ativo,
            barbeiroIds: Object.hasOwn(body, 'barbeiroIds') ? body.barbeiroIds : undefined,
        });
        const data = await servico.atualizar();

        return res.status(200).json({
            message: `O serviço "${data.nome}" foi atualizado com sucesso.`,
            data,
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao atualizar serviço:', error);
        return res.status(500).json({ error: 'Erro ao atualizar serviço.' });
    }
};

export const deletar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        const servico = await ServicoModel.buscarPorId(id);
        if (!servico) {
            return res.status(404).json({ error: 'Serviço não encontrado para exclusão.' });
        }

        await new ServicoModel({ id }).deletar();
        return res.status(200).json({
            message: `O serviço "${servico.nome}" foi excluído com sucesso.`,
            deletado: servico,
        });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao excluir serviço:', error);
        return res.status(500).json({ error: 'Erro ao excluir serviço.' });
    }
};
