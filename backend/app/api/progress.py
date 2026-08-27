from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..core.progress import get_job

router = APIRouter()


@router.get("/{job_id}")
def read_progress(job_id: str) -> dict:
    try:
        return get_job(job_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
