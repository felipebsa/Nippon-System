"""Regras do negócio: clientes, veículos, serviços, estoque e despesas."""
import pytest

MATERIAL = {
    "name": "Cera", "mark": "Marca A", "quantity": 5, "value": 40.0,
    "date_available": None, "expired": False, "available": True,
}
CONTACT = {"cep": None, "address": None, "tel": None}


@pytest.mark.parametrize("field, value", [("cpf", "12345678901"), ("email", "ana@example.com")])
def test_cpf_and_email_are_unique_among_clients(api, new_client, field, value):
    first = new_client("Ana", **{field: value})
    new_client("Bia", status=409, **{field: value})
    second = new_client("Bia")
    body = CONTACT | {"name": "Bia", "cpf": None, "email": None, field: value}
    api("PUT", f"/client/update/{second}", 409, json=body)
    assert api("GET", f"/client/get/id/{second}")[field] is None
    api("PUT", f"/client/update/{first}", json=body | {"name": "Ana Maria"})  # o próprio cliente pode manter o seu


def test_clients_without_cpf_and_email_do_not_conflict(new_client):
    assert new_client("Ana") != new_client("Bia")


def test_plate_is_unique(api, new_client, new_vehicle):
    owner = new_client()
    new_vehicle(owner, "ABC1D23")
    new_vehicle(owner, "ABC1D23", status=409)
    other = new_vehicle(owner, "XYZ9K87")
    api("PUT", f"/vehicle/update/{other}", 409, json={"model": "Civic", "plate": "ABC1D23", "kind": None})
    assert api("GET", f"/vehicle/get/id/{other}")["plate"] == "XYZ9K87"


def test_vehicle_needs_an_existing_client(new_vehicle):
    new_vehicle(999, status=404)


def test_service_needs_a_vehicle_of_that_client(new_client, new_vehicle, new_service):
    ana, bia = new_client("Ana"), new_client("Bia")
    car = new_vehicle(ana)
    new_service(bia, car, status=404)
    new_service(ana, car)


def test_deactivating_a_client_touches_only_its_vehicles_and_services(api, new_client, new_vehicle, new_service):
    ana, bia = new_client("Ana"), new_client("Bia")
    ana_car, bia_car = new_vehicle(ana, "ABC1D23"), new_vehicle(bia, "XYZ9K87")
    ana_job, bia_job = new_service(ana, ana_car), new_service(bia, bia_car)
    api("PATCH", f"/client/update/expired/{ana}", json={"expired": True})
    assert [api("GET", f"/vehicle/get/id/{v}")["active"] for v in (ana_car, bia_car)] == [False, True]
    assert [api("GET", f"/service/get/{s}")["message"]["finish"] for s in (ana_job, bia_job)] == [True, False]


def test_deactivating_a_vehicle_finishes_only_its_services(api, new_client, new_vehicle, new_service):
    ana = new_client()
    sold, kept = new_vehicle(ana, "ABC1D23"), new_vehicle(ana, "XYZ9K87")
    sold_job, kept_job = new_service(ana, sold), new_service(ana, kept)
    api("PATCH", f"/vehicle/update/active/{sold}", json={"active": False})
    assert [api("GET", f"/service/get/{s}")["message"]["finish"] for s in (sold_job, kept_job)] == [True, False]


def test_deleting_a_client_removes_only_its_vehicles_and_services(api, new_client, new_vehicle, new_service):
    ana, bia = new_client("Ana"), new_client("Bia")
    ana_car, bia_car = new_vehicle(ana, "ABC1D23"), new_vehicle(bia, "XYZ9K87")
    ana_job, bia_job = new_service(ana, ana_car), new_service(bia, bia_car)
    api("DELETE", f"/client/delete/{ana}", 204)
    api("GET", f"/vehicle/get/id/{ana_car}", 404)
    api("GET", f"/service/get/{ana_job}", 404)
    api("GET", f"/vehicle/get/id/{bia_car}")
    api("GET", f"/service/get/{bia_job}")


def test_restocking_creates_an_expense_for_the_added_units(api):
    api("POST", "/material/register", 201, json=MATERIAL)
    item = api("GET", "/material/get/all")[0]
    assert item["total_value"] == 200.0
    api("PATCH", f"/material/update/stock/{item['material_id']}", json={"quantity": 8, "value": 50.0})
    [expense] = api("GET", "/expense/get/all")
    # "automatica" é o texto que o painel procura para mostrar o selo certo
    assert (expense["name"], expense["value"], expense["origin"]) == ("Cera", 150.0, "automatica")
    assert api("GET", f"/material/get/id/{item['material_id']}")["total_value"] == 400.0


@pytest.mark.parametrize("quantity", [5, 2])
def test_using_or_keeping_stock_creates_no_expense(api, quantity):
    api("POST", "/material/register", 201, json=MATERIAL)
    item = api("GET", "/material/get/all")[0]["material_id"]
    api("PATCH", f"/material/update/stock/{item}", json={"quantity": quantity, "value": 40.0})
    api("GET", "/expense/get/all", 404)


def test_expense_origin_cannot_be_forged_or_changed(api):
    body = {"name": "Aluguel", "value": 1500.0, "date": "2026-12-01T00:00:00", "origin": "automatica"}
    api("POST", "/expense/register", json=body)
    expense = api("GET", "/expense/get/all")[0]
    assert expense["origin"] == "manual"
    api("PUT", f"/expense/update/{expense['expense_id']}", json=body | {"value": 1600.0})
    updated = api("GET", f"/expense/get/id/{expense['expense_id']}")
    assert (updated["value"], updated["origin"]) == (1600.0, "manual")
