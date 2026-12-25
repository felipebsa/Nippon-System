"""Os testes apagam tabelas: a trava que protege o banco de verdade também é testada."""
import pytest

from database import engine
from tests.conftest import safe_test_url


@pytest.mark.parametrize("url", [
    None,
    "",
    "postgresql://u:p@localhost:5432/nippon_db",
    "postgresql://u:p@postgres.railway.internal:5432/railway",
    "postgresql://u:p@banco.example.com:5432/nippon_test",
    "postgresql://u:p@localhost:5432/nippon_test?host=banco.example.com",
    "postgresql:///nippon_test",
])
def test_refuses_a_database_that_is_not_for_tests(url):
    with pytest.raises(pytest.UsageError):
        safe_test_url(url)


def test_the_api_is_connected_to_the_test_database():
    assert engine.url.database.endswith("_test")
