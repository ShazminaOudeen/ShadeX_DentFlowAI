from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import fees, followups, patients, queue, quotes, voice
from app.core.config import settings
from app.core.db import db

app = FastAPI(
    title="DentFlow AI API",
    description="Voice-to-FDI charting, LKR quoting, and follow-up backend for Team ShadeX (SparkX '26).",
    version="0.6.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    # FastAPI requires regex (not wildcards inside allow_origins) for Vercel preview/prod URLs
    allow_origin_regex=r"^https://.*\.vercel\.app$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "service": "DentFlow AI API",
        "status": "ok",
        "db_mode": db.db_mode,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health():
    return {
        "status": "ok",
        "db_mode": db.db_mode,
    }


# Module M1, M2, M4, M6 & Patient Records routers
app.include_router(queue.router, prefix="/api/v1")
app.include_router(fees.router, prefix="/api/v1")
app.include_router(voice.router, prefix="/api/v1")
app.include_router(quotes.router, prefix="/api/v1")
app.include_router(followups.router, prefix="/api/v1")
app.include_router(patients.router, prefix="/api/v1")
