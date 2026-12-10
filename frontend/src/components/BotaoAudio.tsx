import { useState } from 'react'
import { falar, useVoz } from '../voz'

// Botão 🔊 que lê a palavra em voz alta com a voz do próprio navegador (a lógica fica em voz.ts).
// Se não houver voz do idioma, o botão nem aparece.

type Props = {
  texto: string
  lingua: string // código BCP 47: "zh-CN", "fr-FR"
  claro?: boolean // versão para fundo escuro
  tamanho?: 'p' | 'g'
}

export default function BotaoAudio({ texto, lingua, claro = false, tamanho = 'p' }: Props) {
  const voz = useVoz(lingua)
  const [falando, setFalando] = useState(false)
  if (!voz) return null

  const medida = tamanho === 'g' ? 'size-11' : 'size-9'
  const cores = claro
    ? 'border-white/40 text-white hover:bg-white/10'
    : 'border-borda bg-white text-marinho hover:border-cinza'
  return (
    <button
      type="button"
      onClick={() => falar(voz, texto, setFalando)}
      aria-label={`Ouvir "${texto}"`}
      title={`Ouvir (${voz.name})`}
      className={`grid ${medida} shrink-0 cursor-pointer place-items-center rounded-full border transition-colors ${cores} ${falando ? 'ring-2 ring-coral' : ''}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none" />
        <path d="M15.5 9a4 4 0 0 1 0 6" />
        <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
      </svg>
    </button>
  )
}
