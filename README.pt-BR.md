# Nippon Detail & Custom — Sistema de Gestão

[English](README.md)

Sistema de gestão feito pra uma estética automotiva, com clientes e veículos, acompanhamento de serviços, controle de estoque, visão financeira e um site público com formulário de orçamento na hora.

**Site:** [nippon-detail.netlify.app](https://nippon-detail.netlify.app/index.html)

## Sobre

O Nippon Detail & Custom é um sistema pra cuidar do dia a dia de uma estética automotiva. Ele permite cadastrar clientes e veículos, acompanhar os serviços feitos, controlar materiais e compras, ver os prazos de entrega em um calendário e comparar receitas e despesas. Também tem um site público onde quem quer ser cliente pede um orçamento já preenchido direto no WhatsApp.

**Notas de desenvolvimento:** o backend (modelos, schemas, rotas, autenticação, banco) foi feito inteiro por mim. O frontend (HTML/CSS/JS) foi feito com ajuda de IA (Claude), a partir das minhas referências de layout, das regras do negócio e das minhas decisões de design.

## Telas

Estas são as páginas públicas. O painel não aparece porque guarda dados de clientes reais.

![Abertura do site público](.github/assets/screenshots/site.jpg)

| Serviços em um capô feito em WebGL | Comparação de antes e depois |
|---|---|
| ![Serviços em um capô feito em WebGL](.github/assets/screenshots/coating.jpg) | ![Comparação de antes e depois](.github/assets/screenshots/before-after.jpg) |

## Funcionalidades

- Autenticação JWT
- Gestão de clientes
- Gestão de veículos
- Serviços
- Estoque de materiais
- Controle de despesas
- Painel financeiro
- Calendário de entregas
- Formulário de orçamento pelo WhatsApp
- Tema claro / escuro

## Estrutura do projeto

```
nippon-system/
├── backend/
│   ├── models/
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── client.py
│   │   ├── vehicle.py
│   │   ├── service.py
│   │   ├── material.py
│   │   └── expense.py
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── client.py
│   │   ├── vehicle.py
│   │   ├── service.py
│   │   ├── material.py
│   │   └── expense.py
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── auth.py
│   │   ├── client.py
│   │   ├── vehicle.py
│   │   ├── service.py
│   │   ├── material.py
│   │   └── expense.py
│   ├── alembic/
│   │   ├── versions/        # scripts de migration
│   │   ├── env.py           # ligado ao Base.metadata e ao DATABASE_URL
│   │   └── script.py.mako
│   ├── tests/               # pytest
│   ├── alembic.ini
│   ├── database.py
│   ├── login_limit.py       # limite de tentativas de senha
│   ├── main.py
│   ├── pytest.ini
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/
│   ├── css/
│   │   ├── site.css         # site público
│   │   ├── global.css
│   │   └── central.css      # área administrativa
│   ├── js/
│   │   ├── site.js          # site público
│   │   ├── pintura.js       # pintura do carro em WebGL
│   │   ├── script.js        # login, sessão e tema
│   │   ├── central.js       # área administrativa
│   │   └── efeitos.js       # efeitos visuais da área administrativa
│   ├── fonts/
│   ├── img/
│   ├── lib/                 # GSAP e Lenis
│   ├── index.html
│   └── central.html
├── .gitignore
└── README.md
```

## Publicação

O app roda dividido em duas plataformas, ligadas só pela URL pública da API:

- **Backend + PostgreSQL** → [Railway](https://railway.com): o serviço FastAPI e o banco Postgres gerenciado ficam no mesmo projeto do Railway. O `DATABASE_URL` é uma referência à variável do serviço Postgres, e não um texto fixo, então continua certo se as credenciais mudarem. Comando de início: `uvicorn main:app --host 0.0.0.0 --port $PORT` (sem `--reload` em produção; o `$PORT` é definido pelo Railway, não é fixo).
- **Frontend (estático)** → [Netlify](https://netlify.com): `index.html` e `central.html` são arquivos estáticos, então não tem etapa de build; a Netlify publica a pasta `frontend/` como está a cada push na `main`.
- **CORS**: o `allow_origins` no `main.py` aceita só o domínio da Netlify, em vez de `"*"`, já que a API fica acessível pela internet.
- A primeira (e única) conta de administrador é criada direto no banco de produção pelo `psql`, porque não existe um endpoint público de cadastro pra começar (veja [Autenticação](#autenticação) abaixo).
- **Mudanças no schema** passam por migrations do Alembic (veja [Migrations do banco](#migrations-do-banco)), então dá pra adicionar ou mudar colunas sem zerar o banco de produção.

## Instalação (desenvolvimento local)

**Requisitos:** Python 3.8+, PostgreSQL

```bash
# Clone o repositório
git clone https://github.com/felipebsa/nippon-system.git
cd nippon-system/backend

# Crie o ambiente virtual
python -m venv venv
venv\Scripts\activate  # Windows

# Instale as dependências
pip install -r requirements.txt

# Crie um arquivo .env com:
#   DATABASE_URL=postgresql://postgres:SUA_SENHA@localhost:5432/nippon_db
#   SECRET_KEY=sua_chave_secreta
#   ALGORITHM=HS256

# Crie as tabelas
alembic upgrade head

# Rode o servidor
python -m uvicorn main:app --reload
```

API em: **http://localhost:8000**
Documentação interativa em: **http://localhost:8000/docs**
Frontend: abra `frontend/index.html` com o Live Server na porta **5500** (lembre de apontar o `API_URL` em `js/script.js` e `js/central.js` de volta pra `http://localhost:8000` quando testar no computador)

> **Nota:** neste repositório, `index.html` e `central.html` ficam direto em `frontend/` (igual ao que vai pra Netlify). Se você mover os dois pra uma subpasta (ex.: `frontend/templates/`) pra testar, ajuste os caminhos relativos de `css/`, `js/` e `img/` nos dois arquivos (vão precisar de um `../` a mais).

## Testes automatizados

Os testes apagam e recriam todas as tabelas, então precisam de um banco PostgreSQL só deles. Crie um vazio e coloque o endereço em `backend/.env.test`:

```text
DATABASE_URL_TEST=postgresql://postgres:SUA_SENHA@localhost:5432/nippon_test
```

Por segurança, eles só rodam em um banco local com nome terminado em `_test`, e nunca usam o `DATABASE_URL` do `.env`.

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

Eles cobrem login e token, o limite de tentativas de senha, a exigência de login em todas as rotas e as regras de clientes, veículos, serviços, estoque e despesas.

## Migrations do banco

As mudanças no schema são feitas com o [Alembic](https://alembic.sqlalchemy.org). Todos os comandos rodam a partir de `backend/` e usam o banco que estiver em `DATABASE_URL` no `.env`.

**Passos pra mudar um modelo** (ex.: adicionar uma coluna):

```bash
# 1. Edite o modelo em models/
# 2. Gere uma migration comparando os modelos com o banco
alembic revision --autogenerate -m "add phone to clients"
# 3. Revise o arquivo gerado em alembic/versions/ antes de aplicar
# 4. Aplique
alembic upgrade head
```

Depois faça o commit da mudança no modelo junto com o arquivo da migration.

| Comando | O que faz |
|---------|--------------|
| `alembic upgrade head` | Aplica todas as migrations pendentes |
| `alembic downgrade -1` | Desfaz a última migration |
| `alembic current` | Mostra a revisão atual do banco |
| `alembic history` | Lista todas as migrations |
| `alembic check` | Falha se os modelos e o banco estiverem diferentes |
| `alembic upgrade head --sql` | Mostra o SQL sem rodar |

**Observações**
- O autogenerate não detecta coluna renomeada (ele vê uma remoção e uma adição, o que perde dados). Sempre revise o arquivo gerado.
- Adicionar uma coluna `nullable=False` em uma tabela que já tem linhas falha se ela não tiver um `server_default`.
- Pra rodar migrations em produção a partir do seu computador, use a URL **pública** do serviço Postgres (`DATABASE_PUBLIC_URL` no Railway) como `DATABASE_URL` no `.env`. O endereço interno `postgres.railway.internal` só funciona dentro da rede privada do Railway.

## Endpoints da API

### Autenticação
| Método | Rota | Descrição |
|--------|-------|-------------|
| POST | `/auth/register` | Cadastra um novo administrador. **Exige um token válido**: não existe cadastro público, e a primeira conta é criada direto no banco. |
| POST | `/auth/login` | Autentica e devolve o token JWT (form-data do OAuth2) |

Depois de 10 tentativas de login no mesmo usuário, vindas do mesmo endereço em 15 minutos, a API responde `429` e diz quanto falta para tentar de novo. A senha certa recomeça a contagem. A contagem fica na memória, então zera quando o servidor reinicia.

### Clientes
| Método | Rota | Descrição |
|--------|-------|-------------|
| POST | `/client/register` | Cadastra um cliente |
| GET | `/client/get/all` | Lista todos os clientes |
| GET | `/client/get/id/{id}` | Busca um cliente pelo ID |
| GET | `/client/get/expired/{bool}` | Lista clientes ativos ou inativos |
| GET | `/client/get/incomplete` | Lista clientes sem dados de contato ou endereço |
| PUT | `/client/update/{id}` | Atualiza todos os dados de um cliente |
| PATCH | `/client/update/expired/{id}` | Alterna o status inativo do cliente (em cascata: desativa os veículos dele e marca os serviços como concluídos) |
| DELETE | `/client/delete/{id}` | Exclui um cliente |

### Veículos
| Método | Rota | Descrição |
|--------|-------|-------------|
| POST | `/vehicle/register` | Cadastra um veículo ligado a um cliente |
| GET | `/vehicle/get/all` | Lista todos os veículos |
| GET | `/vehicle/get/id/{id}` | Busca um veículo pelo ID |
| GET | `/vehicle/get/active/{bool}` | Lista veículos ativos ou inativos |
| PUT | `/vehicle/update/{id}` | Atualiza todos os dados de um veículo |
| PATCH | `/vehicle/update/active/{id}` | Alterna o status ativo do veículo |
| DELETE | `/vehicle/delete/{id}` | Exclui um veículo |

### Serviços
| Método | Rota | Descrição |
|--------|-------|-------------|
| POST | `/service/register` | Cadastra um serviço ligado a um cliente e a um veículo |
| GET | `/services/get/all` | Lista todos os serviços |
| GET | `/service/get/{id}` | Busca um serviço pelo ID |
| GET | `/services/get/{finish}` | Lista serviços concluídos ou pendentes |
| PUT | `/service/update/{id}` | Atualiza todos os dados de um serviço |
| PATCH | `/service/update/finish/{id}` | Alterna o status de conclusão do serviço |
| DELETE | `/service/delete/{id}` | Exclui um serviço |

### Materiais
| Método | Rota | Descrição |
|--------|-------|-------------|
| POST | `/material/register` | Cadastra um material |
| GET | `/material/get/all` | Lista todos os materiais |
| GET | `/material/get/id/{id}` | Busca um material pelo ID |
| GET | `/material/get/expired/{bool}` | Lista materiais vencidos ou válidos |
| GET | `/material/get/available/{bool}` | Lista materiais disponíveis ou indisponíveis |
| PUT | `/material/update/{id}` | Atualiza todos os dados de um material |
| PATCH | `/material/update/stock/{id}` | Atualiza o estoque do material (quantidade e valor). **Efeito colateral:** se a nova quantidade for maior que a atual, uma despesa (`Expense`) é criada automaticamente (`origin="automatica"`), com o valor da reposição. |
| PATCH | `/material/update/available/{id}` | Alterna o status de disponível do material |
| PATCH | `/material/update/expired/{id}` | Alterna o status de vencido do material |
| DELETE | `/material/delete/{id}` | Exclui um material |

### Despesas
| Método | Rota | Descrição |
|--------|-------|-------------|
| POST | `/expense/register` | Cria uma despesa manual (o `origin` é sempre fixado em `"manual"` no servidor e nunca é aceito no corpo da requisição) |
| GET | `/expense/get/all` | Lista todas as despesas |
| GET | `/expense/get/id/{id}` | Busca uma despesa pelo ID |
| PUT | `/expense/update/{id}` | Atualiza uma despesa (só nome, valor e data; o `origin` não muda depois de criado) |
| DELETE | `/expense/delete/{id}` | Exclui uma despesa |

### Tratamento de erros

Todas as rotas devolvem `404` com uma mensagem específica em `detail` quando o registro citado (cliente, veículo, serviço, material, despesa) não existe. Criar ou atualizar um `Client` com `cpf` ou `email` já usado por outro cliente, ou um `Vehicle` com `plate` repetida, devolve `409 Conflict` com uma mensagem específica em `detail`, em vez de um erro bruto do banco. Nos clientes, `cpf` e `email` são opcionais e só são conferidos quando preenchidos.

## Modelos de dados

### User (usuário)
| Campo | Tipo | Descrição |
|-------|------|-------------|
| user_id | Integer | Chave primária |
| username | String | Nome de usuário único |
| pass_hash | String | Senha com hash (bcrypt) |

Não existe cadastro público: a primeira (e, por enquanto, única) conta é inserida direto no banco, com a senha já com hash feito pelo contexto bcrypt do `passlib`. Todas as requisições autenticadas usam o mesmo banco; não tem isolamento de dados por usuário.

### Client (cliente)
| Campo | Tipo | Descrição |
|-------|------|-------------|
| client_id | Integer | Chave primária |
| name | String | Nome completo do cliente |
| cpf | String (optional) | CPF (a API confere se é único quando preenchido) |
| cep | String (optional) | CEP |
| address | String (optional) | Endereço completo |
| email | String (optional) | Email do cliente |
| tel | String (optional) | Telefone |
| expired | Boolean | Se o cliente está inativo |
| created | DateTime | Data e hora do cadastro |

### Vehicle (veículo)
| Campo | Tipo | Descrição |
|-------|------|-------------|
| vehicle_id | Integer | Chave primária |
| client_id | Integer | Chave estrangeira → clients |
| model | String | Modelo do veículo |
| plate | String | Placa, única |
| kind | String (optional) | Tipo do veículo (carro, moto etc.) |
| active | Boolean | Se o veículo está ativo |
| created | DateTime | Data e hora do cadastro |

### Service (serviço)
| Campo | Tipo | Descrição |
|-------|------|-------------|
| service_id | Integer | Chave primária |
| vehicle_id | Integer | Chave estrangeira → vehicles |
| client_id | Integer | Chave estrangeira → clients |
| title | String | Título do serviço |
| desc | String | Descrição do serviço |
| kind | String | Tipo do serviço |
| date_release | DateTime (optional) | Data prevista de entrega |
| value | Float | Preço do serviço |
| labor_value | Float (optional) | Valor da mão de obra |
| finish | Boolean | Se o serviço foi concluído |
| created | DateTime | Data e hora do cadastro |

### Material
| Campo | Tipo | Descrição |
|-------|------|-------------|
| material_id | Integer | Chave primária |
| name | String | Nome do material |
| mark | String | Marca/fabricante |
| quantity | Integer | Quantidade atual em estoque |
| value | Float | Preço por unidade |
| total_value | Float (computed) | Calculado automaticamente: quantidade × valor |
| date_available | DateTime (optional) | Data de validade |
| expired | Boolean | Se o material está vencido |
| available | Boolean | Se o material está disponível pra uso |

### Expense (despesa)
| Campo | Tipo | Descrição |
|-------|------|-------------|
| expense_id | Integer | Chave primária |
| name | String | Descrição da despesa (ex.: "Aluguel", "Reposição de estoque — Cera") |
| value | Float | Valor gasto |
| date | DateTime | Quando a despesa aconteceu |
| origin | String | `"manual"` (digitada à mão) ou `"automatica"` (criada sozinha na reposição de material) |

## Integridade dos dados

- **Excluir** um cliente ou veículo tem efeito em cascata pelo `relationship(cascade="all, delete-orphan")` do SQLAlchemy: excluir um cliente remove os veículos dele, e isso remove os serviços dos veículos.
- **Desativar** um cliente (`expired=true`) desativa os veículos dele e marca os serviços pendentes como concluídos (pra guardar o histórico e os dados financeiros em vez de apagar).
- **O `origin` da despesa só é escrito uma vez**: ele é definido na criação (pela rota que criou o registro) e não aparece nos schemas de criação nem de atualização, então não dá pra falsificar nem editar pela API.

## Visão geral do frontend

- **Site público** (`index.html`, `css/site.css`, `js/site.js`): landing page movida pela rolagem. A cena de abertura é um capô de carro desenhado em WebGL (`js/pintura.js`) que passa por lavagem, polimento e proteção conforme a página rola. Depois vêm os serviços e preços, uma comparação de fotos com espuma e carro pronto e o formulário de orçamento. O "Pedir orçamento" primeiro pergunta se o cliente leva o carro ou quer que busquem (o endereço só é obrigatório na busca) e depois monta a mensagem do WhatsApp já preenchida; nada é salvo no banco. Usa GSAP e Lenis de `lib/`, sem etapa de build, e respeita o `prefers-reduced-motion`. O "Acesso da equipe" no rodapé abre o login da conta de administrador da loja.
- **Área administrativa** (`central.html`): aplicação de página única com menu lateral (painel, clientes, veículos, serviços, status, materiais, financeiro, calendário), em que o JavaScript troca as telas sem recarregar a página. Tem CRUD de tudo, modo de seleção pra editar e excluir, janelas de detalhes, números do painel, calendário de entregas mensal e anual (uma cor por cliente, prévia ao passar o mouse e clique que leva ao serviço), tela de carregamento inicial e botões de salvar que travam e mostram um spinner pra evitar envio duplicado. Clicar no logo do menu volta pro site público. Tem botão de tema claro e escuro.
- **Tela financeira**: seletor de mês e ano com cartões de receita, despesa e lucro; um gráfico de barras em Chart.js que compara receitas e despesas dos últimos 6 meses (com as cores das variáveis CSS do tema ativo); rankings das maiores despesas e dos tipos de serviço que mais rendem (de todo o período, não só do mês escolhido); e CRUD completo de despesas, com os mesmos cartões do resto da área administrativa. Todos os cálculos rodam no navegador, sobre dados já carregados (sem endpoints de relatório). Foi uma escolha consciente, que funciona bem no tamanho dessa loja, mas um sistema maior faria essa soma no SQL.

## Stack

**Backend**
- [Python 3](https://python.org)
- [FastAPI](https://fastapi.tiangolo.com)
- [SQLAlchemy 2.0](https://sqlalchemy.org)
- [Alembic](https://alembic.sqlalchemy.org) (migrations do banco)
- [Pydantic](https://docs.pydantic.dev)
- [PostgreSQL](https://postgresql.org)
- [Uvicorn](https://www.uvicorn.org)

**Frontend**
- HTML5 / CSS3
- JavaScript puro (Fetch API)
- [Chart.js](https://www.chartjs.org) (gráfico da visão financeira)

**Hospedagem**
- [Railway](https://railway.com) (backend + PostgreSQL)
- [Netlify](https://netlify.com) (frontend estático)

## Status

**No ar e com todas as funções prontas.** Gestão de clientes, veículos, serviços e materiais, calendário de entregas, tema claro e escuro, formulário público de orçamento pelo WhatsApp e visão financeira completa (despesas manuais e automáticas, receitas, rankings) estão prontos, publicados e funcionando com PostgreSQL em produção.
