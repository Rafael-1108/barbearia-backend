import AgendamentoModel from '../model/agendamentoModel.js';
import { prisma } from '../lib/prisma.js';
import { tratarErroPrisma } from '../utils/prismaErrors.js';

const statusAgendamento = new Set([
    'PENDENTE',
    'CONFIRMADO',
    'CONCLUIDO',
    'CANCELADO',
    'NAO_COMPARECEU',
]);
const statusQueReservamHorario = new Set(['PENDENTE', 'CONFIRMADO']);

const obterId = (valor) => {
    const id = Number(valor);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const obterDataHora = (valor) => {
    if (typeof valor !== 'string' || !valor.trim()) return null;
    const data = new Date(valor);
    return Number.isNaN(data.getTime()) ? null : data;
};

const corpoValido = (body) => (
    body !== null && typeof body === 'object' && !Array.isArray(body)
);

const tratarErroAgendamento = (error, res) => {
    if (tratarErroPrisma(error, res)) return true;

    const respostas = {
        BARBEIRO_INDISPONIVEL: [400, 'O barbeiro não existe, está inativo ou pertence a outra barbearia.'],
        HORARIO_INDISPONIVEL: [409, 'O barbeiro já possui um agendamento nesse horário.'],
        INTERVALO_INVALIDO: [400, 'O horário de fim deve ser posterior ao início.'],
    };
    const resposta = respostas[error?.code];
    if (!resposta) return false;
    res.status(resposta[0]).json({ error: resposta[1] });
    return true;
};

const podeAcessar = async (req, agendamento) => {
    if (
        agendamento.usuarioId === req.usuario.id
        || req.clerkUsuario.publicMetadata?.role === 'admin'
    ) return true;

    const barbearia = await prisma.barbearia.findUnique({
        where: { id: agendamento.barbeariaId },
        select: { donoId: true },
    });
    return barbearia?.donoId === req.usuario.id;
};

export const criar = async (req, res) => {
    try {
        if (!corpoValido(req.body)) {
            return res.status(400).json({ error: 'Envie os dados do agendamento.' });
        }
        const { barbeariaId, barbeiroId, dataHoraInicio, dataHoraFim, status, observacoes } = req.body;
        if (obterId(barbeariaId) === null || obterId(barbeiroId) === null) {
            return res.status(400).json({ error: 'Informe barbeariaId e barbeiroId como inteiros positivos.' });
        }

        const inicio = obterDataHora(dataHoraInicio);
        const fim = obterDataHora(dataHoraFim);
        if (!inicio || !fim || inicio <= new Date() || fim <= inicio) {
            return res.status(400).json({
                error: 'Informe dataHoraInicio futura e dataHoraFim posterior ao início.',
            });
        }
        if (status !== undefined && !statusQueReservamHorario.has(status)) {
            return res.status(400).json({ error: 'Um novo agendamento deve ser PENDENTE ou CONFIRMADO.' });
        }
        if (
            observacoes !== undefined
            && observacoes !== null
            && (typeof observacoes !== 'string' || observacoes.length > 2000)
        ) {
            return res.status(400).json({ error: 'observacoes deve ter até 2000 caracteres ou ser null.' });
        }

        const data = await new AgendamentoModel({
            usuarioId: req.usuario.id,
            barbeariaId: obterId(barbeariaId),
            barbeiroId: obterId(barbeiroId),
            dataHoraInicio: inicio,
            dataHoraFim: fim,
            status: status ?? 'PENDENTE',
            observacoes: typeof observacoes === 'string' ? observacoes.trim() : observacoes,
        }).criar();
        return res.status(201).json({ message: 'Agendamento criado com sucesso.', data });
    } catch (error) {
        if (tratarErroAgendamento(error, res)) return;
        console.error('Erro ao criar agendamento:', error);
        return res.status(500).json({ error: 'Erro ao criar agendamento.' });
    }
};

export const buscarTodos = async (req, res) => {
    try {
        const filtros = { usuarioId: req.usuario.id };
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

export const buscarDaBarbearia = async (req, res) => {
    try {
        return res.status(200).json(
            await AgendamentoModel.buscarTodos({ barbeariaId: req.barbeariaId }),
        );
    } catch (error) {
        console.error('Erro ao buscar agendamentos da barbearia:', error);
        return res.status(500).json({ error: 'Erro ao buscar agendamentos.' });
    }
};

export const buscarPorId = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) return res.status(400).json({ error: 'ID de agendamento inválido.' });

        const data = await AgendamentoModel.buscarPorId(id);
        if (!data) return res.status(404).json({ error: 'Agendamento não encontrado.' });
        if (!await podeAcessar(req, data)) {
            return res.status(403).json({ error: 'Você não tem acesso a este agendamento.' });
        }
        return res.status(200).json({ data });
    } catch (error) {
        console.error('Erro ao buscar agendamento:', error);
        return res.status(500).json({ error: 'Erro ao buscar agendamento.' });
    }
};

export const atualizar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) return res.status(400).json({ error: 'ID de agendamento inválido.' });
        if (!corpoValido(req.body)) {
            return res.status(400).json({ error: 'Envie os campos que deseja atualizar.' });
        }
        const atual = await AgendamentoModel.buscarPorId(id);
        if (!atual) return res.status(404).json({ error: 'Agendamento não encontrado.' });
        if (!await podeAcessar(req, atual)) {
            return res.status(403).json({ error: 'Você não tem acesso a este agendamento.' });
        }
        if (Object.keys(req.body).length === 0) {
            return res.status(400).json({ error: 'Informe ao menos um campo para atualizar.' });
        }
        if (['usuarioId', 'barbeariaId', 'barbeiroId'].some((campo) => Object.hasOwn(req.body, campo))) {
            return res.status(400).json({ error: 'Não é possível alterar usuário, barbearia ou barbeiro da reserva.' });
        }
        if (
            Object.hasOwn(req.body, 'dataHoraInicio')
            !== Object.hasOwn(req.body, 'dataHoraFim')
        ) {
            return res.status(400).json({
                error: 'Para alterar o horário, informe dataHoraInicio e dataHoraFim.',
            });
        }

        const dataHoraInicio = Object.hasOwn(req.body, 'dataHoraInicio')
            ? obterDataHora(req.body.dataHoraInicio)
            : undefined;
        const dataHoraFim = Object.hasOwn(req.body, 'dataHoraFim')
            ? obterDataHora(req.body.dataHoraFim)
            : undefined;
        if (Object.hasOwn(req.body, 'dataHoraInicio') && !dataHoraInicio) {
            return res.status(400).json({ error: 'dataHoraInicio deve ser uma data válida.' });
        }
        if (Object.hasOwn(req.body, 'dataHoraFim') && !dataHoraFim) {
            return res.status(400).json({ error: 'dataHoraFim deve ser uma data válida.' });
        }
        if (Object.hasOwn(req.body, 'status') && !statusAgendamento.has(req.body.status)) {
            return res.status(400).json({ error: 'Status de agendamento inválido.' });
        }
        if (
            Object.hasOwn(req.body, 'observacoes')
            && req.body.observacoes !== null
            && (typeof req.body.observacoes !== 'string' || req.body.observacoes.length > 2000)
        ) {
            return res.status(400).json({ error: 'observacoes deve ter até 2000 caracteres ou ser null.' });
        }

        const status = req.body.status ?? atual.status;
        const inicio = dataHoraInicio ?? atual.dataHoraInicio;
        const fim = dataHoraFim ?? atual.dataHoraFim;
        if (statusQueReservamHorario.has(status) && inicio <= new Date()) {
            return res.status(400).json({ error: 'Agendamentos pendentes ou confirmados devem estar no futuro.' });
        }
        if (fim <= inicio) {
            return res.status(400).json({ error: 'dataHoraFim deve ser posterior a dataHoraInicio.' });
        }

        const data = await new AgendamentoModel({
            id,
            dataHoraInicio,
            dataHoraFim,
            status: req.body.status,
            observacoes: Object.hasOwn(req.body, 'observacoes')
                ? (typeof req.body.observacoes === 'string'
                    ? req.body.observacoes.trim()
                    : req.body.observacoes)
                : undefined,
        }).atualizar();
        return res.status(200).json({ message: 'Agendamento atualizado com sucesso.', data });
    } catch (error) {
        if (tratarErroAgendamento(error, res)) return;
        console.error('Erro ao atualizar agendamento:', error);
        return res.status(500).json({ error: 'Erro ao atualizar agendamento.' });
    }
};

export const deletar = async (req, res) => {
    try {
        const id = obterId(req.params.id);
        if (id === null) return res.status(400).json({ error: 'ID de agendamento inválido.' });
        const agendamento = await AgendamentoModel.buscarPorId(id);
        if (!agendamento) return res.status(404).json({ error: 'Agendamento não encontrado.' });
        if (!await podeAcessar(req, agendamento)) {
            return res.status(403).json({ error: 'Você não tem acesso a este agendamento.' });
        }

        await new AgendamentoModel({ id }).deletar();
        return res.status(200).json({ message: 'Agendamento excluído com sucesso.', deletado: agendamento });
    } catch (error) {
        if (tratarErroPrisma(error, res)) return;
        console.error('Erro ao excluir agendamento:', error);
        return res.status(500).json({ error: 'Erro ao excluir agendamento.' });
    }
};
