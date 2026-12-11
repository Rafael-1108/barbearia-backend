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
- **Clerk** — autenticação administrativa, previsto na estrutura da API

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
│   │   ├── apiKey.js
│   │   ├── clerkAuth.js
│   │   └── prismaErrors.js
│   └── server.js
├── .gitignore
└── README.md
```

> Este repositório está em desenvolvimento. O schema Prisma e as dependências já estão configurados; controllers e rotas da barbearia ainda precisam ser implementados.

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
PUBLIC_API_KEY="sua-chave-publica"
ADMIN_API_KEY="sua-chave-administrativa"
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

As próximas rotas devem seguir o padrão REST para os recursos da barbearia, por exemplo:

| Método | Rota | Finalidade |
| --- | --- | --- |
| `GET` | `/clientes` | Listar clientes |
| `GET` | `/profissionais` | Listar profissionais |
| `GET` | `/servicos` | Listar serviços |
| `GET` | `/agendamentos` | Listar agendamentos |
| `POST` | `/agendamentos` | Criar um agendamento |
| `PUT` | `/agendamentos/:id` | Atualizar um agendamento |
| `DELETE` | `/agendamentos/:id` | Cancelar um agendamento |

### Autenticação

A API possui suporte a autenticação por chave de API:

- `PUBLIC_API_KEY`: utilizada em rotas públicas
- `ADMIN_API_KEY`: utilizada em rotas administrativas
- `x-api-key`: nome do cabeçalho usado nas requisições

Exemplo:

```http
x-api-key: sua-chave-publica
```

Rotas administrativas também podem utilizar o Clerk para validar o usuário autenticado e verificar se ele possui a função `admin`.

## Próximos Passos

- Criar migrations e configurar o banco PostgreSQL
- Implementar controllers e rotas da API
- Validar os dados das requisições e conflitos de horário
- Adicionar testes automatizados
- Publicar o back-end e conectar o front-end

## Autor

<p align="center">
  <b>Rafael Mendes — Projeto Pessoal de Barbearia</b>
</p>
