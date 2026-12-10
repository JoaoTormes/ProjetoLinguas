// Funções de apoio do carimbo de passaporte (ficam fora do componente para o Vite recarregar só o necessário).

// Sigla do idioma no carimbo: as duas primeiras letras ("Mandarim" → "MA").
export function sigla(nome: string): string {
  return nome.slice(0, 2).toUpperCase()
}

// Inclinação "aleatória" mas sempre igual para o mesmo dia, para o carimbo não pular a cada render.
export function giroDoDia(dataISO: string): number {
  const n = Number(dataISO.replaceAll('-', ''))
  return ((n * 37) % 24) - 12
}
