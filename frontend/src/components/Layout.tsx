import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api'

// Moldura de todas as telas: menu no topo (computador), barra de abas embaixo (celular)
// e o <Outlet />, que é onde o React Router desenha a tela da rota atual.

const icone = (caminho: ReactNode) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {caminho}
  </svg>
)

const LINKS = [
  {
    para: '/',
    rotulo: 'Hoje',
    curto: 'Hoje',
    icone: icone(
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12.5l2.6 2.6L16 9.5" />
      </>,
    ),
  },
  {
    para: '/calendario',
    rotulo: 'Calendário',
    curto: 'Calendário',
    icone: icone(
      <>
        <rect x="3.5" y="5" width="17" height="15" rx="3" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
      </>,
    ),
  },
  {
    para: '/vocabulario',
    rotulo: 'Vocabulário',
    curto: 'Palavras',
    icone: icone(
      <>
        <path d="M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z" />
        <path d="M9 9h6M9 13h4" />
      </>,
    ),
  },
  {
    para: '/treinar',
    rotulo: 'Treinar',
    curto: 'Treinar',
    icone: icone(
      <>
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="0.8" />
      </>,
    ),
  },
  { para: '/estatisticas', rotulo: 'Estatísticas', curto: 'Números', icone: icone(<path d="M5 20V12M12 20V5M19 20v-9" />) },
  {
    para: '/ajustes',
    rotulo: 'Ajustes',
    curto: 'Ajustes',
    icone: icone(
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2.5v3M12 18.5v3M4.2 6.5l2.6 1.5M17.2 16l2.6 1.5M4.2 17.5l2.6-1.5M17.2 8l2.6-1.5" />
      </>,
    ),
  },
]

function Logo() {
  return (
    <NavLink to="/" className="flex items-center gap-2.5 font-titulo text-secao font-extrabold tracking-tight text-white no-underline">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <circle cx="15" cy="15" r="13" fill="none" stroke="#E66B5B" strokeWidth="2.5" />
        <circle cx="15" cy="15" r="9" fill="none" stroke="#E66B5B" strokeWidth="1.2" />
        <path d="M10 15.5l3.2 3.2L20 12" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      LINGUAS
    </NavLink>
  )
}

export default function Layout() {
  // A mesma consulta da tela Hoje: o TanStack Query guarda em cache e não pede duas vezes.
  const streak = useQuery({ queryKey: ['streak'], queryFn: api.streak })

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <header className="bg-marinho text-white">
        <nav aria-label="Principal" className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-7 gap-y-2 px-6 py-3">
          <Logo />
          <div className="hidden flex-wrap gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink
                key={l.para}
                to={l.para}
                end={l.para === '/'}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2.5 font-semibold no-underline ${isActive ? 'bg-white/15 text-white' : 'text-nevoa hover:text-white'}`
                }
              >
                {l.rotulo}
              </NavLink>
            ))}
          </div>
          {streak.data && (
            <div className="ml-auto flex items-center gap-2 font-bold">
              <span className="size-2.5 rounded-full bg-coral" />
              {streak.data.atual} {streak.data.atual === 1 ? 'dia seguido' : 'dias seguidos'}
            </div>
          )}
        </nav>
      </header>

      <main className="mx-auto flex max-w-[1180px] flex-col gap-6 px-4 py-8 md:px-6">
        <Outlet />
      </main>

      {/* Barra de abas do celular: some a partir da largura "md" (768px) */}
      <nav
        aria-label="Principal no celular"
        className="fixed inset-x-0 bottom-0 grid grid-cols-6 border-t border-borda bg-white px-1 pt-1.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:hidden"
      >
        {LINKS.map((l) => (
          <NavLink
            key={l.para}
            to={l.para}
            end={l.para === '/'}
            className={({ isActive }) =>
              `flex min-h-13 flex-col items-center justify-center gap-0.5 text-xs no-underline ${isActive ? 'font-bold text-coral-escuro' : 'font-semibold text-cinza'}`
            }
          >
            {l.icone}
            {l.curto}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
