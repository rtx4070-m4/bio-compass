"""Gibbs Free Energy API Routes"""

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import get_current_user
from app.services.gibbs_service import (
    GibbsStandardInput, GibbsFromKeqInput, GibbsFromQInput,
    TemperatureEffectInput, CoupledReactionInput,
    calculate_gibbs_standard, calculate_gibbs_from_keq,
    calculate_gibbs_with_Q, calculate_temperature_effect,
    calculate_coupled_reactions, get_biochemical_energies,
)

router = APIRouter()


@router.get("/biochemical-energies")
async def biochemical_energies():
    return get_biochemical_energies()


@router.post("/standard")
async def gibbs_standard(data: GibbsStandardInput, db: AsyncSession = Depends(get_db), user=Depends(get_current_user)):
    try:
        return calculate_gibbs_standard(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/from-keq")
async def gibbs_from_keq(data: GibbsFromKeqInput, db: AsyncSession = Depends(get_db), user=Depends(get_current_user)):
    try:
        return calculate_gibbs_from_keq(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/with-quotient")
async def gibbs_with_q(data: GibbsFromQInput, db: AsyncSession = Depends(get_db), user=Depends(get_current_user)):
    try:
        return calculate_gibbs_with_Q(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/temperature-effect")
async def temp_effect(data: TemperatureEffectInput, db: AsyncSession = Depends(get_db), user=Depends(get_current_user)):
    try:
        return calculate_temperature_effect(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/coupled-reactions")
async def coupled(data: CoupledReactionInput, db: AsyncSession = Depends(get_db), user=Depends(get_current_user)):
    try:
        return calculate_coupled_reactions(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
