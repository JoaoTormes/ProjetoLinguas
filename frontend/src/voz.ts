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
export function falar(voz: SpeechSynthesisVoice, texto: string, aoMudar?: (falando: boolean) => void) {
  speechSynthesis.cancel() // para o que estiver tocando antes de começar
  const fala = new SpeechSynthesisUtterance(texto)
  fala.voice = voz
  fala.lang = voz.lang
  fala.rate = 0.8 // um pouco mais devagar que o normal: melhor para aprender
  fala.onstart = () => aoMudar?.(true)
  fala.onend = fala.onerror = () => aoMudar?.(false)
  speechSynthesis.speak(fala)
}
