import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Dna } from 'lucide-react'
import toast from 'react-hot-toast'
import { bioApi } from '@/services/api'
import { ScientificChart, COLORS } from '@/components/charts/ScientificChart'
import { SectionHeader, ResultCard, FormField, LoadingSpinner, Tabs, Badge, InfoBox, ExportButton } from '@/components/ui'

const TABS = [
  { id: 'dna', label: 'DNA / RNA Analysis' },
  { id: 'tm', label: 'Melting Temp (Tm)' },
  { id: 'protein', label: 'Protein Analysis' },
]

export function ProteinDNAPage() {
  const [tab, setTab] = useState('dna')
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <SectionHeader
        title="Protein & DNA Utilities"
        subtitle="Sequence analysis, melting temperature, molecular weight, pI, and extinction coefficient"
        icon={<Dna size={18} className="text-pink-400" />}
      >
        {result && <ExportButton data={result} filename="bio_analysis" />}
      </SectionHeader>

      <Tabs tabs={TABS} active={tab} onChange={(t) => { setTab(t); setResult(null) }} />

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          {tab === 'dna' && <DNAForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'tm' && <TmForm setResult={setResult} setLoading={setLoading} loading={loading} />}
          {tab === 'protein' && <ProteinForm setResult={setResult} setLoading={setLoading} loading={loading} />}
        </div>
        <div className="lg:col-span-3 space-y-4">
          {loading && <div className="flex h-64 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/50"><LoadingSpinner size={32} /></div>}
          {!loading && result && tab === 'dna' && <DNAResult data={result} />}
          {!loading && result && tab === 'tm' && <TmResult data={result} />}
          {!loading && result && tab === 'protein' && <ProteinResult data={result} />}
          {!loading && !result && <div className="flex h-64 items-center justify-center rounded-xl border border-dark-600 bg-dark-800/30"><p className="text-sm text-primary-700">Enter a sequence to analyze</p></div>}
        </div>
      </div>
    </div>
  )
}

const EXAMPLE_DNA = 'ATGAAAGCAATTTTCGTACTGAAAGGTTTTGTTGGTTTTCTTGCC'
const EXAMPLE_RNA = 'AUGAAAGCAAUUUUCGUACUGAAAGG'
const EXAMPLE_PROTEIN = 'MKALLLGDAGFAKKLNEGKHEALEGREVKNLLEKVKQAIEQVDTAVGDGANDGEGALEALKKLGGKAAAQTAQQEGK'

function DNAForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues: { sequence: EXAMPLE_DNA, sequence_type: 'DNA' } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await bioApi.dnaAnalysis({ sequence: data.sequence.replace(/\s/g, ''), sequence_type: data.sequence_type })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <div>
        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-2">Examples</p>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => { setValue('sequence', EXAMPLE_DNA); setValue('sequence_type', 'DNA') }}
            className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">Sample DNA</button>
          <button type="button" onClick={() => { setValue('sequence', EXAMPLE_RNA); setValue('sequence_type', 'RNA') }}
            className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">Sample RNA</button>
        </div>
      </div>
      <FormField label="Sequence Type">
        <select {...register('sequence_type')} className="input-field">
          <option value="DNA">DNA</option>
          <option value="RNA">RNA</option>
        </select>
      </FormField>
      <FormField label="Nucleotide Sequence" hint="Spaces are automatically removed">
        <textarea {...register('sequence')} rows={5} className="input-field resize-none font-mono text-xs uppercase" placeholder="ATGCATGC..." />
      </FormField>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Analyze Sequence'}</button>
    </form>
  )
}

function DNAResult({ data }: { data: any }) {
  const ntCounts = Object.entries(data.nucleotide_counts)
  const dnFreq = Object.entries(data.dinucleotide_freq || {}).slice(0, 16)

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Length" value={data.length} unit="bp" highlight />
        <ResultCard label="GC Content" value={data.gc_content + '%'} highlight />
        <ResultCard label="AT Content" value={data.at_content + '%'} />
        <ResultCard label="MW (Da)" value={data.molecular_weight_Da} unit="Da" />
      </div>

      {/* Nucleotide bar chart */}
      <ScientificChart
        title="Nucleotide Composition"
        xLabel="Nucleotide" yLabel="Count"
        height={220}
        data={[{
          x: ntCounts.map(([k]) => k),
          y: ntCounts.map(([, v]) => v as number),
          type: 'bar',
          marker: { color: [COLORS.primary, COLORS.accent, COLORS.yellow, COLORS.cyan, COLORS.pink] },
        }]}
      />

      <div className="card space-y-3">
        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider">Sequences</p>
        <div>
          <p className="text-[10px] text-primary-700 mb-1">Complement</p>
          <p className="font-mono text-xs text-primary-400 break-all bg-dark-700/50 rounded p-2">{data.complement}</p>
        </div>
        <div>
          <p className="text-[10px] text-primary-700 mb-1">Reverse Complement</p>
          <p className="font-mono text-xs text-primary-400 break-all bg-dark-700/50 rounded p-2">{data.reverse_complement}</p>
        </div>
        {data.sequence_type === 'DNA' && (
          <div>
            <p className="text-[10px] text-primary-700 mb-1">mRNA (Transcription)</p>
            <p className="font-mono text-xs text-accent-500 break-all bg-dark-700/50 rounded p-2">{data.mRNA_sequence}</p>
          </div>
        )}
      </div>

      {data.protein_translation_frame1 && (
        <div className="card">
          <p className="text-[10px] text-primary-700 mb-1">Translation (Frame 1)</p>
          <p className="font-mono text-xs text-pink-400 break-all">{data.protein_translation_frame1}</p>
        </div>
      )}

      {data.orfs?.length > 0 && (
        <div className="card space-y-2">
          <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider">Open Reading Frames (Top {data.orfs.length})</p>
          {data.orfs.slice(0, 3).map((orf: any, i: number) => (
            <div key={i} className="rounded-md border border-dark-600 bg-dark-700/40 px-3 py-2 text-xs">
              <div className="flex gap-4 mb-1">
                <span className="text-primary-600">Frame {orf.frame}</span>
                <span className="text-primary-600">{orf.start}–{orf.end}</span>
                <span className="text-primary-500">{orf.length_aa} aa</span>
              </div>
              <p className="font-mono text-pink-400 break-all text-[11px]">{orf.protein.slice(0, 60)}{orf.protein.length > 60 ? '...' : ''}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TmForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues: { sequence: 'GCTATGCAATCGGGCA', salt_concentration_mM: 50, oligo_concentration_nM: 250 } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await bioApi.meltingTemperature({ sequence: data.sequence.replace(/\s/g, ''), salt_concentration_mM: +data.salt_concentration_mM, oligo_concentration_nM: +data.oligo_concentration_nM })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={() => setValue('sequence', 'GCTATGCAATCGGGCA')} className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">Short 16-mer</button>
        <button type="button" onClick={() => setValue('sequence', 'ATCGATCGATCGATCGATCGATCG')} className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">Repeat 24-mer</button>
      </div>
      <FormField label="Primer Sequence (5'→3')" hint="DNA only">
        <textarea {...register('sequence')} rows={3} className="input-field resize-none font-mono text-xs uppercase" />
      </FormField>
      <FormField label="[Na⁺] Salt Concentration (mM)" hint="Typically 50 mM">
        <input {...register('salt_concentration_mM')} type="number" step="any" className="input-field" />
      </FormField>
      <FormField label="Oligo Concentration (nM)" hint="Typically 200–500 nM">
        <input {...register('oligo_concentration_nM')} type="number" step="any" className="input-field" />
      </FormField>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Calculate Tm'}</button>
    </form>
  )
}

function TmResult({ data }: { data: any }) {
  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Tm (salt-corrected)" value={data.Tm_salt_corrected_C + '°C'} highlight />
        <ResultCard label="Annealing Temp" value={data.annealing_temp_C + '°C'} highlight />
        <ResultCard label="Tm (Wallace Rule)" value={data.Tm_Wallace_C + '°C'} />
        <ResultCard label="Tm (oligo-corrected)" value={data.Tm_oligo_corrected_C + '°C'} />
        <ResultCard label="GC Content" value={data.gc_content + '%'} />
        <ResultCard label="Length" value={data.length + ' bp'} />
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {['A', 'T', 'G', 'C'].map(nt => (
          <div key={nt} className="rounded-lg border border-dark-600 bg-dark-700/50 py-2">
            <p className="font-mono text-lg font-bold text-primary-300">{data[`${nt}_count`]}</p>
            <p className="text-[11px] text-primary-600">{nt}</p>
          </div>
        ))}
      </div>
      <InfoBox title="Method Notes">
        <p className="mb-1">Salt-corrected (recommended): SantaLucia approximation</p>
        <p>Annealing temp = Tm − 5°C</p>
      </InfoBox>
    </div>
  )
}

function ProteinForm({ setResult, setLoading, loading }: any) {
  const { register, handleSubmit, setValue } = useForm({ defaultValues: { sequence: EXAMPLE_PROTEIN } })
  const onSubmit = async (data: any) => {
    setLoading(true)
    try { setResult(await bioApi.proteinAnalysis({ sequence: data.sequence.replace(/\s/g, '').toUpperCase() })) }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
      <button type="button" onClick={() => setValue('sequence', EXAMPLE_PROTEIN)} className="rounded-md border border-dark-500 bg-dark-700 px-2 py-1 text-[11px] text-primary-600 hover:border-primary-700 hover:text-primary-400 transition-colors">
        Load Example Protein
      </button>
      <FormField label="Amino Acid Sequence (single-letter)" hint="One-letter codes; spaces ignored">
        <textarea {...register('sequence')} rows={6} className="input-field resize-none font-mono text-xs uppercase" placeholder="MKALLL..." />
      </FormField>
      <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? <LoadingSpinner size={16} /> : 'Analyze Protein'}</button>
    </form>
  )
}

function ProteinResult({ data }: { data: any }) {
  const aaEntries = Object.entries(data.amino_acid_composition as Record<string, number>)
    .sort(([, a], [, b]) => b - a)

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="grid grid-cols-2 gap-3">
        <ResultCard label="Molecular Weight" value={(data.molecular_weight_kDa).toFixed(2)} unit="kDa" highlight />
        <ResultCard label="Estimated pI" value={data.estimated_pI} highlight />
        <ResultCard label="ε₂₈₀ (reduced)" value={data.extinction_coefficient_reduced} unit="M⁻¹cm⁻¹" />
        <ResultCard label="A₂₈₀ at 1mg/mL" value={data.absorbance_at_280_per_mg_mL} />
        <ResultCard label="Length" value={data.length} unit="aa" />
        <ResultCard label="Avg. Hydrophobicity" value={data.average_hydrophobicity} />
      </div>

      <ScientificChart
        title="Amino Acid Composition (%)"
        xLabel="Amino Acid" yLabel="Composition (%)"
        height={250}
        data={[{
          x: aaEntries.map(([k]) => k),
          y: aaEntries.map(([, v]) => v),
          type: 'bar',
          marker: { color: COLORS.pink, opacity: 0.8 },
        }]}
      />

      <div className="card">
        <p className="text-xs font-semibold text-primary-600 uppercase tracking-wider mb-2">Beer-Lambert</p>
        <p className="font-mono text-xs text-accent-400">{data.beer_lambert}</p>
        <p className="mt-2 text-xs text-primary-600">W: {data.amino_acid_counts?.W || 0} Trp, Y: {data.amino_acid_counts?.Y || 0} Tyr, C: {data.amino_acid_counts?.C || 0} Cys</p>
      </div>
    </div>
  )
}
