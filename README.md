# Nippon Detail & Custom — Management System

[Português](README.pt-BR.md)

A management system built for an automotive detailing business, covering client and vehicle management, service tracking, inventory control, financial overview, and a public-facing site with an instant-quote form.

**Site:** [nippon-detail.netlify.app](https://nippon-detail.netlify.app/index.html)

## About

Nippon Detail & Custom is a system built to manage the day-to-day operations of an automotive detailing shop. It allows registering clients and their vehicles, tracking services performed, managing materials and purchases, viewing delivery deadlines on a calendar, and monitoring revenue vs. expenses — plus a public site where prospective clients can request a quote pre-filled straight into WhatsApp.

**Development notes:** the backend (models, schemas, routes, auth, database) was built entirely by me. The frontend (HTML/CSS/JS) was built with AI assistance (Claude), based on my own layout references, business requirements, and design decisions.

## Screenshots

The site is in Portuguese. These are the public pages. The admin area is not shown because it holds data from real clients.

![Opening of the public site](.github/assets/screenshots/site.jpg)

| Services on a WebGL car hood | Before and after comparison |
|---|---|
| ![Services on a WebGL car hood](.github/assets/screenshots/coating.jpg) | ![Before and after comparison](.github/assets/screenshots/before-after.jpg) |

## Features

- JWT Authentication
- Client Management
- Vehicle Management
- Services
- Material Inventory
- Expense Tracking
- Financial Dashboard
- Delivery Calendar
- WhatsApp Quote Form
- Dark / Light Theme

## Project Structure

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
│   │   ├── versions/        # migration scripts
│   │   ├── env.py           # wired to Base.metadata and DATABASE_URL
│   │   └── script.py.mako
│   ├── tests/               # pytest
│   ├── alembic.ini
│   ├── database.py
│   ├── login_limit.py       # password attempt limit
│   ├── main.py
│   ├── pytest.ini
│   ├── requirements.txt
│   └── requirements-dev.txt
├── frontend/
│   ├── css/
│   │   ├── site.css         # public site
│   │   ├── global.css
│   │   └── central.css      # admin area
│   ├── js/
│   │   ├── site.js          # public site
│   │   ├── pintura.js       # WebGL car paint
│   │   ├── script.js        # login, session and theme
│   │   ├── central.js       # admin area
│   │   └── efeitos.js       # admin area visual effects
│   ├── fonts/
│   ├── img/
│   ├── lib/                 # GSAP and Lenis
│   ├── index.html
│   └── central.html
├── .gitignore
└── README.md
```

## Deployment

The app runs split across two platforms, connected only through the API's public URL:

- **Backend + PostgreSQL** → [Railway](https://railway.com) — the FastAPI service and the managed Postgres database live in the same Railway project. `DATABASE_URL` is linked as a variable reference to the Postgres service instead of a hardcoded string, so it always stays in sync if credentials rotate. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT` (no `--reload` in production; `$PORT` is assigned by Railway, not fixed).
- **Frontend (static)** → [Netlify](https://netlify.com) — `index.html` and `central.html` are plain static files, so there's no build step; Netlify just publishes the `frontend/` directory as-is on every push to `main`.
- **CORS**: `allow_origins` in `main.py` is scoped to the Netlify domain instead of `"*"`, since the API is now reachable from the public internet.
- The first (and only) admin account is seeded directly into the production database via `psql` — there's no public registration endpoint to bootstrap from (see [Auth](#auth) below).
- **Schema changes** go through Alembic migrations (see [Database Migrations](#database-migrations)), so columns can be added or changed without resetting the production database.

## Installation (local development)

**Requirements:** Python 3.8+, PostgreSQL

```bash
# Clone the repository
git clone https://github.com/felipebsa/nippon-system.git
cd nippon-system/backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Create a .env file with:
#   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/nippon_db
#   SECRET_KEY=your_secret_key
#   ALGORITHM=HS256

# Create the tables
alembic upgrade head

# Run the server
python -m uvicorn main:app --reload
```

Access the API at: **http://localhost:8000**
Interactive docs at: **http://localhost:8000/docs**
Frontend: open `frontend/index.html` with Live Server on port **5500** (remember to point `API_URL` in `js/script.js` and `js/central.js` back to `http://localhost:8000` when testing locally)

> **Note:** in this repository, `index.html` and `central.html` live directly inside `frontend/` (matching what's deployed to Netlify). If you move them into a subfolder (e.g. `frontend/templates/`) for local testing, update the relative paths to `css/`, `js/`, and `img/` in both files accordingly (they'd need an extra `../`).

## Automated Tests

The tests delete and recreate every table, so they need their own PostgreSQL database. Create an empty one and set its address in `backend/.env.test`:

```text
DATABASE_URL_TEST=postgresql://postgres:YOUR_PASSWORD@localhost:5432/nippon_test
```

As a safeguard, they only run on a local database whose name ends in `_test`, and they never use the `DATABASE_URL` from `.env`.

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

They cover login and tokens, the password attempt limit, the login requirement on every route, and the rules for clients, vehicles, services, stock and expenses.

## Database Migrations

Schema changes are managed with [Alembic](https://alembic.sqlalchemy.org). All commands run from `backend/` and connect to whatever `DATABASE_URL` points to in `.env`.

**Workflow for a model change** (e.g. adding a column):

```bash
# 1. Edit the model in models/
# 2. Generate a migration by diffing the models against the database
alembic revision --autogenerate -m "add phone to clients"
# 3. Review the generated file in alembic/versions/ before applying it
# 4. Apply it
alembic upgrade head
```

Then commit the model change together with the migration file.

| Command | What it does |
|---------|--------------|
| `alembic upgrade head` | Apply all pending migrations |
| `alembic downgrade -1` | Revert the last migration |
| `alembic current` | Show the database's current revision |
| `alembic history` | List all migrations |
| `alembic check` | Fail if the models and the database have drifted apart |
| `alembic upgrade head --sql` | Print the SQL without running it |

**Notes**
- Autogenerate doesn't detect column renames (it sees a drop + add, which loses data). Always review the generated file.
- Adding a `nullable=False` column to a table that already has rows fails unless it has a `server_default`.
- To run migrations against production from a local machine, use the Postgres service's **public** URL (`DATABASE_PUBLIC_URL` in Railway) as `DATABASE_URL` in `.env`. The internal `postgres.railway.internal` host only resolves inside Railway's private network.

## API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/auth/register` | Register a new admin user. **Requires an existing valid token** — there's no public sign-up; the first account is seeded directly in the database. |
| POST | `/auth/login` | Authenticate and receive JWT token (OAuth2 form-data) |

After 10 login attempts for the same username from the same address within 15 minutes, the API answers `429` and says how long to wait. The correct password restarts the count. The count is kept in memory, so it resets when the server restarts.

### Clients
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/client/register` | Register a new client |
| GET | `/client/get/all` | List all clients |
| GET | `/client/get/id/{id}` | Get client by ID |
| GET | `/client/get/expired/{bool}` | List active or expired clients |
| GET | `/client/get/incomplete` | List clients with missing contact/address info |
| PUT | `/client/update/{id}` | Full update of a client |
| PATCH | `/client/update/expired/{id}` | Toggle client expired status (cascades: deactivates the client's vehicles and marks their services as finished) |
| DELETE | `/client/delete/{id}` | Delete a client |

### Vehicles
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/vehicle/register` | Register a new vehicle linked to a client |
| GET | `/vehicle/get/all` | List all vehicles |
| GET | `/vehicle/get/id/{id}` | Get vehicle by ID |
| GET | `/vehicle/get/active/{bool}` | List active or inactive vehicles |
| PUT | `/vehicle/update/{id}` | Full update of a vehicle |
| PATCH | `/vehicle/update/active/{id}` | Toggle vehicle active status |
| DELETE | `/vehicle/delete/{id}` | Delete a vehicle |

### Services
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/service/register` | Register a new service linked to a client and vehicle |
| GET | `/services/get/all` | List all services |
| GET | `/service/get/{id}` | Get service by ID |
| GET | `/services/get/{finish}` | List finished or pending services |
| PUT | `/service/update/{id}` | Full update of a service |
| PATCH | `/service/update/finish/{id}` | Toggle service finish status |
| DELETE | `/service/delete/{id}` | Delete a service |

### Materials
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/material/register` | Register a new material |
| GET | `/material/get/all` | List all materials |
| GET | `/material/get/id/{id}` | Get material by ID |
| GET | `/material/get/expired/{bool}` | List expired or valid materials |
| GET | `/material/get/available/{bool}` | List available or unavailable materials |
| PUT | `/material/update/{id}` | Full update of a material |
| PATCH | `/material/update/stock/{id}` | Update material stock (quantity and value). **Side effect:** if the new quantity is greater than the current one, an `Expense` record is automatically created (`origin="automatica"`), using the restock's value as the expense amount. |
| PATCH | `/material/update/available/{id}` | Toggle material available status |
| PATCH | `/material/update/expired/{id}` | Toggle material expired status |
| DELETE | `/material/delete/{id}` | Delete a material |

### Expenses
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/expense/register` | Create a manual expense (`origin` is always fixed to `"manual"` server-side — it's never accepted from the request body) |
| GET | `/expense/get/all` | List all expenses |
| GET | `/expense/get/id/{id}` | Get expense by ID |
| PUT | `/expense/update/{id}` | Full update of an expense (name, value, date only — `origin` can never be changed after creation) |
| DELETE | `/expense/delete/{id}` | Delete an expense |

### Error Handling

All routes return a `404` with a specific `detail` message when a referenced record (client, vehicle, service, material, expense) doesn't exist. Creating or updating a `Client` with a `cpf` or `email` already registered to another client, or a `Vehicle` with a duplicate `plate`, returns a `409 Conflict` with a specific `detail` message instead of a raw database error. For clients, `cpf` and `email` are optional and only checked when provided.

## Data Models

### User
| Field | Type | Description |
|-------|------|-------------|
| user_id | Integer | Primary key |
| username | String | Unique username |
| pass_hash | String | Hashed password (bcrypt) |

There is no public registration flow — the first (and, for now, only) account is inserted directly into the database, with the password hashed via `passlib`'s bcrypt context beforehand. All authenticated requests share the same database; there's no per-user data isolation.

### Client
| Field | Type | Description |
|-------|------|-------------|
| client_id | Integer | Primary key |
| name | String | Client full name |
| cpf | String (optional) | Brazilian tax ID (uniqueness checked by the API when provided) |
| cep | String (optional) | Postal code |
| address | String (optional) | Full address |
| email | String (optional) | Client email |
| tel | String (optional) | Phone number |
| expired | Boolean | Whether the client is inactive |
| created | DateTime | Registration timestamp |

### Vehicle
| Field | Type | Description |
|-------|------|-------------|
| vehicle_id | Integer | Primary key |
| client_id | Integer | Foreign key → clients |
| model | String | Vehicle model |
| plate | String | Unique license plate |
| kind | String (optional) | Vehicle type (car, motorcycle, etc.) |
| active | Boolean | Whether the vehicle is active |
| created | DateTime | Registration timestamp |

### Service
| Field | Type | Description |
|-------|------|-------------|
| service_id | Integer | Primary key |
| vehicle_id | Integer | Foreign key → vehicles |
| client_id | Integer | Foreign key → clients |
| title | String | Service title |
| desc | String | Service description |
| kind | String | Service type |
| date_release | DateTime (optional) | Expected delivery date |
| value | Float | Service price |
| labor_value | Float (optional) | Labor value |
| finish | Boolean | Whether the service is completed |
| created | DateTime | Registration timestamp |

### Material
| Field | Type | Description |
|-------|------|-------------|
| material_id | Integer | Primary key |
| name | String | Material name |
| mark | String | Brand/manufacturer |
| quantity | Integer | Current stock quantity |
| value | Float | Unit price |
| total_value | Float (computed) | Calculated automatically as quantity × value |
| date_available | DateTime (optional) | Expiration date |
| expired | Boolean | Whether the material is expired |
| available | Boolean | Whether the material is available for use |

### Expense
| Field | Type | Description |
|-------|------|-------------|
| expense_id | Integer | Primary key |
| name | String | Expense description (e.g. "Aluguel", "Reposição de estoque — Cera") |
| value | Float | Amount spent |
| date | DateTime | When the expense occurred |
| origin | String | `"manual"` (entered by hand) or `"automatica"` (auto-created on material restock) |

## Data Integrity

- **Deleting** a client or vehicle cascades automatically via SQLAlchemy `relationship(cascade="all, delete-orphan")` — deleting a client removes its vehicles, which in turn removes their services.
- **Deactivating** a client (`expired=true`) manually deactivates their vehicles and marks their pending services as finished (to preserve historical/financial records instead of deleting them).
- **Expense `origin` is write-once**: it's set exactly once at creation (by which route created the record) and is absent from both the create and update request schemas, so it can never be spoofed or edited afterward from the API surface.

## Frontend Overview

- **Public site** (`index.html`, `css/site.css`, `js/site.js`): scroll-driven landing page. The opening scene is a car hood drawn in WebGL (`js/pintura.js`) that goes through washing, polishing and coating as the page scrolls, followed by services and prices, a foam/finished photo comparison and the quote form. "Pedir orçamento" first asks whether the customer brings the car or wants it picked up (the address is only required for pick-up), then builds a pre-filled WhatsApp message; nothing is saved to the database. Uses GSAP and Lenis from `lib/`, with no build step, and respects `prefers-reduced-motion`. "Acesso da equipe" in the footer opens the login for the shop's admin account.
- **Admin area** (`central.html`): single-page app with a sidebar (Dashboard, Clients, Vehicles, Services, Status, Materials, Financial, Calendar) — views are swapped via JavaScript without page reloads. Includes CRUD for all entities, an edit/delete selection mode, detail modals, dashboard stats, a monthly/yearly delivery calendar (color-coded per client, hover preview, click-through to the service), an initial loading overlay, and disabled/spinner state on save buttons to prevent duplicate submissions. Clicking the sidebar logo returns to the public site. Has a light/dark theme toggle.
- **Financial view**: month/year selector with revenue, expense, and profit summary cards; a Chart.js bar chart comparing revenue vs. expenses over the last 6 months (styled from the active theme's CSS variables); rankings of the biggest expenses and the highest-earning service types (all-time, not scoped to the selected month); and full CRUD for expenses using the same card-grid pattern as the rest of the admin area. All calculations run client-side over data already fetched (no dedicated reporting endpoints) — a deliberate trade-off, fine at this shop's scale, though a larger system would push the aggregation into SQL instead.

## Tech Stack

**Backend**
- [Python 3](https://python.org)
- [FastAPI](https://fastapi.tiangolo.com)
- [SQLAlchemy 2.0](https://sqlalchemy.org)
- [Alembic](https://alembic.sqlalchemy.org) (database migrations)
- [Pydantic](https://docs.pydantic.dev)
- [PostgreSQL](https://postgresql.org)
- [Uvicorn](https://www.uvicorn.org)

**Frontend**
- HTML5 / CSS3
- Vanilla JavaScript (Fetch API)
- [Chart.js](https://www.chartjs.org) (financial overview chart)

**Hosting**
- [Railway](https://railway.com) (backend + PostgreSQL)
- [Netlify](https://netlify.com) (static frontend)

## Status

**Live and feature-complete.** Client/vehicle/service/material management, delivery calendar, light/dark theme, a WhatsApp-based public quote form, and a full financial overview (manual + auto-generated expenses, revenue tracking, rankings) are all built, deployed, and working on PostgreSQL in production.
