# Barbearia — Back-End

![Status](https://img.shields.io/badge/Status-em%20desenvolvimento-yellow)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)

API REST do projeto de uma barbearia, desenvolvida para administrar clientes, profissionais, serviços e agendamentos.

## Sobre o Projeto

Este projeto faz parte de um trabalho pessoal de desenvolvimento de sistemas. O back-end será responsável pelas regras de negócio e pela persistência dos dados utilizados pelo sistema da barbearia.

### Funcionalidades planejadas

- Cadastro e consulta de clientes
- Cadastro e consulta de profissionais
- Cadastro e gerenciamento de serviços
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
- **Clerk** — autenticação de sessão e autorização de administradores

## Modelo de Dados

O schema Prisma define:

- **User**: dados de contato dos clientes e histórico de agendamentos
- **Barbeiro**: profissionais e serviços que realizam
- **Servico**: catálogo com duração e preço atuais
- **Agendamento**: cliente, barbeiro, horário e status
- **AgendamentoServico**: serviços reservados, preservando preço e duração na data do agendamento

Os status de agendamento são `PENDENTE`, `CONFIRMADO`, `CONCLUIDO`, `CANCELADO` e `NAO_COMPARECEU`. A validação de horários sobrepostos deve ser feita pela API antes de criar ou atualizar um agendamento.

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

As rotas `/users`, `/barbeiros`, `/servicos` e `/agendamentos` exigem uma sessão autenticada no Clerk e o papel de administrador. Envie o token de sessão no cabeçalho:

| Método | Rota | Finalidade |
| --- | --- | --- |
| `GET`, `POST` | `/users` | Listar ou cadastrar usuários |
| `GET`, `POST` | `/barbeiros` | Listar ou cadastrar barbeiros |
| `GET`, `POST` | `/servicos` | Listar ou cadastrar serviços |
| `GET`, `POST` | `/agendamentos` | Listar ou criar agendamentos |
| `GET`, `PUT`, `DELETE` | `/:id` nos recursos acima | Consultar, atualizar ou excluir pelo ID |

Atualizações de agendamento permitem alterar status, horário e observações. Para trocar usuário, barbeiro ou serviços, cancele o agendamento atual e crie outro. A API calcula o horário final com base na duração dos serviços e rejeita horários já ocupados pelo barbeiro.

### Autenticação

Todas as rotas acima exigem uma sessão Clerk válida e `publicMetadata.role` igual a `admin`:

```http
Authorization: Bearer <token-de-sessao-clerk>
```

No Clerk Dashboard, marque cada administrador em **Users → Public metadata**:

```json
{
  "role": "admin"
}
```

## Próximos Passos

- Criar migrations e configurar o banco PostgreSQL
- Adicionar testes automatizados
- Publicar o back-end e conectar o front-end

## Autor

<p align="center">
  <b>Rafael Mendes — Projeto Pessoal de Barbearia</b>
</p>
