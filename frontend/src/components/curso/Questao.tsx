import { useState, type ReactNode } from 'react'
import { classeCampo } from '../../estilos'
import { Botao } from '../ui'
import TextoRico from './TextoRico'

// Uma questão com gabarito: você escreve, abre a resposta e diz se acertou.
// Usada na aba Exercícios e no Caderno de erros. O texto que você escreve fica só na tela;
// o Acertei/Errei vai para o banco (quem salva é quem chama, pelo onMarcar).

type Props = {
  titulo: ReactNode // ex.: "5." ou "Dia 3 · questão 5"
  pergunta: string
  resposta: string
  certa: boolean | undefined // o que está salvo (undefined = ainda não marcou)
  onMarcar: (certa: boolean) => void
  rodape?: ReactNode // aviso depois de marcar (ex.: "Volta amanhã")
}

export default function Questao({ titulo, pergunta, resposta, certa, onMarcar, rodape }: Props) {
  const [texto, setTexto] = useState('')
  const [abriu, setAbriu] = useState(false)
  // Questão já marcada (agora ou antes): o gabarito aparece aberto, com o botão do que você marcou.
  const conferida = abriu || certa !== undefined
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-borda bg-white p-3.5">
      <p className="m-0">
        <b className="mr-1.5">{titulo}</b>
        <TextoRico texto={pergunta} />
      </p>
      <textarea
        aria-label="Sua resposta"
        rows={2}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Sua resposta"
        className={`${classeCampo} resize-y`}
      />
      {!conferida ? (
        <Botao tamanho="p" className="self-start" onClick={() => setAbriu(true)}>
          Ver resposta
        </Botao>
      ) : (
        <div className="flex flex-col gap-2 rounded-lg bg-creme px-3 py-2">
          <p className="m-0 text-sm">
            <b className="mr-1">Gabarito:</b>
            <TextoRico texto={resposta} />
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Botao
              tamanho="p"
              variante={certa === true ? 'primario' : 'secundario'}
              aria-pressed={certa === true}
              onClick={() => onMarcar(true)}
            >
              Acertei
            </Botao>
            <Botao
              tamanho="p"
              variante={certa === false ? 'primario' : 'secundario'}
              aria-pressed={certa === false}
              onClick={() => onMarcar(false)}
            >
              Errei
            </Botao>
            {rodape}
          </div>
        </div>
      )}
    </li>
  )
}
