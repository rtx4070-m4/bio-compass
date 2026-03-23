import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Zap, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { gibbsApi } from '@/services/api'
import { ScientificChart, COLORS } from '@/components/charts/ScientificChart'
import { SectionHeader, ResultCard, FormField, LoadingSpinner, Tabs, Badge, InfoBox, ExportButton } from '@/components/ui'

const TABS = [
  { id: 'standard', label: 'ΔG Standard' },
  { id: 'keq', label: 'From Keq' },
  { id: 'quotient', label: 'With Q' },
  { id: 'temperature', label: 'Temp. Effect' },
  { id: 'coupled', label: 'Coupled Rxns' },
]

export function GibbsEnergyPage() {
  const [tab, setTab] = useState('standard')
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <SectionHeader
        title="Gibbs Free Energy"
        subtitle="Thermodynamic spontaneity, equilibrium constants, and reaction coupling"
        icon={<Zap size={18} className="text-yellow-400" />}
      >
        {result && <ExportButton data={result} filename="gibbs_energy" />}
      </SectionHeader>

      <Tabs tabs={TABS} active={tab} onChange={(t) => { setTab(t); setResult(null) }} />

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          {tab === 'standard' && <StandardForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'keq' && <KeqForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'quotient' && <QuotientForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'temperature' && <TempForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'coupled' && <CoupledForm setResult={setResult} setLoading={setLoading} loading={loading} />}
        </div>
        <div className="lg:col-span-3 space-y-4">
          {loading && <div className="flex h-64 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/50"><LoadingSpinner size={32} /></div>}
          {!loading && result && tab === 'standard' && <StandardResult data={result} />}
          {!loading && result && tab === 'keq' && <KeqResult data={result} />}
          {!loading && result && tab === 'quotient' && <QuotientResult data={result} />}
          {!loading && result && tab === 'temperature' && <TempResult data={result} />}
          {!loading && result && tab === 'coupled' && <CoupledResult data={result} />}
          {!loading && !result && <div className="flex h-64 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/30"><p className="text-sm text-primary-700">Enter parameters and click Calculate</p></div>}
        </div>
      </div>
    </div>
  )
}

function StandardForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues: { delta_H: -80.0, delta_S: 120.0, temperature_C: 25.0 } })
  const examples = [
    { label: 'ATP hydrolysis', dH: -20.5, dS: 0, T: 37 },
    { label: 'Protein folding', dH: -100, dS: -200, T: 25 },
    { label: 'Combustion', dH: -890, dS: 242, T: 25 },
  ]
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await gibbsApi.standard({ delta_H: +data.delta_H, delta_S: +data.delta_S, temperature_C: +data.temperature_C })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <div>
        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-2">Examples</p>
        <div className="flex flex-wrap gap-1.5">
          {examples.map(e => (
            <button key={e.label} type="button"
              onClick={() => { setValue('delta_H', e.dH); setValue('delta_S', e.dS); setValue('temperature_C', e.T) }}
              className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">
              {e.label}
            </button>
          ))}
        </div>
      </div>
      <FormField label="ΔH — Enthalpy (kJ/mol)"><input {...register('delta_H')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="ΔS — Entropy (J/mol/K)"><input {...register('delta_S')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Temperature (°C)"><input {...register('temperature_C')} type="number" step="0.1" className="input-field" /></FormField>
      <InfoBox title="Formula"><code className="font-mono text-accent-400">ΔG = ΔH − TΔS</code></InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate ΔG'}</button>
    </form>
  )
}

function StandardResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="ΔG (kJ/mol)" value={data.delta_G} unit="kJ/mol" highlight />
        <ResultCard label="T·ΔS (kJ/mol)" value={data.T_delta_S} unit="kJ/mol" />
        <ResultCard label="Temperature" value={data.temperature_K} unit="K" />
        <ResultCard label="Keq estimate" value={data.Keq_estimate} />
      </div>
      <div className="flex gap-2">
        <Badge variant={data.spontaneous ? 'green' : 'red'}>{data.spontaneous ? '✓ Spontaneous' : '✗ Non-Spontaneous'}</Badge>
      </div>
      <div className="card">
        <p className="text-xs text-primary-600 mb-1 uppercase tracking-wider">Interpretation</p>
        <p className="text-sm text-primary-300">{data.interpretation}</p>
      </div>
    </div>
  )
}

function KeqForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { Keq: 1000, temperature_C: 25 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await gibbsApi.fromKeq({ Keq: +data.Keq, temperature_C: +data.temperature_C })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="Keq — Equilibrium Constant" hint="Must be > 0"><input {...register('Keq')} type="number" step="any" min="0.000001" className="input-field" /></FormField>
      <FormField label="Temperature (°C)"><input {...register('temperature_C')} type="number" step="0.1" className="input-field" /></FormField>
      <InfoBox title="Formula"><code className="font-mono text-accent-400">ΔG° = −RT·ln(Keq)</code></InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate ΔG°'}</button>
    </form>
  )
}

function KeqResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="ΔG° (kJ/mol)" value={data.delta_G_standard} unit="kJ/mol" highlight />
        <ResultCard label="Keq" value={data.Keq} />
        <ResultCard label="ln(Keq)" value={data.ln_Keq} />
        <ResultCard label="log₁₀(Keq)" value={data.log10_Keq} />
      </div>
      <Badge variant={data.spontaneous ? 'green' : 'red'}>{data.spontaneous ? '✓ Spontaneous' : '✗ Non-Spontaneous'}</Badge>
      <div className="card"><p className="text-sm text-primary-300">{data.interpretation}</p></div>
    </div>
  )
}

function QuotientForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { delta_G_standard: -30.0, reaction_quotient: 0.01, temperature_C: 37 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await gibbsApi.withQuotient({ delta_G_standard: +data.delta_G_standard, reaction_quotient: +data.reaction_quotient, temperature_C: +data.temperature_C })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="ΔG° Standard (kJ/mol)"><input {...register('delta_G_standard')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Reaction Quotient (Q)" hint="Q = [products]/[reactants]"><input {...register('reaction_quotient')} type="number" step="any" min="0.000001" className="input-field" /></FormField>
      <FormField label="Temperature (°C)"><input {...register('temperature_C')} type="number" step="0.1" className="input-field" /></FormField>
      <InfoBox title="Formula"><code className="font-mono text-accent-400">ΔG = ΔG° + RT·ln(Q)</code></InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate ΔG'}</button>
    </form>
  )
}

function QuotientResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="ΔG (kJ/mol)" value={data.delta_G} unit="kJ/mol" highlight />
        <ResultCard label="RT·ln(Q) (kJ/mol)" value={data.RT_ln_Q} unit="kJ/mol" />
        <ResultCard label="Q / Keq" value={data.Q_over_Keq} />
        <ResultCard label="Keq" value={data.Keq} />
      </div>
      <Badge variant={data.spontaneous ? 'green' : 'red'}>{data.spontaneous ? '✓ Spontaneous' : '✗ Non-Spontaneous'}</Badge>
      <div className="card"><p className="text-sm text-primary-300">{data.reaction_direction}</p></div>
    </div>
  )
}

function TempForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { delta_H: -50.0, delta_S: 100.0, temp_min_C: 0, temp_max_C: 100 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await gibbsApi.temperatureEffect({ delta_H: +data.delta_H, delta_S: +data.delta_S, temp_min_C: +data.temp_min_C, temp_max_C: +data.temp_max_C })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="ΔH (kJ/mol)"><input {...register('delta_H')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="ΔS (J/mol/K)"><input {...register('delta_S')} type="number" step="any" className="input-field" /></FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="T min (°C)"><input {...register('temp_min_C')} type="number" step="1" className="input-field" /></FormField>
        <FormField label="T max (°C)"><input {...register('temp_max_C')} type="number" step="1" className="input-field" /></FormField>
      </div>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Plot ΔG vs T'}</button>
    </form>
  )
}

function TempResult({ data }: { data: any }) {
  const spontaneousMask = data.delta_G_values.map((v: number) => v < 0)
  return (
    <div className="space-y-4 animate-slide-up">
      {data.crossover_temperature_C != null && (
        <div className="grid grid-cols-2 gap-3">
          <ResultCard label="Crossover Temp" value={data.crossover_temperature_C} unit="°C" highlight />
          <ResultCard label="Crossover Temp" value={data.crossover_temperature_K} unit="K" />
        </div>
      )}
      <div className="card"><p className="text-sm text-primary-300">{data.thermodynamic_profile}</p></div>
      <ScientificChart
        title="ΔG vs Temperature"
        xLabel="Temperature (°C)" yLabel="ΔG (kJ/mol)"
        data={[
          { x: data.temperatures_C, y: data.delta_G_values, type: 'scatter', mode: 'lines', name: 'ΔG', line: { color: COLORS.yellow, width: 2.5 } },
          { x: data.temperatures_C, y: Array(data.temperatures_C.length).fill(0), type: 'scatter', mode: 'lines', name: 'ΔG = 0', line: { color: 'rgba(255,255,255,0.2)', width: 1, dash: 'dot' } },
        ]}
      />
    </div>
  )
}

function CoupledForm({ setResult, setLoading, loading }: any) {
  const [reactions, setReactions] = useState([
    { name: 'ATP hydrolysis', delta_G: -30.5, stoichiometry: 1 },
    { name: 'Glucose phosphorylation', delta_G: 13.8, stoichiometry: 1 },
  ])

  const addReaction = () => setReactions(r => [...r, { name: '', delta_G: 0, stoichiometry: 1 }])
  const removeReaction = (i: number) => setReactions(r => r.filter((_, idx) => idx !== i))
  const updateReaction = (i: number, key: string, val: any) => setReactions(r => r.map((rx, idx) => idx === i ? { ...rx, [key]: val } : rx))

  const onSubmit = async (e: any) => {
    e.preventDefault()
    setLoading(true)
    try { setResult(await gibbsApi.coupledReactions({ reactions: reactions.map(r => ({ ...r, delta_G: +r.delta_G, stoichiometry: +r.stoichiometry })), temperature_C: 37 })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      <div className="space-y-3">
        {reactions.map((r, i) => (
          <div key={i} className="rounded-lg border border-dark-500 bg-dark-700/50 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <input value={r.name} onChange={e => updateReaction(i, 'name', e.target.value)} placeholder="Reaction name" className="input-field flex-1 text-xs" />
              <button type="button" onClick={() => removeReaction(i)} className="text-primary-700 hover:text-red-400"><Trash2 size={14} /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label text-[10px]">ΔG (kJ/mol)</label>
                <input value={r.delta_G} onChange={e => updateReaction(i, 'delta_G', e.target.value)} type="number" step="any" className="input-field text-xs" />
              </div>
              <div>
                <label className="label text-[10px]">Stoichiometry</label>
                <input value={r.stoichiometry} onChange={e => updateReaction(i, 'stoichiometry', e.target.value)} type="number" step="1" className="input-field text-xs" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={addReaction} className="btn-secondary w-full text-xs"><Plus size={14} /> Add Reaction</button>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate Total ΔG'}</button>
    </form>
  )
}

function CoupledResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Total ΔG (kJ/mol)" value={data.total_delta_G} unit="kJ/mol" highlight />
        <ResultCard label="Keq (total)" value={data.Keq_total} />
      </div>
      <Badge variant={data.spontaneous ? 'green' : 'red'}>{data.spontaneous ? '✓ Overall Spontaneous' : '✗ Overall Non-Spontaneous'}</Badge>
      <div className="space-y-2">
        {data.reactions.map((r: any, i: number) => (
          <div key={i} className="flex items-center justify-between rounded-lg border border-dark-600 bg-dark-700/40 px-3 py-2">
            <span className="text-xs text-primary-400">{r.name}</span>
            <div className="flex gap-3 text-xs font-mono">
              <span className="text-primary-600">×{r.stoichiometry}</span>
              <span className={r.contribution < 0 ? 'text-primary-400' : 'text-red-400'}>{r.contribution > 0 ? '+' : ''}{r.contribution.toFixed(2)} kJ/mol</span>
            </div>
          </div>
        ))}
      </div>
      <div className="card"><p className="text-sm text-primary-300">{data.interpretation}</p></div>
    </div>
  )
}
