import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api, type Idioma } from '../api'
import { linguaDoIdioma } from '../catalogos'
import BotaoAudio from './BotaoAudio'
import { Botao } from './ui'

// Cartão de revisão: mostra a palavra, você tenta lembrar, revela a tradução e passa para a próxima.
// Por enquanto "Errei" e "Acertei" só avançam: a API ainda não guarda o resultado das revisões.
export default function Revisao({ idioma }: { idioma: Idioma }) {
  const palavras = useQuery({ queryKey: ['palavras', idioma.id], queryFn: () => api.palavras(idioma.id) })
  const [posicao, setPosicao] = useState(0)
  const [revelado, setRevelado] = useState(false)

  const lista = palavras.data ?? []
  const lingua = linguaDoIdioma(idioma)
  const atual = lista.length ? lista[posicao % lista.length] : null
  const proxima = () => {
    setRevelado(false)
    setPosicao((p) => p + 1)
  }

  return (
    <section aria-label="Revisão rápida" className="flex flex-col gap-4 rounded-2xl bg-marinho p-6 text-white">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 font-titulo text-secao font-bold">Revisão rápida</h2>
        {atual && <span className="text-sm text-nevoa">{(posicao % lista.length) + 1} de {lista.length}</span>}
      </div>

      {palavras.isPending && <p className="m-0 text-nevoa">Carregando palavras...</p>}

      {!palavras.isPending && !atual && (
        <p className="m-0 text-nevoa">
          Ainda não há palavras de {idioma.nome}.{' '}
          <Link to="/vocabulario" className="font-bold text-white">Adicione no Vocabulário</Link> e elas aparecem aqui.
        </p>
      )}

      {atual && (
        <>
          <div className="flex min-h-44 flex-col items-center justify-center gap-1 rounded-2xl bg-creme p-6 text-center text-tinta">
            <span className="text-titulo font-bold" lang={lingua ?? undefined}>{atual.termo}</span>
            {lingua && (
              <span className="my-1">
                <BotaoAudio texto={atual.termo} lingua={lingua} tamanho="g" />
              </span>
            )}
            {atual.nota && <span className="text-cinza">{atual.nota}</span>}
            {revelado && (
              <span className="mt-3 border-t border-dashed border-borda pt-3 font-titulo text-secao font-bold text-coral-escuro">
                {atual.traducao || '(sem tradução cadastrada)'}
              </span>
            )}
          </div>
          {revelado ? (
            <div className="grid grid-cols-2 gap-2.5">
              <button type="button" onClick={proxima} className="min-h-12 cursor-pointer rounded-xl border border-white/50 bg-transparent font-bold text-white">
                Errei
              </button>
              <button type="button" onClick={proxima} className="min-h-12 cursor-pointer rounded-xl border-0 bg-white font-bold text-marinho">
                Acertei
              </button>
            </div>
          ) : (
            <Botao variante="destaque" className="min-h-12" onClick={() => setRevelado(true)}>
              Mostrar tradução
            </Botao>
          )}
        </>
      )}
    </section>
  )
}
