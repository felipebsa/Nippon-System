"""
Os testes apagam e recriam todas as tabelas, então só rodam em um banco próprio.
O endereço vem de DATABASE_URL_TEST (no ambiente ou em backend/.env.test). O DATABASE_URL do .env nunca é usado.
"""
import os
from pathlib import Path

import pytest
from dotenv import dotenv_values
from sqlalchemy.engine import make_url

TEST_ENV = Path(__file__).resolve().parent.parent / ".env.test"
LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


def safe_test_url(url: str | None) -> str:
    """Recusa qualquer banco que não seja local e com nome terminado em _test."""
    if not url:
        raise pytest.UsageError("Defina DATABASE_URL_TEST em backend/.env.test. Veja a seção de testes do README.")
    parsed = make_url(url)
    # host na query (?host=...) valeria no lugar do que está no endereço
    if parsed.host not in LOCAL_HOSTS or parsed.query or not (parsed.database or "").endswith("_test"):
        raise pytest.UsageError("DATABASE_URL_TEST precisa ser um banco local, sem parâmetros e com nome terminado em _test.")
    return url


# Definido antes de importar a API: o load_dotenv() dela não troca o que já está no ambiente.
os.environ["DATABASE_URL"] = safe_test_url(os.getenv("DATABASE_URL_TEST") or dotenv_values(TEST_ENV).get("DATABASE_URL_TEST"))
os.environ["SECRET_KEY"] = "chave-usada-somente-nos-testes-automatizados"
os.environ["ALGORITHM"] = "HS256"
os.environ.pop("RAILWAY_ENVIRONMENT_NAME", None)

from fastapi.testclient import TestClient

import login_limit
from database import Base, SessionLocal, engine
from main import app
from models.user import User
from routes.auth import pwd_context

USERNAME, PASSWORD = "admin", "senha-de-teste"
PASS_HASH = pwd_context.hash(PASSWORD)

client = TestClient(app)


@pytest.fixture(autouse=True)
def clean_state():
    """Cada teste começa com as tabelas vazias, só com o admin, e sem tentativas de login contadas."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    login_limit._attempts.clear()
    with SessionLocal() as db:
        db.add(User(username=USERNAME, pass_hash=PASS_HASH))
        db.commit()


@pytest.fixture
def db():
    with SessionLocal() as session:
        yield session


@pytest.fixture
def auth_headers():
    response = client.post("/auth/login", data={"username": USERNAME, "password": PASSWORD})
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture
def api(auth_headers):
    """Chama a API já com login e confere o status esperado."""
    def call(method, path, status=200, **kwargs):
        response = client.request(method, path, headers=auth_headers, **kwargs)
        assert response.status_code == status, response.text
        return response.json() if response.content else None
    return call


@pytest.fixture
def new_client(api):
    def create(name="Ana", status=201, **data):
        body = {"name": name, "cpf": None, "cep": None, "address": None, "email": None, "tel": None} | data
        api("POST", "/client/register", status, json=body)
        if status == 201:
            return max(c["client_id"] for c in api("GET", "/client/get/all"))
    return create


@pytest.fixture
def new_vehicle(api):
    def create(client_id, plate="ABC1D23", status=201):
        api("POST", "/vehicle/register", status, json={"client_id": client_id, "model": "Civic", "plate": plate, "kind": "carro"})
        if status == 201:
            return max(v["vehicle_id"] for v in api("GET", "/vehicle/get/all"))
    return create


@pytest.fixture
def new_service(api):
    def create(client_id, vehicle_id, status=201):
        body = {
            "client_id": client_id, "vehicle_id": vehicle_id, "title": "Polimento", "desc": "Completo",
            "date_release": None, "kind": "polimento", "value": 350.0,
        }
        api("POST", "/service/register", status, json=body)
        if status == 201:
            return max(s["service_id"] for s in api("GET", "/services/get/all")["message"])
    return create
