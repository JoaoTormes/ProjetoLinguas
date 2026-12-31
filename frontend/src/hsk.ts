import { useQueries } from '@tanstack/react-query'
import { api, type PalavraHsk } from './api'

// Os níveis do HSK que o site usa. Para incluir o HSK 3: baixar o arquivo, pôr em api/hsk.py e somar aqui.
export const NIVEIS_HSK = [1, 2]

// As palavras de todos os níveis, o HSK 1 primeiro. Cada nível tem a sua chave no cache
// (['catalogo', 'hsk', 1]...): as telas que usam o mesmo nível não pedem de novo.
export function useHsk(ativo = true): { data: PalavraHsk[] | undefined; error: Error | null } {
  return useQueries({
    queries: NIVEIS_HSK.map((nivel) => ({
      queryKey: ['catalogo', 'hsk', nivel],
      queryFn: () => api.hsk(nivel),
      staleTime: Infinity,
      enabled: ativo,
    })),
    combine: (rs) => ({
      data: rs.every((r) => r.data) ? rs.flatMap((r) => r.data ?? []) : undefined,
      error: rs.find((r) => r.error)?.error ?? null,
    }),
  })
}
