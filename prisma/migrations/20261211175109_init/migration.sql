-- CreateEnum
CREATE TYPE "StatusAgendamento" AS ENUM ('PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'NAO_COMPARECEU');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "email" VARCHAR(150),
    "telefone" VARCHAR(20),
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "barbeiros" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "email" VARCHAR(150),
    "telefone" VARCHAR(20),
    "descricao" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "barbeiros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "servicos" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "descricao" TEXT,
    "duracaoMinutos" INTEGER NOT NULL,
    "preco" DECIMAL(10,2) NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "servicos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "barbeiros_servicos" (
    "barbeiroId" INTEGER NOT NULL,
    "servicoId" INTEGER NOT NULL,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barbeiros_servicos_pkey" PRIMARY KEY ("barbeiroId","servicoId")
);

-- CreateTable
CREATE TABLE "agendamentos" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "barbeiroId" INTEGER NOT NULL,
    "dataHoraInicio" TIMESTAMPTZ(3) NOT NULL,
    "dataHoraFim" TIMESTAMPTZ(3) NOT NULL,
    "status" "StatusAgendamento" NOT NULL DEFAULT 'PENDENTE',
    "observacoes" TEXT,
    "canceladoEm" TIMESTAMPTZ(3),
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "agendamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agendamentos_servicos" (
    "id" SERIAL NOT NULL,
    "agendamentoId" INTEGER NOT NULL,
    "servicoId" INTEGER NOT NULL,
    "precoNoAgendamento" DECIMAL(10,2) NOT NULL,
    "duracaoNoAgendamentoMinutos" INTEGER NOT NULL,

    CONSTRAINT "agendamentos_servicos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_telefone_key" ON "users"("telefone");

-- CreateIndex
CREATE INDEX "users_nome_idx" ON "users"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "barbeiros_email_key" ON "barbeiros"("email");

-- CreateIndex
CREATE UNIQUE INDEX "barbeiros_telefone_key" ON "barbeiros"("telefone");

-- CreateIndex
CREATE INDEX "barbeiros_nome_idx" ON "barbeiros"("nome");

-- CreateIndex
CREATE INDEX "barbeiros_ativo_idx" ON "barbeiros"("ativo");

-- CreateIndex
CREATE UNIQUE INDEX "servicos_nome_key" ON "servicos"("nome");

-- CreateIndex
CREATE INDEX "servicos_ativo_idx" ON "servicos"("ativo");

-- CreateIndex
CREATE INDEX "barbeiros_servicos_servicoId_idx" ON "barbeiros_servicos"("servicoId");

-- CreateIndex
CREATE INDEX "agendamentos_barbeiroId_dataHoraInicio_idx" ON "agendamentos"("barbeiroId", "dataHoraInicio");

-- CreateIndex
CREATE INDEX "agendamentos_userId_dataHoraInicio_idx" ON "agendamentos"("userId", "dataHoraInicio");

-- CreateIndex
CREATE INDEX "agendamentos_status_dataHoraInicio_idx" ON "agendamentos"("status", "dataHoraInicio");

-- CreateIndex
CREATE INDEX "agendamentos_servicos_servicoId_idx" ON "agendamentos_servicos"("servicoId");

-- CreateIndex
CREATE UNIQUE INDEX "agendamentos_servicos_agendamentoId_servicoId_key" ON "agendamentos_servicos"("agendamentoId", "servicoId");

-- AddForeignKey
ALTER TABLE "barbeiros_servicos" ADD CONSTRAINT "barbeiros_servicos_barbeiroId_fkey" FOREIGN KEY ("barbeiroId") REFERENCES "barbeiros"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "barbeiros_servicos" ADD CONSTRAINT "barbeiros_servicos_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "servicos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamentos" ADD CONSTRAINT "agendamentos_barbeiroId_fkey" FOREIGN KEY ("barbeiroId") REFERENCES "barbeiros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamentos_servicos" ADD CONSTRAINT "agendamentos_servicos_agendamentoId_fkey" FOREIGN KEY ("agendamentoId") REFERENCES "agendamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamentos_servicos" ADD CONSTRAINT "agendamentos_servicos_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "servicos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
