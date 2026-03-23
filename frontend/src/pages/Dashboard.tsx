import { useNavigate } from 'react-router-dom'
import { FlaskConical, Activity, Zap, Beaker, Dna, ArrowRight, BookOpen, Github } from 'lucide-react'
import { motion } from 'framer-motion'

const TOOLS = [
  {
    to: '/ph-buffer',
    icon: FlaskConical,
    label: 'pH & Buffer',
    desc: 'Henderson-Hasselbalch, buffer capacity, titration curves',
    color: 'from-cyan-900/40 to-cyan-950/20 border-cyan-900/60 hover:border-cyan-700',
    iconColor: 'text-cyan-400',
    tag: 'Henderson-Hasselbalch',
  },
  {
    to: '/enzyme-kinetics',
    icon: Activity,
    label: 'Enzyme Kinetics',
    desc: 'Michaelis-Menten, Lineweaver-Burk, inhibition, Hill equation',
    color: 'from-emerald-900/40 to-emerald-950/20 border-emerald-900/60 hover:border-emerald-700',
    iconColor: 'text-emerald-400',
    tag: 'Michaelis-Menten',
  },
  {
    to: '/gibbs-energy',
    icon: Zap,
    label: 'Gibbs Free Energy',
    desc: 'ΔG = ΔH − TΔS, Keq, reaction quotient, coupled reactions',
    color: 'from-yellow-900/40 to-yellow-950/20 border-yellow-900/60 hover:border-yellow-700',
    iconColor: 'text-yellow-400',
    tag: 'Thermodynamics',
  },
  {
    to: '/molarity',
    icon: Beaker,
    label: 'Molarity & Dilution',
    desc: 'C1V1=C2V2, serial dilutions, osmolarity, mass calculations',
    color: 'from-purple-900/40 to-purple-950/20 border-purple-900/60 hover:border-purple-700',
    iconColor: 'text-purple-400',
    tag: 'Solution Prep',
  },
  {
    to: '/protein-dna',
    icon: Dna,
    label: 'Protein & DNA',
    desc: 'GC content, Tm, ORF finding, MW, pI, extinction coefficient',
    color: 'from-pink-900/40 to-pink-950/20 border-pink-900/60 hover:border-pink-700',
    iconColor: 'text-pink-400',
    tag: 'Bioinformatics',
  },
]

const STATS = [
  { label: 'Calculators', value: '5' },
  { label: 'Scientific Formulas', value: '30+' },
  { label: 'Plot Types', value: '12' },
  { label: 'Export Formats', value: 'JSON / CSV' },
]

export function Dashboard() {
  const navigate = useNavigate()

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-10"
      >
        <div className="mb-2 flex items-center gap-2">
          <span className="rounded-full border border-primary-800 bg-primary-900/50 px-3 py-0.5 text-xs font-semibold text-primary-400 uppercase tracking-widest">
            v1.0.0 — Production Ready
          </span>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-gradient mb-3">
          Biochemistry Calculator<br />Platform
        </h1>
        <p className="max-w-2xl text-base text-primary-600 leading-relaxed">
          Industry-grade scientific computation for biochemists and researchers. 
          Powered by NumPy, SciPy, and FastAPI — with interactive Plotly visualizations.
        </p>

        {/* Stats row */}
        <div className="mt-6 flex flex-wrap gap-6">
          {STATS.map(s => (
            <div key={s.label}>
              <p className="text-2xl font-bold text-primary-300 font-mono">{s.value}</p>
              <p className="text-xs text-primary-700 uppercase tracking-wider">{s.label}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Tools grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map(({ to, icon: Icon, label, desc, color, iconColor, tag }, i) => (
          <motion.button
            key={to}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.07 }}
            onClick={() => navigate(to)}
            className={`group relative rounded-xl border bg-gradient-to-br p-5 text-left transition-all duration-200 ${color}`}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg bg-dark-800/80 ${iconColor}`}>
                <Icon size={20} />
              </div>
              <ArrowRight size={16} className="text-dark-500 transition-transform group-hover:translate-x-1 group-hover:text-primary-500" />
            </div>
            <p className="mb-1 text-sm font-bold text-primary-200">{label}</p>
            <p className="mb-3 text-xs text-primary-700 leading-relaxed">{desc}</p>
            <span className="inline-block rounded-full bg-dark-800/60 px-2.5 py-0.5 text-[10px] font-mono text-primary-600">
              {tag}
            </span>
          </motion.button>
        ))}

        {/* Quick Links */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="rounded-xl border border-dark-600 bg-dark-800/40 p-5"
        >
          <p className="mb-4 text-sm font-bold text-primary-400">Resources</p>
          <div className="space-y-3">
            <a href="/api/docs" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 text-xs text-primary-600 hover:text-primary-400 transition-colors">
              <BookOpen size={14} />
              <span>Interactive API Docs (Swagger)</span>
              <ArrowRight size={10} className="ml-auto" />
            </a>
            <a href="/api/redoc" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 text-xs text-primary-600 hover:text-primary-400 transition-colors">
              <BookOpen size={14} />
              <span>API Reference (ReDoc)</span>
              <ArrowRight size={10} className="ml-auto" />
            </a>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 text-xs text-primary-600 hover:text-primary-400 transition-colors">
              <Github size={14} />
              <span>Source Code</span>
              <ArrowRight size={10} className="ml-auto" />
            </a>
          </div>
        </motion.div>
      </div>

      {/* Architecture note */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="mt-8 rounded-xl border border-dark-600 bg-dark-800/30 p-5"
      >
        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-primary-700">Tech Stack</p>
        <div className="flex flex-wrap gap-2">
          {['FastAPI', 'Python', 'NumPy', 'SciPy', 'SQLAlchemy', 'React', 'TypeScript', 'Tailwind CSS', 'Plotly.js', 'SQLite', 'Docker', 'JWT Auth'].map(tech => (
            <span key={tech} className="rounded-md border border-dark-500 bg-dark-700 px-2.5 py-1 text-[11px] font-mono text-primary-600">
              {tech}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
