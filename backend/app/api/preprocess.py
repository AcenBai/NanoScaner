from __future__ import annotations

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

from ..core.pathsafety import resolve_under
from ..core.preprocessing import PROCESSED_DIR, preprocess_signal, sample_signal_points, save_processed_signal
from ..core.progress import finish_job, start_job, update_job
from ..core.signal_io import list_uploaded_signals, load_raw_signal_values

router = APIRouter()


class PreprocessRequest(BaseModel):
    signal_uid: str
    job_id: str | None = None


@router.get("/signals")
def get_uploaded_signals() -> dict[str, list[dict[str, str]]]:
    return {"signals": list_uploaded_signals()}


@router.post("/run")
def run_preprocess(request: PreprocessRequest) -> dict:
    signal_uid = request.signal_uid.strip()
    if not signal_uid:
        raise HTTPException(status_code=400, detail="signal_uid is required.")

    job_id = start_job(request.job_id, "开始预处理")
    try:
        update_job(job_id, 5, "读取原始信号")
        raw_values, metadata = load_raw_signal_values(signal_uid)
        update_job(job_id, 18, f"已读取 {len(raw_values)} 点，开始预处理")
        preprocessing_result = preprocess_signal(
            raw_values,
            on_progress=lambda percent, message: update_job(job_id, percent, message),
        )
        processed_values = preprocessing_result["processed"]
        update_job(job_id, 94, "保存预处理结果")
        output_path = save_processed_signal(signal_uid, processed_values)
        finish_job(job_id, "预处理完成")
    except ValueError as exc:
        finish_job(job_id, str(exc), failed=True)
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        finish_job(job_id, f"Preprocess failed: {exc}", failed=True)
        raise HTTPException(status_code=500, detail=f"Preprocess failed: {exc}") from exc

    raw_preview = sample_signal_points(raw_values, max_points=400)
    processed_preview = sample_signal_points(processed_values, max_points=400)

    return {
        "signal_uid": signal_uid,
        "num_raw_points": len(raw_values),
        "num_processed_points": len(processed_values),
        "raw_preview": raw_preview,
        "processed_preview": processed_preview,
        "processed_path": output_path,
        "status": "success",
        "metadata": metadata,
    }


@router.get("/export/{signal_uid}")
def export_preprocessed_signal(signal_uid: str) -> FileResponse:
    try:
        output_file = resolve_under(PROCESSED_DIR, f"{signal_uid}_processed.csv")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    if not output_file.exists() or not output_file.is_file():
        raise HTTPException(
            status_code=404,
            detail=f"processed result for signal_uid {signal_uid} not found, run preprocess first.",
        )

    return FileResponse(
        path=output_file,
        media_type="text/csv",
        filename=output_file.name,
    )
