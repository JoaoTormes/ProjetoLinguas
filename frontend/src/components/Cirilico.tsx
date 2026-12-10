import { ALFABETO, LEITURA, semAcento } from '../dados/russo'
import { classeQuadro, useTocador } from '../tocador'
import { AvisoSemVoz, Secao } from './Sons'

// Aba "Alfabeto cirílico" do Vocabulário (só para o russo). Cada cartão toca uma palavra de exemplo:
// a voz lendo a letra sozinha diria o NOME da letra ("эр"), não o som dela.

export default function Cirilico() {
  const { voz, tocando, tocar } = useTocador('ru-RU')

  return (
    <div className="flex flex-col gap-7">
      {!voz && <AvisoSemVoz lingua="russo" instalar="Russo" />}

      {ALFABETO.map((g) => (
        <Secao key={g.nome} titulo={g.nome} descricao={g.descricao}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
            {g.letras.map((l) => {
              const chave = `ru-${l.letra}`
              return (
                <button
                  key={l.letra}
                  type="button"
                  disabled={!voz}
                  onClick={() => tocar(chave, semAcento(l.exemplo))}
                  aria-label={`${l.letra}, som ${l.som}: ouvir ${semAcento(l.exemplo)}, ${l.sentido}`}
                  className={classeQuadro(tocando === chave)}
                >
                  <span className="flex w-full items-baseline justify-between gap-2">
                    <span lang="ru" className="font-titulo text-secao font-extrabold text-tinta">
                      {l.letra}
                    </span>
                    <span className="text-sm font-semibold text-coral-escuro">{l.som}</span>
                  </span>
                  <span className="text-sm text-marinho">
                    <span lang="ru" className="font-semibold">
                      {l.exemplo}
                    </span>{' '}
                    {l.sentido}
                  </span>
                  {l.dica && <span className="text-xs text-cinza">{l.dica}</span>}
                </button>
              )
            })}
          </div>
        </Secao>
      ))}

      <Secao titulo="Duas regras de leitura" descricao="Valem para quase toda palavra: vale ler antes de decorar vocabulário.">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
          {LEITURA.map((r) => {
            const chave = `regra-${r.exemplo}`
            return (
              <button
                key={r.titulo}
                type="button"
                disabled={!voz}
                onClick={() => tocar(chave, semAcento(r.exemplo))}
                aria-label={`${r.titulo}: ouvir ${semAcento(r.exemplo)}, ${r.sentido}`}
                className={classeQuadro(tocando === chave)}
              >
                <span className="font-titulo text-base font-bold text-tinta">{r.titulo}</span>
                <span className="text-sm text-cinza">{r.texto}</span>
                <span className="text-sm text-marinho">
                  <span lang="ru" className="text-lg font-semibold">
                    {r.exemplo}
                  </span>{' '}
                  {r.sentido}
                </span>
              </button>
            )
          })}
        </div>
      </Secao>

      <p className="m-0 text-xs text-cinza">
        As dicas comparam com o português do Brasil e são aproximações. Cada cartão toca a palavra de exemplo, lida pela voz do navegador.
      </p>
    </div>
  )
}
