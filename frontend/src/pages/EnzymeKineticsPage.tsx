import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Activity } from 'lucide-react'
import toast from 'react-hot-toast'
import { enzymeApi } from '@/services/api'
import { ScientificChart, COLORS } from '@/components/charts/ScientificChart'
import {
  SectionHeader, ResultCard, FormField, LoadingSpinner,
  Tabs, Badge, InfoBox, ExportButton,
} from '@/components/ui'

const TABS = [
  { id: 'mm', label: 'Michaelis-Menten' },
  { id: 'fit', label: 'Fit Data' },
  { id: 'inhibition', label: 'Inhibition' },
  { id: 'hill', label: 'Hill Equation' },
]

const PLOT_TABS = [
  { id: 'mm_curve', label: 'V vs [S]' },
  { id: 'lb', label: 'Lineweaver-Burk' },
  { id: 'eh', label: 'Eadie-Hofstee' },
  { id: 'hw', label: 'Hanes-Woolf' },
]

export function EnzymeKineticsPage() {
  const [tab, setTab] = useState('mm')
  const [plotTab, setPlotTab] = useState('mm_curve')
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      <SectionHeader
        title="Enzyme Kinetics"
        subtitle="Michaelis-Menten, Lineweaver-Burk, inhibition models, and cooperative kinetics"
        icon={<Activity size={18} className="text-emerald-400" />}
      >
        {result && <ExportButton data={result} filename="enzyme_kinetics" />}
      </SectionHeader>

      <Tabs tabs={TABS} active={tab} onChange={(t) => { setTab(t); setResult(null); setPlotTab('mm_curve') }} />

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          {tab === 'mm' && <MMForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'fit' && <FitForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'inhibition' && <InhibitionForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'hill' && <HillForm setResult={setResult} setLoading={setLoading} loading={loading} />}
        </div>

        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="flex h-80 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/50">
              <LoadingSpinner size={32} />
            </div>
          )}
          {!loading && result && tab === 'mm' && <MMResult data={result} plotTab={plotTab} setPlotTab={setPlotTab} />}
          {!loading && result && tab === 'fit' && <FitResult data={result} />}
          {!loading && result && tab === 'inhibition' && <InhibitionResult data={result} />}
          {!loading && result && tab === 'hill' && <HillResult data={result} />}
          {!loading && !result && (
            <div className="flex h-80 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/30">
              <p className="text-sm text-primary-700">Enter parameters and click Calculate</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── MM Form ───────────────────────────────────────────────────────────────
function MMForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues: { Km: 1.0, Vmax: 100.0, n_points: 80 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      const res = await enzymeApi.michaelisMenten({ Km: +data.Km, Vmax: +data.Vmax, n_points: +data.n_points })
      setResult(res)
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  const presets = [
    { label: 'Chymotrypsin', Km: 0.006, Vmax: 100 },
    { label: 'Hexokinase', Km: 0.15, Vmax: 200 },
    { label: 'Carbonic Anhydrase', Km: 8.0, Vmax: 600000 },
    { label: 'Lactate Dehydrogenase', Km: 0.05, Vmax: 150 },
  ]
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <div>
        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-2">Example Enzymes</p>
        <div className="flex flex-wrap gap-1.5">
          {presets.map(p => (
            <button key={p.label} type="button"
              onClick={() => { setValue('Km', p.Km); setValue('Vmax', p.Vmax) }}
              className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <FormField label="Km — Michaelis Constant (mol/L)" hint="Substrate conc. at half-Vmax">
        <input {...register('Km')} type="number" step="any" className="input-field" />
      </FormField>
      <FormField label="Vmax — Maximum Velocity" hint="Units: µmol/min or nmol/s/mg">
        <input {...register('Vmax')} type="number" step="any" className="input-field" />
      </FormField>
      <FormField label="Number of Points">
        <input {...register('n_points')} type="number" step="10" className="input-field" />
      </FormField>
      <InfoBox title="Formula">
        <code className="font-mono text-accent-400">v = Vmax · [S] / (Km + [S])</code>
      </InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? <LoadingSpinner size={16} /> : 'Generate Curves'}
      </button>
    </form>
  )
}

function MMResult({ data, plotTab, setPlotTab }: any) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-3 gap-3">
        <ResultCard label="Km" value={data.Km} highlight />
        <ResultCard label="Vmax" value={data.Vmax} highlight />
        <ResultCard label="v at Km (½Vmax)" value={data.v_at_Km} />
        <ResultCard label="[S] at 90% Vmax" value={data.S_at_90_percent_Vmax} />
        <ResultCard label="[S] at 10% Vmax" value={data.S_at_10_percent_Vmax} />
        <ResultCard label="kcat/Km proxy" value={data.catalytic_efficiency_proxy} />
      </div>

      <Tabs tabs={PLOT_TABS} active={plotTab} onChange={setPlotTab} />
      <div className="pt-2">
        {plotTab === 'mm_curve' && (
          <ScientificChart
            title="Michaelis-Menten Saturation Curve"
            xLabel="[S] (mol/L)" yLabel="v (velocity)"
            data={[
              { x: data.substrate_concentrations, y: data.velocities, type: 'scatter', mode: 'lines', name: 'v = f([S])', line: { color: COLORS.primary, width: 2.5 } },
              { x: [data.Km], y: [data.v_at_Km], type: 'scatter', mode: 'markers', name: 'Km point', marker: { color: COLORS.yellow, size: 10 } },
            ]}
          />
        )}
        {plotTab === 'lb' && (
          <ScientificChart
            title="Lineweaver-Burk Plot (Double Reciprocal)"
            xLabel="1/[S]" yLabel="1/v"
            data={[{
              x: data.lineweaver_burk.inv_S, y: data.lineweaver_burk.inv_v,
              type: 'scatter', mode: 'markers+lines',
              name: '1/v vs 1/[S]',
              marker: { color: COLORS.cyan, size: 5 },
              line: { color: COLORS.accent, width: 1.5, dash: 'dash' },
            }]}
          />
        )}
        {plotTab === 'eh' && (
          <ScientificChart
            title="Eadie-Hofstee Plot"
            xLabel="v/[S]" yLabel="v"
            data={[{
              x: data.eadie_hofstee.v_over_S, y: data.eadie_hofstee.v_values,
              type: 'scatter', mode: 'markers+lines',
              name: 'v vs v/[S]',
              marker: { color: COLORS.purple, size: 5 },
              line: { color: COLORS.purple, width: 1.5, dash: 'dash' },
            }]}
          />
        )}
        {plotTab === 'hw' && (
          <ScientificChart
            title="Hanes-Woolf Plot"
            xLabel="[S]" yLabel="[S]/v"
            data={[{
              x: data.hanes_woolf.S_values, y: data.hanes_woolf.S_over_v,
              type: 'scatter', mode: 'markers+lines',
              name: '[S]/v vs [S]',
              marker: { color: COLORS.orange, size: 5 },
              line: { color: COLORS.orange, width: 1.5, dash: 'dash' },
            }]}
          />
        )}
      </div>

      <div className="card text-xs font-mono text-primary-600 space-y-1">
        <p>LB: slope = Km/Vmax = <span className="text-accent-400">{data.lineweaver_burk.slope.toExponential(4)}</span></p>
        <p>LB: y-intercept = 1/Vmax = <span className="text-accent-400">{data.lineweaver_burk.y_intercept.toExponential(4)}</span></p>
        <p>LB: x-intercept = −1/Km = <span className="text-accent-400">{data.lineweaver_burk.x_intercept.toExponential(4)}</span></p>
      </div>
    </div>
  )
}

// ─── Fit Experimental Data Form ────────────────────────────────────────────
function FitForm({ setResult, setLoading, loading }: any) {
  const [sInput, setSInput] = useState('0.1, 0.2, 0.5, 1.0, 2.0, 5.0, 10.0')
  const [vInput, setVInput] = useState('12.5, 22.0, 40.5, 57.8, 71.4, 88.2, 95.6')

  const onSubmit = async (e: any) => {
    e.preventDefault()
    setLoading(true)
    try {
      const S = sInput.split(',').map(Number).filter(n => !isNaN(n))
      const V = vInput.split(',').map(Number).filter(n => !isNaN(n))
      if (S.length !== V.length) { toast.error('S and V arrays must have same length'); return }
      const res = await enzymeApi.fitExperimental({ substrate_concentrations: S, velocities: V })
      setResult(res)
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4">
      <InfoBox title="Usage">Paste comma-separated experimental values. The tool fits Km and Vmax using nonlinear least squares.</InfoBox>
      <FormField label="[S] values (mol/L, comma-separated)">
        <textarea value={sInput} onChange={e => setSInput(e.target.value)} rows={3} className="input-field resize-none font-mono text-xs" />
      </FormField>
      <FormField label="Velocity values (comma-separated)">
        <textarea value={vInput} onChange={e => setVInput(e.target.value)} rows={3} className="input-field resize-none font-mono text-xs" />
      </FormField>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? <LoadingSpinner size={16} /> : 'Fit Parameters'}
      </button>
    </form>
  )
}

function FitResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Km (fitted)" value={data.Km_fitted} highlight />
        <ResultCard label="Vmax (fitted)" value={data.Vmax_fitted} highlight />
        <ResultCard label="Km Std Error" value={data.Km_std_error} />
        <ResultCard label="R² Goodness of Fit" value={data.r_squared} />
      </div>
      <ScientificChart
        title="Experimental Data + Fitted Curve"
        xLabel="[S]" yLabel="Velocity"
        data={[
          { x: data.experimental_S, y: data.experimental_v, type: 'scatter', mode: 'markers', name: 'Experimental', marker: { color: COLORS.yellow, size: 8, symbol: 'circle-open' } },
          { x: data.fitted_S, y: data.fitted_v, type: 'scatter', mode: 'lines', name: 'Fitted Curve', line: { color: COLORS.primary, width: 2.5 } },
        ]}
      />
    </div>
  )
}

// ─── Inhibition Form ───────────────────────────────────────────────────────
function InhibitionForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { Km: 1.0, Vmax: 100.0, inhibitor_concentration: 0.5, Ki: 1.0, inhibition_type: 'competitive', n_points: 50 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      const res = await enzymeApi.inhibition({ ...data, Km: +data.Km, Vmax: +data.Vmax, inhibitor_concentration: +data.inhibitor_concentration, Ki: +data.Ki, n_points: +data.n_points })
      setResult(res)
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="Km (mol/L)"><input {...register('Km')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Vmax"><input {...register('Vmax')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="[I] — Inhibitor Conc. (mol/L)"><input {...register('inhibitor_concentration')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Ki — Inhibition Constant"><input {...register('Ki')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="Inhibition Type">
        <select {...register('inhibition_type')} className="input-field">
          <option value="competitive">Competitive</option>
          <option value="uncompetitive">Uncompetitive</option>
          <option value="noncompetitive">Noncompetitive</option>
          <option value="mixed">Mixed</option>
        </select>
      </FormField>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate'}</button>
    </form>
  )
}

function InhibitionResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Apparent Km" value={data.apparent_Km} highlight />
        <ResultCard label="Apparent Vmax" value={data.apparent_Vmax} highlight />
        <ResultCard label="Original Km" value={data.original_Km} />
        <ResultCard label="Original Vmax" value={data.original_Vmax} />
        <ResultCard label="Alpha (α)" value={data.alpha} />
        <ResultCard label="Avg % Inhibition" value={data.avg_percent_inhibition + '%'} />
      </div>
      <Badge variant={data.inhibition_type === 'competitive' ? 'blue' : 'yellow'}>{data.inhibition_type.toUpperCase()} INHIBITION</Badge>
      <ScientificChart
        title="Inhibition: Uninhibited vs Inhibited"
        xLabel="[S]" yLabel="Velocity"
        data={[
          { x: data.substrate_concentrations, y: data.velocities_uninhibited, type: 'scatter', mode: 'lines', name: 'No Inhibitor', line: { color: COLORS.primary, width: 2.5 } },
          { x: data.substrate_concentrations, y: data.velocities_inhibited, type: 'scatter', mode: 'lines', name: 'With Inhibitor', line: { color: COLORS.red, width: 2.5, dash: 'dash' } },
        ]}
      />
    </div>
  )
}

// ─── Hill Equation Form ────────────────────────────────────────────────────
function HillForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit } = useForm({ defaultValues: { Vmax: 100.0, K_half: 1.0, n_hill: 2.5, n_points: 80 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try {
      const res = await enzymeApi.hill({ Vmax: +data.Vmax, K_half: +data.K_half, n_hill: +data.n_hill, n_points: +data.n_points })
      setResult(res)
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <FormField label="Vmax"><input {...register('Vmax')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="K½ — [S] at Half-Vmax"><input {...register('K_half')} type="number" step="any" className="input-field" /></FormField>
      <FormField label="n — Hill Coefficient" hint="n>1: positive cooperativity; n=1: MM; n<1: negative">
        <input {...register('n_hill')} type="number" step="0.1" className="input-field" />
      </FormField>
      <InfoBox title="Formula">
        <code className="font-mono text-accent-400">v = Vmax·[S]ⁿ / (Kⁿ + [S]ⁿ)</code>
      </InfoBox>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate'}</button>
    </form>
  )
}

function HillResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Hill Coefficient (n)" value={data.hill_coefficient} highlight />
        <ResultCard label="K½" value={data.K_half} />
        <ResultCard label="[S] at 10% Vmax" value={data.S_at_10_percent_Vmax} />
        <ResultCard label="[S] at 90% Vmax" value={data.S_at_90_percent_Vmax} />
      </div>
      <div className="card"><p className="text-sm text-primary-300">{data.cooperativity}</p></div>
      <ScientificChart
        title={`Hill Equation (n = ${data.hill_coefficient})`}
        xLabel="[S]" yLabel="Velocity"
        data={[{ x: data.substrate_concentrations, y: data.velocities, type: 'scatter', mode: 'lines', name: 'Hill Curve', line: { color: COLORS.pink, width: 2.5 } }]}
      />
      <ScientificChart
        title="Hill Plot: log(v/(Vmax-v)) vs log([S])"
        xLabel="log[S]" yLabel="log(v/(Vmax-v))"
        data={[{ x: data.hill_plot.log_S, y: data.hill_plot.log_ratio, type: 'scatter', mode: 'markers+lines', name: `slope = n = ${data.n_hill}`, marker: { color: COLORS.accent, size: 5 }, line: { color: COLORS.accent, width: 1.5 } }]}
      />
    </div>
  )
}
