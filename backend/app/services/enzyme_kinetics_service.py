"""
Enzyme Kinetics Calculator Service
Implements:
- Michaelis-Menten kinetics: v = Vmax * [S] / (Km + [S])
- Lineweaver-Burk (double reciprocal) plot data
- Eadie-Hofstee plot data
- Hanes-Woolf plot data
- Inhibition models: competitive, uncompetitive, noncompetitive
- Hill equation for cooperative enzymes
- Curve fitting from experimental data
"""

import numpy as np
from scipy.optimize import curve_fit
from scipy.stats import pearsonr
from typing import List, Optional
from pydantic import BaseModel, Field, validator
import logging

logger = logging.getLogger(__name__)


class MichaelisMentenInput(BaseModel):
    Km: float = Field(..., description="Michaelis constant (mol/L)", gt=0)
    Vmax: float = Field(..., description="Maximum reaction velocity (µmol/min)", gt=0)
    substrate_concentrations: Optional[List[float]] = Field(
        default=None, description="[S] values; auto-generated if None"
    )
    n_points: int = Field(default=50, ge=5, le=500)
    S_min: Optional[float] = Field(default=None, gt=0)
    S_max: Optional[float] = Field(default=None, gt=0)

    @validator("substrate_concentrations", each_item=True, pre=True, always=True)
    def validate_substrate(cls, v):
        if v is not None and v <= 0:
            raise ValueError("Substrate concentrations must be positive")
        return v


class ExperimentalDataInput(BaseModel):
    substrate_concentrations: List[float] = Field(..., min_items=3)
    velocities: List[float] = Field(..., min_items=3)

    @validator("velocities")
    def validate_lengths_match(cls, v, values):
        if "substrate_concentrations" in values and len(v) != len(values["substrate_concentrations"]):
            raise ValueError("Substrate and velocity arrays must have the same length")
        return v


class InhibitionInput(BaseModel):
    Km: float = Field(..., gt=0)
    Vmax: float = Field(..., gt=0)
    inhibitor_concentration: float = Field(..., ge=0)
    Ki: float = Field(..., gt=0, description="Inhibition constant")
    inhibition_type: str = Field(
        ..., description="Type: competitive, uncompetitive, noncompetitive, mixed"
    )
    substrate_concentrations: Optional[List[float]] = Field(default=None)
    n_points: int = Field(default=50, ge=5, le=500)

    @validator("inhibition_type")
    def validate_inhibition_type(cls, v):
        valid = ["competitive", "uncompetitive", "noncompetitive", "mixed"]
        if v.lower() not in valid:
            raise ValueError(f"inhibition_type must be one of {valid}")
        return v.lower()


class HillInput(BaseModel):
    Vmax: float = Field(..., gt=0)
    K_half: float = Field(..., gt=0, description="[S] at half-Vmax")
    n_hill: float = Field(..., gt=0, description="Hill coefficient")
    substrate_concentrations: Optional[List[float]] = Field(default=None)
    n_points: int = Field(default=50, ge=5, le=500)


def michaelis_menten_velocity(S: np.ndarray, Km: float, Vmax: float) -> np.ndarray:
    """v = Vmax * [S] / (Km + [S])"""
    return Vmax * S / (Km + S)


def calculate_michaelis_menten(input_data: MichaelisMentenInput) -> dict:
    """Full Michaelis-Menten curve with all linearization data."""
    Km = input_data.Km
    Vmax = input_data.Vmax

    if input_data.substrate_concentrations:
        S = np.array(input_data.substrate_concentrations)
    else:
        S_min = input_data.S_min or Km * 0.01
        S_max = input_data.S_max or Km * 10
        S = np.linspace(S_min, S_max, input_data.n_points)

    v = michaelis_menten_velocity(S, Km, Vmax)

    # Key parameters
    S_half = Km  # [S] at v = Vmax/2
    v_half = Vmax / 2
    catalytic_efficiency = Vmax / Km  # kcat/Km proxy

    # Lineweaver-Burk (1/v vs 1/[S])
    inv_S = (1 / S).tolist()
    inv_v = (1 / v).tolist()
    lb_slope = Km / Vmax
    lb_intercept = 1 / Vmax
    lb_x_intercept = -1 / Km

    # Eadie-Hofstee (v vs v/[S])
    v_over_S = (v / S).tolist()

    # Hanes-Woolf ([S]/v vs [S])
    S_over_v = (S / v).tolist()

    return {
        "substrate_concentrations": S.tolist(),
        "velocities": v.tolist(),
        "Km": Km,
        "Vmax": Vmax,
        "v_at_Km": round(float(v_half), 6),
        "catalytic_efficiency_proxy": round(float(catalytic_efficiency), 6),
        "percent_Vmax_at_Km": 50.0,
        "S_at_90_percent_Vmax": round(float(9 * Km), 6),
        "S_at_10_percent_Vmax": round(float(Km / 9), 6),
        "lineweaver_burk": {
            "inv_S": inv_S,
            "inv_v": inv_v,
            "slope": round(float(lb_slope), 8),
            "y_intercept": round(float(lb_intercept), 8),
            "x_intercept": round(float(lb_x_intercept), 8),
            "description": "y-intercept = 1/Vmax, x-intercept = -1/Km, slope = Km/Vmax",
        },
        "eadie_hofstee": {
            "v_values": v.tolist(),
            "v_over_S": v_over_S,
            "slope": round(float(-Km), 6),
            "y_intercept": round(float(Vmax), 6),
            "description": "v = Vmax - Km*(v/[S]); slope = -Km, y-intercept = Vmax",
        },
        "hanes_woolf": {
            "S_values": S.tolist(),
            "S_over_v": S_over_v,
            "slope": round(float(1 / Vmax), 8),
            "y_intercept": round(float(Km / Vmax), 8),
            "description": "[S]/v = Km/Vmax + [S]/Vmax; slope = 1/Vmax",
        },
    }


def fit_experimental_data(input_data: ExperimentalDataInput) -> dict:
    """
    Fit Michaelis-Menten parameters from experimental data
    using nonlinear least squares (scipy.optimize.curve_fit).
    """
    S = np.array(input_data.substrate_concentrations)
    v_obs = np.array(input_data.velocities)

    # Initial guess using Lineweaver-Burk linearization
    inv_S = 1 / S
    inv_v = 1 / v_obs
    try:
        coeffs = np.polyfit(inv_S, inv_v, 1)
        Vmax_guess = 1 / coeffs[1] if coeffs[1] > 0 else max(v_obs) * 2
        Km_guess = coeffs[0] * Vmax_guess
        if Km_guess <= 0:
            Km_guess = np.median(S)
    except Exception:
        Km_guess = np.median(S)
        Vmax_guess = max(v_obs) * 1.5

    try:
        popt, pcov = curve_fit(
            michaelis_menten_velocity,
            S,
            v_obs,
            p0=[max(Km_guess, 1e-10), max(Vmax_guess, 1e-10)],
            bounds=(0, np.inf),
            maxfev=10000,
        )
        Km_fit, Vmax_fit = popt
        perr = np.sqrt(np.diag(pcov))
        Km_err, Vmax_err = perr

        v_pred = michaelis_menten_velocity(S, Km_fit, Vmax_fit)
        residuals = v_obs - v_pred
        ss_res = np.sum(residuals**2)
        ss_tot = np.sum((v_obs - np.mean(v_obs)) ** 2)
        r_squared = 1 - ss_res / ss_tot if ss_tot > 0 else 0

        # Generate smooth curve for plotting
        S_plot = np.linspace(min(S) * 0.1, max(S) * 2, 200)
        v_plot = michaelis_menten_velocity(S_plot, Km_fit, Vmax_fit)

        return {
            "success": True,
            "Km_fitted": round(float(Km_fit), 6),
            "Vmax_fitted": round(float(Vmax_fit), 6),
            "Km_std_error": round(float(Km_err), 6),
            "Vmax_std_error": round(float(Vmax_err), 6),
            "r_squared": round(float(r_squared), 6),
            "residuals": residuals.tolist(),
            "experimental_S": S.tolist(),
            "experimental_v": v_obs.tolist(),
            "fitted_S": S_plot.tolist(),
            "fitted_v": v_plot.tolist(),
            "catalytic_efficiency": round(float(Vmax_fit / Km_fit), 6),
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


def calculate_inhibition(input_data: InhibitionInput) -> dict:
    """
    Enzyme inhibition models:
    - Competitive: Km_app = Km(1 + [I]/Ki), Vmax unchanged
    - Uncompetitive: Vmax_app = Vmax/(1 + [I]/Ki), Km_app = Km/(1 + [I]/Ki)
    - Noncompetitive: Vmax_app = Vmax/(1 + [I]/Ki), Km unchanged
    - Mixed: both Km and Vmax affected
    """
    Km = input_data.Km
    Vmax = input_data.Vmax
    I = input_data.inhibitor_concentration
    Ki = input_data.Ki
    itype = input_data.inhibition_type

    alpha = 1 + I / Ki  # competitive factor

    if itype == "competitive":
        Km_app = Km * alpha
        Vmax_app = Vmax
    elif itype == "uncompetitive":
        Km_app = Km / alpha
        Vmax_app = Vmax / alpha
    elif itype == "noncompetitive":
        Km_app = Km
        Vmax_app = Vmax / alpha
    elif itype == "mixed":
        alpha_prime = 1 + I / (Ki * 2)  # simplified mixed
        Km_app = Km * alpha / alpha_prime
        Vmax_app = Vmax / alpha_prime

    if input_data.substrate_concentrations:
        S = np.array(input_data.substrate_concentrations)
    else:
        S = np.linspace(Km * 0.01, Km * 10, input_data.n_points)

    v_uninhibited = michaelis_menten_velocity(S, Km, Vmax)
    v_inhibited = michaelis_menten_velocity(S, Km_app, Vmax_app)

    percent_inhibition = ((v_uninhibited - v_inhibited) / v_uninhibited * 100)

    return {
        "inhibition_type": itype,
        "original_Km": Km,
        "original_Vmax": Vmax,
        "apparent_Km": round(float(Km_app), 6),
        "apparent_Vmax": round(float(Vmax_app), 6),
        "inhibitor_concentration": I,
        "Ki": Ki,
        "alpha": round(float(alpha), 6),
        "substrate_concentrations": S.tolist(),
        "velocities_uninhibited": v_uninhibited.tolist(),
        "velocities_inhibited": v_inhibited.tolist(),
        "percent_inhibition": percent_inhibition.tolist(),
        "avg_percent_inhibition": round(float(np.mean(percent_inhibition)), 2),
    }


def calculate_hill(input_data: HillInput) -> dict:
    """
    Hill equation for cooperative binding:
    v = Vmax * [S]^n / (K^n + [S]^n)
    n > 1: positive cooperativity
    n < 1: negative cooperativity
    n = 1: Michaelis-Menten
    """
    Vmax = input_data.Vmax
    K = input_data.K_half
    n = input_data.n_hill

    if input_data.substrate_concentrations:
        S = np.array(input_data.substrate_concentrations)
    else:
        S = np.linspace(K * 0.01, K * 10, input_data.n_points)

    v = Vmax * S**n / (K**n + S**n)

    # Hill plot: log(v/(Vmax-v)) vs log([S]) → slope = n
    valid = (v > 0) & (v < Vmax)
    S_hill = S[valid]
    v_hill = v[valid]
    log_S = np.log10(S_hill)
    log_ratio = np.log10(v_hill / (Vmax - v_hill))

    cooperativity = (
        "Positive cooperativity (sigmoidal)"
        if n > 1
        else "Negative cooperativity"
        if n < 1
        else "Non-cooperative (Michaelis-Menten)"
    )

    return {
        "substrate_concentrations": S.tolist(),
        "velocities": v.tolist(),
        "Vmax": Vmax,
        "K_half": K,
        "hill_coefficient": n,
        "cooperativity": cooperativity,
        "hill_plot": {
            "log_S": log_S.tolist(),
            "log_ratio": log_ratio.tolist(),
            "slope": n,
            "description": "log(v/(Vmax-v)) vs log([S]); slope = Hill coefficient (n)",
        },
        "S_at_10_percent_Vmax": round(float(K * (0.1 / 0.9) ** (1 / n)), 6),
        "S_at_90_percent_Vmax": round(float(K * (0.9 / 0.1) ** (1 / n)), 6),
    }
