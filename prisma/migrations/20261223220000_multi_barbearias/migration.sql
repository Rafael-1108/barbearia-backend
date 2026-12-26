BEGIN;

ALTER TABLE "agendamentos" DROP CONSTRAINT "agendamentos_userId_fkey";
ALTER TABLE "agendamentos" DROP CONSTRAINT "agendamentos_barbeiroId_fkey";

ALTER TABLE "users" RENAME TO "usuarios";
ALTER TABLE "usuarios" RENAME CONSTRAINT "users_pkey" TO "usuarios_pkey";
ALTER SEQUENCE "users_id_seq" RENAME TO "usuarios_id_seq";
ALTER INDEX "users_email_key" RENAME TO "usuarios_email_key";
ALTER INDEX "users_telefone_key" RENAME TO "usuarios_telefone_key";
ALTER INDEX "users_nome_idx" RENAME TO "usuarios_nome_idx";
ALTER TABLE "usuarios" ADD COLUMN "clerk_user_id" VARCHAR(255);
CREATE UNIQUE INDEX "usuarios_clerk_user_id_key" ON "usuarios"("clerk_user_id");

CREATE TABLE "barbearias" (
    "id" SERIAL NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "foto_url" TEXT,
    "local" TEXT,
    "telefone" VARCHAR(20),
    "dono_id" INTEGER,
    "criadoEm" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "barbearias_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "barbearias_dono_id_idx" ON "barbearias"("dono_id");

INSERT INTO "barbearias" ("nome", "atualizadoEm")
VALUES ('Barbearia migrada', CURRENT_TIMESTAMP);

ALTER TABLE "barbeiros" ADD COLUMN "barbearia_id" INTEGER;
UPDATE "barbeiros"
SET "barbearia_id" = (SELECT "id" FROM "barbearias" WHERE "nome" = 'Barbearia migrada' ORDER BY "id" LIMIT 1);
ALTER TABLE "barbeiros" ALTER COLUMN "barbearia_id" SET NOT NULL;
DROP INDEX "barbeiros_email_key";
DROP INDEX "barbeiros_telefone_key";
DROP INDEX "barbeiros_nome_idx";
CREATE INDEX "barbeiros_barbearia_id_nome_idx" ON "barbeiros"("barbearia_id", "nome");

ALTER TABLE "agendamentos" RENAME COLUMN "userId" TO "usuario_id";
ALTER TABLE "agendamentos" RENAME COLUMN "barbeiroId" TO "barbeiro_id";
ALTER TABLE "agendamentos" RENAME COLUMN "dataHoraInicio" TO "data_hora_inicio";
ALTER TABLE "agendamentos" RENAME COLUMN "dataHoraFim" TO "data_hora_fim";
ALTER TABLE "agendamentos" ADD COLUMN "barbearia_id" INTEGER;
UPDATE "agendamentos" AS "agendamento"
SET "barbearia_id" = "barbeiro"."barbearia_id"
FROM "barbeiros" AS "barbeiro"
WHERE "agendamento"."barbeiro_id" = "barbeiro"."id";
ALTER TABLE "agendamentos" ALTER COLUMN "barbearia_id" SET NOT NULL;

DROP INDEX "agendamentos_barbeiroId_dataHoraInicio_idx";
DROP INDEX "agendamentos_userId_dataHoraInicio_idx";
DROP INDEX "agendamentos_status_dataHoraInicio_idx";
CREATE INDEX "agendamentos_barbeiro_id_data_hora_inicio_idx"
    ON "agendamentos"("barbeiro_id", "data_hora_inicio");
CREATE INDEX "agendamentos_usuario_id_data_hora_inicio_idx"
    ON "agendamentos"("usuario_id", "data_hora_inicio");
CREATE INDEX "agendamentos_barbearia_id_data_hora_inicio_idx"
    ON "agendamentos"("barbearia_id", "data_hora_inicio");
CREATE INDEX "agendamentos_status_data_hora_inicio_idx"
    ON "agendamentos"("status", "data_hora_inicio");

CREATE TABLE "disponibilidades" (
    "id" SERIAL NOT NULL,
    "barbearia_id" INTEGER NOT NULL,
    "dia_semana" INTEGER NOT NULL,
    "hora_inicio" TIME(0) NOT NULL,
    "hora_fim" TIME(0) NOT NULL,
    "intervalo_minutos" INTEGER,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "disponibilidades_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "disponibilidades_dia_semana_check" CHECK ("dia_semana" BETWEEN 0 AND 6),
    CONSTRAINT "disponibilidades_horario_check" CHECK ("hora_fim" > "hora_inicio"),
    CONSTRAINT "disponibilidades_intervalo_check" CHECK ("intervalo_minutos" IS NULL OR "intervalo_minutos" > 0)
);
CREATE INDEX "disponibilidades_barbearia_id_dia_semana_ativo_idx"
    ON "disponibilidades"("barbearia_id", "dia_semana", "ativo");

ALTER TABLE "barbearias"
    ADD CONSTRAINT "barbearias_dono_id_fkey"
    FOREIGN KEY ("dono_id") REFERENCES "usuarios"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "barbeiros"
    ADD CONSTRAINT "barbeiros_barbearia_id_fkey"
    FOREIGN KEY ("barbearia_id") REFERENCES "barbearias"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "disponibilidades"
    ADD CONSTRAINT "disponibilidades_barbearia_id_fkey"
    FOREIGN KEY ("barbearia_id") REFERENCES "barbearias"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "agendamentos"
    ADD CONSTRAINT "agendamentos_usuario_id_fkey"
    FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "agendamentos"
    ADD CONSTRAINT "agendamentos_barbeiro_id_fkey"
    FOREIGN KEY ("barbeiro_id") REFERENCES "barbeiros"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "agendamentos"
    ADD CONSTRAINT "agendamentos_barbearia_id_fkey"
    FOREIGN KEY ("barbearia_id") REFERENCES "barbearias"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

DROP TABLE "agendamentos_servicos";
DROP TABLE "barbeiros_servicos";
DROP TABLE "servicos";

COMMIT;
