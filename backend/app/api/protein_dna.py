"""Protein & DNA Utilities API Routes"""

from fastapi import APIRouter, HTTPException, Depends
from app.core.security import get_current_user
from app.services.protein_dna_service import (
    DNAInput, ProteinInput, TmInput,
    analyze_dna_sequence, calculate_tm, analyze_protein,
)

router = APIRouter()


@router.post("/dna-analysis")
async def dna_analysis(data: DNAInput, user=Depends(get_current_user)):
    """Comprehensive DNA/RNA sequence analysis."""
    try:
        return analyze_dna_sequence(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/melting-temperature")
async def melting_temperature(data: TmInput, user=Depends(get_current_user)):
    """Calculate primer melting temperature (Tm)."""
    try:
        return calculate_tm(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/protein-analysis")
async def protein_analysis(data: ProteinInput, user=Depends(get_current_user)):
    """Analyze protein sequence: MW, pI, extinction coefficient."""
    try:
        return analyze_protein(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
