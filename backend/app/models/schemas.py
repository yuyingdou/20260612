"""Pydantic data models for the application."""
from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
import uuid


def new_id() -> str:
    return uuid.uuid4().hex[:12]


# ── Source Index ──────────────────────────────────────────
class Source(BaseModel):
    id: str  # e.g. "X3", "Z12"
    platform: str  # X=小红书, Z=知乎, R=Reddit, H=网页
    url: str
    title: str
    snippet: str
    collected_at: datetime = Field(default_factory=datetime.now)


# ── Session ──────────────────────────────────────────────
class SessionBase(BaseModel):
    title: str = "新对话"


class SessionCreate(SessionBase):
    id: str = Field(default_factory=new_id)


class Session(SessionBase):
    id: str
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)
    active_skill: Optional[str] = None


# ── Message ──────────────────────────────────────────────
class Message(BaseModel):
    id: str = Field(default_factory=new_id)
    session_id: str
    role: str  # user | assistant | system | tool
    content: str
    sources: list[Source] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.now)


# ── Artifact ─────────────────────────────────────────────
class Artifact(BaseModel):
    id: str = Field(default_factory=new_id)
    session_id: str
    skill_name: str
    artifact_type: str  # insight_report | prd_files
    files: list[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=datetime.now)


# ── Chat Request / Response ──────────────────────────────
class ChatRequest(BaseModel):
    session_id: str
    message: str
    files: list[str] = Field(default_factory=list)  # uploaded file paths


class ChatEvent(BaseModel):
    event: str  # token | tool_start | tool_progress | tool_result | skill_start | skill_done | error | done
    data: Optional[str] = None
    metadata: Optional[dict] = None


# ── Skill Definition ─────────────────────────────────────
class SkillInfo(BaseModel):
    name: str
    display_name: str
    description: str
    triggers: list[str]
    icon: str = "sparkles"  # lucide icon name
