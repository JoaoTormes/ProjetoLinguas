// Funções de apoio do carimbo de passaporte (ficam fora do componente para o Vite recarregar só o necessário).
import type { Idioma } from './api'

// Sigla do idioma: as duas primeiras letras ("Mandarim" → "MA").
export function sigla(nome: string): string {
  return nome.slice(0, 2).toUpperCase()
}

// O que vai dentro do carimbo: o símbolo escolhido em Ajustes, ou a sigla.
export function textoCarimbo(idioma: Pick<Idioma, 'nome' | 'simbolo'>): string {
  return idioma.simbolo?.trim() || sigla(idioma.nome)
}

// Formato do carimbo por idioma: 0 = círculo, 1 = retângulo, 2 = hexágono.
export function formaCarimbo(idiomaId: number): number {
  return (idiomaId - 1) % 3
}

// Inclinação "aleatória" mas sempre igual para o mesmo dia, para o carimbo não pular a cada render.
export function giroDoDia(dataISO: string): number {
  const n = Number(dataISO.replaceAll('-', ''))
  return ((n * 37) % 24) - 12
}

// "2026-12-10" → "10.12.26", como nos carimbos de passaporte
export function dataCarimbo(dataISO: string): string {
  const [ano, mes, dia] = dataISO.split('-')
  return `${dia}.${mes}.${ano.slice(2)}`
}
