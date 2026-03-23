"""
Backend Test Suite for Biochemistry Calculator Platform
Run: pytest tests/ -v
"""

import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.services.ph_buffer_service import henderson_hasselbalch, calculate_required_ratio, buffer_capacity
from app.services.enzyme_kinetics_service import calculate_michaelis_menten, MichaelisMentenInput
from app.services.gibbs_service import calculate_gibbs_standard, GibbsStandardInput
from app.services.molarity_service import calculate_molarity, MolarityFromMassInput


# ─── Unit Tests: pH & Buffer ───────────────────────────────────────────────

class TestHendersonHasselbalch:
    def test_equal_concentrations(self):
        """At equal acid/base, pH = pKa"""
        result = henderson_hasselbalch(4.76, 0.1, 0.1)
        assert abs(result["pH"] - 4.76) < 0.001

    def test_ten_times_base(self):
        """10x more base → pH = pKa + 1"""
        result = henderson_hasselbalch(4.76, 0.1, 1.0)
        assert abs(result["pH"] - 5.76) < 0.001

    def test_ten_times_acid(self):
        """10x more acid → pH = pKa - 1"""
        result = henderson_hasselbalch(4.76, 1.0, 0.1)
        assert abs(result["pH"] - 3.76) < 0.001

    def test_phosphate_buffer(self):
        """Phosphate buffer at pKa 7.2"""
        result = henderson_hasselbalch(7.20, 0.05, 0.05)
        assert abs(result["pH"] - 7.20) < 0.001

    def test_returns_correct_fields(self):
        result = henderson_hasselbalch(4.76, 0.1, 0.1)
        assert "pH" in result
        assert "ratio_base_acid" in result
        assert "fraction_acid" in result
        assert "fraction_base" in result
        assert abs(result["fraction_acid"] + result["fraction_base"] - 1.0) < 0.001

    def test_acidic_result(self):
        result = henderson_hasselbalch(7.0, 1.0, 0.01)
        assert result["pH"] < 7
        assert "Acidic" in result["interpretation"]

    def test_basic_result(self):
        result = henderson_hasselbalch(7.0, 0.01, 1.0)
        assert result["pH"] > 7


class TestRequiredRatio:
    def test_target_equals_pKa(self):
        result = calculate_required_ratio(4.76, 4.76, 0.1)
        assert abs(result["required_ratio_base_acid"] - 1.0) < 0.001
        assert abs(result["percent_acid"] - 50.0) < 0.1

    def test_target_above_pKa(self):
        result = calculate_required_ratio(4.76, 5.76, 0.1)
        assert abs(result["required_ratio_base_acid"] - 10.0) < 0.01

    def test_concentrations_sum_to_total(self):
        total = 0.2
        result = calculate_required_ratio(7.0, 7.5, total)
        assert abs(result["acid_concentration"] + result["base_concentration"] - total) < 1e-9


class TestBufferCapacity:
    def test_max_at_pKa(self):
        result = buffer_capacity(4.76, 0.1)
        beta = result["beta_buffer"]
        pH_vals = result["pH_values"]
        max_idx = beta.index(max(beta))
        assert abs(pH_vals[max_idx] - 4.76) < 0.2

    def test_higher_concentration_higher_capacity(self):
        r1 = buffer_capacity(4.76, 0.1)
        r2 = buffer_capacity(4.76, 0.5)
        assert max(r2["beta_buffer"]) > max(r1["beta_buffer"])


# ─── Unit Tests: Enzyme Kinetics ───────────────────────────────────────────

class TestMichaelisMenten:
    def test_at_Km_velocity_is_half_Vmax(self):
        inp = MichaelisMentenInput(Km=1.0, Vmax=100.0, substrate_concentrations=[1.0])
        result = calculate_michaelis_menten(inp)
        assert abs(result["velocities"][0] - 50.0) < 0.001

    def test_lineweaver_burk_slope(self):
        inp = MichaelisMentenInput(Km=2.0, Vmax=50.0, n_points=10)
        result = calculate_michaelis_menten(inp)
        expected_slope = 2.0 / 50.0
        assert abs(result["lineweaver_burk"]["slope"] - expected_slope) < 1e-6

    def test_lineweaver_burk_y_intercept(self):
        inp = MichaelisMentenInput(Km=2.0, Vmax=50.0, n_points=10)
        result = calculate_michaelis_menten(inp)
        assert abs(result["lineweaver_burk"]["y_intercept"] - 1 / 50.0) < 1e-8

    def test_velocities_never_exceed_Vmax(self):
        inp = MichaelisMentenInput(Km=0.5, Vmax=200.0, n_points=50)
        result = calculate_michaelis_menten(inp)
        assert all(v <= 200.0 for v in result["velocities"])

    def test_velocities_always_positive(self):
        inp = MichaelisMentenInput(Km=1.0, Vmax=100.0, n_points=20)
        result = calculate_michaelis_menten(inp)
        assert all(v > 0 for v in result["velocities"])

    def test_eadie_hofstee_slope_is_neg_Km(self):
        inp = MichaelisMentenInput(Km=3.0, Vmax=75.0, n_points=10)
        result = calculate_michaelis_menten(inp)
        assert abs(result["eadie_hofstee"]["slope"] + 3.0) < 1e-4


# ─── Unit Tests: Gibbs Free Energy ─────────────────────────────────────────

class TestGibbs:
    def test_spontaneous_when_negative(self):
        inp = GibbsStandardInput(delta_H=-100.0, delta_S=50.0, temperature_C=25.0)
        result = calculate_gibbs_standard(inp)
        assert result["spontaneous"] is True
        assert result["delta_G"] < 0

    def test_nonspontaneous_positive(self):
        inp = GibbsStandardInput(delta_H=100.0, delta_S=-50.0, temperature_C=25.0)
        result = calculate_gibbs_standard(inp)
        assert result["spontaneous"] is False
        assert result["delta_G"] > 0

    def test_formula_correctness(self):
        """ΔG = ΔH - TΔS = -50 - (298.15 * 0.1) = -79.815 kJ/mol"""
        inp = GibbsStandardInput(delta_H=-50.0, delta_S=100.0, temperature_C=25.0)
        result = calculate_gibbs_standard(inp)
        T = 298.15
        expected = -50.0 - T * 100.0 / 1000.0
        assert abs(result["delta_G"] - expected) < 0.01

    def test_keq_estimate_positive(self):
        inp = GibbsStandardInput(delta_H=-80.0, delta_S=20.0, temperature_C=37.0)
        result = calculate_gibbs_standard(inp)
        assert result["Keq_estimate"] > 0


# ─── Unit Tests: Molarity ──────────────────────────────────────────────────

class TestMolarity:
    def test_1M_NaCl(self):
        """58.44g NaCl in 1L = 1 mol/L"""
        inp = MolarityFromMassInput(mass_g=58.44, molecular_weight=58.44, volume_L=1.0)
        result = calculate_molarity(inp)
        assert abs(result["molarity"] - 1.0) < 0.001

    def test_millimolar_conversion(self):
        inp = MolarityFromMassInput(mass_g=58.44, molecular_weight=58.44, volume_L=1.0)
        result = calculate_molarity(inp)
        assert abs(result["molarity_mM"] - 1000.0) < 0.1

    def test_0_5M_solution(self):
        """29.22g NaCl in 1L = 0.5 mol/L"""
        inp = MolarityFromMassInput(mass_g=29.22, molecular_weight=58.44, volume_L=1.0)
        result = calculate_molarity(inp)
        assert abs(result["molarity"] - 0.5) < 0.001

    def test_different_volume(self):
        """58.44g NaCl in 2L = 0.5 mol/L"""
        inp = MolarityFromMassInput(mass_g=58.44, molecular_weight=58.44, volume_L=2.0)
        result = calculate_molarity(inp)
        assert abs(result["molarity"] - 0.5) < 0.001


# ─── Integration Tests: API Endpoints ──────────────────────────────────────

@pytest.mark.asyncio
class TestAPIIntegration:
    async def test_health_check(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.get("/api/health")
        assert resp.status_code == 200
        assert resp.json()["status"] == "healthy"

    async def test_ph_calculate_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post("/api/ph/calculate", json={
                "pKa": 4.76, "acid_conc": 0.1, "base_conc": 0.1
            })
        assert resp.status_code == 200
        data = resp.json()
        assert abs(data["pH"] - 4.76) < 0.001

    async def test_enzyme_michaelis_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post("/api/enzyme/michaelis-menten", json={
                "Km": 1.0, "Vmax": 100.0, "n_points": 20
            })
        assert resp.status_code == 200
        data = resp.json()
        assert "velocities" in data
        assert "lineweaver_burk" in data

    async def test_gibbs_standard_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post("/api/gibbs/standard", json={
                "delta_H": -50.0, "delta_S": 100.0, "temperature_C": 25.0
            })
        assert resp.status_code == 200
        data = resp.json()
        assert "delta_G" in data
        assert "spontaneous" in data

    async def test_molarity_from_mass_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post("/api/molarity/from-mass", json={
                "mass_g": 58.44, "molecular_weight": 58.44, "volume_L": 1.0
            })
        assert resp.status_code == 200
        data = resp.json()
        assert abs(data["molarity"] - 1.0) < 0.001

    async def test_dna_analysis_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post("/api/bio/dna-analysis", json={
                "sequence": "ATGCGATCGATCG", "sequence_type": "DNA"
            })
        assert resp.status_code == 200
        data = resp.json()
        assert "gc_content" in data
        assert "reverse_complement" in data

    async def test_auth_register_login(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            reg = await ac.post("/api/auth/register", json={
                "username": "testuser99",
                "email": "testuser99@example.com",
                "password": "securepass123"
            })
            assert reg.status_code == 201
            token = reg.json()["access_token"]

            login = await ac.post("/api/auth/login", json={
                "username": "testuser99",
                "password": "securepass123"
            })
            assert login.status_code == 200

            me = await ac.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
            assert me.status_code == 200
            assert me.json()["username"] == "testuser99"

    async def test_buffer_systems_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.get("/api/ph/buffer-systems")
        assert resp.status_code == 200
        data = resp.json()
        assert "acetic_acid" in data
        assert "phosphate" in data

    async def test_enzyme_inhibition_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post("/api/enzyme/inhibition", json={
                "Km": 1.0, "Vmax": 100.0,
                "inhibitor_concentration": 0.5,
                "Ki": 1.0,
                "inhibition_type": "competitive",
                "n_points": 20
            })
        assert resp.status_code == 200
        data = resp.json()
        assert data["apparent_Km"] > data["original_Km"]  # competitive increases Km
        assert abs(data["apparent_Vmax"] - data["original_Vmax"]) < 0.001  # Vmax unchanged

    async def test_dilution_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post("/api/molarity/dilution", json={
                "C1": 1.0, "V1": 0.01, "C2": 0.1, "V2": None
            })
        assert resp.status_code == 200
        data = resp.json()
        assert abs(data["V2_L"] - 0.1) < 0.001

    async def test_protein_analysis_endpoint(self):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post("/api/bio/protein-analysis", json={
                "sequence": "MKTAYIAKQRQISFVKSHFSRQLEERLGLIEVQAPILSRVGDGTQDNLSGAEKAVQVKVKALPDAQFEVVHSLAKWKRQTLGQHDFSAGEGLYTHMKALRPDEDRLSPLHSVYVDQWDWERVMGDGERQFSTLKSTVEAIWAGIKATEAAVSEEFGLAPFLPDQIHFVHSQELLSRYPDLDAKGRERAIAKDLGAVFLVGIGGKLSDGHRHDVRAPDYDDWSTPSELGHAGLNGDILVWNPVLEDAFELSSMGIRVDADTLKHQLALTGEDEDtokenhere"
            })
        assert resp.status_code == 200
        data = resp.json()
        assert "molecular_weight_Da" in data
        assert data["molecular_weight_Da"] > 0
