# 🧪 BiochemCalc — Biochemistry Calculator Platform

> **Production-ready, full-stack scientific computing platform** for biochemists, molecular biologists, and researchers. Built with FastAPI + React + TypeScript + Plotly.js.

---

## 📸 Features

| Calculator | Formulas / Features |
|---|---|
| **pH & Buffer** | Henderson-Hasselbalch, buffer capacity (β), titration curves |
| **Enzyme Kinetics** | Michaelis-Menten, Lineweaver-Burk, Eadie-Hofstee, Hanes-Woolf, inhibition (competitive/uncompetitive/noncompetitive/mixed), Hill equation, curve fitting from experimental data |
| **Gibbs Free Energy** | ΔG = ΔH − TΔS, ΔG° = −RT·ln(Keq), ΔG = ΔG° + RT·ln(Q), temperature effect, coupled reactions |
| **Molarity & Dilution** | C₁V₁=C₂V₂, serial dilutions, mass-to-molarity, osmolarity |
| **Protein & DNA** | GC content, Tm (melting temperature), ORF finding, MW, pI, extinction coefficient |

---

## 🏗️ Architecture

```
biochem-calc/
├── backend/                    # FastAPI Python backend
│   ├── app/
│   │   ├── main.py             # FastAPI app entry point
│   │   ├── api/                # Route handlers
│   │   │   ├── auth.py         # JWT authentication
│   │   │   ├── ph_buffer.py    # pH & buffer endpoints
│   │   │   ├── enzyme_kinetics.py
│   │   │   ├── gibbs_energy.py
│   │   │   ├── molarity.py
│   │   │   ├── protein_dna.py
│   │   │   └── export.py       # JSON/CSV export
│   │   ├── core/
│   │   │   ├── config.py       # Pydantic settings
│   │   │   ├── database.py     # Async SQLAlchemy
│   │   │   └── security.py     # JWT, bcrypt
│   │   ├── models/             # SQLAlchemy ORM models
│   │   ├── services/           # Scientific computation
│   │   │   ├── ph_buffer_service.py
│   │   │   ├── enzyme_kinetics_service.py
│   │   │   ├── gibbs_service.py
│   │   │   ├── molarity_service.py
│   │   │   └── protein_dna_service.py
│   │   └── tests/
│   │       └── test_all.py     # 25+ unit + integration tests
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/                   # React + TypeScript frontend
│   ├── src/
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── PHBufferPage.tsx
│   │   │   ├── EnzymeKineticsPage.tsx
│   │   │   ├── GibbsEnergyPage.tsx
│   │   │   ├── MolarityPage.tsx
│   │   │   ├── ProteinDNAPage.tsx
│   │   │   └── AuthPage.tsx
│   │   ├── components/
│   │   │   ├── layout/Layout.tsx    # Sidebar + navigation
│   │   │   ├── charts/             # Plotly dark-theme wrapper
│   │   │   └── ui/                 # Reusable components
│   │   ├── services/api.ts         # Axios typed API client
│   │   └── stores/authStore.ts     # Zustand auth state
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── nginx.conf
│
├── docker-compose.yml
└── README.md
```

---

## 🚀 Quick Start

### Option A: Local Development (Recommended for Dev)

#### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate       # Linux/Mac
# venv\Scripts\activate        # Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment config
cp .env.example .env

# Run development server
uvicorn app.main:app --reload --port 8000
```

Backend available at: **http://localhost:8000**
Interactive API docs: **http://localhost:8000/api/docs**

#### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

Frontend available at: **http://localhost:3000**

---

### Option B: Docker (Production)

```bash
# From project root
docker compose up --build

# Access:
# Frontend: http://localhost
# Backend API: http://localhost:8000/api/docs
```

---

## ⚙️ Configuration

### Backend `.env`

```env
DEBUG=false
SECRET_KEY=your-super-secret-key-minimum-32-characters
DATABASE_URL=sqlite+aiosqlite:///./biochem_calc.db
ALLOWED_ORIGINS=["http://localhost:3000","http://localhost"]
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

### PostgreSQL (Production Switch)

Change `DATABASE_URL` in `.env`:

```env
DATABASE_URL=postgresql+asyncpg://user:password@host:5432/biochem_db
```

Add to `requirements.txt`:
```
asyncpg==0.29.0
```

---

## 🧪 Running Tests

```bash
cd backend
pytest app/tests/test_all.py -v

# With coverage
pip install pytest-cov
pytest app/tests/test_all.py -v --cov=app --cov-report=html
```

---

## 📡 API Reference

### Core Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/ph/calculate` | Henderson-Hasselbalch pH |
| `POST` | `/api/ph/buffer-capacity` | Buffer capacity curve |
| `POST` | `/api/ph/titration-curve` | Titration curve data |
| `POST` | `/api/enzyme/michaelis-menten` | MM kinetics + all linearizations |
| `POST` | `/api/enzyme/fit-experimental` | Fit Km/Vmax from data |
| `POST` | `/api/enzyme/inhibition` | Inhibition kinetics |
| `POST` | `/api/enzyme/hill` | Hill equation |
| `POST` | `/api/gibbs/standard` | ΔG = ΔH − TΔS |
| `POST` | `/api/gibbs/from-keq` | ΔG° from Keq |
| `POST` | `/api/gibbs/with-quotient` | ΔG with reaction quotient Q |
| `POST` | `/api/molarity/from-mass` | Molarity from mass |
| `POST` | `/api/molarity/dilution` | C₁V₁=C₂V₂ |
| `POST` | `/api/molarity/serial-dilution` | Serial dilution protocol |
| `POST` | `/api/bio/dna-analysis` | DNA/RNA analysis |
| `POST` | `/api/bio/melting-temperature` | Primer Tm |
| `POST` | `/api/bio/protein-analysis` | MW, pI, extinction coeff |
| `POST` | `/api/auth/register` | Create account |
| `POST` | `/api/auth/login` | Get JWT token |
| `GET`  | `/api/auth/me` | Current user |
| `POST` | `/api/export/json` | Export results as JSON |
| `POST` | `/api/export/csv` | Export results as CSV |

### Example: cURL

```bash
# pH Calculation
curl -X POST http://localhost:8000/api/ph/calculate \
  -H "Content-Type: application/json" \
  -d '{"pKa": 4.76, "acid_conc": 0.1, "base_conc": 0.1}'

# Enzyme Kinetics
curl -X POST http://localhost:8000/api/enzyme/michaelis-menten \
  -H "Content-Type: application/json" \
  -d '{"Km": 1.0, "Vmax": 100.0, "n_points": 50}'

# Gibbs Energy
curl -X POST http://localhost:8000/api/gibbs/standard \
  -H "Content-Type: application/json" \
  -d '{"delta_H": -80.0, "delta_S": 120.0, "temperature_C": 37.0}'

# DNA Analysis
curl -X POST http://localhost:8000/api/bio/dna-analysis \
  -H "Content-Type: application/json" \
  -d '{"sequence": "ATGCGATCGATCGATCG", "sequence_type": "DNA"}'

# Register user
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "email": "test@example.com", "password": "securepass123"}'
```

---

## 🧬 Sample Inputs / Expected Outputs

### Henderson-Hasselbalch
```json
// Input
{ "pKa": 4.76, "acid_conc": 0.1, "base_conc": 0.1 }

// Output
{ "pH": 4.76, "ratio_base_acid": 1.0, "fraction_acid": 0.5, "fraction_base": 0.5 }
```

### Michaelis-Menten at [S] = Km
```json
// v = Vmax * Km / (Km + Km) = Vmax/2
{ "Km": 1.0, "Vmax": 100.0 }
// v at Km = 50.0 (exactly half of Vmax)
```

### Gibbs Free Energy (Spontaneous)
```json
{ "delta_H": -80.0, "delta_S": 120.0, "temperature_C": 25.0 }
// ΔG = -80 - (298.15 × 0.12) = -115.78 kJ/mol → Spontaneous
```

---

## 🔐 Authentication

Authentication is **optional** — all calculators work anonymously. When authenticated:
- Calculation history is saved to the database
- User profile accessible at `/api/auth/me`

---

## 🎨 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend API | FastAPI 0.111, Python 3.11 |
| Scientific Computing | NumPy 1.26, SciPy 1.13 |
| Database ORM | SQLAlchemy 2.0 (async) + aiosqlite |
| Authentication | JWT (python-jose) + bcrypt (passlib) |
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS 3 |
| Visualization | Plotly.js 2.32 |
| State Management | Zustand |
| Forms | React Hook Form |
| Animation | Framer Motion |
| HTTP Client | Axios |
| Containerization | Docker + Docker Compose |

---

## 🔭 Future Improvements

- [ ] PostgreSQL support for production deployments
- [ ] Rate limiting and request throttling
- [ ] PDF report generation with matplotlib figures
- [ ] WebSocket for real-time collaborative calculations
- [ ] Julia/C++ high-performance module integration
- [ ] Spectrophotometry (Beer-Lambert) calculator
- [ ] Protein structure visualization
- [ ] Codon optimization tool
- [ ] Primer design wizard
- [ ] Unit conversion between all biochemical units
- [ ] Saved protocol templates
- [ ] Mobile app (React Native)

---

## 📄 License

MIT License — free for academic and commercial use.

---

*Built with ❤️ for the biochemistry community*
