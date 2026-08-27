from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import features, ml, preprocess, progress, report, signal

app = FastAPI(title="Nanopore Current Signal AI Platform API")

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "message": "service is healthy"}


app.include_router(signal.router, prefix="/api/signal", tags=["signal"])
app.include_router(preprocess.router, prefix="/api/preprocess", tags=["preprocess"])
app.include_router(features.router, prefix="/api/features", tags=["features"])
app.include_router(ml.router, prefix="/api/ml", tags=["ml"])
app.include_router(report.router, prefix="/api/report", tags=["report"])
app.include_router(progress.router, prefix="/api/progress", tags=["progress"])
