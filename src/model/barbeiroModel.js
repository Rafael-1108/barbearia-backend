import { prisma } from '../lib/prisma.js';

export default class BarbeiroModel {
    constructor({
        id = null,
        barbeariaId,
        nome,
        ativo = true,
        email = null,
        telefone = null,
        descricao = null,
    } = {}) {
        this.id = id;
        this.barbeariaId = barbeariaId;
        this.nome = nome;
        this.ativo = ativo;
        this.email = email;
        this.telefone = telefone;
        this.descricao = descricao;
    }

    async criar() {
        return prisma.barbeiro.create({
            data: {
                barbeariaId: this.barbeariaId,
                nome: this.nome,
                ativo: this.ativo,
                email: this.email,
                telefone: this.telefone,
                descricao: this.descricao,
            },
        });
    }

    async atualizar() {
        return prisma.barbeiro.update({
            where: { id: this.id, barbeariaId: this.barbeariaId },
            data: {
                nome: this.nome,
                ativo: this.ativo,
                email: this.email,
                telefone: this.telefone,
                descricao: this.descricao,
            },
        });
    }

    async deletar() {
        return prisma.barbeiro.delete({
            where: { id: this.id, barbeariaId: this.barbeariaId },
        });
    }

    static async buscarTodos(barbeariaId, filtros = {}) {
        const where = { barbeariaId, ativo: true };

        if (typeof filtros.nome === 'string' && filtros.nome.trim()) {
            where.nome = {
                contains: filtros.nome.trim(),
                mode: 'insensitive',
            };
        }
        return prisma.barbeiro.findMany({
            where,
            orderBy: { nome: 'asc' },
        });
    }

    static async buscarPorId(barbeariaId, id) {
        return prisma.barbeiro.findFirst({
            where: { id, barbeariaId },
        });
    }
}
