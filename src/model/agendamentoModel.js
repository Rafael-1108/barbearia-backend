import { prisma } from '../lib/prisma.js';

const incluirDetalhes = {
    usuario: { select: { id: true, nome: true, email: true, telefone: true } },
    barbearia: { select: { id: true, nome: true } },
    barbeiro: { select: { id: true, nome: true } },
};

const statusQueReservamHorario = ['PENDENTE', 'CONFIRMADO'];

function erroAgendamento(code, message) {
    return Object.assign(new Error(message), { code });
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
        usuarioId,
        barbeariaId,
        barbeiroId,
        dataHoraInicio,
        dataHoraFim,
        status,
        observacoes,
    } = {}) {
        this.id = id;
        this.usuarioId = usuarioId;
        this.barbeariaId = barbeariaId;
        this.barbeiroId = barbeiroId;
        this.dataHoraInicio = dataHoraInicio;
        this.dataHoraFim = dataHoraFim;
        this.status = status;
        this.observacoes = observacoes;
    }

    async criar() {
        return prisma.$transaction(async (tx) => {
            const status = this.status ?? 'PENDENTE';
            const barbeiro = await tx.barbeiro.findFirst({
                where: {
                    id: this.barbeiroId,
                    barbeariaId: this.barbeariaId,
                    ativo: true,
                },
                select: { id: true },
            });
            if (!barbeiro) {
                throw erroAgendamento('BARBEIRO_INDISPONIVEL', 'Barbeiro não encontrado, inativo ou de outra barbearia.');
            }

            if (statusQueReservamHorario.includes(status)) {
                await validarConflito(tx, {
                    barbeiroId: this.barbeiroId,
                    inicio: this.dataHoraInicio,
                    fim: this.dataHoraFim,
                });
            }

            return tx.agendamento.create({
                data: {
                    usuarioId: this.usuarioId,
                    barbeariaId: this.barbeariaId,
                    barbeiroId: this.barbeiroId,
                    dataHoraInicio: this.dataHoraInicio,
                    dataHoraFim: this.dataHoraFim,
                    status,
                    observacoes: this.observacoes,
                },
                include: incluirDetalhes,
            });
        });
    }

    async atualizar() {
        return prisma.$transaction(async (tx) => {
            const atual = await tx.agendamento.findUnique({ where: { id: this.id } });
            if (!atual) return null;

            const inicio = this.dataHoraInicio ?? atual.dataHoraInicio;
            const fim = this.dataHoraFim ?? atual.dataHoraFim;
            const status = this.status ?? atual.status;
            if (fim <= inicio) {
                throw erroAgendamento('INTERVALO_INVALIDO', 'O horário de fim deve ser posterior ao início.');
            }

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
                    ...(this.observacoes === undefined ? {} : { observacoes: this.observacoes }),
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
        if (Number.isSafeInteger(filtros.usuarioId)) where.usuarioId = filtros.usuarioId;
        if (Number.isSafeInteger(filtros.barbeariaId)) where.barbeariaId = filtros.barbeariaId;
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
