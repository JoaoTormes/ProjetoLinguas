import { useRef, useState } from 'react'

// Reconhecimento de voz do navegador (Web Speech API). Chrome e Edge têm; o Firefox não.
// PRIVACIDADE: o navegador envia o áudio para o serviço dele (Google no Chrome, Microsoft no Edge).
// O microfone só liga quando você aperta o botão, e desliga sozinho quando você para de falar.

// O TypeScript não traz os tipos dessa API (ela ainda é "experimental"): declaro só o que uso.
type Resultado = { transcript: string }
type EventoResultado = { results: ArrayLike<ArrayLike<Resultado>> }
type Reconhecedor = {
  lang: string
  maxAlternatives: number
  interimResults: boolean
  onresult: ((e: EventoResultado) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  abort: () => void
}
type Construtor = new () => Reconhecedor
const janela = window as unknown as { SpeechRecognition?: Construtor; webkitSpeechRecognition?: Construtor }
const Reconhecimento = janela.SpeechRecognition ?? janela.webkitSpeechRecognition

export const temReconhecimento = Reconhecimento !== undefined

const MENSAGENS: Record<string, string> = {
  'not-allowed': 'O navegador bloqueou o microfone. Libere no cadeado da barra de endereço.',
  'no-speech': 'Não ouvi nada. Tente de novo, mais perto do microfone.',
  'audio-capture': 'Nenhum microfone encontrado.',
  network: 'Sem internet: o reconhecimento de voz do navegador precisa dela.',
}

// lingua: código como "fr-FR". ouvir() liga o microfone e entrega as tentativas do que você disse.
export function useReconhecimento(lingua: string) {
  const [ouvindo, setOuvindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const atual = useRef<Reconhecedor | null>(null)

  const ouvir = (aoOuvir: (tentativas: string[]) => void) => {
    if (!Reconhecimento || ouvindo) return
    const r = new Reconhecimento()
    r.lang = lingua
    r.maxAlternatives = 5
    r.interimResults = false
    r.onresult = (e) => {
      const alternativas = Array.from(e.results[0] ?? [], (a) => a.transcript)
      aoOuvir(alternativas)
    }
    r.onerror = (e) => setErro(MENSAGENS[e.error] ?? `O reconhecimento falhou (${e.error}).`)
    r.onend = () => setOuvindo(false)
    atual.current = r
    setErro(null)
    setOuvindo(true)
    r.start()
  }
  const parar = () => atual.current?.abort()

  return { ouvindo, erro, ouvir, parar }
}
