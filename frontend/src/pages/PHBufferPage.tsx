import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FlaskConical } from 'lucide-react'
import toast from 'react-hot-toast'
import { phApi } from '@/services/api'
import { ScientificChart, COLORS } from '@/components/charts/ScientificChart'
import {
  SectionHeader, ResultCard, FormField, LoadingSpinner,
  Tabs, Badge, InfoBox, ExportButton,
} from '@/components/ui'

const TABS = [
  { id: 'hh', label: 'Henderson-Hasselbalch' },
  { id: 'ratio', label: 'Target pH → Ratio' },
  { id: 'capacity', label: 'Buffer Capacity' },
  { id: 'titration', label: 'Titration Curve' },
]

export function PHBufferPage() {
  const [tab, setTab] = useState('hh')
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <SectionHeader
        title="pH & Buffer Calculator"
        subtitle="Henderson-Hasselbalch equation, buffer capacity, and titration curves"
        icon={<FlaskConical size={18} className="text-cyan-400" />}
      >
        {result && <ExportButton data={result} filename="ph_buffer_result" />}
      </SectionHeader>

      <Tabs tabs={TABS} active={tab} onChange={(t) => { setTab(t); setResult(null) }} />

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* Input panel */}
        <div className="lg:col-span-2">
          {tab === 'hh' && <HHForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'ratio' && <RatioForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'capacity' && <CapacityForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'titration' && <TitrationForm setResult={setResult} setLoading={setLoading} loading={loading} />}
        </div>

        {/* Output panel */}
        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/50">
              <LoadingSpinner size={32} />
            </div>
          )}
          {!loading && result && (
            <>
              {tab === 'hh' && <HHResult data={result} />}
              {tab === 'ratio' && <RatioResult data={result} />}
              {tab === 'capacity' && <CapacityResult data={result} />}
              {tab === 'titration' && <TitrationResult data={result} />}
            </>
          )}
          {!loading && !result && (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/30">
              <p className="text-sm text-primary-700">Fill in the parameters and click Calculate</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Henderson-Hasselbalch Form ────────────────────────────────────────────
function HHForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues: { pKa: 4.76, acid_conc: 0.1, base_conc: 0.1 } })

  const presets = [
    { label: 'Acetate (pH 4.76)', pKa: 4.76, acid: 0.1, base: 0.1 },
    { label: 'Phosphate (pH 7.2)', pKa: 7.20, acid: 0.05, base: 0.05 },
    { label: 'Tris (pH 8.06)', pKa: 8.06, acid: 0.05, base: 0.05 },
    { label: 'HEPES (pH 7.48)', pKa: 7.48, acid: 0.05, base: 0.05 },
  ]

  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      const res = await phApi.calculate({ pKa: +data.pKa, acid_conc: +data.acid_conc, base_conc: +data.base_conc })
      setResult(res)
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Calculation failed')
    } finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider">Presets</p>
      <div className="flex flex-wrap gap-1.5">
        {presets.map(p => (
          <button key={p.label} type="button" onClick={() => { setValue('pKa', p.pKa); setValue('acid_conc', p.acid); setValue('base_conc', p.base) }}
            className="rounded-md border border-dark-500 bg-dark-700 px-2.5 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">
            {p.label}
          </button>
        ))}
      </div>
      <FormField label="pKa" hint="Acid dissociation constant">
        <input {...register('pKa')} type="number" step="0.01" className="input-field" placeholder="4.76" />
      </FormField>
      <FormField label="[HA] — Acid Concentration (mol/L)">
        <input {...register('acid_conc')} type="number" step="0.001" className="input-field" placeholder="0.1" />
      </FormField>
      <FormField label="[A⁻] — Base Concentration (mol/L)">
        <input {...register('base_conc')} type="number" step="0.001" className="input-field" placeholder="0.1" />
      </FormField>
      <InfoBox title="Formula">
        <code className="font-mono text-accent-400">pH = pKa + log₁₀([A⁻]/[HA])</code>
      </InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? <LoadingSpinner size={16} /> : 'Calculate pH'}
      </button>
    </form>
  )
}

function HHResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="pH" value={data.pH} highlight />
        <ResultCard label="[H⁺]" value={data.hydrogen_ion_concentration} unit="mol/L" />
        <ResultCard label="[A⁻]/[HA] Ratio" value={data.ratio_base_acid} />
        <ResultCard label="Fraction as Acid" value={(data.fraction_acid * 100).toFixed(1) + '%'} />
      </div>
      <div className="card">
        <p className="text-xs text-primary-600 mb-2 uppercase tracking-wider">Interpretation</p>
        <p className="text-sm text-primary-300">{data.interpretation}</p>
      </div>
    </div>
  )
}

// ─── Target pH → Ratio Form ────────────────────────────────────────────────
function RatioForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { pKa: 7.2, target_pH: 7.4, total_concentration: 0.1 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      const res = await phApi.targetRatio({ pKa: +data.pKa, target_pH: +data.target_pH, total_concentration: +data.total_concentration })
      setResult(res)
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="pKa"><input {...register('pKa')} type="number" step="0.01" className="input-field" /></FormField>
      <FormField label="Target pH"><input {...register('target_pH')} type="number" step="0.01" className="input-field" /></FormField>
      <FormField label="Total Concentration (mol/L)"><input {...register('total_concentration')} type="number" step="0.001" className="input-field" /></FormField>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate Ratio'}</button>
    </form>
  )
}

function RatioResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="[A⁻]/[HA] Ratio" value={data.required_ratio_base_acid} highlight />
        <ResultCard label="Acid Concentration" value={data.acid_concentration} unit="mol/L" />
        <ResultCard label="Base Concentration" value={data.base_concentration} unit="mol/L" />
        <ResultCard label="% as Acid" value={data.percent_acid + '%'} />
      </div>
      <div className="card">
        <p className="text-xs text-primary-600 mb-1 uppercase tracking-wider">Buffer Effectiveness</p>
        <p className="text-sm text-primary-300">{data.buffer_effectiveness}</p>
      </div>
    </div>
  )
}

// ─── Buffer Capacity Form ──────────────────────────────────────────────────
function CapacityForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { pKa: 4.76, total_concentration: 0.1, pH_range_start: 2.0, pH_range_end: 7.0 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      const res = await phApi.bufferCapacity({ pKa: +data.pKa, total_concentration: +data.total_concentration, pH_range_start: +data.pH_range_start, pH_range_end: +data.pH_range_end })
      setResult(res)
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="pKa"><input {...register('pKa')} type="number" step="0.01" className="input-field" /></FormField>
      <FormField label="Total Concentration (mol/L)"><input {...register('total_concentration')} type="number" step="0.01" className="input-field" /></FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="pH Start"><input {...register('pH_range_start')} type="number" step="0.1" className="input-field" /></FormField>
        <FormField label="pH End"><input {...register('pH_range_end')} type="number" step="0.1" className="input-field" /></FormField>
      </div>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate'}</button>
    </form>
  )
}

function CapacityResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Max Buffer Capacity (β)" value={data.max_buffer_capacity} unit="mol/L/pH" highlight />
        <ResultCard label="Optimal pH" value={data.optimal_pH} />
        <ResultCard label="Useful Range" value={`${data.useful_pH_range[0]} – ${data.useful_pH_range[1]}`} />
      </div>
      <ScientificChart
        title="Buffer Capacity vs pH"
        xLabel="pH"
        yLabel="β (mol/L/pH)"
        data={[
          {
            x: data.pH_values,
            y: data.beta_total,
            type: 'scatter', mode: 'lines',
            name: 'Total β',
            line: { color: COLORS.primary, width: 2.5 },
          },
          {
            x: data.pH_values,
            y: data.beta_buffer,
            type: 'scatter', mode: 'lines',
            name: 'Buffer β',
            line: { color: COLORS.accent, width: 1.5, dash: 'dash' },
          },
        ]}
      />
    </div>
  )
}

// ─── Titration Curve Form ──────────────────────────────────────────────────
function TitrationForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { pKa: 4.76, initial_acid_moles: 0.01, volume_L: 0.1, points: 150 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      const res = await phApi.titrationCurve({ pKa: +data.pKa, initial_acid_moles: +data.initial_acid_moles, volume_L: +data.volume_L, points: +data.points })
      setResult(res)
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="pKa"><input {...register('pKa')} type="number" step="0.01" className="input-field" /></FormField>
      <FormField label="Initial Acid (moles)"><input {...register('initial_acid_moles')} type="number" step="0.001" className="input-field" /></FormField>
      <FormField label="Volume (L)"><input {...register('volume_L')} type="number" step="0.001" className="input-field" /></FormField>
      <FormField label="Data Points"><input {...register('points')} type="number" step="10" className="input-field" /></FormField>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Generate Curve'}</button>
    </form>
  )
}

function TitrationResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Equivalence Point" value={data.equivalence_point_moles} unit="mol" highlight />
        <ResultCard label="Half-Eq pH (= pKa)" value={data.half_equivalence_pH} />
      </div>
      <ScientificChart
        title="Weak Acid Titration Curve"
        xLabel="Moles of Strong Base Added"
        yLabel="pH"
        data={[
          {
            x: data.base_moles,
            y: data.pH_values,
            type: 'scatter', mode: 'lines',
            name: 'Titration Curve',
            line: { color: COLORS.cyan, width: 2.5 },
          },
          {
            x: [data.equivalence_point_moles],
            y: [data.pH_values[Math.floor(data.pH_values.length * data.equivalence_fraction)]],
            type: 'scatter', mode: 'markers',
            name: 'Equivalence Point',
            marker: { color: COLORS.yellow, size: 10, symbol: 'star' },
          },
        ]}
        layout={{
          shapes: [{
            type: 'line',
            x0: data.equivalence_point_moles, x1: data.equivalence_point_moles,
            y0: 0, y1: 14,
            line: { color: 'rgba(251,191,36,0.3)', width: 1, dash: 'dot' },
          }],
        } as any}
      />
    </div>
  )
}
