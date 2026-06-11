"""Session management API routes."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.database import get_db

router = APIRouter(prefix="/api/sessions", tags=["sessions"])

# In-memory store for Phase 1 (will be replaced with DB models)
_sessions: dict[str, dict] = {}
_messages: dict[str, list[dict]] = {}


@router.get("")
async def list_sessions():
    """Get all sessions, ordered by updated_at desc."""
    sessions = sorted(
        _sessions.values(),
        key=lambda s: s.get("updated_at", ""),
        reverse=True,
    )
    return {"sessions": sessions}


@router.post("")
async def create_session(title: str = "新对话"):
    """Create a new chat session."""
    import uuid
    from datetime import datetime

    session_id = uuid.uuid4().hex[:12]
    now = datetime.now().isoformat()

    session = {
        "id": session_id,
        "title": title,
        "created_at": now,
        "updated_at": now,
        "active_skill": None,
    }
    _sessions[session_id] = session
    _messages[session_id] = []

    return session


@router.get("/{session_id}")
async def get_session(session_id: str):
    """Get a single session with its messages."""
    if session_id not in _sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    session = _sessions[session_id].copy()
    session["messages"] = _messages.get(session_id, [])
    return session


@router.delete("/{session_id}")
async def delete_session(session_id: str):
    """Delete a session and its messages."""
    if session_id not in _sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    del _sessions[session_id]
    _messages.pop(session_id, None)
    return {"ok": True}
