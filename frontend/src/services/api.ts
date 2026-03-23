import axios from 'axios'
import { useAuthStore } from '@/stores/authStore'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

// Auth interceptor
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) useAuthStore.getState().logout()
    return Promise.reject(err)
  }
)

export default api

// ─── pH & Buffer ─────────────────────────────────────────────────────────

export const phApi = {
  getBufferSystems: () => api.get('/ph/buffer-systems').then(r => r.data),

  calculate: (data: { pKa: number; acid_conc: number; base_conc: number }) =>
    api.post('/ph/calculate', data).then(r => r.data),

  targetRatio: (data: { pKa: number; target_pH: number; total_concentration: number }) =>
    api.post('/ph/target-ratio', data).then(r => r.data),

  bufferCapacity: (data: { pKa: number; total_concentration: number; pH_range_start?: number; pH_range_end?: number }) =>
    api.post('/ph/buffer-capacity', data).then(r => r.data),

  titrationCurve: (data: { pKa: number; initial_acid_moles: number; volume_L: number; strong_base_max_moles?: number; points?: number }) =>
    api.post('/ph/titration-curve', data).then(r => r.data),
}

// ─── Enzyme Kinetics ──────────────────────────────────────────────────────

export const enzymeApi = {
  michaelisMenten: (data: {
    Km: number; Vmax: number; n_points?: number;
    substrate_concentrations?: number[]; S_min?: number; S_max?: number;
  }) => api.post('/enzyme/michaelis-menten', data).then(r => r.data),

  fitExperimental: (data: { substrate_concentrations: number[]; velocities: number[] }) =>
    api.post('/enzyme/fit-experimental', data).then(r => r.data),

  inhibition: (data: {
    Km: number; Vmax: number; inhibitor_concentration: number;
    Ki: number; inhibition_type: string; n_points?: number;
  }) => api.post('/enzyme/inhibition', data).then(r => r.data),

  hill: (data: { Vmax: number; K_half: number; n_hill: number; n_points?: number }) =>
    api.post('/enzyme/hill', data).then(r => r.data),
}

// ─── Gibbs Free Energy ────────────────────────────────────────────────────

export const gibbsApi = {
  getBiochemicalEnergies: () => api.get('/gibbs/biochemical-energies').then(r => r.data),

  standard: (data: { delta_H: number; delta_S: number; temperature_C?: number }) =>
    api.post('/gibbs/standard', data).then(r => r.data),

  fromKeq: (data: { Keq: number; temperature_C?: number }) =>
    api.post('/gibbs/from-keq', data).then(r => r.data),

  withQuotient: (data: { delta_G_standard: number; reaction_quotient: number; temperature_C?: number }) =>
    api.post('/gibbs/with-quotient', data).then(r => r.data),

  temperatureEffect: (data: { delta_H: number; delta_S: number; temp_min_C?: number; temp_max_C?: number }) =>
    api.post('/gibbs/temperature-effect', data).then(r => r.data),

  coupledReactions: (data: { reactions: Array<{ name: string; delta_G: number; stoichiometry: number }>; temperature_C?: number }) =>
    api.post('/gibbs/coupled-reactions', data).then(r => r.data),
}

// ─── Molarity ─────────────────────────────────────────────────────────────

export const molarityApi = {
  getCompounds: () => api.get('/molarity/compounds').then(r => r.data),

  fromMass: (data: { mass_g: number; molecular_weight: number; volume_L: number }) =>
    api.post('/molarity/from-mass', data).then(r => r.data),

  massNeeded: (data: { molarity: number; molecular_weight: number; volume_L: number }) =>
    api.post('/molarity/mass-needed', data).then(r => r.data),

  dilution: (data: { C1: number; V1?: number; C2: number; V2?: number; unit?: string }) =>
    api.post('/molarity/dilution', data).then(r => r.data),

  serialDilution: (data: { initial_concentration: number; dilution_factor: number; num_steps: number; volume_per_tube_mL?: number; unit?: string }) =>
    api.post('/molarity/serial-dilution', data).then(r => r.data),

  osmolarity: (data: { solutes: Array<{ name: string; concentration_mM: number; osmotic_coefficient?: number; dissociation_factor?: number }> }) =>
    api.post('/molarity/osmolarity', data).then(r => r.data),
}

// ─── Protein & DNA ────────────────────────────────────────────────────────

export const bioApi = {
  dnaAnalysis: (data: { sequence: string; sequence_type?: string }) =>
    api.post('/bio/dna-analysis', data).then(r => r.data),

  meltingTemperature: (data: { sequence: string; salt_concentration_mM?: number; oligo_concentration_nM?: number }) =>
    api.post('/bio/melting-temperature', data).then(r => r.data),

  proteinAnalysis: (data: { sequence: string }) =>
    api.post('/bio/protein-analysis', data).then(r => r.data),
}

// ─── Auth ─────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/auth/register', data).then(r => r.data),

  login: (data: { username: string; password: string }) =>
    api.post('/auth/login', data).then(r => r.data),

  me: () => api.get('/auth/me').then(r => r.data),
}

// ─── Export ───────────────────────────────────────────────────────────────

export const exportApi = {
  toJson: (data: object, filename: string) =>
    api.post('/export/json', { data, filename }, { responseType: 'blob' }).then(r => r.data),

  toCsv: (data: object, filename: string) =>
    api.post('/export/csv', { data, filename }, { responseType: 'blob' }).then(r => r.data),
}
