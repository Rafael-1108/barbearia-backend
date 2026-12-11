import AgendamentoModel from '../model/agendamentoModel.js';
import { tratarErroPrisma } from '../utils/prismaErrors.js';

const statusAgendamento = new Set([
    'PENDENTE',
    'CONFIRMADO',
    'CONCLUIDO',
    'CANCELADO',
    'NAO_COMPARECEU',
]);

const statusAgendamentoNovo = new Set(['PENDENTE', 'CONFIRMADO']);

const errosAgendamento = {
    USER_NAO_ENCONTRADO: [404, 'Usuário não encontrado.'],
    BARBEIRO_NAO_ENCONTRADO: [404, 'Barbeiro não encontrado.'],
    BARBEIRO_INATIVO: [409, 'Não é possível agendar com um barbeiro inativo.'],
    SERVICO_INDISPONIVEL: [400, 'Um ou mais serviços não existem ou estão inativos.'],
    SERVICO_NAO_OFERECIDO: [400, 'O barbeiro selecionado não oferece um ou mais serviços.'],
    HORARIO_INDISPONIVEL: [409, 'O barbeiro já possui um agendamento nesse horário.'],
};

const obterId = (valor) => {
    const id = Number(valor);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const corpoValido = (body) => (
    body !== null
    && typeof body === 'object'
    && !Array.isArray(body)
);

const obterDataHora = (valor) => {
    if (typeof valor !== 'string' || !valor.trim()) return null;
    const data = new Date(valor);
    return Number.isNaN(data.getTime()) ? null : data;
};

const validarIdsServico = (ids) => (
    Array.isArray(ids)
    && ids.length > 0
    && ids.every((id) => Number.isSafeInteger(id) && id > 0)
    && new Set(ids).size === ids.length
);

const validarObservacoes = (valor) => (
    valor === null
    || (typeof valor === 'string' && valor.length <= 2000)
);

const tratarErroAgendamento = (error, res) => {
    if (tratarErroPrisma(error, res)) return true;

    const resposta = errosAgendamento[error?.code];
    if (!resposta) return false;

    const [status, mensagem] = resposta;
    res.status(status).json({ error: mensagem });
    return true;
};

export const criar = async (req, res) => {
    try {
        if (!corpoValido(req.body)) {
            return res.status(400).json({ error: 'Envie os dados do agendamento no corpo da requisição.' });
        }

        const { userId, barbeiroId, dataHoraInicio, servicoIds, status, observacoes } = req.body;
        if (obterId(userId) === null || obterId(barbeiroId) === null) {
            return res.status(400).json({ error: 'Informe userId e barbeiroId como inteiros positivos.' });
        }

        const inicio = obterDataHora(dataHoraInicio);
        if (!inicio || inicio <= new Date()) {
            return res.status(400).json({ error: 'dataHoraInicio deve ser uma data futura válida.' });
        }
        if (!validarIdsServico(servicoIds)) {
            return res.status(400).json({ error: 'servicoIds deve conter IDs inteiros positivos, únicos e não vazios.' });
        }
        if (status !== undefined && !statusAgendamentoNovo.has(status)) {
            return res.status(400).json({ error: 'Um novo agendamento deve ter status PENDENTE ou CONFIRMADO.' });
        }
        if (observacoes !== undefined && !validarObservacoes(observacoes)) {
            return res.status(400).json({ error: 'observacoes deve ser texto de até 2000 caracteres ou null.' });
        }

        const agendamento = new AgendamentoModel({
            userId: obterId(userId),
            barbeiroId: obterId(barbeiroId),
            dataHoraInicio: inicio,
            servicoIds,
            status: status ?? 'PENDENTE',
            observacoes: typeof observacoes === 'string' ? observacoes.trim() : observacoes,
        });
        const data = await agendamento.criar();

        return res.status(201).json({
            message: 'Agendamento criado com sucesso.',
            data,
        });
    } catch (error) {
        if (tratarErroAgendamento(error, res)) return;
        console.error('Erro ao criar agendamento:', error);
        return res.status(500).json({ error: 'Erro interno ao salvar o agendamento.' });
    }
};

export const buscarTodos = async (req, res) => {
    try {
        const filtros = {};
        for (const campo of ['userId', 'barbeiroId']) {
            if (req.query[campo] !== undefined) {
                const id = obterId(req.query[campo]);
                if (id === null) {
                    return res.status(400).json({ error: `${campo} deve ser um inteiro positivo.` });
                }
                filtros[campo] = id;
            }
        }

        if (req.query.status !== undefined) {
            if (!statusAgendamento.has(req.query.status)) {
                return res.status(400).json({ error: 'Status de agendamento inválido.' });
            }
            filtros.status = req.query.status;
        }

        return res.status(200).json(await AgendamentoModel.buscarTodos(filtros));
    } catch (error) {
        console.error('Erro ao buscar agendamentos:', error);
        return res.status(500).json({ error: 'Erro ao buscar agendamentos.' });
    }
};

export const buscarPorId = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        const agendamento = await AgendamentoModel.buscarPorId(id);
        if (!agendamento) {
            return res.status(404).json({ error: 'Agendamento não encontrado.' });
        }
        return res.status(200).json({ data: agendamento });
    } catch (error) {
        console.error('Erro ao buscar agendamento:', error);
        return res.status(500).json({ error: 'Erro ao buscar agendamento.' });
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

        if (['userId', 'barbeiroId', 'servicoIds'].some((campo) => Object.hasOwn(req.body, campo))) {
            return res.status(400).json({
                error: 'Para trocar usuário, barbeiro ou serviços, cancele o agendamento e crie outro.',
            });
        }

        const atual = await AgendamentoModel.buscarPorId(id);
        if (!atual) {
            return res.status(404).json({ error: 'Agendamento não encontrado para atualizar.' });
        }

        if (Object.keys(req.body).length === 0) {
            return res.status(400).json({ error: 'Informe ao menos um campo para atualizar.' });
        }

        let dataHoraInicio;
        if (Object.hasOwn(req.body, 'dataHoraInicio')) {
            dataHoraInicio = obterDataHora(req.body.dataHoraInicio);
            if (!dataHoraInicio) {
                return res.status(400).json({ error: 'dataHoraInicio deve ser uma data válida.' });
            }
        }

        if (Object.hasOwn(req.body, 'status') && !statusAgendamento.has(req.body.status)) {
            return res.status(400).json({ error: 'Status de agendamento inválido.' });
        }
        if (
            Object.hasOwn(req.body, 'observacoes')
            && !validarObservacoes(req.body.observacoes)
        ) {
            return res.status(400).json({ error: 'observacoes deve ser texto de até 2000 caracteres ou null.' });
        }

        const status = req.body.status ?? atual.status;
        const inicio = dataHoraInicio ?? atual.dataHoraInicio;
        if (statusAgendamentoNovo.has(status) && inicio <= new Date()) {
            return res.status(400).json({ error: 'Agendamentos pendentes ou confirmados devem estar no futuro.' });
        }

        const agendamento = new AgendamentoModel({
            id,
            dataHoraInicio,
            status: req.body.status,
            observacoes: Object.hasOwn(req.body, 'observacoes')
                ? (typeof req.body.observacoes === 'string'
                    ? req.body.observacoes.trim()
                    : req.body.observacoes)
                : undefined,
        });
        const data = await agendamento.atualizar();

        return res.status(200).json({
            message: 'Agendamento atualizado com sucesso.',
            data,
        });
    } catch (error) {
        if (tratarErroAgendamento(error, res)) return;
        console.error('Erro ao atualizar agendamento:', error);
        return res.status(500).json({ error: 'Erro ao atualizar agendamento.' });
    }
};

export const deletar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'O ID deve ser um número inteiro positivo.' });
        }

        const agendamento = await AgendamentoModel.buscarPorId(id);
        if (!agendamento) {
            return res.status(404).json({ error: 'Agendamento não encontrado para exclusão.' });
        }

        await new AgendamentoModel({ id }).deletar();
        return res.status(200).json({
            message: 'Agendamento excluído com sucesso.',
            deletado: agendamento,
        });
    } catch (error) {
        if (tratarErroAgendamento(error, res)) return;
        console.error('Erro ao excluir agendamento:', error);
        return res.status(500).json({ error: 'Erro ao excluir agendamento.' });
    }
};
