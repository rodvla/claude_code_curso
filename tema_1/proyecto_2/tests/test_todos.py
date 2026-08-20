"""Tests for the to-do REST API."""
import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Point the app at a temporary DB before importing it.
_tmp_dir = tempfile.mkdtemp()
os.environ.setdefault("TODO_DB_PATH", str(Path(_tmp_dir) / "test_todos.db"))

from src.database import DEFAULT_DB_PATH, get_connection, init_db  # noqa: E402
from src.main import app  # noqa: E402

# Override the default DB path used by the app so tests are isolated.
import src.database as _db  # noqa: E402

_db.DEFAULT_DB_PATH = Path(os.environ["TODO_DB_PATH"])


@pytest.fixture(autouse=True)
def _fresh_db():
    """Reset the schema between tests so each one starts empty."""
    init_db(_db.DEFAULT_DB_PATH)
    conn = get_connection(_db.DEFAULT_DB_PATH)
    conn.execute("DELETE FROM todos")
    conn.commit()
    conn.close()
    yield
    # Leave the file in place; mkdtemp cleanup happens at interpreter exit.


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


# ---------- POST /api/todos ----------

def test_create_todo_returns_201_and_persists(client):
    response = client.post(
        "/api/todos",
        json={"title": "Buy milk", "description": "2 liters"},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["id"] >= 1
    assert data["title"] == "Buy milk"
    assert data["description"] == "2 liters"
    assert data["status"] == "pending"

    # And it is stored.
    listing = client.get("/api/todos").json()
    assert len(listing) == 1
    assert listing[0]["title"] == "Buy milk"


def test_create_todo_with_missing_title_is_422(client):
    response = client.post("/api/todos", json={"description": "no title"})
    assert response.status_code == 422


def test_create_todo_without_description_is_allowed(client):
    response = client.post("/api/todos", json={"title": "Read book"})
    assert response.status_code == 201
    assert response.json()["description"] is None


# ---------- GET /api/todos ----------

def test_list_todos_empty(client):
    response = client.get("/api/todos")
    assert response.status_code == 200
    assert response.json() == []


def test_list_todos_with_status_filter(client):
    a = client.post("/api/todos", json={"title": "a"}).json()
    b = client.post("/api/todos", json={"title": "b"}).json()
    client.patch(f"/api/todos/{b['id']}", json={"status": "done"})

    pending = client.get("/api/todos", params={"status": "pending"}).json()
    done = client.get("/api/todos", params={"status": "done"}).json()
    all_todos = client.get("/api/todos").json()

    assert [t["title"] for t in pending] == ["a"]
    assert [t["title"] for t in done] == ["b"]
    assert len(all_todos) == 2


def test_list_todos_invalid_status_filter_is_400(client):
    response = client.get("/api/todos", params={"status": "weird"})
    assert response.status_code == 400


# ---------- GET /api/todos/{id} ----------

def test_get_todo_returns_detail(client):
    created = client.post("/api/todos", json={"title": "Pay rent"}).json()
    response = client.get(f"/api/todos/{created['id']}")
    assert response.status_code == 200
    assert response.json()["title"] == "Pay rent"


def test_get_todo_missing_returns_404(client):
    response = client.get("/api/todos/9999")
    assert response.status_code == 404


# ---------- PATCH /api/todos/{id} ----------

def test_update_todo_title_and_status(client):
    created = client.post("/api/todos", json={"title": "Old title"}).json()
    response = client.patch(
        f"/api/todos/{created['id']}",
        json={"title": "New title", "status": "done"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "New title"
    assert body["status"] == "done"

    # And persisted.
    fetched = client.get(f"/api/todos/{created['id']}").json()
    assert fetched["title"] == "New title"
    assert fetched["status"] == "done"


def test_update_todo_empty_body_is_400(client):
    created = client.post("/api/todos", json={"title": "x"}).json()
    response = client.patch(f"/api/todos/{created['id']}", json={})
    assert response.status_code == 400


def test_update_todo_missing_returns_404(client):
    response = client.patch("/api/todos/4242", json={"title": "y"})
    assert response.status_code == 404


# ---------- DELETE /api/todos/{id} ----------

def test_delete_todo_removes_it(client):
    created = client.post("/api/todos", json={"title": "Trash me"}).json()
    response = client.delete(f"/api/todos/{created['id']}")
    assert response.status_code == 204
    assert client.get(f"/api/todos/{created['id']}").status_code == 404
    assert client.get("/api/todos").json() == []


def test_delete_todo_missing_returns_404(client):
    response = client.delete("/api/todos/9999")
    assert response.status_code == 404


# ---------- Root ----------

def test_root_health(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "message" in response.json()
