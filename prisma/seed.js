import { prisma } from "../src/lib/prisma.js";

function dataHoraRelativa(dias, hora, minuto = 0, duracaoMinutos = 30) {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() + dias);
  inicio.setHours(hora, minuto, 0, 0);
  return {
    inicio,
    fim: new Date(inicio.getTime() + duracaoMinutos * 60_000),
  };
}

async function main() {
  console.log("Iniciando seed da barbearia...");
  console.warn("Este seed apaga os dados das tabelas da barbearia antes de recriá-los.");

  await prisma.$executeRaw`
    TRUNCATE TABLE
      "agendamentos",
      "disponibilidades",
      "barbeiros",
      "barbearias",
      "usuarios"
    RESTART IDENTITY CASCADE
  `;

  const usuarios = await Promise.all([
    prisma.usuario.create({
      data: { nome: "Rafael Mendes", email: "rafael@barbearia.example", telefone: "+5511990000101" },
    }),
    prisma.usuario.create({
      data: { nome: "Bruno Almeida", email: "bruno.almeida@example.com", telefone: "+5511990000201" },
    }),
    prisma.usuario.create({
      data: { nome: "Camila Ferreira", email: "camila.ferreira@example.com", telefone: "+5511990000202" },
    }),
    prisma.usuario.create({
      data: { nome: "Diego Costa", email: "diego.costa@example.com", telefone: "+5511990000203" },
    }),
    prisma.usuario.create({
      data: { nome: "Isabela Rodrigues", email: "isabela.rodrigues@example.com", telefone: "+5511990000204" },
    }),
  ]);

  const barbearia = await prisma.barbearia.create({
    data: {
      nome: "Barbearia Exemplo",
      local: "Endereço de demonstração",
      telefone: "+5511990000100",
      donoId: usuarios[0].id,
      fotoUrl: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTruORICoIvfZQEcVZdufl4gWELZniKtzKy-HYqo1HYfw&s=10",
    },
  });

  const barbeiros = await Promise.all([
    prisma.barbeiro.create({
      data: {
        barbeariaId: barbearia.id,
        nome: "Rafael Mendes",
        email: "rafael.barbeiro@barbearia.example",
        telefone: "+5511990000111",
        descricao: "Especialista em cortes clássicos, degradê e barba.",
      },
    }),
    prisma.barbeiro.create({
      data: {
        barbeariaId: barbearia.id,
        nome: "Marcos Oliveira",
        email: "marcos@barbearia.example",
        telefone: "+5511990000102",
        descricao: "Experiência em barba, acabamento e sobrancelha.",
      },
    }),
    prisma.barbeiro.create({
      data: {
        barbeariaId: barbearia.id,
        nome: "Lucas Santos",
        email: "lucas@barbearia.example",
        telefone: "+5511990000103",
        descricao: "Atende cortes tradicionais e cortes infantis.",
      },
    }),
  ]);

  await prisma.disponibilidade.createMany({
    data: [
      { barbeariaId: barbearia.id, diaSemana: 1, horaInicio: new Date("1970-01-01T09:00:00.000Z"), horaFim: new Date("1970-01-01T18:00:00.000Z"), intervaloMinutos: 30 },
      { barbeariaId: barbearia.id, diaSemana: 2, horaInicio: new Date("1970-01-01T09:00:00.000Z"), horaFim: new Date("1970-01-01T18:00:00.000Z"), intervaloMinutos: 30 },
      { barbeariaId: barbearia.id, diaSemana: 3, horaInicio: new Date("1970-01-01T09:00:00.000Z"), horaFim: new Date("1970-01-01T18:00:00.000Z"), intervaloMinutos: 30 },
      { barbeariaId: barbearia.id, diaSemana: 4, horaInicio: new Date("1970-01-01T09:00:00.000Z"), horaFim: new Date("1970-01-01T18:00:00.000Z"), intervaloMinutos: 30 },
      { barbeariaId: barbearia.id, diaSemana: 5, horaInicio: new Date("1970-01-01T09:00:00.000Z"), horaFim: new Date("1970-01-01T18:00:00.000Z"), intervaloMinutos: 30 },
      { barbeariaId: barbearia.id, diaSemana: 6, horaInicio: new Date("1970-01-01T09:00:00.000Z"), horaFim: new Date("1970-01-01T13:00:00.000Z"), intervaloMinutos: 30 },
    ],
  });

  const reservas = [
    { usuario: usuarios[1], barbeiro: barbeiros[0], dias: -2, hora: 10, duracao: 45, status: "CONCLUIDO" },
    { usuario: usuarios[2], barbeiro: barbeiros[0], dias: 1, hora: 9, duracao: 60, status: "CONFIRMADO" },
    { usuario: usuarios[3], barbeiro: barbeiros[1], dias: 1, hora: 9, duracao: 30, status: "CONFIRMADO" },
    { usuario: usuarios[4], barbeiro: barbeiros[2], dias: 2, hora: 14, duracao: 30, status: "PENDENTE" },
  ];

  for (const reserva of reservas) {
    const { inicio, fim } = dataHoraRelativa(
      reserva.dias,
      reserva.hora,
      0,
      reserva.duracao,
    );
    await prisma.agendamento.create({
      data: {
        usuarioId: reserva.usuario.id,
        barbeariaId: barbearia.id,
        barbeiroId: reserva.barbeiro.id,
        dataHoraInicio: inicio,
        dataHoraFim: fim,
        status: reserva.status,
      },
    });
  }

  console.log("Seed da barbearia concluído.");
  console.log(`${usuarios.length} usuários cadastrados.`);
  console.log(`${barbeiros.length} barbeiros cadastrados.`);
  console.log("1 barbearia cadastrada.");
  console.log("6 períodos de disponibilidade cadastrados.");
  console.log(`${reservas.length} agendamentos cadastrados.`);
}

main()
  .catch((erro) => {
    console.error("Erro ao executar o seed:", erro);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
