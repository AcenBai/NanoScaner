from __future__ import annotations

import threading
import time
from typing import Any

from .pathsafety import validate_token

_lock = threading.Lock()
_JOBS: dict[str, dict[str, Any]] = {}


def _normalize_job_id(job_id: str | None) -> str | None:
    if not job_id:
        return None
    try:
        return validate_token(job_id, field="job_id")
    except ValueError:
        return None


def start_job(job_id: str | None, message: str = "开始处理") -> str | None:
    token = _normalize_job_id(job_id)
    if not token:
        return None
    with _lock:
        _JOBS[token] = {
            "job_id": token,
            "percent": 1,
            "message": message,
            "status": "running",
            "updated_at": time.time(),
        }
    return token


def update_job(job_id: str | None, percent: int, message: str) -> None:
    token = _normalize_job_id(job_id)
    if not token:
        return
    with _lock:
        job = _JOBS.get(token)
        if not job:
            return
        job["percent"] = max(0, min(100, int(percent)))
        job["message"] = message
        job["status"] = "running"
        job["updated_at"] = time.time()


def finish_job(job_id: str | None, message: str = "完成", *, failed: bool = False) -> None:
    token = _normalize_job_id(job_id)
    if not token:
        return
    with _lock:
        job = _JOBS.get(token)
        if not job:
            return
        job["percent"] = job.get("percent", 0) if failed else 100
        job["message"] = message
        job["status"] = "error" if failed else "success"
        job["updated_at"] = time.time()


def get_job(job_id: str) -> dict[str, Any]:
    token = validate_token(job_id, field="job_id")
    with _lock:
        job = _JOBS.get(token)
        if not job:
            return {
                "job_id": token,
                "percent": 0,
                "message": "等待任务开始...",
                "status": "pending",
            }
        return dict(job)
