import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router'
import './index.css'
import Layout from './components/Layout'
import { EmConstrucao } from './components/ui'
import Ajustes from './pages/Ajustes'
import Calendario from './pages/Calendario'
import Estatisticas from './pages/Estatisticas'
import Hoje from './pages/Hoje'
import Treinar from './pages/Treinar'
import Vocabulario from './pages/Vocabulario'

// O QueryClient guarda o cache das respostas da API.
// staleTime: por 30 s uma resposta é considerada "fresca" e não é pedida de novo.
const cliente = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={cliente}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Hoje />} />
            <Route path="calendario" element={<Calendario />} />
            <Route path="vocabulario" element={<Vocabulario />} />
            <Route path="treinar" element={<Treinar />} />
            <Route path="estatisticas" element={<Estatisticas />} />
            <Route path="ajustes" element={<Ajustes />} />
            <Route path="*" element={<EmConstrucao titulo="Página não encontrada" />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
