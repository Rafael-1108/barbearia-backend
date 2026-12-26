import { prisma } from '../lib/prisma.js';

export default class DisponibilidadeModel {
    constructor({
        id = null,
        barbeariaId,
        diaSemana,
        horaInicio,
        horaFim,
        intervaloMinutos = null,
        ativo = true,
    } = {}) {
        this.id = id;
        this.barbeariaId = barbeariaId;
        this.diaSemana = diaSemana;
        this.horaInicio = horaInicio;
        this.horaFim = horaFim;
        this.intervaloMinutos = intervaloMinutos;
        this.ativo = ativo;
    }

    async criar() {
        return prisma.disponibilidade.create({
            data: {
                barbeariaId: this.barbeariaId,
                diaSemana: this.diaSemana,
                horaInicio: this.horaInicio,
                horaFim: this.horaFim,
                intervaloMinutos: this.intervaloMinutos,
                ativo: this.ativo,
            },
        });
    }

    async atualizar() {
        return prisma.disponibilidade.update({
            where: { id: this.id, barbeariaId: this.barbeariaId },
            data: {
                diaSemana: this.diaSemana,
                horaInicio: this.horaInicio,
                horaFim: this.horaFim,
                intervaloMinutos: this.intervaloMinutos,
                ativo: this.ativo,
            },
        });
    }

    async deletar() {
        return prisma.disponibilidade.delete({
            where: { id: this.id, barbeariaId: this.barbeariaId },
        });
    }

    static async buscarTodos(barbeariaId) {
        return prisma.disponibilidade.findMany({
            where: { barbeariaId },
            orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }],
        });
    }

    static async buscarPorId(barbeariaId, id) {
        return prisma.disponibilidade.findFirst({ where: { id, barbeariaId } });
    }
}
