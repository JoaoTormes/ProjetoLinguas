import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api, type CorrecaoFrase, type Idioma } from '../api'
import { linguaDoIdioma } from '../catalogos'
import { classeCampo } from '../estilos'
import { paraFalar } from '../voz'
import BotaoAudio from './BotaoAudio'
import { Botao, MensagemErro } from './ui'

// Modo "Professor (IA)" da página Treinar: você escreve uma frase e um modelo local (Ollama, no seu PC)
// devolve a correção explicada em português. A conversa com o Ollama fica na API (api/professor.py);
// nada vai para a internet e nada é guardado no banco. O modelo PODE ERRAR: o aviso fica sempre visível.

type Feita = { frase: string; correcao: CorrecaoFrase }

export default function Professor({ idioma }: { idioma: Idioma }) {
  const situacao = useQuery({ queryKey: ['professor'], queryFn: api.situacaoProfessor })
  const [frase, setFrase] = useState('')
  const [feitas, setFeitas] = useState<Feita[]>([]) // as correções desta visita, a mais nova primeiro
  const codigo = linguaDoIdioma(idioma) ?? undefined
  const corrigir = useMutation({
    mutationFn: (texto: string) => api.corrigirFrase(idioma.id, texto),
    onSuccess: (correcao, texto) => {
      setFeitas((f) => [{ frase: texto, correcao }, ...f].slice(0, 10))
      setFrase('')
    },
  })

  const enviar = (e?: FormEvent) => {
    e?.preventDefault()
    if (frase.trim() && !corrigir.isPending) corrigir.mutate(frase.trim())
  }
  // Ctrl+Enter envia (Enter sozinho pula linha, como em qualquer caixa de texto).
  const atalho = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) enviar()
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <p className="m-0 rounded-xl border border-borda bg-creme px-4 py-3 text-sm">
        <b>Professor automático</b>, rodando no seu PC{situacao.data ? ` (${situacao.data.modelo})` : ''}. Ele ajuda, mas <b>pode errar</b>:
        às vezes deixa passar um erro ou "corrige" o que estava certo, principalmente no russo. Na dúvida, confira com o gabarito e o Curso
        A1.
      </p>

      {situacao.data && !situacao.data.disponivel && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-coral bg-white px-4 py-3 text-sm">
          <span>{situacao.data.motivo}</span>
          <Botao tamanho="p" onClick={() => situacao.refetch()}>
            Verificar de novo
          </Botao>
        </div>
      )}

      <form onSubmit={enviar} aria-label="Corrigir frase" className="flex flex-col gap-3 rounded-2xl border border-borda bg-white p-5">
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">Escreva uma frase em {idioma.nome}</span>
          <textarea
            lang={codigo}
            rows={3}
            maxLength={300}
            value={frase}
            onChange={(e) => setFrase(e.target.value)}
            onKeyDown={atalho}
            placeholder="Ex.: uma frase do dia, sobre a sua rotina…"
            className={`${classeCampo} resize-y`}
            autoFocus
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Botao variante="destaque" type="submit" disabled={!frase.trim() || corrigir.isPending}>
            {corrigir.isPending ? 'Corrigindo…' : 'Corrigir'}
          </Botao>
          <span className="text-sm text-cinza">
            {corrigir.isPending
              ? 'O professor está pensando (de 5 a 20 segundos; a primeira vez demora mais).'
              : 'Ctrl+Enter também envia.'}
          </span>
        </div>
        {corrigir.error && <MensagemErro>{corrigir.error.message}</MensagemErro>}
      </form>

      {feitas.length > 0 && (
        <ol className="m-0 flex list-none flex-col gap-3 p-0" aria-label="Correções">
          {feitas.map((f, i) => (
            <Resultado key={feitas.length - i} feita={f} codigo={codigo} />
          ))}
        </ol>
      )}
    </div>
  )
}

function Resultado({ feita, codigo }: { feita: Feita; codigo: string | undefined }) {
  const { frase, correcao } = feita
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-borda bg-white p-4">
      <p lang={codigo} className="m-0 text-sm text-cinza">
        {frase}
      </p>
      {correcao.correta ? (
        <p className="m-0 font-bold text-marinho">✓ Está certa!</p>
      ) : (
        <>
          <p className="m-0 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-coral-escuro">Corrigida:</span>
            <b lang={codigo} className="font-titulo text-lg">
              {correcao.corrigida}
            </b>
            {codigo && <BotaoAudio texto={paraFalar(correcao.corrigida)} lingua={codigo} />}
          </p>
          {correcao.erros.length > 0 ? (
            <ul className="m-0 flex flex-col gap-1.5 pl-5 text-sm">
              {correcao.erros.map((e, i) => (
                <li key={i}>
                  <s lang={codigo} className="text-cinza">
                    {e.trecho_original}
                  </s>{' '}
                  → <b lang={codigo}>{e.correcao || '(tirar)'}</b>: {e.explicacao}
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-sm text-cinza">Sem explicação confiável para esta correção: compare com o curso antes de confiar.</p>
          )}
        </>
      )}
      {correcao.dica && <p className="m-0 text-sm">💡 {correcao.dica}</p>}
      {correcao.descartados > 0 && (
        <p className="m-0 text-xs text-cinza">
          {correcao.descartados === 1 ? '1 explicação foi descartada' : `${correcao.descartados} explicações foram descartadas`} por falar
          de palavras que não estão na sua frase.
        </p>
      )}
    </li>
  )
}
