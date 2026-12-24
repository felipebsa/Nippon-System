import ipaddress
import os
import time
from threading import Lock

from fastapi import HTTPException, Request

WINDOW_SECONDS = 15 * 60
MAX_ATTEMPTS = 10  # senhas de um usuário, vindas do mesmo endereço
MAX_ATTEMPTS_PER_USER = 100  # de qualquer lugar; alto, para um estranho não conseguir trancar o admin
MAX_ATTEMPTS_PER_ADDRESS = 60  # logins do mesmo endereço, em qualquer usuário

# No Railway, o proxy escreve em X-Real-IP o endereço de quem acessa. Fora dele, qualquer um
# poderia inventar esse cabeçalho, então vale o endereço da própria conexão.
CLIENT_IP_HEADER = "x-real-ip" if "RAILWAY_ENVIRONMENT_NAME" in os.environ else None

# Fica na memória do processo: zera ao reiniciar e não é compartilhado entre várias cópias da API.
_attempts: dict[str, list[float]] = {}
_lock = Lock()


def client_address(request: Request) -> str:
    """Endereço de quem acessa. No IPv6 cada casa recebe um bloco /64 inteiro, então o bloco conta como um só."""
    address = request.headers.get(CLIENT_IP_HEADER) if CLIENT_IP_HEADER else None
    address = address or (request.client.host if request.client else "")
    try:
        ip = ipaddress.ip_address(address.strip())
    except ValueError:
        return "unknown"
    return str(ipaddress.ip_network(f"{ip}/64", strict=False)) if ip.version == 6 else str(ip)


def check_login(username: str, address: str) -> None:
    """
    Conta a tentativa e responde 429 se passou do limite.
    Conta antes de conferir a senha, para que pedidos simultâneos não passem juntos.
    """
    limits = {
        f"pair:{address}:{username}": MAX_ATTEMPTS,
        f"user:{username}": MAX_ATTEMPTS_PER_USER,
        f"address:{address}": MAX_ATTEMPTS_PER_ADDRESS,
    }
    now = time.monotonic()
    with _lock:
        for key in [k for k, times in _attempts.items() if times[-1] <= now - WINDOW_SECONDS]:
            del _attempts[key]
        recent = {key: [t for t in _attempts.get(key, []) if t > now - WINDOW_SECONDS] for key in limits}
        blocked = [times[0] for key, times in recent.items() if len(times) >= limits[key]]
        if not blocked:
            for key, times in recent.items():
                _attempts[key] = times + [now]
            return
    wait = int(max(blocked) + WINDOW_SECONDS - now) + 1
    minutes = -(-wait // 60)
    raise HTTPException(
        status_code=429,
        detail=f"Muitas tentativas de login. Tente de novo em {minutes} min.",
        headers={"Retry-After": str(wait)},
    )


def clear_login(username: str, address: str) -> None:
    """Senha certa: a contagem daquele usuário recomeça."""
    with _lock:
        _attempts.pop(f"pair:{address}:{username}", None)
        _attempts.pop(f"user:{username}", None)
