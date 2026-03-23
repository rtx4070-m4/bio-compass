"""
Gibbs Free Energy Calculator Service

Implements:
- ΔG = ΔH - TΔS (standard)
- ΔG = ΔG° + RT·ln(Q) (reaction quotient)
- ΔG° = -RT·ln(Keq)
- Spontaneity analysis
- Temperature effect on spontaneity
- Coupled reactions
- ATP hydrolysis energetics
"""

import numpy as np
from typing import List, Optional
from pydantic import BaseModel, Field
import logging

logger = logging.getLogger(__name__)

# Physical constants
R = 8.314  # J/(mol·K) — gas constant
R_kcal = 1.987e-3  # kcal/(mol·K)

# Standard biochemical energies (kJ/mol at 37°C, pH 7)
BIOCHEMICAL_ENERGIES = {
    "ATP_hydrolysis": {
        "name": "ATP → ADP + Pi",
        "delta_G_standard": -30.5,  # kJ/mol
        "delta_G_prime": -54.0,  # kJ/mol (physiological conditions)
        "unit": "kJ/mol",
    },
    "glucose_oxidation": {
        "name": "Glucose + 6O2 → 6CO2 + 6H2O",
        "delta_G_standard": -2870,
        "unit": "kJ/mol",
    },
    "NADH_oxidation": {
        "name": "NADH + H+ → NAD+ + 2e- (to complex I)",
        "delta_G_standard": -220,
        "unit": "kJ/mol",
    },
    "acetyl_CoA_TCA": {
        "name": "Acetyl-CoA through TCA cycle",
        "delta_G_standard": -826,
        "unit": "kJ/mol",
    },
}


class GibbsStandardInput(BaseModel):
    delta_H: float = Field(..., description="Enthalpy change (kJ/mol)")
    delta_S: float = Field(..., description="Entropy change (J/mol/K)")
    temperature_C: float = Field(default=25.0, description="Temperature in Celsius")


class GibbsFromKeqInput(BaseModel):
    Keq: float = Field(..., gt=0, description="Equilibrium constant")
    temperature_C: float = Field(default=25.0)


class GibbsFromQInput(BaseModel):
    delta_G_standard: float = Field(..., description="Standard Gibbs free energy (kJ/mol)")
    reaction_quotient: float = Field(..., gt=0, description="Reaction quotient Q")
    temperature_C: float = Field(default=25.0)


class TemperatureEffectInput(BaseModel):
    delta_H: float = Field(..., description="Enthalpy change (kJ/mol)")
    delta_S: float = Field(..., description="Entropy change (J/mol/K)")
    temp_min_C: float = Field(default=0.0)
    temp_max_C: float = Field(default=100.0)
    n_points: int = Field(default=100, ge=10, le=500)


class CoupledReactionInput(BaseModel):
    reactions: List[dict] = Field(
        ...,
        description="List of dicts with keys: name, delta_G (kJ/mol), stoichiometry (int)",
        min_items=2,
    )
    temperature_C: float = Field(default=25.0)


def calculate_gibbs_standard(input_data: GibbsStandardInput) -> dict:
    """ΔG = ΔH - T·ΔS"""
    T = input_data.temperature_C + 273.15  # Kelvin
    delta_H_J = input_data.delta_H * 1000  # Convert to J/mol
    delta_G_J = delta_H_J - T * input_data.delta_S
    delta_G = delta_G_J / 1000  # Back to kJ/mol

    spontaneous = delta_G < 0
    at_equilibrium = abs(delta_G) < 0.1

    return {
        "delta_G": round(float(delta_G), 4),
        "delta_H": input_data.delta_H,
        "delta_S": input_data.delta_S,
        "temperature_K": round(float(T), 2),
        "temperature_C": input_data.temperature_C,
        "T_delta_S": round(float(T * input_data.delta_S / 1000), 4),
        "spontaneous": spontaneous,
        "at_equilibrium": at_equilibrium,
        "interpretation": _interpret_gibbs(delta_G, input_data.delta_H, input_data.delta_S, T),
        "unit": "kJ/mol",
        "Keq_estimate": round(float(np.exp(-delta_G * 1000 / (R * T))), 6),
    }


def calculate_gibbs_from_keq(input_data: GibbsFromKeqInput) -> dict:
    """ΔG° = -RT·ln(Keq)"""
    T = input_data.temperature_C + 273.15
    delta_G = -R * T * np.log(input_data.Keq) / 1000  # kJ/mol

    return {
        "delta_G_standard": round(float(delta_G), 4),
        "Keq": input_data.Keq,
        "temperature_K": round(float(T), 2),
        "temperature_C": input_data.temperature_C,
        "ln_Keq": round(float(np.log(input_data.Keq)), 6),
        "log10_Keq": round(float(np.log10(input_data.Keq)), 6),
        "spontaneous": delta_G < 0,
        "unit": "kJ/mol",
        "interpretation": (
            "Strongly favors products" if input_data.Keq > 1000
            else "Favors products" if input_data.Keq > 1
            else "Favors reactants"
        ),
    }


def calculate_gibbs_with_Q(input_data: GibbsFromQInput) -> dict:
    """ΔG = ΔG° + RT·ln(Q)"""
    T = input_data.temperature_C + 273.15
    dG0 = input_data.delta_G_standard * 1000  # J/mol
    RT_lnQ = R * T * np.log(input_data.reaction_quotient)  # J/mol
    delta_G = (dG0 + RT_lnQ) / 1000  # kJ/mol

    Keq = np.exp(-dG0 / (R * T))
    Q = input_data.reaction_quotient

    direction = (
        "Forward (Q < Keq)" if Q < Keq
        else "Reverse (Q > Keq)" if Q > Keq
        else "At equilibrium (Q = Keq)"
    )

    return {
        "delta_G": round(float(delta_G), 4),
        "delta_G_standard": input_data.delta_G_standard,
        "RT_ln_Q": round(float(RT_lnQ / 1000), 4),
        "reaction_quotient": Q,
        "Keq": round(float(Keq), 6),
        "Q_over_Keq": round(float(Q / Keq), 6),
        "temperature_K": round(float(T), 2),
        "spontaneous": delta_G < 0,
        "reaction_direction": direction,
        "unit": "kJ/mol",
    }


def calculate_temperature_effect(input_data: TemperatureEffectInput) -> dict:
    """
    ΔG vs Temperature across a range.
    Identifies crossover temperature where ΔG = 0 → T_crossover = ΔH/ΔS
    """
    T_min = input_data.temp_min_C + 273.15
    T_max = input_data.temp_max_C + 273.15
    T_values = np.linspace(T_min, T_max, input_data.n_points)

    delta_H_J = input_data.delta_H * 1000
    delta_G_values = (delta_H_J - T_values * input_data.delta_S) / 1000  # kJ/mol

    # Crossover temperature
    if input_data.delta_S != 0:
        T_crossover = delta_H_J / input_data.delta_S
        T_crossover_C = T_crossover - 273.15
    else:
        T_crossover = None
        T_crossover_C = None

    # Spontaneity regions
    spontaneous_region = delta_G_values < 0

    return {
        "temperatures_C": (T_values - 273.15).tolist(),
        "temperatures_K": T_values.tolist(),
        "delta_G_values": delta_G_values.tolist(),
        "delta_H": input_data.delta_H,
        "delta_S": input_data.delta_S,
        "spontaneous_region": spontaneous_region.tolist(),
        "crossover_temperature_K": round(float(T_crossover), 2) if T_crossover else None,
        "crossover_temperature_C": round(float(T_crossover_C), 2) if T_crossover_C else None,
        "thermodynamic_profile": _thermodynamic_profile(input_data.delta_H, input_data.delta_S),
        "unit": "kJ/mol",
    }


def calculate_coupled_reactions(input_data: CoupledReactionInput) -> dict:
    """
    Coupled reactions: ΔG_total = Σ(stoichiometry_i × ΔG_i)
    Used to analyze feasibility of coupled biochemical reactions.
    """
    T = input_data.temperature_C + 273.15

    total_delta_G = 0.0
    reaction_details = []

    for rxn in input_data.reactions:
        name = rxn.get("name", "Unnamed")
        dG = float(rxn.get("delta_G", 0))
        stoich = float(rxn.get("stoichiometry", 1))
        contribution = stoich * dG
        total_delta_G += contribution
        reaction_details.append(
            {
                "name": name,
                "delta_G": dG,
                "stoichiometry": stoich,
                "contribution": round(float(contribution), 4),
            }
        )

    Keq_total = np.exp(-total_delta_G * 1000 / (R * T))

    return {
        "reactions": reaction_details,
        "total_delta_G": round(float(total_delta_G), 4),
        "spontaneous": total_delta_G < 0,
        "Keq_total": round(float(Keq_total), 6),
        "temperature_K": round(float(T), 2),
        "temperature_C": input_data.temperature_C,
        "interpretation": (
            "Thermodynamically favorable overall" if total_delta_G < 0
            else "Not favorable — requires additional energy input"
        ),
        "unit": "kJ/mol",
    }


def get_biochemical_energies() -> dict:
    return BIOCHEMICAL_ENERGIES


def _interpret_gibbs(dG: float, dH: float, dS: float, T: float) -> str:
    if dG < -40:
        spontaneity = "Highly spontaneous (strongly exergonic)"
    elif dG < 0:
        spontaneity = "Spontaneous (exergonic)"
    elif abs(dG) < 0.1:
        spontaneity = "Near equilibrium"
    elif dG < 40:
        spontaneity = "Non-spontaneous (endergonic)"
    else:
        spontaneity = "Highly non-spontaneous (strongly endergonic)"

    if dH < 0 and dS > 0:
        driving = "Enthalpy- and entropy-driven"
    elif dH < 0 and dS < 0:
        driving = "Enthalpy-driven (entropy unfavorable)"
    elif dH > 0 and dS > 0:
        driving = "Entropy-driven (enthalpy unfavorable)"
    else:
        driving = "Both enthalpy and entropy unfavorable"

    return f"{spontaneity}. {driving}."


def _thermodynamic_profile(dH: float, dS: float) -> str:
    if dH < 0 and dS > 0:
        return "Always spontaneous (ΔH<0, ΔS>0) — spontaneous at all temperatures"
    elif dH > 0 and dS < 0:
        return "Never spontaneous (ΔH>0, ΔS<0) — non-spontaneous at all temperatures"
    elif dH < 0 and dS < 0:
        return "Spontaneous at low temperature (ΔH<0, ΔS<0) — enthalpy-driven"
    else:
        return "Spontaneous at high temperature (ΔH>0, ΔS>0) — entropy-driven"
