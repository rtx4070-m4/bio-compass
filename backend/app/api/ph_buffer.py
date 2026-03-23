"""pH & Buffer API Routes"""

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import get_current_user
from app.services.ph_buffer_service import (
    PHCalculationInput,
    TargetPHInput,
    BufferCapacityInput,
    TitrationInput,
    henderson_hasselbalch,
    calculate_required_ratio,
    buffer_capacity,
    titration_curve,
    get_buffer_systems,
)
from app.models.calculation import Calculation
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


async def save_calculation(db, calculator_type, inputs, outputs, user=None):
    try:
        calc = Calculation(
            user_id=user.id if user else None,
            calculator_type=calculator_type,
            inputs=inputs,
            outputs=outputs,
        )
        db.add(calc)
        await db.commit()
    except Exception as e:
        logger.warning(f"Failed to save calculation: {e}")


@router.get("/buffer-systems")
async def get_buffer_systems_endpoint():
    """Get all available buffer systems with pKa values."""
    return get_buffer_systems()


@router.post("/calculate")
async def calculate_ph(
    data: PHCalculationInput,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """
    Calculate pH using Henderson-Hasselbalch equation.
    pH = pKa + log10([A-]/[HA])
    """
    try:
        result = henderson_hasselbalch(data.pKa, data.acid_conc, data.base_conc)
        await save_calculation(db, "ph_buffer", data.dict(), result, user)
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/target-ratio")
async def calculate_target_ratio(
    data: TargetPHInput,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """Calculate acid/base ratio needed for a target pH."""
    try:
        result = calculate_required_ratio(data.pKa, data.target_pH, data.total_concentration)
        await save_calculation(db, "ph_target_ratio", data.dict(), result, user)
        return result
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/buffer-capacity")
async def calculate_buffer_capacity(
    data: BufferCapacityInput,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """Calculate buffer capacity across pH range."""
    try:
        result = buffer_capacity(
            data.pKa,
            data.total_concentration,
            data.pH_range_start,
            data.pH_range_end,
        )
        await save_calculation(db, "buffer_capacity", data.dict(), {}, user)
        return result
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/titration-curve")
async def calculate_titration(
    data: TitrationInput,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """Generate weak acid titration curve with strong base."""
    try:
        result = titration_curve(
            data.pKa,
            data.initial_acid_moles,
            data.volume_L,
            data.strong_base_max_moles,
            data.points,
        )
        await save_calculation(db, "titration_curve", data.dict(), {}, user)
        return result
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
