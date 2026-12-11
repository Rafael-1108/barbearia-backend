import { prisma } from '../lib/prisma.js';

const incluirServicos = {
    servicos: {
        include: { servico: true },
    },
};

export default class BarbeiroModel {
    constructor({
        id = null,
        nome,
        email = null,
        telefone = null,
        descricao = null,
        ativo = true,
        servicoIds,
    } = {}) {
        this.id = id;
        this.nome = nome;
        this.email = email;
        this.telefone = telefone;
        this.descricao = descricao;
        this.ativo = ativo;
        this.servicoIds = servicoIds;
    }

    async criar() {
        return prisma.barbeiro.create({
            data: {
                nome: this.nome,
                email: this.email,
                telefone: this.telefone,
                descricao: this.descricao,
                ativo: this.ativo,
                servicos: {
                    create: (this.servicoIds ?? []).map((servicoId) => ({
                        servico: { connect: { id: servicoId } },
                    })),
                },
            },
            include: incluirServicos,
        });
    }

    async atualizar() {
        return prisma.$transaction(async (tx) => {
            if (this.servicoIds !== undefined) {
                await tx.barbeiroServico.deleteMany({
                    where: { barbeiroId: this.id },
                });

                if (this.servicoIds.length > 0) {
                    await tx.barbeiroServico.createMany({
                        data: this.servicoIds.map((servicoId) => ({
                            barbeiroId: this.id,
                            servicoId,
                        })),
                    });
                }
            }

            return tx.barbeiro.update({
                where: { id: this.id },
                data: {
                    nome: this.nome,
                    email: this.email,
                    telefone: this.telefone,
                    descricao: this.descricao,
                    ativo: this.ativo,
                },
                include: incluirServicos,
            });
        });
    }

    async deletar() {
        return prisma.barbeiro.delete({ where: { id: this.id } });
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

        if (filtros.ativo === 'true' || filtros.ativo === 'false') {
            where.ativo = filtros.ativo === 'true';
        }

        return prisma.barbeiro.findMany({
            where,
            include: incluirServicos,
            orderBy: { nome: 'asc' },
        });
    }

    static async buscarPorId(id) {
        return prisma.barbeiro.findUnique({
            where: { id },
            include: incluirServicos,
        });
    }
}
