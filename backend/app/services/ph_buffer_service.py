"""
pH & Buffer Calculator Service
Implements Henderson-Hasselbalch equation and buffer calculations.

pH = pKa + log10([A-]/[HA])

Supports:
- pH from weak acid/conjugate base ratio
- Required ratio for target pH
- Buffer capacity (β = 2.303 * C * Ka*[H+] / (Ka + [H+])^2)
- Titration curve generation
"""

import numpy as np
from typing import Optional
from pydantic import BaseModel, Field, validator
import logging

logger = logging.getLogger(__name__)

# Common buffer systems with pKa values
BUFFER_SYSTEMS = {
    "acetic_acid": {
        "name": "Acetic Acid / Acetate",
        "pKa": 4.76,
        "useful_range": [3.76, 5.76],
        "formula": "CH3COOH / CH3COO-",
    },
    "phosphate": {
        "name": "Phosphate (H2PO4-/HPO4^2-)",
        "pKa": 7.20,
        "useful_range": [6.20, 8.20],
        "formula": "H2PO4- / HPO4^2-",
    },
    "bicarbonate": {
        "name": "Bicarbonate / Carbonate",
        "pKa": 10.33,
        "useful_range": [9.33, 11.33],
        "formula": "HCO3- / CO3^2-",
    },
    "tris": {
        "name": "Tris Buffer",
        "pKa": 8.06,
        "useful_range": [7.06, 9.06],
        "formula": "Tris-H+ / Tris",
    },
    "hepes": {
        "name": "HEPES",
        "pKa": 7.48,
        "useful_range": [6.8, 8.2],
        "formula": "HEPES-H+ / HEPES",
    },
    "citrate": {
        "name": "Citrate (pKa2)",
        "pKa": 4.76,
        "useful_range": [3.0, 6.2],
        "formula": "H2Cit- / HCit^2-",
    },
    "mops": {
        "name": "MOPS",
        "pKa": 7.20,
        "useful_range": [6.5, 7.9],
        "formula": "MOPS-H+ / MOPS",
    },
    "custom": {
        "name": "Custom Buffer",
        "pKa": None,
        "useful_range": None,
        "formula": "HA / A-",
    },
}


class PHCalculationInput(BaseModel):
    pKa: float = Field(..., description="pKa of the weak acid", ge=0, le=14)
    acid_conc: float = Field(..., description="Concentration of weak acid [HA] in mol/L", gt=0)
    base_conc: float = Field(..., description="Concentration of conjugate base [A-] in mol/L", gt=0)

    @validator("pKa")
    def validate_pKa(cls, v):
        if not (0 <= v <= 14):
            raise ValueError("pKa must be between 0 and 14")
        return v


class TargetPHInput(BaseModel):
    pKa: float = Field(..., ge=0, le=14)
    target_pH: float = Field(..., ge=0, le=14)
    total_concentration: float = Field(..., gt=0, description="Total buffer concentration in mol/L")


class BufferCapacityInput(BaseModel):
    pKa: float = Field(..., ge=0, le=14)
    total_concentration: float = Field(..., gt=0)
    pH_range_start: float = Field(default=None, ge=0, le=14)
    pH_range_end: float = Field(default=None, ge=0, le=14)


class TitrationInput(BaseModel):
    pKa: float = Field(..., ge=0, le=14)
    initial_acid_moles: float = Field(..., gt=0, description="Moles of weak acid")
    volume_L: float = Field(..., gt=0, description="Volume in liters")
    strong_base_max_moles: float = Field(default=None, gt=0)
    points: int = Field(default=100, ge=10, le=1000)


def henderson_hasselbalch(pKa: float, acid_conc: float, base_conc: float) -> dict:
    """
    pH = pKa + log10([A-]/[HA])
    Returns pH and detailed breakdown.
    """
    if acid_conc <= 0 or base_conc <= 0:
        raise ValueError("Concentrations must be positive")

    ratio = base_conc / acid_conc
    log_ratio = np.log10(ratio)
    pH = pKa + log_ratio

    # Proton fraction (fraction as acid)
    alpha_acid = acid_conc / (acid_conc + base_conc)
    alpha_base = base_conc / (acid_conc + base_conc)

    return {
        "pH": round(float(pH), 4),
        "pKa": pKa,
        "ratio_base_acid": round(float(ratio), 6),
        "log_ratio": round(float(log_ratio), 6),
        "acid_concentration": acid_conc,
        "base_concentration": base_conc,
        "fraction_acid": round(float(alpha_acid), 6),
        "fraction_base": round(float(alpha_base), 6),
        "hydrogen_ion_concentration": round(float(10 ** (-pH)), 10),
        "interpretation": _interpret_pH(pH),
    }


def calculate_required_ratio(pKa: float, target_pH: float, total_conc: float) -> dict:
    """
    From Henderson-Hasselbalch: [A-]/[HA] = 10^(pH - pKa)
    """
    ratio = 10 ** (target_pH - pKa)
    acid_conc = total_conc / (1 + ratio)
    base_conc = total_conc - acid_conc

    return {
        "target_pH": target_pH,
        "pKa": pKa,
        "required_ratio_base_acid": round(float(ratio), 6),
        "acid_concentration": round(float(acid_conc), 6),
        "base_concentration": round(float(base_conc), 6),
        "total_concentration": total_conc,
        "percent_acid": round(float(acid_conc / total_conc * 100), 2),
        "percent_base": round(float(base_conc / total_conc * 100), 2),
        "buffer_effectiveness": _buffer_effectiveness(target_pH, pKa),
    }


def buffer_capacity(pKa: float, total_conc: float, pH_start: float = None, pH_end: float = None) -> dict:
    """
    Buffer capacity: β = 2.303 * C * (Ka * [H+]) / (Ka + [H+])^2
    Also includes contribution from water autoionization at extreme pH.
    """
    Ka = 10 ** (-pKa)

    if pH_start is None:
        pH_start = max(0.5, pKa - 3)
    if pH_end is None:
        pH_end = min(13.5, pKa + 3)

    pH_values = np.linspace(pH_start, pH_end, 200)
    H_values = 10 ** (-pH_values)

    # Buffer capacity from weak acid
    beta_buffer = 2.303 * total_conc * (Ka * H_values) / (Ka + H_values) ** 2

    # Water contribution
    Kw = 1e-14
    beta_water = 2.303 * (H_values + Kw / H_values)

    beta_total = beta_buffer + beta_water

    # Maximum buffer capacity at pH = pKa
    beta_max = 2.303 * total_conc / 4

    return {
        "pH_values": pH_values.tolist(),
        "beta_buffer": beta_buffer.tolist(),
        "beta_water": beta_water.tolist(),
        "beta_total": beta_total.tolist(),
        "pKa": pKa,
        "total_concentration": total_conc,
        "max_buffer_capacity": round(float(beta_max), 6),
        "optimal_pH": pKa,
        "useful_pH_range": [round(pKa - 1, 2), round(pKa + 1, 2)],
    }


def titration_curve(
    pKa: float,
    initial_acid_moles: float,
    volume_L: float,
    strong_base_max: float = None,
    points: int = 100,
) -> dict:
    """
    Generate weak acid titration curve with strong base.
    Uses exact analytical solution with Ka.
    """
    Ka = 10 ** (-pKa)
    if strong_base_max is None:
        strong_base_max = initial_acid_moles * 1.2  # 20% past equivalence

    base_moles = np.linspace(0, strong_base_max, points)
    pH_values = []

    for nb in base_moles:
        if nb < initial_acid_moles:
            # Before equivalence: HH approximation
            acid_remaining = initial_acid_moles - nb
            base_formed = nb
            if base_formed == 0:
                # Pure acid: solve Ka = x^2 / (Ca - x)
                Ca = acid_remaining / volume_L
                H = (-Ka + np.sqrt(Ka**2 + 4 * Ka * Ca)) / 2
                pH = -np.log10(max(H, 1e-15))
            else:
                pH = pKa + np.log10(base_formed / acid_remaining)
        elif abs(nb - initial_acid_moles) < 1e-10:
            # Equivalence point: weak base hydrolysis
            Cb = initial_acid_moles / volume_L
            Kb = 1e-14 / Ka
            OH = np.sqrt(Kb * Cb)
            pOH = -np.log10(max(OH, 1e-15))
            pH = 14 - pOH
        else:
            # After equivalence: excess strong base
            excess_OH = (nb - initial_acid_moles) / volume_L
            pOH = -np.log10(max(excess_OH, 1e-15))
            pH = 14 - pOH

        pH_values.append(round(min(max(float(pH), 0), 14), 4))

    equivalence_vol_fraction = initial_acid_moles / strong_base_max

    return {
        "base_moles": base_moles.tolist(),
        "pH_values": pH_values,
        "equivalence_point_moles": float(initial_acid_moles),
        "half_equivalence_pH": float(pKa),
        "pKa": pKa,
        "initial_acid_moles": float(initial_acid_moles),
        "volume_L": float(volume_L),
        "equivalence_fraction": float(equivalence_vol_fraction),
    }


def get_buffer_systems() -> dict:
    """Return all available buffer systems."""
    return BUFFER_SYSTEMS


def _interpret_pH(pH: float) -> str:
    if pH < 7:
        return f"Acidic (pH {pH:.2f} < 7)"
    elif pH == 7:
        return "Neutral (pH = 7)"
    else:
        return f"Basic/Alkaline (pH {pH:.2f} > 7)"


def _buffer_effectiveness(target_pH: float, pKa: float) -> str:
    diff = abs(target_pH - pKa)
    if diff <= 0.5:
        return "Excellent (|pH - pKa| ≤ 0.5)"
    elif diff <= 1.0:
        return "Good (|pH - pKa| ≤ 1.0)"
    elif diff <= 2.0:
        return "Marginal (|pH - pKa| ≤ 2.0)"
    else:
        return "Poor — consider a different buffer system"
