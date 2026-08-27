from __future__ import annotations

import asyncio

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from ..core.progress import finish_job
from ..core.signal_io import save_uploaded_signal_bytes

router = APIRouter()


@router.post("/upload")
async def upload_signal(
    sample_name: str = Form(...),
    sample_index: str = Form(...),
    pressure_type: str = Form(...),
    file: UploadFile = File(...),
    job_id: str | None = Form(None),
) -> dict:
    if not sample_name or not sample_name.strip():
        raise HTTPException(status_code=400, detail="sample_name is required.")
    if not sample_index or not sample_index.strip():
        raise HTTPException(status_code=400, detail="sample_index is required.")
    if not pressure_type or not pressure_type.strip():
        raise HTTPException(status_code=400, detail="pressure_type is required.")

    try:
        file_bytes = await file.read()
        return await asyncio.to_thread(
            save_uploaded_signal_bytes,
            sample_name,
            sample_index,
            pressure_type.strip(),
            file.filename or "",
            file_bytes,
            job_id,
        )
    except ValueError as exc:
        finish_job(job_id, str(exc), failed=True)
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        finish_job(job_id, f"Upload failed: {exc}", failed=True)
        raise HTTPException(status_code=500, detail=f"Upload failed: {exc}") from exc
