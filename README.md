# Barbearia — Back-End

![Status](https://img.shields.io/badge/Status-em%20desenvolvimento-yellow)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)

API REST de agendamento para várias barbearias.

## Sobre o Projeto

Este projeto faz parte de um trabalho pessoal de desenvolvimento de sistemas. O back-end será responsável pelas regras de negócio e pela persistência dos dados utilizados pelo sistema da barbearia.

### Funcionalidades planejadas

- Cadastro e consulta de clientes
- Cadastro e consulta de profissionais
- Cadastro e gerenciamento de barbearias
- Cadastro de horários recorrentes por dia da semana
- Agendamento de horários
- Cancelamento e atualização de agendamentos
- Consulta da disponibilidade dos profissionais
- Autenticação e autorização de usuários
- Área administrativa protegida

## Tecnologias

- **Node.js** — execução da aplicação
- **Express** — criação da API REST
- **Prisma** — ORM para acesso ao banco de dados
- **PostgreSQL** — banco de dados
- **CORS** — controle de requisições entre origens
- **dotenv** — gerenciamento de variáveis de ambiente
- **Clerk** — autenticação de sessão e associação de contas aos usuários

## Modelo de Dados

O schema Prisma define:

- **Usuario**: dados do usuário e vínculo opcional com a conta Clerk
- **Barbearia**: estabelecimento e usuário dono
- **Barbeiro**: profissional pertencente a uma barbearia
- **Disponibilidade**: períodos recorrentes de funcionamento; pode haver mais de um período no mesmo dia
- **Agendamento**: reserva associada ao cliente, à barbearia e ao barbeiro

Os agendamentos recebem início e fim. A API rejeita sobreposição de reservas pendentes ou confirmadas para o mesmo barbeiro. Os status disponíveis são `PENDENTE`, `CONFIRMADO`, `CONCLUIDO`, `CANCELADO` e `NAO_COMPARECEU`.

## Estrutura do Projeto

```text
barbearia-backend/
├── prisma/
├── src/
│   ├── controllers/
│   ├── model/
│   ├── routes/
│   ├── utils/
│   │   ├── clerkAuth.js
│   │   └── prismaErrors.js
│   └── server.js
├── .gitignore
└── README.md
```

> Este repositório está em desenvolvimento. O schema, os CRUDs principais e a proteção das rotas com Clerk estão configurados; ainda faltam testes integrados e conexão com o front-end.

## Como Executar

### Pré-requisitos

- Node.js 22.18 ou superior
- npm
- PostgreSQL
- Git

### Instalação

```bash
git clone https://github.com/Rafael-1108/barbearia-backend.git
cd barbearia-backend
npm install
```

Crie um arquivo `.env` na raiz do projeto:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/barbearia"
PORT=3000
CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sua-chave-secreta-do-clerk"
```

Depois que o esquema Prisma estiver configurado, execute:

```bash
npx prisma migrate dev
npx prisma db seed
npm run dev
```

A API estará disponível em `http://localhost:3000`.

> Não publique o arquivo `.env` ou suas credenciais. O arquivo já deve permanecer fora do versionamento por meio do `.gitignore`.

## Utilização da API

O servidor responde na rota principal:

```http
GET /
```

Resposta:

```json
{
  "mensagem": "API de barbearia funcionando!",
  "status": "online"
}
```

As rotas de leitura das barbearias, barbeiros e disponibilidades são públicas. Para operações autenticadas, envie a sessão Clerk no cabeçalho:

| Método | Rota | Finalidade |
| --- | --- | --- |
| Método | Rota | Finalidade |
| --- | --- | --- |
| `GET` | `/usuarios/me` | Consultar o usuário associado à sessão |
| `GET` | `/barbearias` | Listar barbearias (público) |
| `POST` | `/barbearias` | Cadastrar barbearia |
| `GET` | `/barbearias/:barbeariaId` | Consultar barbearia (público) |
| `PUT`, `DELETE` | `/barbearias/:barbeariaId` | Gerenciar barbearia própria |
| `GET` | `/barbearias/:barbeariaId/barbeiros` | Listar barbeiros ativos (público) |
| `POST` | `/barbearias/:barbeariaId/barbeiros` | Cadastrar barbeiro |
| `GET`, `PUT`, `DELETE` | `/barbearias/:barbeariaId/barbeiros/:id` | Consultar ou gerenciar barbeiro |
| `GET` | `/barbearias/:barbeariaId/disponibilidades` | Consultar períodos (público) |
| `POST` | `/barbearias/:barbeariaId/disponibilidades` | Cadastrar período |
| `PUT`, `DELETE` | `/barbearias/:barbeariaId/disponibilidades/:id` | Atualizar ou excluir período |
| `POST`, `GET` | `/agendamentos` | Criar uma reserva ou listar as próprias reservas |
| `GET` | `/agendamentos/barbearia/:barbeariaId` | Listar reservas da barbearia própria |
| `GET`, `PUT`, `DELETE` | `/agendamentos/:id` | Consultar ou gerenciar uma reserva própria |
| `GET`, `POST` | `/usuarios` | Administrar usuários (admin global) |
| `GET`, `PUT`, `DELETE` | `/usuarios/:id` | Consultar ou gerenciar usuário (admin global) |

O corpo de criação de agendamento recebe `barbeariaId`, `barbeiroId`, `dataHoraInicio` e `dataHoraFim`; o usuário é obtido da sessão, não do corpo da requisição. `diaSemana` nas disponibilidades usa `0` para domingo e `6` para sábado. Pode-se cadastrar vários períodos para o mesmo dia, por exemplo, antes e depois do almoço.

### Autenticação

As operações de escrita da barbearia verificam o dono associado ao usuário Clerk autenticado. O usuário local é criado ou vinculado automaticamente na primeira requisição autenticada. O papel `admin` do Clerk continua podendo administrar qualquer barbearia; as rotas administrativas de `/usuarios` continuam restritas a esse papel. Para criar agendamentos, o cliente precisa estar autenticado.

```http
Authorization: Bearer <token-de-sessao-clerk>
```

No Clerk Dashboard, marque cada administrador global em **Users → Public metadata**:

```json
{
  "role": "admin"
}
```

## Próximos Passos

- Adicionar testes automatizados
- Publicar o back-end e conectar o front-end

## Autor

<p align="center">
  <b>Rafael Mendes — Projeto Pessoal de Barbearia</b>
</p>
