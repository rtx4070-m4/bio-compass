"""Enzyme Kinetics API Routes"""

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.security import get_current_user
from app.services.enzyme_kinetics_service import (
    MichaelisMentenInput,
    ExperimentalDataInput,
    InhibitionInput,
    HillInput,
    calculate_michaelis_menten,
    fit_experimental_data,
    calculate_inhibition,
    calculate_hill,
)
from app.models.calculation import Calculation
import logging

logger = logging.getLogger(__name__)
router = APIRouter()


async def save_calc(db, ctype, inputs, outputs, user=None):
    try:
        calc = Calculation(
            user_id=user.id if user else None,
            calculator_type=ctype,
            inputs=inputs,
            outputs={},
        )
        db.add(calc)
        await db.commit()
    except Exception as e:
        logger.warning(f"Save failed: {e}")


@router.post("/michaelis-menten")
async def michaelis_menten(
    data: MichaelisMentenInput,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """
    Calculate Michaelis-Menten kinetics curve.
    v = Vmax * [S] / (Km + [S])
    Returns velocities + all 3 linearization plots.
    """
    try:
        result = calculate_michaelis_menten(data)
        await save_calc(db, "michaelis_menten", data.dict(), result, user)
        return result
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/fit-experimental")
async def fit_experimental(
    data: ExperimentalDataInput,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """
    Fit Michaelis-Menten parameters from experimental data
    using nonlinear least squares (scipy.optimize.curve_fit).
    """
    try:
        result = fit_experimental_data(data)
        if not result["success"]:
            raise HTTPException(status_code=422, detail=result.get("error", "Fitting failed"))
        await save_calc(db, "enzyme_fit", data.dict(), result, user)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/inhibition")
async def enzyme_inhibition(
    data: InhibitionInput,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """
    Enzyme inhibition kinetics.
    Types: competitive, uncompetitive, noncompetitive, mixed.
    """
    try:
        result = calculate_inhibition(data)
        await save_calc(db, "enzyme_inhibition", data.dict(), result, user)
        return result
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))


@router.post("/hill")
async def hill_equation(
    data: HillInput,
    db: AsyncSession = Depends(get_db),
    user=Depends(get_current_user),
):
    """
    Hill equation for cooperative binding/kinetics.
    v = Vmax * [S]^n / (K^n + [S]^n)
    """
    try:
        result = calculate_hill(data)
        await save_calc(db, "hill_equation", data.dict(), result, user)
        return result
    except Exception as e:
        raise HTTPException(status_code=422, detail=str(e))
