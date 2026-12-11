import { prisma } from "../src/lib/prisma.js";

function validar(condicao, mensagem) {
  if (!condicao) {
    throw new Error(`Seed inválido: ${mensagem}`);
  }
}

function dataHoraRelativa(dias, hora, minuto = 0) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  data.setHours(hora, minuto, 0, 0);
  return data;
}

const barbeirosData = [
  {
    nome: "Rafael Mendes",
    email: "rafael@barbearia.example",
    telefone: "+5511990000101",
    descricao: "Especialista em cortes clássicos, degradê e barba.",
  },
  {
    nome: "Marcos Oliveira",
    email: "marcos@barbearia.example",
    telefone: "+5511990000102",
    descricao: "Barbeiro com experiência em barba, acabamento e sobrancelha.",
  },
  {
    nome: "Lucas Santos",
    email: "lucas@barbearia.example",
    telefone: "+5511990000103",
    descricao: "Atende cortes tradicionais e cortes infantis.",
  },
];

const servicosData = [
  {
    nome: "Corte tradicional",
    descricao: "Corte masculino com tesoura ou máquina.",
    duracaoMinutos: 30,
    preco: 35.0,
  },
  {
    nome: "Corte degradê",
    descricao: "Corte com degradê e acabamento detalhado.",
    duracaoMinutos: 45,
    preco: 45.0,
  },
  {
    nome: "Barba",
    descricao: "Modelagem e acabamento de barba com toalha quente.",
    duracaoMinutos: 30,
    preco: 30.0,
  },
  {
    nome: "Corte e barba",
    descricao: "Combo de corte tradicional e modelagem de barba.",
    duracaoMinutos: 60,
    preco: 60.0,
  },
  {
    nome: "Sobrancelha",
    descricao: "Limpeza e alinhamento de sobrancelha.",
    duracaoMinutos: 15,
    preco: 15.0,
  },
  {
    nome: "Corte infantil",
    descricao: "Corte pensado para crianças.",
    duracaoMinutos: 30,
    preco: 30.0,
  },
];

const usersData = [
  { nome: "Bruno Almeida", email: "bruno.almeida@example.com", telefone: "+5511990000201" },
  { nome: "Camila Ferreira", email: "camila.ferreira@example.com", telefone: "+5511990000202" },
  { nome: "Diego Costa", email: "diego.costa@example.com", telefone: "+5511990000203" },
  { nome: "Isabela Rodrigues", email: "isabela.rodrigues@example.com", telefone: "+5511990000204" },
  { nome: "Pedro Lima", email: "pedro.lima@example.com", telefone: "+5511990000205" },
  { nome: "Sofia Martins", email: "sofia.martins@example.com", telefone: "+5511990000206" },
];

const servicosPorBarbeiroData = [
  { barbeiroEmail: "rafael@barbearia.example", servicoNome: "Corte tradicional" },
  { barbeiroEmail: "rafael@barbearia.example", servicoNome: "Corte degradê" },
  { barbeiroEmail: "rafael@barbearia.example", servicoNome: "Barba" },
  { barbeiroEmail: "rafael@barbearia.example", servicoNome: "Corte e barba" },
  { barbeiroEmail: "rafael@barbearia.example", servicoNome: "Sobrancelha" },
  { barbeiroEmail: "marcos@barbearia.example", servicoNome: "Corte tradicional" },
  { barbeiroEmail: "marcos@barbearia.example", servicoNome: "Corte degradê" },
  { barbeiroEmail: "marcos@barbearia.example", servicoNome: "Barba" },
  { barbeiroEmail: "marcos@barbearia.example", servicoNome: "Corte e barba" },
  { barbeiroEmail: "marcos@barbearia.example", servicoNome: "Sobrancelha" },
  { barbeiroEmail: "lucas@barbearia.example", servicoNome: "Corte tradicional" },
  { barbeiroEmail: "lucas@barbearia.example", servicoNome: "Corte infantil" },
];

const agendamentosData = [
  {
    userEmail: "bruno.almeida@example.com",
    barbeiroEmail: "rafael@barbearia.example",
    dias: -2,
    hora: 10,
    servicos: ["Corte degradê"],
    status: "CONCLUIDO",
    observacoes: "Finalizado conforme solicitado.",
  },
  {
    userEmail: "camila.ferreira@example.com",
    barbeiroEmail: "rafael@barbearia.example",
    dias: 1,
    hora: 9,
    servicos: ["Corte e barba"],
    status: "CONFIRMADO",
    observacoes: "Combo de corte e barba.",
  },
  {
    userEmail: "diego.costa@example.com",
    barbeiroEmail: "marcos@barbearia.example",
    dias: 1,
    hora: 9,
    servicos: ["Corte tradicional"],
    status: "CONFIRMADO",
    observacoes: null,
  },
  {
    userEmail: "isabela.rodrigues@example.com",
    barbeiroEmail: "lucas@barbearia.example",
    dias: 2,
    hora: 14,
    servicos: ["Corte infantil"],
    status: "PENDENTE",
    observacoes: "Agendamento para uma criança.",
  },
  {
    userEmail: "pedro.lima@example.com",
    barbeiroEmail: "marcos@barbearia.example",
    dias: 3,
    hora: 11,
    servicos: ["Barba", "Sobrancelha"],
    status: "CANCELADO",
    observacoes: "Cancelado a pedido do cliente.",
  },
];

async function main() {
  console.log("Iniciando seed da barbearia...");
  console.warn("Este seed apaga os dados das tabelas da barbearia antes de recriá-los.");

  await prisma.$executeRaw`
    TRUNCATE TABLE
      "agendamentos_servicos",
      "agendamentos",
      "barbeiros_servicos",
      "servicos",
      "barbeiros",
      "users"
    RESTART IDENTITY CASCADE
  `;

  const barbeirosCriados = await prisma.barbeiro.createMany({ data: barbeirosData });
  const servicosCriados = await prisma.servico.createMany({ data: servicosData });
  const usersCriados = await prisma.user.createMany({ data: usersData });

  const barbeiros = await prisma.barbeiro.findMany();
  const servicos = await prisma.servico.findMany();
  const users = await prisma.user.findMany();

  const barbeiroPorEmail = new Map(barbeiros.map((barbeiro) => [barbeiro.email, barbeiro]));
  const servicoPorNome = new Map(servicos.map((servico) => [servico.nome, servico]));
  const userPorEmail = new Map(users.map((user) => [user.email, user]));
  const servicosDoBarbeiro = new Map();

  const barbeiroServicoData = servicosPorBarbeiroData.map(({ barbeiroEmail, servicoNome }) => {
    const barbeiro = barbeiroPorEmail.get(barbeiroEmail);
    const servico = servicoPorNome.get(servicoNome);

    validar(barbeiro, `barbeiro "${barbeiroEmail}" não encontrado`);
    validar(servico, `serviço "${servicoNome}" não encontrado`);

    if (!servicosDoBarbeiro.has(barbeiroEmail)) {
      servicosDoBarbeiro.set(barbeiroEmail, new Set());
    }
    servicosDoBarbeiro.get(barbeiroEmail).add(servicoNome);

    return { barbeiroId: barbeiro.id, servicoId: servico.id };
  });

  const barbeiroServicosCriados = await prisma.barbeiroServico.createMany({
    data: barbeiroServicoData,
  });

  let agendamentosCriados = 0;

  for (const agendamento of agendamentosData) {
    const user = userPorEmail.get(agendamento.userEmail);
    const barbeiro = barbeiroPorEmail.get(agendamento.barbeiroEmail);

    validar(user, `usuário "${agendamento.userEmail}" não encontrado`);
    validar(barbeiro, `barbeiro "${agendamento.barbeiroEmail}" não encontrado`);
    validar(agendamento.servicos.length > 0, "agendamento sem serviços");

    const servicosDoAgendamento = agendamento.servicos.map((nome) => {
      const servico = servicoPorNome.get(nome);
      validar(servico, `serviço "${nome}" não encontrado`);
      validar(
        servicosDoBarbeiro.get(agendamento.barbeiroEmail)?.has(nome),
        `o barbeiro "${agendamento.barbeiroEmail}" não oferece "${nome}"`,
      );
      return servico;
    });

    const dataHoraInicio = dataHoraRelativa(agendamento.dias, agendamento.hora);
    const duracaoTotal = servicosDoAgendamento.reduce(
      (total, servico) => total + servico.duracaoMinutos,
      0,
    );
    const dataHoraFim = new Date(dataHoraInicio.getTime() + duracaoTotal * 60_000);

    await prisma.agendamento.create({
      data: {
        userId: user.id,
        barbeiroId: barbeiro.id,
        dataHoraInicio,
        dataHoraFim,
        status: agendamento.status,
        observacoes: agendamento.observacoes,
        canceladoEm: agendamento.status === "CANCELADO" ? new Date() : null,
        servicos: {
          create: servicosDoAgendamento.map((servico) => ({
            precoNoAgendamento: servico.preco,
            duracaoNoAgendamentoMinutos: servico.duracaoMinutos,
            servico: { connect: { id: servico.id } },
          })),
        },
      },
    });

    agendamentosCriados += 1;
  }

  console.log("Seed da barbearia concluído.");
  console.log(`${barbeirosCriados.count} barbeiros cadastrados.`);
  console.log(`${servicosCriados.count} serviços cadastrados.`);
  console.log(`${barbeiroServicosCriados.count} serviços associados aos barbeiros.`);
  console.log(`${usersCriados.count} usuários cadastrados.`);
  console.log(`${agendamentosCriados} agendamentos cadastrados.`);
}

main()
  .catch((erro) => {
    console.error("Erro ao executar o seed:", erro);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
