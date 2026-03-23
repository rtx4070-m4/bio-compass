"""
Protein & DNA Utilities Service

Implements:
- DNA/RNA complement and reverse complement
- GC content analysis
- Tm (melting temperature) calculation
- Codon usage and translation
- Protein molecular weight estimation
- Extinction coefficient (Beer-Lambert)
- ORF finding
- Basic sequence statistics
"""

import re
from typing import List, Optional, Dict
from pydantic import BaseModel, Field, validator
import math
import logging

logger = logging.getLogger(__name__)

# DNA codon table
CODON_TABLE = {
    "TTT": "F", "TTC": "F", "TTA": "L", "TTG": "L",
    "CTT": "L", "CTC": "L", "CTA": "L", "CTG": "L",
    "ATT": "I", "ATC": "I", "ATA": "I", "ATG": "M",
    "GTT": "V", "GTC": "V", "GTA": "V", "GTG": "V",
    "TCT": "S", "TCC": "S", "TCA": "S", "TCG": "S",
    "CCT": "P", "CCC": "P", "CCA": "P", "CCG": "P",
    "ACT": "T", "ACC": "T", "ACA": "T", "ACG": "T",
    "GCT": "A", "GCC": "A", "GCA": "A", "GCG": "A",
    "TAT": "Y", "TAC": "Y", "TAA": "*", "TAG": "*",
    "CAT": "H", "CAC": "H", "CAA": "Q", "CAG": "Q",
    "AAT": "N", "AAC": "N", "AAA": "K", "AAG": "K",
    "GAT": "D", "GAC": "D", "GAA": "E", "GAG": "E",
    "TGT": "C", "TGC": "C", "TGA": "*", "TGG": "W",
    "CGT": "R", "CGC": "R", "CGA": "R", "CGG": "R",
    "AGT": "S", "AGC": "S", "AGA": "R", "AGG": "R",
    "GGT": "G", "GGC": "G", "GGA": "G", "GGG": "G",
}

# Amino acid properties (MW in Da, extinction coeff at 280nm)
AA_PROPERTIES = {
    "A": {"name": "Alanine", "mw": 89.09, "hydrophobic": True},
    "R": {"name": "Arginine", "mw": 174.20, "hydrophobic": False},
    "N": {"name": "Asparagine", "mw": 132.12, "hydrophobic": False},
    "D": {"name": "Aspartate", "mw": 133.10, "hydrophobic": False},
    "C": {"name": "Cysteine", "mw": 121.16, "hydrophobic": True},
    "Q": {"name": "Glutamine", "mw": 146.15, "hydrophobic": False},
    "E": {"name": "Glutamate", "mw": 147.13, "hydrophobic": False},
    "G": {"name": "Glycine", "mw": 75.03, "hydrophobic": False},
    "H": {"name": "Histidine", "mw": 155.16, "hydrophobic": False},
    "I": {"name": "Isoleucine", "mw": 131.17, "hydrophobic": True},
    "L": {"name": "Leucine", "mw": 131.17, "hydrophobic": True},
    "K": {"name": "Lysine", "mw": 146.19, "hydrophobic": False},
    "M": {"name": "Methionine", "mw": 149.21, "hydrophobic": True},
    "F": {"name": "Phenylalanine", "mw": 165.19, "hydrophobic": True},
    "P": {"name": "Proline", "mw": 115.13, "hydrophobic": True},
    "S": {"name": "Serine", "mw": 105.09, "hydrophobic": False},
    "T": {"name": "Threonine", "mw": 119.12, "hydrophobic": False},
    "W": {"name": "Tryptophan", "mw": 204.23, "hydrophobic": True},
    "Y": {"name": "Tyrosine", "mw": 181.19, "hydrophobic": False},
    "V": {"name": "Valine", "mw": 117.15, "hydrophobic": True},
}

# Extinction coefficients at 280nm (M^-1 cm^-1)
EXTINCTION_COEFF = {
    "W": 5500,   # Tryptophan
    "Y": 1490,   # Tyrosine
    "C": 125,    # Cysteine (disulfide, per pair)
}

DNA_COMPLEMENT = str.maketrans("ATGCatgc", "TACGtacg")
RNA_COMPLEMENT = str.maketrans("AUGCaugc", "UACGuacg")


class DNAInput(BaseModel):
    sequence: str = Field(..., min_length=1, description="DNA or RNA sequence")
    sequence_type: str = Field(default="DNA", description="DNA or RNA")

    @validator("sequence")
    def clean_sequence(cls, v):
        cleaned = re.sub(r"\s+", "", v.upper())
        valid_dna = set("ATGCNRYMKSWHBVD")
        valid_rna = set("AUGCNRYMKSWHBVD")
        if not (set(cleaned) <= valid_dna or set(cleaned) <= valid_rna):
            raise ValueError("Invalid nucleotide characters in sequence")
        return cleaned


class ProteinInput(BaseModel):
    sequence: str = Field(..., min_length=1, description="Protein amino acid sequence")

    @validator("sequence")
    def clean_protein_sequence(cls, v):
        cleaned = re.sub(r"\s+", "", v.upper())
        valid = set(AA_PROPERTIES.keys()) | {"*", "X"}
        if not set(cleaned) <= valid:
            invalid = set(cleaned) - valid
            raise ValueError(f"Invalid amino acid characters: {invalid}")
        return cleaned


class TmInput(BaseModel):
    sequence: str = Field(..., min_length=1, description="Primer/oligonucleotide DNA sequence")
    salt_concentration_mM: float = Field(default=50.0, gt=0, description="Na+ concentration in mM")
    oligo_concentration_nM: float = Field(default=250.0, gt=0, description="Oligo concentration in nM")

    @validator("sequence")
    def clean_sequence(cls, v):
        return re.sub(r"\s+", "", v.upper())


def analyze_dna_sequence(input_data: DNAInput) -> dict:
    """Comprehensive DNA/RNA sequence analysis."""
    seq = input_data.sequence
    n = len(seq)

    # Nucleotide counts
    counts = {nt: seq.count(nt) for nt in "ATGC"}
    if "U" in seq:
        counts["U"] = seq.count("U")
        counts.pop("T", None)

    gc_count = counts.get("G", 0) + counts.get("C", 0)
    at_count = counts.get("A", 0) + counts.get("T", 0) + counts.get("U", 0)
    gc_content = gc_count / n * 100

    # Complement and reverse complement
    if input_data.sequence_type.upper() == "RNA":
        complement = seq.translate(RNA_COMPLEMENT)
    else:
        complement = seq.translate(DNA_COMPLEMENT)

    rev_complement = complement[::-1]

    # Transcription (DNA → mRNA)
    if input_data.sequence_type.upper() == "DNA":
        mRNA = seq.replace("T", "U")
    else:
        mRNA = seq

    # Translation (first frame)
    protein = _translate_sequence(seq.replace("U", "T"))

    # Molecular weight
    if input_data.sequence_type.upper() == "DNA":
        mw = _dna_molecular_weight(seq, counts)
    else:
        mw = _rna_molecular_weight(seq, counts)

    return {
        "sequence": seq,
        "length": n,
        "sequence_type": input_data.sequence_type,
        "nucleotide_counts": counts,
        "gc_content": round(float(gc_content), 2),
        "at_content": round(float(at_count / n * 100), 2),
        "gc_ratio": round(float(gc_count / max(at_count, 1)), 4),
        "complement": complement,
        "reverse_complement": rev_complement,
        "mRNA_sequence": mRNA,
        "protein_translation_frame1": protein,
        "molecular_weight_Da": round(float(mw), 2),
        "molecular_weight_kDa": round(float(mw / 1000), 4),
        "orfs": _find_orfs(seq),
        "dinucleotide_freq": _dinucleotide_frequency(seq),
    }


def calculate_tm(input_data: TmInput) -> dict:
    """
    Melting temperature using:
    1. Wallace rule (short oligos): Tm = 2(A+T) + 4(G+C)
    2. Nearest-neighbor thermodynamics (SantaLucia 1998) - simplified
    3. Salt-corrected Tm
    """
    seq = re.sub(r"[^ATGC]", "", input_data.sequence.upper())
    n = len(seq)

    A = seq.count("A")
    T = seq.count("T")
    G = seq.count("G")
    C = seq.count("C")
    gc_content = (G + C) / n * 100

    # Wallace rule (valid for < 20 bp)
    tm_wallace = 2 * (A + T) + 4 * (G + C)

    # Basic formula (14-bp to ~50-bp)
    tm_basic = 81.5 + 16.6 * math.log10(input_data.salt_concentration_mM / 1000) + 0.41 * gc_content - 675 / n

    # Nearest-neighbor simplified (Marmur & Doty with salt correction)
    # Tm = 81.5 + 16.6*log[Na+] + 0.41*%GC - 500/N
    tm_nn_simplified = (
        81.5
        + 16.6 * math.log10(input_data.salt_concentration_mM / 1000)
        + 0.41 * gc_content
        - 500 / n
    )

    # Oligo concentration correction
    tm_corrected = tm_nn_simplified - (10.8 / math.log(input_data.oligo_concentration_nM * 1e-9))

    return {
        "sequence": seq,
        "length": n,
        "A_count": A,
        "T_count": T,
        "G_count": G,
        "C_count": C,
        "gc_content": round(float(gc_content), 2),
        "Tm_Wallace_C": round(float(tm_wallace), 1),
        "Tm_basic_C": round(float(tm_basic), 1),
        "Tm_salt_corrected_C": round(float(tm_nn_simplified), 1),
        "Tm_oligo_corrected_C": round(float(tm_corrected), 1),
        "recommended_Tm_C": round(float(tm_nn_simplified), 1),
        "annealing_temp_C": round(float(tm_nn_simplified - 5), 1),
        "salt_concentration_mM": input_data.salt_concentration_mM,
        "oligo_concentration_nM": input_data.oligo_concentration_nM,
        "method_notes": {
            "Wallace": "Tm = 2(A+T) + 4(G+C), best for short oligos (<20 bp)",
            "Salt_corrected": "SantaLucia approximation with Na+ correction",
        },
    }


def analyze_protein(input_data: ProteinInput) -> dict:
    """
    Protein sequence analysis:
    - Molecular weight
    - Amino acid composition
    - Extinction coefficient (Beer-Lambert)
    - pI estimate
    - Hydrophobicity
    """
    seq = input_data.sequence.replace("*", "")  # Remove stop codons
    n = len(seq)

    # Molecular weight (sum of residue MWs - water per peptide bond)
    mw = sum(AA_PROPERTIES.get(aa, {"mw": 111.1})["mw"] for aa in seq)
    mw -= (n - 1) * 18.015  # Water lost per peptide bond
    mw += 18.015  # Add back for the full protein (N and C terminus)

    # Amino acid composition
    aa_counts = {aa: seq.count(aa) for aa in AA_PROPERTIES}
    aa_composition = {aa: round(count / n * 100, 2) for aa, count in aa_counts.items() if count > 0}

    # Extinction coefficient (Pace method)
    n_W = aa_counts.get("W", 0)
    n_Y = aa_counts.get("Y", 0)
    n_C = aa_counts.get("C", 0)
    ext_coeff_reduced = n_W * 5500 + n_Y * 1490 + n_C * 125
    ext_coeff_cystine = n_W * 5500 + n_Y * 1490 + (n_C // 2) * 250

    # Absorbance at 1 mg/mL
    if mw > 0 and ext_coeff_reduced > 0:
        a280_1mgml = ext_coeff_reduced / (mw / 1000)
    else:
        a280_1mgml = None

    # Isoelectric point (simplified estimation)
    pI = _estimate_pI(seq, aa_counts)

    # Hydrophobicity (Kyte-Doolittle scale average)
    kd_scale = {
        "A": 1.8, "R": -4.5, "N": -3.5, "D": -3.5, "C": 2.5,
        "Q": -3.5, "E": -3.5, "G": -0.4, "H": -3.2, "I": 4.5,
        "L": 3.8, "K": -3.9, "M": 1.9, "F": 2.8, "P": -1.6,
        "S": -0.8, "T": -0.7, "W": -0.9, "Y": -1.3, "V": 4.2,
    }
    hydrophobicity_avg = sum(kd_scale.get(aa, 0) for aa in seq) / max(n, 1)

    return {
        "sequence": seq,
        "length": n,
        "molecular_weight_Da": round(float(mw), 2),
        "molecular_weight_kDa": round(float(mw / 1000), 4),
        "amino_acid_composition": aa_composition,
        "amino_acid_counts": {k: v for k, v in aa_counts.items() if v > 0},
        "extinction_coefficient_reduced": ext_coeff_reduced,
        "extinction_coefficient_cystine": ext_coeff_cystine,
        "absorbance_at_280_per_mg_mL": round(float(a280_1mgml), 4) if a280_1mgml else None,
        "estimated_pI": round(float(pI), 2),
        "average_hydrophobicity": round(float(hydrophobicity_avg), 4),
        "hydrophobic_aa_count": sum(1 for aa in seq if AA_PROPERTIES.get(aa, {}).get("hydrophobic")),
        "charged_aa_count": sum(1 for aa in seq if aa in "RKHDE"),
        "unit_extinction": "M^-1 cm^-1",
        "beer_lambert": f"A = ε × c × l; ε = {ext_coeff_reduced} M⁻¹cm⁻¹",
    }


def _translate_sequence(dna: str) -> str:
    """Translate DNA to protein (frame 1)."""
    protein = []
    for i in range(0, len(dna) - 2, 3):
        codon = dna[i : i + 3]
        aa = CODON_TABLE.get(codon, "?")
        if aa == "*":
            protein.append("*")
            break
        protein.append(aa)
    return "".join(protein)


def _find_orfs(seq: str, min_length: int = 30) -> List[dict]:
    """Find open reading frames in all 3 forward frames."""
    orfs = []
    seq = seq.replace("U", "T")
    for frame in range(3):
        i = frame
        while i < len(seq) - 2:
            codon = seq[i : i + 3]
            if codon == "ATG":
                start = i
                j = i + 3
                protein = ["M"]
                while j < len(seq) - 2:
                    stop_codon = seq[j : j + 3]
                    aa = CODON_TABLE.get(stop_codon, "?")
                    if aa == "*":
                        orf_seq = seq[start : j + 3]
                        if len(orf_seq) >= min_length:
                            orfs.append(
                                {
                                    "start": start + 1,
                                    "end": j + 3,
                                    "frame": frame + 1,
                                    "length_nt": len(orf_seq),
                                    "length_aa": len(protein),
                                    "protein": "".join(protein),
                                    "nucleotides": orf_seq,
                                }
                            )
                        break
                    protein.append(aa)
                    j += 3
                i = j + 3
            else:
                i += 3
    return sorted(orfs, key=lambda x: -x["length_nt"])[:10]  # top 10


def _dna_molecular_weight(seq: str, counts: dict) -> float:
    """Average MW of dsDNA."""
    mw_single = (
        counts.get("A", 0) * 313.21
        + counts.get("T", 0) * 304.19
        + counts.get("G", 0) * 329.21
        + counts.get("C", 0) * 289.18
        - 61.96  # Subtract water
    )
    return mw_single


def _rna_molecular_weight(seq: str, counts: dict) -> float:
    mw = (
        counts.get("A", 0) * 329.21
        + counts.get("U", 0) * 306.17
        + counts.get("G", 0) * 345.21
        + counts.get("C", 0) * 305.18
        - 61.96
    )
    return mw


def _dinucleotide_frequency(seq: str) -> dict:
    freq = {}
    for i in range(len(seq) - 1):
        dn = seq[i : i + 2]
        if all(c in "ATGC" for c in dn):
            freq[dn] = freq.get(dn, 0) + 1
    total = sum(freq.values())
    return {k: round(v / total * 100, 2) for k, v in sorted(freq.items())}


def _estimate_pI(seq: str, aa_counts: dict) -> float:
    """Simplified pI estimation using charge vs pH curve."""
    # pKa values for ionizable groups
    pKa = {
        "D": 3.9, "E": 4.1, "H": 6.0, "C": 8.3,
        "Y": 10.1, "K": 10.5, "R": 12.5,
        "N_term": 8.0, "C_term": 3.1,
    }

    def charge_at_pH(pH):
        H = 10 ** (-pH)
        charge = 0
        # N-terminus
        charge += H / (H + 10 ** (-pKa["N_term"]))
        # C-terminus
        charge -= 10 ** (-pKa["C_term"]) / (H + 10 ** (-pKa["C_term"]))
        # Residues
        for aa, pka in [("D", pKa["D"]), ("E", pKa["E"])]:
            charge -= aa_counts.get(aa, 0) * (10 ** (-pka) / (H + 10 ** (-pka)))
        for aa, pka in [("K", pKa["K"]), ("R", pKa["R"]), ("H", pKa["H"])]:
            charge += aa_counts.get(aa, 0) * (H / (H + 10 ** (-pka)))
        return charge

    # Binary search for pI
    low, high = 0.0, 14.0
    for _ in range(100):
        mid = (low + high) / 2
        if charge_at_pH(mid) > 0:
            low = mid
        else:
            high = mid
    return (low + high) / 2
