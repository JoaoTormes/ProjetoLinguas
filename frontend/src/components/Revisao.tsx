import { useState } from 'react'
import { Link } from 'react-router'
import type { Idioma } from '../api'
import { linguaDoIdioma } from '../catalogos'
import { avisoTreino, BOTOES, contar, quando, useFilaRevisao, useMarcarTreino } from '../revisao'
import BotaoAudio from './BotaoAudio'
import Exemplo from './Exemplo'
import { Botao } from './ui'

// Cartão de revisão espaçada: mostra a palavra, você tenta lembrar, revela a tradução e se avalia.
// A resposta vai para a API, que calcula pelo SM-2 quando a palavra volta (api/revisao.py).
// Errou? Ela volta no fim da fila de hoje, para você tentar de novo.
export default function Revisao({ idioma }: { idioma: Idioma }) {
  const { consulta, atual, restantes, placar, responder, erroEnvio } = useFilaRevisao(idioma)
  // Revisou tudo o que havia hoje (respondendo pelo menos uma): marca o Vocabulário do dia.
  const marcar = useMarcarTreino(idioma, 'cartao', !atual && placar.certas + placar.erros > 0)
  const aviso = avisoTreino(marcar.data)
  const [revelado, setRevelado] = useState(false)
  const lingua = linguaDoIdioma(idioma)
  const fila = consulta.data

  const avaliar = (nota: 0 | 1 | 2 | 3) => {
    responder(nota, 'cartao')
    setRevelado(false)
  }

  return (
    <section aria-label="Revisão rápida" className="flex flex-col gap-4 rounded-2xl bg-marinho p-6 text-white">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 font-titulo text-secao font-bold">Revisão rápida</h2>
        {atual && <span className="text-sm text-nevoa">{restantes} para hoje</span>}
      </div>

      {consulta.isPending && <p className="m-0 text-nevoa">Carregando palavras...</p>}
      {consulta.error && <p className="m-0 text-nevoa">Não consegui carregar a revisão: {consulta.error.message}</p>}

      {fila && !atual && (
        <div className="flex flex-col gap-2 text-nevoa">
          {fila.total === 0 ? (
            <p className="m-0">
              Ainda não há palavras de {idioma.nome}.{' '}
              <Link to="/vocabulario" className="font-bold text-white">
                Adicione no Vocabulário
              </Link>{' '}
              e elas aparecem aqui.
            </p>
          ) : (
            <p className="m-0 font-titulo text-lg font-bold text-white">Tudo revisado por hoje 🎉</p>
          )}
          {aviso && <p className="m-0 text-sm font-semibold text-white">{aviso}</p>}
          {fila.novas_esperando > 0 && (
            <p className="m-0 text-sm">
              {fila.novas_esperando} {fila.novas_esperando === 1 ? 'palavra nova espera' : 'palavras novas esperam'} a vez: entram até 10
              por dia, para a revisão não acumular.
            </p>
          )}
        </div>
      )}

      {atual && (
        <>
          {fila && (
            <p className="-mt-2 m-0 text-xs text-nevoa">
              {atual.proxima_revisao ? 'Revisão' : 'Palavra nova'}
              {placar.certas + placar.erros > 0 &&
                ` · ${contar(placar.certas, 'certa', 'certas')}, ${contar(placar.erros, 'erro', 'erros')} nesta sessão`}
            </p>
          )}
          <div className="flex min-h-44 flex-col items-center justify-center gap-1 rounded-2xl bg-creme p-6 text-center text-tinta">
            <span className="text-titulo font-bold" lang={lingua ?? undefined}>
              {atual.termo}
            </span>
            {lingua && (
              <span className="my-1">
                <BotaoAudio texto={atual.termo} lingua={lingua} tamanho="g" />
              </span>
            )}
            {atual.nota && <span className="text-cinza">{atual.nota}</span>}
            {atual.exemplo && (
              <span className="mt-1">
                <Exemplo frase={atual.exemplo} lingua={lingua ?? undefined} />
              </span>
            )}
            {revelado && (
              <span className="mt-3 border-t border-dashed border-borda pt-3 font-titulo text-secao font-bold text-coral-escuro">
                {atual.traducao || '(sem tradução cadastrada)'}
              </span>
            )}
          </div>
          {revelado ? (
            <div className="grid grid-cols-2 gap-2">
              {BOTOES.map((b) => (
                <button
                  key={b.nota}
                  type="button"
                  onClick={() => avaliar(b.nota)}
                  className={`flex min-h-13 cursor-pointer flex-col items-center justify-center rounded-xl font-bold ${
                    b.nota === 0 ? 'border border-white/50 bg-transparent text-white' : 'border-0 bg-white text-marinho'
                  }`}
                >
                  {b.rotulo}
                  <span className={`text-xs font-semibold ${b.nota === 0 ? 'text-nevoa' : 'text-cinza'}`}>
                    {b.nota === 0 ? 'de novo hoje' : quando(atual.previsto[b.nota])}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <Botao variante="destaque" className="min-h-12" onClick={() => setRevelado(true)}>
              Mostrar tradução
            </Botao>
          )}
        </>
      )}

      {erroEnvio && <p className="m-0 text-sm text-nevoa">Não salvou a última resposta: {erroEnvio.message}</p>}
      {fila && (fila.itens.length > 0 || placar.certas + placar.erros > 0) && (
        <Link to={`/treinar?idioma=${idioma.id}`} className="text-sm font-semibold text-white underline underline-offset-3">
          Treinar com outros modos →
        </Link>
      )}
    </section>
  )
}
