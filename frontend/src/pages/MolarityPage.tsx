import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Beaker } from 'lucide-react'
import toast from 'react-hot-toast'
import { molarityApi } from '@/services/api'
import { ScientificChart, COLORS } from '@/components/charts/ScientificChart'
import { SectionHeader, ResultCard, FormField, LoadingSpinner, Tabs, InfoBox, ExportButton } from '@/components/ui'

const TABS = [
  { id: 'molarity', label: 'Molarity' },
  { id: 'mass', label: 'Mass Needed' },
  { id: 'dilution', label: 'Dilution (C₁V₁=C₂V₂)' },
  { id: 'serial', label: 'Serial Dilution' },
  { id: 'osmolarity', label: 'Osmolarity' },
]

export function MolarityPage() {
  const [tab, setTab] = useState('molarity')
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <SectionHeader
        title="Molarity & Dilution"
        subtitle="Solution preparation, C₁V₁=C₂V₂, serial dilutions, and osmolarity"
        icon={<Beaker size={18} className="text-purple-400" />}
      >
        {result && <ExportButton data={result} filename="molarity_result" />}
      </SectionHeader>

      <Tabs tabs={TABS} active={tab} onChange={(t) => { setTab(t); setResult(null) }} />

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          {tab === 'molarity' && <MolarityForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'mass' && <MassForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'dilution' && <DilutionForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'serial' && <SerialForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'osmolarity' && <OsmolarityForm setResult={setResult} setLoading={setLoading} loading={loading} />}
        </div>
        <div className="lg:col-span-3 space-y-4">
          {loading && <div className="flex h-64 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/50"><LoadingSpinner size={32} /></div>}
          {!loading && result && tab === 'molarity' && <MolarityResult data={result} />}
          {!loading && result && tab === 'mass' && <MassResult data={result} />}
          {!loading && result && tab === 'dilution' && <DilutionResult data={result} />}
          {!loading && result && tab === 'serial' && <SerialResult data={result} />}
          {!loading && result && tab === 'osmolarity' && <OsmolarityResult data={result} />}
          {!loading && !result && <div className="flex h-64 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/30"><p className="text-sm text-primary-700">Fill in the parameters and calculate</p></div>}
        </div>
      </div>
    </div>
  )
}

const COMMON_MWS = [
  { label: 'NaCl', mw: 58.44 }, { label: 'KCl', mw: 74.55 },
  { label: 'Glucose', mw: 180.16 }, { label: 'Tris', mw: 121.14 },
  { label: 'HEPES', mw: 238.30 }, { label: 'EDTA', mw: 372.24 },
  { label: 'DTT', mw: 154.25 }, { label: 'Sucrose', mw: 342.30 },
]

function MolarityForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues: { mass_g: 5.844, molecular_weight: 58.44, volume_L: 1.0 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await molarityApi.fromMass({ mass_g: +data.mass_g, molecular_weight: +data.molecular_weight, volume_L: +data.volume_L })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <div>
        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-2">Quick MW</p>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_MWS.map(c => (
            <button key={c.label} type="button" onClick={() => setValue('molecular_weight', c.mw)}
              className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">
              {c.label} ({c.mw})
            </button>
          ))}
        </div>
      </div>
      <FormField label="Mass of Solute (g)"><input {...register('mass_g')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Molecular Weight (g/mol)"><input {...register('molecular_weight')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Volume of Solution (L)"><input {...register('volume_L')} type="number" step="any" className="input-field" /></FormField>
      <InfoBox title="Formula"><code className="font-mono text-accent-400">C = n/V = (mass/MW) / V</code></InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate Molarity'}</button>
    </form>
  )
}

function MolarityResult({ data }: { data: any }) {
  return (
    <div className="grid grid-cols-2 gap-3 animate-slide-up">
      <ResultCard label="Molarity" value={data.molarity} unit="M" highlight />
      <ResultCard label="Millimolar" value={data.molarity_mM} unit="mM" />
      <ResultCard label="Micromolar" value={data.molarity_uM} unit="µM" />
      <ResultCard label="Nanomolar" value={data.molarity_nM} unit="nM" />
      <ResultCard label="Moles" value={data.moles} unit="mol" />
      <ResultCard label="Millimoles" value={data.millimoles} unit="mmol" />
    </div>
  )
}

function MassForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues: { molarity: 0.1, molecular_weight: 58.44, volume_L: 1.0 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await molarityApi.massNeeded({ molarity: +data.molarity, molecular_weight: +data.molecular_weight, volume_L: +data.volume_L })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {COMMON_MWS.map(c => (
          <button key={c.label} type="button" onClick={() => setValue('molecular_weight', c.mw)}
            className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">
            {c.label}
          </button>
        ))}
      </div>
      <FormField label="Target Molarity (mol/L)"><input {...register('molarity')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Molecular Weight (g/mol)"><input {...register('molecular_weight')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Volume (L)"><input {...register('volume_L')} type="number" step="any" className="input-field" /></FormField>
      <InfoBox title="Formula"><code className="font-mono text-accent-400">mass = C × V × MW</code></InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate Mass'}</button>
    </form>
  )
}

function MassResult({ data }: { data: any }) {
  return (
    <div className="grid grid-cols-2 gap-3 animate-slide-up">
      <ResultCard label="Mass (g)" value={data.mass_g} unit="g" highlight />
      <ResultCard label="Mass (mg)" value={data.mass_mg} unit="mg" />
      <ResultCard label="Mass (µg)" value={data.mass_ug} unit="µg" />
      <ResultCard label="Moles" value={data.moles} unit="mol" />
    </div>
  )
}

function DilutionForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { C1: 1.0, V1: 0.01, C2: 0.1, unit: 'mol/L' } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await molarityApi.dilution({ C1: +data.C1, V1: +data.V1, C2: +data.C2, unit: data.unit })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="C₁ (initial conc.)"><input {...register('C1')} type="number" step="any" className="input-field" /></FormField>
        <FormField label="V₁ (initial vol. L)"><input {...register('V1')} type="number" step="any" className="input-field" /></FormField>
      </div>
      <FormField label="C₂ (final conc.)"><input {...register('C2')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Unit"><input {...register('unit')} className="input-field" placeholder="mol/L" /></FormField>
      <InfoBox title="Formula"><code className="font-mono text-accent-400">C₁V₁ = C₂V₂</code></InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate V₂'}</button>
    </form>
  )
}

function DilutionResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="V₂ (final volume)" value={data.V2_mL} unit="mL" highlight />
        <ResultCard label="Dilution Factor" value={data.dilution_factor} />
        <ResultCard label="Solvent to Add" value={data.solvent_to_add_mL} unit="mL" />
        <ResultCard label="Dilution Ratio" value={data.dilution_ratio} />
      </div>
      <div className="card text-xs font-mono text-primary-600">{data.verification}</div>
    </div>
  )
}

function SerialForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { initial_concentration: 1.0, dilution_factor: 10, num_steps: 6, volume_per_tube_mL: 1.0, unit: 'mol/L' } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await molarityApi.serialDilution({ initial_concentration: +data.initial_concentration, dilution_factor: +data.dilution_factor, num_steps: +data.num_steps, volume_per_tube_mL: +data.volume_per_tube_mL, unit: data.unit })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="Initial Concentration"><input {...register('initial_concentration')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Dilution Factor per Step"><input {...register('dilution_factor')} type="number" step="1" className="input-field" /></FormField>
      <FormField label="Number of Steps"><input {...register('num_steps')} type="number" step="1" className="input-field" /></FormField>
      <FormField label="Volume per Tube (mL)"><input {...register('volume_per_tube_mL')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Unit"><input {...register('unit')} className="input-field" /></FormField>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Generate Protocol'}</button>
    </form>
  )
}

function SerialResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Transfer Volume" value={data.transfer_volume_mL} unit="mL" highlight />
        <ResultCard label="Solvent Volume" value={data.solvent_volume_mL} unit="mL" />
      </div>
      <ScientificChart
        title="Serial Dilution — Log Concentration"
        xLabel="Tube Number" yLabel="log₁₀(Concentration)"
        height={280}
        data={[{
          x: data.tube_labels,
          y: data.log10_concentrations,
          type: 'bar',
          name: 'log₁₀[C]',
          marker: { color: COLORS.purple, opacity: 0.8 },
        }]}
      />
      <div className="rounded-lg border border-dark-600 bg-dark-700/40 overflow-hidden">
        <table className="w-full text-xs">
          <thead className="border-b border-dark-600"><tr className="text-primary-600"><th className="px-3 py-2 text-left">Tube</th><th className="px-3 py-2 text-right">Concentration</th></tr></thead>
          <tbody>
            {data.concentrations.map((c: number, i: number) => (
              <tr key={i} className="border-b border-dark-700/50 hover:bg-dark-700/30 transition-colors">
                <td className="px-3 py-1.5 text-primary-500">{data.tube_labels[i]}</td>
                <td className="px-3 py-1.5 text-right font-mono text-primary-300">{c.toExponential(3)} {data.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function OsmolarityForm({ setResult, setLoading, loading }: any) {
  const [solutes, setSolutes] = useState([
    { name: 'NaCl', concentration_mM: 154, osmotic_coefficient: 0.93, dissociation_factor: 2 },
  ])
  const addSolute = () => setSolutes(s => [...s, { name: '', concentration_mM: 0, osmotic_coefficient: 1.0, dissociation_factor: 1 }])
  const update = (i: number, k: string, v: any) => setSolutes(s => s.map((x, idx) => idx === i ? { ...x, [k]: v } : x))
  const onSubmit = async (e: any) => {
    e.preventDefault(); setLoading(true)
    try { setResult(await molarityApi.osmolarity({ solutes: solutes.map(s => ({ ...s, concentration_mM: +s.concentration_mM, osmotic_coefficient: +s.osmotic_coefficient, dissociation_factor: +s.dissociation_factor })) })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      {solutes.map((s, i) => (
        <div key={i} className="rounded-lg border border-dark-500 bg-dark-700/50 p-3 space-y-2">
          <input value={s.name} onChange={e => update(i, 'name', e.target.value)} placeholder="Solute name" className="input-field text-xs" />
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div><label className="label text-[10px]">Conc. (mM)</label><input value={s.concentration_mM} onChange={e => update(i, 'concentration_mM', e.target.value)} type="number" step="any" className="input-field" /></div>
            <div><label className="label text-[10px]">Osm. Coeff</label><input value={s.osmotic_coefficient} onChange={e => update(i, 'osmotic_coefficient', e.target.value)} type="number" step="any" className="input-field" /></div>
            <div><label className="label text-[10px]">Dissoc.</label><input value={s.dissociation_factor} onChange={e => update(i, 'dissociation_factor', e.target.value)} type="number" step="1" className="input-field" /></div>
          </div>
        </div>
      ))}
      <button type="button" onClick={addSolute} className="btn-secondary w-full text-xs">+ Add Solute</button>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate Osmolarity'}</button>
    </form>
  )
}

function OsmolarityResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Total Osmolarity" value={data.total_osmolarity_mOsm} unit="mOsm/L" highlight />
        <ResultCard label="Tonicity" value={data.tonicity} />
      </div>
      <div className="card space-y-2">
        {data.solute_details.map((s: any, i: number) => (
          <div key={i} className="flex justify-between text-xs">
            <span className="text-primary-500">{s.name}</span>
            <span className="font-mono text-primary-300">{s.osmolarity_contribution_mOsm.toFixed(2)} mOsm/L</span>
          </div>
        ))}
        <div className="border-t border-dark-600 pt-2 flex justify-between text-xs font-bold">
          <span className="text-primary-400">Total</span>
          <span className="font-mono text-primary-200">{data.total_osmolarity_mOsm.toFixed(2)} mOsm/L</span>
        </div>
      </div>
    </div>
  )
}
