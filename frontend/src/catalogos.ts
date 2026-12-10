import type { Idioma } from './api'

// Qual catálogo mostrar para cada idioma (pelo nome ou pelo símbolo do carimbo).
type Nome = Pick<Idioma, 'nome' | 'simbolo'>

export const ehChines = (i: Nome) => /mandarim|chin[eê]s|中/i.test(`${i.nome} ${i.simbolo}`)
export const ehFrances = (i: Nome) => /fran[cç][eê]s/i.test(i.nome) || i.simbolo.trim().toUpperCase() === 'FR'
export const ehRusso = (i: Nome) => /russo|русск/i.test(i.nome) || i.simbolo.trim().toUpperCase() === 'RU'

// Língua da voz do botão de áudio (código BCP 47). null = idioma sem voz definida, sem botão.
export function linguaDoIdioma(i: Nome): string | null {
  if (ehChines(i)) return 'zh-CN'
  if (ehFrances(i)) return 'fr-FR'
  if (ehRusso(i)) return 'ru-RU'
  return null
}

// Mesma regra do banco para "palavra repetida": sem espaços nas pontas e sem diferenciar maiúsculas.
export const chave = (termo: string) => termo.trim().toLowerCase()
