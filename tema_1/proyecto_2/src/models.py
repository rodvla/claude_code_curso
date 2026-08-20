"""Pydantic models for request/response validation."""
from pydantic import BaseModel, Field
from typing import Optional, Literal


class TodoCreate(BaseModel):
    """Schema for creating a new todo."""
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)


class TodoUpdate(BaseModel):
    """Schema for partially updating a todo. All fields optional."""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["pending", "done"]] = None


class Todo(BaseModel):
    """Schema representing a stored todo."""
    id: int
    title: str
    description: Optional[str]
    status: Literal["pending", "done"]
