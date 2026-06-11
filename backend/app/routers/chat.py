"""Chat API with SSE streaming."""
import json
import asyncio
from fastapi import APIRouter, Request
from sse_starlette.sse import EventSourceResponse
from app.models.schemas import ChatRequest
from app.agents.engine import get_engine
from app.routers.sessions import _sessions, _messages
from datetime import datetime

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.options("/stream")
async def chat_stream_options():
    """Handle CORS preflight for the SSE stream endpoint."""
    return {}


@router.post("/stream")
async def chat_stream(request: ChatRequest):
    """SSE streaming chat endpoint."""
    session_id = request.session_id
    user_message = request.message

    # Auto-create session if not exists (frontend may create locally)
    now = datetime.now().isoformat()
    if session_id not in _sessions:
        _sessions[session_id] = {
            "id": session_id,
            "title": user_message[:30] + ("..." if len(user_message) > 30 else ""),
            "created_at": now,
            "updated_at": now,
            "active_skill": None,
        }
    if session_id not in _messages:
        _messages[session_id] = []

    # Get history
    history = _messages.get(session_id, [])
    history_for_llm = [
        {"role": m["role"], "content": m["content"]}
        for m in history
    ]

    # Save user message
    user_msg = {
        "id": f"msg_{now}",
        "session_id": session_id,
        "role": "user",
        "content": user_message,
        "sources": [],
        "created_at": now,
    }
    _messages[session_id].append(user_msg)

    # Update session
    _sessions[session_id]["updated_at"] = now
    # Auto-title: use first ~30 chars of first user message
    if _sessions[session_id]["title"] == "新对话" and len(_messages[session_id]) <= 2:
        _sessions[session_id]["title"] = user_message[:30] + ("..." if len(user_message) > 30 else "")

    engine = get_engine()

    full_response = ""
    sources = []

    async def event_generator():
        nonlocal full_response, sources
        try:
            async for event in engine.chat_stream(
                session_id=session_id,
                user_message=user_message,
                history=history_for_llm,
            ):
                event_type = event.get("event", "token")
                event_data = event.get("data", "")

                if event_type == "token":
                    full_response += event_data
                elif event_type == "skill_start":
                    full_response = f"🔧 正在运行 **{event_data}**...\n\n"

                yield {
                    "event": event_type,
                    "data": json.dumps(
                        {"event": event_type, "data": event_data},
                        ensure_ascii=False,
                    ),
                }

                # Small delay to prevent overwhelming the client
                await asyncio.sleep(0.01)

            # Save assistant message after stream completes
            assistant_msg = {
                "id": f"msg_{datetime.now().isoformat()}",
                "session_id": session_id,
                "role": "assistant",
                "content": full_response,
                "sources": sources,
                "created_at": datetime.now().isoformat(),
            }
            _messages[session_id].append(assistant_msg)

        except Exception as e:
            yield {
                "event": "error",
                "data": json.dumps(
                    {"event": "error", "data": str(e)},
                    ensure_ascii=False,
                ),
            }

    return EventSourceResponse(event_generator())
