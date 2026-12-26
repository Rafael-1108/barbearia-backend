import { prisma } from '../lib/prisma.js';

export default class UserModel {
    constructor({
        id = null,
        nome,
        email = null,
        telefone = null,
        clerkUserId = null,
        criadoEm,
        atualizadoEm,
    } = {}) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.telefone = telefone;
        this.clerkUserId = clerkUserId;
        this.criadoEm = criadoEm;
        this.atualizadoEm = atualizadoEm;
    }

    async criar() {
        return prisma.usuario.create({
            data: {
                nome: this.nome,
                email: this.email,
                telefone: this.telefone,
                ...(this.clerkUserId ? { clerkUserId: this.clerkUserId } : {}),
            },
        });
    }

    async atualizar() {
        return prisma.usuario.update({
            where: { id: this.id },
            data: {
                nome: this.nome,
                email: this.email,
                telefone: this.telefone,
                ...(this.clerkUserId ? { clerkUserId: this.clerkUserId } : {}),
            },
        });
    }

    async deletar() {
        return prisma.usuario.delete({ where: { id: this.id } });
    }

    static async buscarTodos(filtros = {}) {
        const where = {};

        for (const campo of ['nome', 'email', 'telefone']) {
            if (typeof filtros[campo] === 'string' && filtros[campo].trim()) {
                where[campo] = {
                    contains: filtros[campo].trim(),
                    mode: 'insensitive',
                };
            }
        }

        return prisma.usuario.findMany({
            where,
            orderBy: { nome: 'asc' },
        });
    }

    static async buscarPorId(id) {
        const data = await prisma.usuario.findUnique({ where: { id } });
        return data ? new UserModel(data) : null;
    }

}
