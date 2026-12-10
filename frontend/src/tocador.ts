import { useState } from 'react'
import { falar, useVoz } from './voz'

// Peças comuns das abas de som (Pinyin, Radicais e Alfabeto cirílico).

// Guarda qual quadradinho está tocando (para o anel coral) e oferece a função de tocar.
// Também usado pela aba Alfabeto do russo (Cirilico.tsx), com lingua = 'ru-RU'.
export function useTocador(lingua = 'zh-CN') {
  const voz = useVoz(lingua)
  const [tocando, setTocando] = useState<string | null>(null)
  const tocar = (chave: string, texto: string) => {
    if (!voz) return
    falar(voz, texto, (falando) => setTocando(falando ? chave : null))
  }
  return { voz, tocando, tocar }
}

// Estilo do cartão clicável; com anel coral enquanto toca.
export const classeQuadro = (ativo: boolean) =>
  `flex cursor-pointer flex-col items-start gap-0.5 rounded-xl border bg-white p-3 text-left transition-colors hover:border-coral disabled:cursor-default disabled:hover:border-borda ${
    ativo ? 'border-coral ring-2 ring-coral' : 'border-borda'
  }`
