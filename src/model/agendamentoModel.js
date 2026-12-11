import { prisma } from '../lib/prisma.js';

const incluirDetalhes = {
    user: true,
    barbeiro: true,
    servicos: {
        include: { servico: true },
    },
};

const statusQueReservamHorario = ['PENDENTE', 'CONFIRMADO'];

function erroAgendamento(code, message) {
    return Object.assign(new Error(message), { code });
}

async function obterServicosDisponiveis(tx, barbeiroId, servicoIds) {
    const barbeiro = await tx.barbeiro.findUnique({
        where: { id: barbeiroId },
        select: {
            id: true,
            ativo: true,
            servicos: { select: { servicoId: true } },
        },
    });

    if (!barbeiro) {
        throw erroAgendamento('BARBEIRO_NAO_ENCONTRADO', 'Barbeiro não encontrado.');
    }
    if (!barbeiro.ativo) {
        throw erroAgendamento('BARBEIRO_INATIVO', 'Não é possível agendar com um barbeiro inativo.');
    }

    const servicos = await tx.servico.findMany({
        where: {
            id: { in: servicoIds },
            ativo: true,
        },
    });

    if (servicos.length !== servicoIds.length) {
        throw erroAgendamento('SERVICO_INDISPONIVEL', 'Um ou mais serviços não existem ou estão inativos.');
    }

    const idsOferecidos = new Set(barbeiro.servicos.map(({ servicoId }) => servicoId));
    if (servicoIds.some((servicoId) => !idsOferecidos.has(servicoId))) {
        throw erroAgendamento('SERVICO_NAO_OFERECIDO', 'O barbeiro selecionado não oferece um ou mais serviços.');
    }

    return servicos;
}

async function validarConflito(tx, { id, barbeiroId, inicio, fim }) {
    const conflito = await tx.agendamento.findFirst({
        where: {
            ...(id === undefined ? {} : { id: { not: id } }),
            barbeiroId,
            status: { in: statusQueReservamHorario },
            dataHoraInicio: { lt: fim },
            dataHoraFim: { gt: inicio },
        },
        select: { id: true },
    });

    if (conflito) {
        throw erroAgendamento('HORARIO_INDISPONIVEL', 'O barbeiro já possui um agendamento nesse horário.');
    }
}

export default class AgendamentoModel {
    constructor({
        id = null,
        userId,
        barbeiroId,
        dataHoraInicio,
        servicoIds,
        status,
        observacoes,
    } = {}) {
        this.id = id;
        this.userId = userId;
        this.barbeiroId = barbeiroId;
        this.dataHoraInicio = dataHoraInicio;
        this.servicoIds = servicoIds;
        this.status = status;
        this.observacoes = observacoes;
    }

    async criar() {
        return prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({
                where: { id: this.userId },
                select: { id: true },
            });
            if (!user) {
                throw erroAgendamento('USER_NAO_ENCONTRADO', 'Usuário não encontrado.');
            }

            const servicos = await obterServicosDisponiveis(
                tx,
                this.barbeiroId,
                this.servicoIds,
            );
            const duracaoTotal = servicos.reduce(
                (total, servico) => total + servico.duracaoMinutos,
                0,
            );
            const dataHoraFim = new Date(
                this.dataHoraInicio.getTime() + duracaoTotal * 60_000,
            );

            if (statusQueReservamHorario.includes(this.status)) {
                await validarConflito(tx, {
                    barbeiroId: this.barbeiroId,
                    inicio: this.dataHoraInicio,
                    fim: dataHoraFim,
                });
            }

            return tx.agendamento.create({
                data: {
                    userId: this.userId,
                    barbeiroId: this.barbeiroId,
                    dataHoraInicio: this.dataHoraInicio,
                    dataHoraFim,
                    status: this.status,
                    observacoes: this.observacoes,
                    canceladoEm: this.status === 'CANCELADO' ? new Date() : null,
                    servicos: {
                        create: servicos.map((servico) => ({
                            precoNoAgendamento: servico.preco,
                            duracaoNoAgendamentoMinutos: servico.duracaoMinutos,
                            servico: { connect: { id: servico.id } },
                        })),
                    },
                },
                include: incluirDetalhes,
            });
        });
    }

    async atualizar() {
        return prisma.$transaction(async (tx) => {
            const atual = await tx.agendamento.findUnique({
                where: { id: this.id },
                include: { servicos: true },
            });
            if (!atual) return null;

            const inicio = this.dataHoraInicio ?? atual.dataHoraInicio;
            const duracaoTotal = atual.servicos.reduce(
                (total, servico) => total + servico.duracaoNoAgendamentoMinutos,
                0,
            );
            const fim = new Date(inicio.getTime() + duracaoTotal * 60_000);
            const status = this.status ?? atual.status;

            if (statusQueReservamHorario.includes(status)) {
                await validarConflito(tx, {
                    id: this.id,
                    barbeiroId: atual.barbeiroId,
                    inicio,
                    fim,
                });
            }

            return tx.agendamento.update({
                where: { id: this.id },
                data: {
                    dataHoraInicio: inicio,
                    dataHoraFim: fim,
                    status,
                    ...(this.observacoes === undefined
                        ? {}
                        : { observacoes: this.observacoes }),
                    canceladoEm: status === 'CANCELADO'
                        ? atual.canceladoEm ?? new Date()
                        : null,
                },
                include: incluirDetalhes,
            });
        });
    }

    async deletar() {
        return prisma.agendamento.delete({ where: { id: this.id } });
    }

    static async buscarTodos(filtros = {}) {
        const where = {};

        if (Number.isSafeInteger(filtros.userId)) where.userId = filtros.userId;
        if (Number.isSafeInteger(filtros.barbeiroId)) where.barbeiroId = filtros.barbeiroId;
        if (filtros.status) where.status = filtros.status;

        return prisma.agendamento.findMany({
            where,
            include: incluirDetalhes,
            orderBy: { dataHoraInicio: 'asc' },
        });
    }

    static async buscarPorId(id) {
        return prisma.agendamento.findUnique({
            where: { id },
            include: incluirDetalhes,
        });
    }
}
