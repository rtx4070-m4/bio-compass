import { Routes, Route } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { Dashboard } from '@/pages/Dashboard'
import { PHBufferPage } from '@/pages/PHBufferPage'
import { EnzymeKineticsPage } from '@/pages/EnzymeKineticsPage'
import { GibbsEnergyPage } from '@/pages/GibbsEnergyPage'
import { MolarityPage } from '@/pages/MolarityPage'
import { ProteinDNAPage } from '@/pages/ProteinDNAPage'
import { AuthPage } from '@/pages/AuthPage'

export default function App() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/ph-buffer" element={<PHBufferPage />} />
        <Route path="/enzyme-kinetics" element={<EnzymeKineticsPage />} />
        <Route path="/gibbs-energy" element={<GibbsEnergyPage />} />
        <Route path="/molarity" element={<MolarityPage />} />
        <Route path="/protein-dna" element={<ProteinDNAPage />} />
      </Route>
    </Routes>
  )
}
