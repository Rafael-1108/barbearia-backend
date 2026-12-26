import { prisma } from '../lib/prisma.js';

export default class BarbeariaModel {
    constructor({
        id = null,
        donoId,
        donoIdAtual,
        nome,
        fotoUrl = null,
        local = null,
        telefone = null,
    } = {}) {
        this.id = id;
        this.donoId = donoId;
        this.donoIdAtual = donoIdAtual === undefined ? donoId : donoIdAtual;
        this.nome = nome;
        this.fotoUrl = fotoUrl;
        this.local = local;
        this.telefone = telefone;
    }

    async criar() {
        return prisma.barbearia.create({
            data: {
                donoId: this.donoId,
                nome: this.nome,
                fotoUrl: this.fotoUrl,
                local: this.local,
                telefone: this.telefone,
            },
        });
    }

    async atualizar() {
        return prisma.barbearia.update({
            where: { id: this.id, donoId: this.donoIdAtual },
            data: {
                donoId: this.donoId,
                nome: this.nome,
                fotoUrl: this.fotoUrl,
                local: this.local,
                telefone: this.telefone,
            },
        });
    }

    async deletar() {
        return prisma.barbearia.delete({
            where: { id: this.id, donoId: this.donoId },
        });
    }

    static async buscarPorId(donoId, id) {
        return prisma.barbearia.findFirst({ where: { id, donoId } });
    }

    static async buscarPublicas() {
        return prisma.barbearia.findMany({
            select: { id: true, nome: true, fotoUrl: true, local: true, telefone: true },
            orderBy: { nome: 'asc' },
        });
    }

    static async buscarPublicaPorId(id) {
        return prisma.barbearia.findUnique({
            where: { id },
            select: { id: true, nome: true, fotoUrl: true, local: true, telefone: true },
        });
    }
}
