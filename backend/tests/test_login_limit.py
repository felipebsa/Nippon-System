"""Limite de tentativas de senha."""
import pytest
from starlette.requests import Request

import login_limit
from tests.conftest import PASSWORD, USERNAME, client

OWNER, STRANGER = "198.51.100.4", "203.0.113.7"


@pytest.fixture
def behind_proxy(monkeypatch):
    """Como no Railway, em que o proxy informa o endereço de quem acessa."""
    monkeypatch.setattr(login_limit, "CLIENT_IP_HEADER", "x-real-ip")


@pytest.fixture
def clock(monkeypatch):
    class Clock:
        now = 1000.0
        def monotonic(self):
            return self.now
    fake = Clock()
    monkeypatch.setattr(login_limit, "time", fake)
    return fake


def login(password=PASSWORD, address=OWNER, username=USERNAME):
    return client.post("/auth/login", data={"username": username, "password": password}, headers={"X-Real-IP": address})


def test_blocks_after_ten_wrong_passwords():
    codes = [login("errada").status_code for _ in range(11)]
    assert codes == [401] * 10 + [429]
    blocked = login()  # nem a senha certa entra durante o bloqueio
    assert blocked.status_code == 429
    assert 0 < int(blocked.headers["Retry-After"]) <= login_limit.WINDOW_SECONDS + 1
    assert "Muitas tentativas" in blocked.json()["detail"]


def test_a_stranger_does_not_lock_the_owner_out(behind_proxy):
    codes = [login("errada", STRANGER).status_code for _ in range(30)]
    assert codes[-1] == 429
    assert login(address=OWNER).status_code == 200


def test_right_password_restarts_the_count():
    for _ in range(3):
        assert [login("errada").status_code for _ in range(9)] == [401] * 9
        assert login().status_code == 200


def test_block_ends_after_the_window(clock):
    for _ in range(10):
        login("errada")
    assert login().status_code == 429
    clock.now += login_limit.WINDOW_SECONDS + 1
    assert login().status_code == 200


def test_trying_while_blocked_does_not_extend_the_block(clock):
    for _ in range(10):
        login("errada")
    clock.now += login_limit.WINDOW_SECONDS - 1
    assert login().status_code == 429
    clock.now += 2
    assert login().status_code == 200


def test_one_address_cannot_try_many_usernames(monkeypatch, behind_proxy):
    monkeypatch.setattr(login_limit, "MAX_ATTEMPTS_PER_ADDRESS", 3)
    codes = [login("errada", STRANGER, f"pessoa{i}").status_code for i in range(4)]
    assert codes == [401, 401, 401, 429]


def test_one_username_has_a_limit_across_addresses(monkeypatch, behind_proxy):
    monkeypatch.setattr(login_limit, "MAX_ATTEMPTS_PER_USER", 3)
    codes = [login("errada", f"203.0.113.{i}").status_code for i in range(4)]
    assert codes == [401, 401, 401, 429]


@pytest.mark.parametrize("sent, expected", [
    ("203.0.113.7", "203.0.113.7"),
    ("2001:db8:1:2:3::9", "2001:db8:1:2::/64"),
    ("qualquer coisa", "unknown"),
])
def test_client_address(monkeypatch, sent, expected):
    request = Request({"type": "http", "headers": [(b"x-real-ip", sent.encode())], "client": ("10.0.0.1", 1)})
    assert login_limit.client_address(request) == "10.0.0.1"  # fora do Railway, o cabeçalho não vale
    monkeypatch.setattr(login_limit, "CLIENT_IP_HEADER", "x-real-ip")
    assert login_limit.client_address(request) == expected
