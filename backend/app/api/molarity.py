"""Molarity & Dilution API Routes"""

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import get_current_user
from app.services.molarity_service import (
    MolarityFromMassInput, MassFromMolarityInput, DilutionInput,
    SerialDilutionInput, OsmolarityInput,
    calculate_molarity, calculate_mass_needed, calculate_dilution,
    calculate_serial_dilution, calculate_osmolarity, get_common_compounds,
)

router = APIRouter()


@router.get("/compounds")
async def common_compounds():
    return get_common_compounds()


@router.post("/from-mass")
async def molarity_from_mass(data: MolarityFromMassInput, user=Depends(get_current_user)):
    try:
        return calculate_molarity(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/mass-needed")
async def mass_needed(data: MassFromMolarityInput, user=Depends(get_current_user)):
    try:
        return calculate_mass_needed(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/dilution")
async def dilution(data: DilutionInput, user=Depends(get_current_user)):
    try:
        return calculate_dilution(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/serial-dilution")
async def serial_dilution(data: SerialDilutionInput, user=Depends(get_current_user)):
    try:
        return calculate_serial_dilution(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/osmolarity")
async def osmolarity(data: OsmolarityInput, user=Depends(get_current_user)):
    try:
        return calculate_osmolarity(data)
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
