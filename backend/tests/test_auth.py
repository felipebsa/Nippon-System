"""Login, token e cadastro de administradores."""
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.routing import APIRoute
from jose import jwt
from sqlalchemy import select

from models.user import User
from routes import auth, client as client_routes, expense, material, service, vehicle
from tests.conftest import PASSWORD, USERNAME, client

PUBLIC = {"/", "/auth/login"}
ROUTES = [
    (method, route.path)
    for module in (auth, client_routes, expense, material, service, vehicle)
    for route in module.router.routes
    if isinstance(route, APIRoute) and route.path not in PUBLIC
    for method in route.methods
]


def bearer(key=None, **changes):
    payload = {"user_id": 1, "username": USERNAME, "exp": datetime.now(timezone.utc) + timedelta(days=1)} | changes
    return {"Authorization": f"Bearer {jwt.encode(payload, key or auth.SECRET_KEY, 'HS256')}"}


def test_login_returns_a_token_that_works():
    response = client.post("/auth/login", data={"username": USERNAME, "password": PASSWORD})
    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    token = response.json()["access_token"]
    # sem nenhuma despesa a API responde 404, mas só depois de aceitar o token
    assert client.get("/expense/get/all", headers={"Authorization": f"Bearer {token}"}).status_code == 404


def test_token_expires_in_seven_days(auth_headers):
    token = auth_headers["Authorization"].removeprefix("Bearer ")
    left = jwt.get_unverified_claims(token)["exp"] - datetime.now(timezone.utc).timestamp()
    assert left == pytest.approx(7 * 24 * 3600, abs=60)


def test_wrong_password_and_unknown_user_get_the_same_answer():
    wrong = client.post("/auth/login", data={"username": USERNAME, "password": "errada"})
    unknown = client.post("/auth/login", data={"username": "ninguem", "password": "errada"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


@pytest.mark.parametrize("username", [USERNAME, "ninguem"])
@pytest.mark.parametrize("password", ["a" * 5000, "12345678\0"])
def test_password_that_bcrypt_refuses_is_only_a_wrong_password(username, password):
    assert client.post("/auth/login", data={"username": username, "password": password}).status_code == 401


@pytest.mark.parametrize("username", ["a" * 255, "adm\0in"])
def test_impossible_username_is_refused(username):
    assert client.post("/auth/login", data={"username": username, "password": "x"}).status_code == 401


@pytest.mark.parametrize("method, path", ROUTES)
def test_every_route_requires_login(method, path):
    url = path.replace("{id}", "1").replace("{bool}", "1").replace("{finish}", "true")
    assert client.request(method, url).status_code == 401


@pytest.mark.parametrize("headers", [
    {"Authorization": "Bearer qualquer-coisa"},
    bearer(key="outra-chave"),
    bearer(exp=datetime.now(timezone.utc) - timedelta(minutes=1)),
    bearer(user_id=999),
], ids=["texto solto", "outra chave", "vencido", "usuário que não existe"])
def test_invalid_token_is_refused(headers):
    assert client.get("/client/get/all", headers=headers).status_code == 401


def test_register_saves_the_hash_and_the_new_user_can_login(api, db):
    api("POST", "/auth/register", json={"username": "maria", "password": "outra-senha"})
    saved = db.execute(select(User).where(User.username == "maria")).scalar_one()
    assert "outra-senha" not in saved.pass_hash
    assert client.post("/auth/login", data={"username": "maria", "password": "outra-senha"}).status_code == 200


def test_register_refuses_short_password_and_repeated_username(api):
    api("POST", "/auth/register", 400, json={"username": "maria", "password": "1234567"})
    api("POST", "/auth/register", 409, json={"username": USERNAME, "password": "12345678"})
