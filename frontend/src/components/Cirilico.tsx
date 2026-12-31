import { ALFABETO, semAcento } from '../dados/russo'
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

      <p className="m-0 rounded-xl bg-creme px-4 py-3 text-sm text-marinho">
        Conhecer as letras é o primeiro passo: o russo não se lê letra por letra. As regras de leitura (o "o" que vira "a", a consoante que
        muda no fim da palavra...) estão na aba <b>Pronúncia</b>.
      </p>

      <p className="m-0 text-xs text-cinza">
        As dicas comparam com o português do Brasil e são aproximações. Cada cartão toca a palavra de exemplo, lida pela voz do navegador.
      </p>
    </div>
  )
}
