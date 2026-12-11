import { prisma } from '../lib/prisma.js';

const incluirBarbeiros = {
    barbeiros: {
        include: { barbeiro: true },
    },
};

export default class ServicoModel {
    constructor({
        id = null,
        nome,
        descricao = null,
        duracaoMinutos,
        preco,
        ativo = true,
        barbeiroIds,
    } = {}) {
        this.id = id;
        this.nome = nome;
        this.descricao = descricao;
        this.duracaoMinutos = duracaoMinutos;
        this.preco = preco;
        this.ativo = ativo;
        this.barbeiroIds = barbeiroIds;
    }

    async criar() {
        return prisma.servico.create({
            data: {
                nome: this.nome,
                descricao: this.descricao,
                duracaoMinutos: this.duracaoMinutos,
                preco: this.preco,
                ativo: this.ativo,
                barbeiros: {
                    create: (this.barbeiroIds ?? []).map((barbeiroId) => ({
                        barbeiro: { connect: { id: barbeiroId } },
                    })),
                },
            },
            include: incluirBarbeiros,
        });
    }

    async atualizar() {
        return prisma.$transaction(async (tx) => {
            if (this.barbeiroIds !== undefined) {
                await tx.barbeiroServico.deleteMany({
                    where: { servicoId: this.id },
                });

                if (this.barbeiroIds.length > 0) {
                    await tx.barbeiroServico.createMany({
                        data: this.barbeiroIds.map((barbeiroId) => ({
                            barbeiroId,
                            servicoId: this.id,
                        })),
                    });
                }
            }

            return tx.servico.update({
                where: { id: this.id },
                data: {
                    nome: this.nome,
                    descricao: this.descricao,
                    duracaoMinutos: this.duracaoMinutos,
                    preco: this.preco,
                    ativo: this.ativo,
                },
                include: incluirBarbeiros,
            });
        });
    }

    async deletar() {
        return prisma.servico.delete({ where: { id: this.id } });
    }

    static async buscarTodos(filtros = {}) {
        const where = {};

        if (typeof filtros.nome === 'string' && filtros.nome.trim()) {
            where.nome = {
                contains: filtros.nome.trim(),
                mode: 'insensitive',
            };
        }

        if (filtros.ativo === 'true' || filtros.ativo === 'false') {
            where.ativo = filtros.ativo === 'true';
        }

        return prisma.servico.findMany({
            where,
            include: incluirBarbeiros,
            orderBy: { nome: 'asc' },
        });
    }

    static async buscarPorId(id) {
        return prisma.servico.findUnique({
            where: { id },
            include: incluirBarbeiros,
        });
    }
}
