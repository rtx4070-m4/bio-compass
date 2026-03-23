import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import {
  FlaskConical, Activity, Zap, Beaker, Dna,
  LayoutDashboard, LogOut, LogIn, Menu, X, User, ChevronRight
} from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { clsx } from 'clsx'

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', color: 'text-primary-400' },
  { to: '/ph-buffer', icon: FlaskConical, label: 'pH & Buffer', color: 'text-cyan-400' },
  { to: '/enzyme-kinetics', icon: Activity, label: 'Enzyme Kinetics', color: 'text-emerald-400' },
  { to: '/gibbs-energy', icon: Zap, label: 'Gibbs Energy', color: 'text-yellow-400' },
  { to: '/molarity', icon: Beaker, label: 'Molarity & Dilution', color: 'text-purple-400' },
  { to: '/protein-dna', icon: Dna, label: 'Protein & DNA', color: 'text-pink-400' },
]

export function Layout() {
  const { isAuthenticated, user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen bg-dark-900 overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={clsx(
        'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-dark-600 bg-dark-800 transition-transform duration-300 lg:relative lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-dark-600 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-700">
            <FlaskConical size={18} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-primary-200">BiochemCalc</p>
            <p className="text-[10px] text-primary-600 uppercase tracking-widest">Scientific Platform</p>
          </div>
          <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
            <X size={16} className="text-primary-600" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-primary-700">Calculators</p>
          <ul className="space-y-0.5">
            {NAV.map(({ to, icon: Icon, label, color }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/'}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => clsx(
                    'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all duration-150',
                    isActive
                      ? 'bg-primary-900/60 text-primary-200 border border-primary-800/50'
                      : 'text-primary-600 hover:bg-dark-700 hover:text-primary-300'
                  )}
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={16} className={isActive ? 'text-primary-400' : color + ' opacity-60 group-hover:opacity-100'} />
                      <span className="font-medium">{label}</span>
                      {isActive && <ChevronRight size={12} className="ml-auto text-primary-500" />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Footer */}
        <div className="border-t border-dark-600 p-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3 rounded-lg px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-800">
                <User size={14} className="text-primary-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-xs font-semibold text-primary-200">{user?.username}</p>
                <p className="truncate text-[10px] text-primary-600">{user?.email}</p>
              </div>
              <button onClick={logout} className="text-primary-700 hover:text-red-400 transition-colors" title="Sign out">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => navigate('/auth')}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-xs text-primary-600 hover:bg-dark-700 hover:text-primary-300 transition-colors"
            >
              <LogIn size={14} />
              <span>Sign in to save history</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-4 border-b border-dark-600 bg-dark-800/50 px-6 py-3 backdrop-blur-sm">
          <button className="lg:hidden text-primary-600 hover:text-primary-400" onClick={() => setSidebarOpen(true)}>
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2 rounded-full border border-dark-600 px-3 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-500 animate-pulse" />
            <span className="text-xs text-primary-600">API Connected</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto grid-bg">
          <div className="p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
