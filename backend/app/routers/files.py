"""File upload API routes."""
import os
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.config import get_settings

router = APIRouter(prefix="/api/upload", tags=["files"])

settings = get_settings()


@router.post("")
async def upload_file(file: UploadFile = File(...)):
    """Upload a file (image, document, etc.)."""
    # Validate size
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    content = await file.read()
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Max {settings.max_upload_size_mb}MB.",
        )

    # Generate unique filename
    ext = os.path.splitext(file.filename or ".bin")[1]
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(settings.upload_path, filename)

    # Ensure upload dir exists
    os.makedirs(settings.upload_path, exist_ok=True)

    # Save file
    with open(filepath, "wb") as f:
        f.write(content)

    return {
        "filename": file.filename,
        "path": filepath,
        "size_bytes": len(content),
        "content_type": file.content_type,
    }
