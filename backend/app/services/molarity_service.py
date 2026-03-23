"""
Molarity & Dilution Calculator Service

Implements:
- Molarity from mass/volume
- Mass from molarity/volume
- C1V1 = C2V2 dilution law
- Serial dilutions
- Osmolarity calculation
- Unit conversions
"""

import numpy as np
from typing import List, Optional
from pydantic import BaseModel, Field, validator
import logging

logger = logging.getLogger(__name__)

# Molecular weights of common compounds (g/mol)
COMMON_COMPOUNDS = {
    "NaCl": {"name": "Sodium Chloride", "mw": 58.44},
    "KCl": {"name": "Potassium Chloride", "mw": 74.55},
    "glucose": {"name": "D-Glucose", "mw": 180.16},
    "sucrose": {"name": "Sucrose", "mw": 342.30},
    "HEPES": {"name": "HEPES", "mw": 238.30},
    "Tris": {"name": "Tris base", "mw": 121.14},
    "PBS": {"name": "Phosphate Buffered Saline (approx)", "mw": 9000.0},
    "EDTA": {"name": "EDTA (disodium)", "mw": 372.24},
    "DTT": {"name": "Dithiothreitol", "mw": 154.25},
    "SDS": {"name": "Sodium Dodecyl Sulfate", "mw": 288.38},
    "BSA": {"name": "Bovine Serum Albumin", "mw": 66430.0},
    "water": {"name": "Water", "mw": 18.015},
    "acetic_acid": {"name": "Acetic Acid", "mw": 60.052},
    "HCl": {"name": "Hydrochloric Acid", "mw": 36.46},
    "NaOH": {"name": "Sodium Hydroxide", "mw": 40.00},
    "MgCl2": {"name": "Magnesium Chloride", "mw": 95.21},
    "CaCl2": {"name": "Calcium Chloride", "mw": 110.98},
    "K2HPO4": {"name": "Dipotassium Phosphate", "mw": 174.18},
    "KH2PO4": {"name": "Monopotassium Phosphate", "mw": 136.09},
    "Na2HPO4": {"name": "Disodium Phosphate", "mw": 141.96},
}


class MolarityFromMassInput(BaseModel):
    mass_g: float = Field(..., gt=0, description="Mass of solute in grams")
    molecular_weight: float = Field(..., gt=0, description="Molecular weight in g/mol")
    volume_L: float = Field(..., gt=0, description="Volume of solution in liters")


class MassFromMolarityInput(BaseModel):
    molarity: float = Field(..., gt=0, description="Target molarity in mol/L")
    molecular_weight: float = Field(..., gt=0, description="Molecular weight in g/mol")
    volume_L: float = Field(..., gt=0, description="Volume of solution in liters")


class DilutionInput(BaseModel):
    C1: float = Field(..., gt=0, description="Initial concentration")
    V1: Optional[float] = Field(default=None, gt=0, description="Initial volume (L)")
    C2: float = Field(..., gt=0, description="Final concentration")
    V2: Optional[float] = Field(default=None, gt=0, description="Final volume (L)")
    unit: str = Field(default="mol/L", description="Concentration unit")

    @validator("C2")
    def C2_less_than_C1(cls, v, values):
        if "C1" in values and v > values["C1"]:
            raise ValueError("Final concentration C2 must be ≤ initial concentration C1")
        return v


class SerialDilutionInput(BaseModel):
    initial_concentration: float = Field(..., gt=0)
    dilution_factor: float = Field(..., gt=1, description="Dilution factor per step (e.g., 10 for 1:10)")
    num_steps: int = Field(..., ge=1, le=20)
    volume_per_tube_mL: float = Field(default=1.0, gt=0)
    unit: str = Field(default="mol/L")


class OsmolarityInput(BaseModel):
    solutes: List[dict] = Field(
        ...,
        description="List of solutes with 'name', 'concentration_mM' (mM), and 'osmotic_coefficient' (default 1.0)",
        min_items=1,
    )


def calculate_molarity(input_data: MolarityFromMassInput) -> dict:
    """n = mass/MW; C = n/V"""
    moles = input_data.mass_g / input_data.molecular_weight
    molarity = moles / input_data.volume_L
    molality_approx = moles / (input_data.volume_L * 1.0)  # assuming water density ≈ 1

    return {
        "molarity": round(float(molarity), 8),
        "molarity_mM": round(float(molarity * 1000), 5),
        "molarity_uM": round(float(molarity * 1e6), 5),
        "molarity_nM": round(float(molarity * 1e9), 5),
        "moles": round(float(moles), 8),
        "millimoles": round(float(moles * 1000), 5),
        "mass_g": input_data.mass_g,
        "molecular_weight": input_data.molecular_weight,
        "volume_L": input_data.volume_L,
        "volume_mL": round(float(input_data.volume_L * 1000), 4),
        "unit": "mol/L (M)",
        "weight_percent": round(float(input_data.mass_g / (input_data.volume_L * 1000) * 100), 4),
    }


def calculate_mass_needed(input_data: MassFromMolarityInput) -> dict:
    """mass = molarity × volume × MW"""
    moles = input_data.molarity * input_data.volume_L
    mass_g = moles * input_data.molecular_weight

    return {
        "mass_g": round(float(mass_g), 6),
        "mass_mg": round(float(mass_g * 1000), 4),
        "mass_ug": round(float(mass_g * 1e6), 2),
        "moles": round(float(moles), 8),
        "millimoles": round(float(moles * 1000), 5),
        "target_molarity": input_data.molarity,
        "molecular_weight": input_data.molecular_weight,
        "volume_L": input_data.volume_L,
        "volume_mL": round(float(input_data.volume_L * 1000), 4),
    }


def calculate_dilution(input_data: DilutionInput) -> dict:
    """C1V1 = C2V2 → solve for missing variable"""
    C1, C2 = input_data.C1, input_data.C2
    V1, V2 = input_data.V1, input_data.V2

    if V1 is None and V2 is not None:
        V1 = C2 * V2 / C1
        solved_for = "V1"
    elif V2 is None and V1 is not None:
        V2 = C1 * V1 / C2
        solved_for = "V2"
    elif V1 is not None and V2 is not None:
        # Validate consistency
        check = C1 * V1 - C2 * V2
        solved_for = "validation"
    else:
        raise ValueError("Must provide at least one of V1 or V2")

    dilution_factor = C1 / C2
    solvent_to_add_L = V2 - V1 if V2 and V1 else None

    return {
        "C1": C1,
        "V1_L": round(float(V1), 8),
        "V1_mL": round(float(V1 * 1000), 4),
        "C2": C2,
        "V2_L": round(float(V2), 8),
        "V2_mL": round(float(V2 * 1000), 4),
        "dilution_factor": round(float(dilution_factor), 4),
        "dilution_ratio": f"1:{round(dilution_factor, 2)}",
        "solvent_to_add_L": round(float(solvent_to_add_L), 8) if solvent_to_add_L else None,
        "solvent_to_add_mL": round(float(solvent_to_add_L * 1000), 4) if solvent_to_add_L else None,
        "solved_for": solved_for,
        "unit": input_data.unit,
        "verification": f"C1×V1 = {round(C1 * V1, 8)}, C2×V2 = {round(C2 * V2, 8)}",
    }


def calculate_serial_dilution(input_data: SerialDilutionInput) -> dict:
    """
    Serial dilution: each step dilutes by factor D.
    Cn = C0 / D^n
    """
    C0 = input_data.initial_concentration
    D = input_data.dilution_factor
    n = input_data.num_steps
    V = input_data.volume_per_tube_mL

    concentrations = []
    transfers = []

    for i in range(n + 1):
        conc = C0 / (D ** i)
        concentrations.append(round(float(conc), 10))

        if i > 0:
            transfer_volume = V / D
            transfers.append(round(float(transfer_volume), 4))

    # Volume of stock needed for first transfer
    stock_volume = V / D

    return {
        "initial_concentration": C0,
        "dilution_factor": D,
        "num_steps": n,
        "tube_volume_mL": V,
        "concentrations": concentrations,
        "transfer_volume_mL": round(float(V / D), 4),
        "solvent_volume_mL": round(float(V - V / D), 4),
        "tube_labels": [f"Tube {i} (1:{round(D**i, 0):.0f})" for i in range(n + 1)],
        "log10_concentrations": [round(np.log10(max(c, 1e-30)), 4) for c in concentrations],
        "unit": input_data.unit,
        "protocol": {
            "step1": f"Start with {C0} {input_data.unit} stock",
            "step2": f"Transfer {round(V/D, 2)} mL to each tube containing {round(V - V/D, 2)} mL solvent",
            "step3": f"Each tube is diluted {D}x from the previous",
        },
    }


def calculate_osmolarity(input_data: OsmolarityInput) -> dict:
    """
    Osmolarity = Σ (concentration_i × osmotic_coefficient_i × dissociation_factor_i)
    """
    total_osmolarity = 0.0
    details = []

    for solute in input_data.solutes:
        name = solute.get("name", "Unknown")
        conc_mM = float(solute.get("concentration_mM", 0))
        osm_coeff = float(solute.get("osmotic_coefficient", 1.0))
        dissociation = float(solute.get("dissociation_factor", 1.0))

        contribution = conc_mM * osm_coeff * dissociation
        total_osmolarity += contribution

        details.append(
            {
                "name": name,
                "concentration_mM": conc_mM,
                "osmotic_coefficient": osm_coeff,
                "dissociation_factor": dissociation,
                "osmolarity_contribution_mOsm": round(float(contribution), 4),
            }
        )

    # Physiological reference: blood plasma ≈ 280–310 mOsm/L
    if total_osmolarity < 250:
        tonicity = "Hypotonic (< 250 mOsm/L)"
    elif total_osmolarity <= 320:
        tonicity = "Isotonic (250–320 mOsm/L)"
    else:
        tonicity = "Hypertonic (> 320 mOsm/L)"

    return {
        "total_osmolarity_mOsm": round(float(total_osmolarity), 4),
        "total_osmolarity_Osm": round(float(total_osmolarity / 1000), 6),
        "tonicity": tonicity,
        "physiological_range": "280–310 mOsm/L",
        "solute_details": details,
    }


def get_common_compounds() -> dict:
    return COMMON_COMPOUNDS
