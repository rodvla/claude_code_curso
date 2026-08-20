"""FastAPI app exposing the to-do REST endpoints."""
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, status

from .database import get_connection, init_db, row_to_dict
from .models import Todo, TodoCreate, TodoUpdate


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Ensure schema exists at startup; harmless to call repeatedly.
    init_db()
    yield


app = FastAPI(
    title="To-Do List API",
    version="1.0.0",
    description="A simple REST API for managing to-do items, backed by SQLite.",
    lifespan=lifespan,
)


@app.get("/")
def root() -> dict:
    """Lightweight health endpoint."""
    return {"message": "To-Do List API is running", "docs": "/docs"}


@app.get("/api/todos", response_model=list[Todo])
def list_todos(status_filter: Optional[str] = Query(None, alias="status")):
    """Return all todos, optionally filtered by status."""
    if status_filter is not None and status_filter not in ("pending", "done"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="status must be 'pending' or 'done'",
        )

    conn = get_connection()
    try:
        if status_filter is None:
            cursor = conn.execute(
                "SELECT id, title, description, status FROM todos ORDER BY id"
            )
        else:
            cursor = conn.execute(
                "SELECT id, title, description, status FROM todos "
                "WHERE status = ? ORDER BY id",
                (status_filter,),
            )
        return [row_to_dict(row) for row in cursor.fetchall()]
    finally:
        conn.close()


@app.get("/api/todos/{todo_id}", response_model=Todo)
def get_todo(todo_id: int):
    """Return a single todo by id."""
    conn = get_connection()
    try:
        cursor = conn.execute(
            "SELECT id, title, description, status FROM todos WHERE id = ?",
            (todo_id,),
        )
        row = cursor.fetchone()
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found",
            )
        return row_to_dict(row)
    finally:
        conn.close()


@app.post("/api/todos", response_model=Todo, status_code=status.HTTP_201_CREATED)
def create_todo(payload: TodoCreate):
    """Create a new todo and return it with the assigned id."""
    conn = get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO todos (title, description, status) VALUES (?, ?, ?)",
            (payload.title, payload.description, "pending"),
        )
        conn.commit()
        new_id = cursor.lastrowid
        return {
            "id": new_id,
            "title": payload.title,
            "description": payload.description,
            "status": "pending",
        }
    finally:
        conn.close()


@app.patch("/api/todos/{todo_id}", response_model=Todo)
def update_todo(todo_id: int, payload: TodoUpdate):
    """Partially update a todo. Only fields present in the body are changed."""
    fields = payload.model_dump(exclude_unset=True)
    if not fields:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one field must be provided",
        )
    if "status" in fields and fields["status"] not in ("pending", "done"):
        # Pydantic Literal already guards this, but kept for defense in depth.
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="status must be 'pending' or 'done'",
        )

    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM todos WHERE id = ?", (todo_id,)
        ).fetchone()
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found",
            )

        set_clause = ", ".join(f"{col} = ?" for col in fields.keys())
        values = list(fields.values()) + [todo_id]
        conn.execute(
            f"UPDATE todos SET {set_clause} WHERE id = ?",
            values,
        )
        conn.commit()

        updated = conn.execute(
            "SELECT id, title, description, status FROM todos WHERE id = ?",
            (todo_id,),
        ).fetchone()
        return row_to_dict(updated)
    finally:
        conn.close()


@app.delete("/api/todos/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_todo(todo_id: int):
    """Delete a todo. Returns 204 on success, 404 if it doesn't exist."""
    conn = get_connection()
    try:
        cursor = conn.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Todo with id {todo_id} not found",
            )
        return None
    finally:
        conn.close()
