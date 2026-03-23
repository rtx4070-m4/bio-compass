"""
Biochemistry Calculator Platform - FastAPI Backend
Production-ready API with scientific computation modules.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager
import logging

from app.api import (
    ph_buffer,
    enzyme_kinetics,
    gibbs_energy,
    molarity,
    protein_dna,
    auth,
    export,
)
from app.core.config import settings
from app.core.database import init_db

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Biochemistry Calculator Platform...")
    await init_db()
    yield
    logger.info("Shutting down...")


app = FastAPI(
    title="Biochemistry Calculator API",
    description="Production-grade API for biochemical calculations including pH, enzyme kinetics, thermodynamics, and more.",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(ph_buffer.router, prefix="/api/ph", tags=["pH & Buffer"])
app.include_router(enzyme_kinetics.router, prefix="/api/enzyme", tags=["Enzyme Kinetics"])
app.include_router(gibbs_energy.router, prefix="/api/gibbs", tags=["Gibbs Free Energy"])
app.include_router(molarity.router, prefix="/api/molarity", tags=["Molarity & Dilution"])
app.include_router(protein_dna.router, prefix="/api/bio", tags=["Protein & DNA"])
app.include_router(export.router, prefix="/api/export", tags=["Export"])


@app.get("/api/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "version": "1.0.0",
        "platform": "Biochemistry Calculator Platform",
    }


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "Welcome to the Biochemistry Calculator API",
        "docs": "/api/docs",
    }
