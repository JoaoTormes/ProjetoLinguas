// Classes do Tailwind compartilhadas (ficam fora dos componentes para o Vite recarregar só o necessário).

const BOTAO_BASE =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap ' +
  'transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] ' +
  'disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100'

const VARIANTES = {
  primario: 'border border-marinho bg-marinho text-white hover:bg-[#1b2c46]',
  secundario: 'border border-borda bg-white text-tinta hover:border-cinza',
  destaque: 'border border-coral bg-coral text-tinta hover:bg-[#e05c4b]',
  fantasma: 'border border-transparent bg-transparent text-marinho hover:bg-areia',
}
const TAMANHOS = {
  m: 'min-h-11 px-4 text-base',
  p: 'min-h-9 px-3 text-sm',
}

export type VarianteBotao = keyof typeof VARIANTES
export type TamanhoBotao = keyof typeof TAMANHOS

// Só as classes, para quando o "botão" é outra tag (ex.: <label> do upload de arquivo).
export function classeBotao(variante: VarianteBotao = 'secundario', tamanho: TamanhoBotao = 'm') {
  return `${BOTAO_BASE} ${VARIANTES[variante]} ${TAMANHOS[tamanho]}`
}

// Campos de formulário
export const classeCampo =
  'min-h-11 w-full min-w-0 rounded-xl border border-borda bg-white px-3.5 text-base font-normal text-tinta ' +
  'placeholder:text-[#8a8f99] hover:border-cinza focus:border-marinho'

// Botão "pílula" de escolha (textos da Leitura, documentos do Dia a dia): marinho quando escolhido.
export const classePilula = (ativa: boolean) =>
  `inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm font-semibold ${
    ativa ? 'border-marinho bg-marinho text-white' : 'border-borda bg-white text-tinta hover:border-cinza'
  }`
