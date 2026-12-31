import { useEffect, useState } from 'react'

// Voz do navegador (Web Speech API): nada é baixado, o navegador usa as vozes que já tem.
// Usado pelo botão 🔊 e pelas tabelas de pinyin e radicais.

// As vozes chegam "atrasadas": na primeira chamada a lista costuma vir vazia, e o navegador avisa
// com o evento "voiceschanged" quando ela fica pronta. Por isso o useEffect escuta esse evento.
export function useVoz(lingua: string): SpeechSynthesisVoice | null {
  const [voz, setVoz] = useState<SpeechSynthesisVoice | null>(null)
  useEffect(() => {
    if (!('speechSynthesis' in window)) return // navegador sem suporte: fica null
    const escolher = () => {
      const vozes = speechSynthesis.getVoices()
      const familia = lingua.split('-')[0] // "zh-CN" -> "zh"
      // Primeiro a variante exata (zh-CN), senão qualquer voz da mesma língua (zh-TW, fr-CA...).
      const exata = vozes.find((v) => v.lang.replace('_', '-').toLowerCase() === lingua.toLowerCase())
      setVoz(exata ?? vozes.find((v) => v.lang.toLowerCase().startsWith(familia)) ?? null)
    }
    escolher()
    speechSynthesis.addEventListener('voiceschanged', escolher)
    return () => speechSynthesis.removeEventListener('voiceschanged', escolher)
  }, [lingua])
  return voz
}

// Fala o texto. aoMudar(true) quando começa e aoMudar(false) quando termina (para o efeito visual).
// velocidade: 0.8 por padrão (um pouco mais devagar que o normal: melhor para aprender).
export function falar(voz: SpeechSynthesisVoice, texto: string, aoMudar?: (falando: boolean) => void, velocidade = 0.8) {
  speechSynthesis.cancel() // para o que estiver tocando antes de começar
  const fala = new SpeechSynthesisUtterance(texto)
  fala.voice = voz
  fala.lang = voz.lang
  fala.rate = velocidade
  fala.onstart = () => aoMudar?.(true)
  fala.onend = fala.onerror = () => aoMudar?.(false)
  speechSynthesis.speak(fala)
}

// Fala vários textos em fila (um diálogo inteiro). aoMudar(i) quando começa o texto i e aoMudar(null) no fim.
// tons: altura da voz de cada texto (1 = normal), para as duas pessoas do diálogo soarem diferentes.
// velocidade: como em falar() (a Escuta usa 0.6 no botão "Devagar").
export function falarEmSequencia(
  voz: SpeechSynthesisVoice,
  textos: string[],
  aoMudar: (i: number | null) => void,
  tons: number[] = [],
  velocidade = 0.8,
) {
  speechSynthesis.cancel()
  textos.forEach((texto, i) => {
    const fala = new SpeechSynthesisUtterance(texto)
    fala.voice = voz
    fala.lang = voz.lang
    fala.rate = velocidade
    fala.pitch = tons[i] ?? 1
    fala.onstart = () => aoMudar(i)
    fala.onerror = () => aoMudar(null) // inclui o cancel() de outra fala: para de marcar
    if (i === textos.length - 1) fala.onend = () => aoMudar(null)
    speechSynthesis.speak(fala) // o navegador enfileira: cada uma começa quando a anterior acaba
  })
}

// Prepara o texto para a voz: tira a marcação do Markdown, as lacunas "___" e o acento tônico do russo.
export const paraFalar = (texto: string) =>
  texto
    .replace(/\*+/g, '')
    .replace(/_{2,}/g, ' ')
    .replace(/\u0301/g, '')
    .trim()
