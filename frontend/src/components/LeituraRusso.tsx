import { LEITURA, semAcento } from '../dados/russo'
import { classeQuadro, useTocador } from '../tocador'
import { AvisoSemVoz, Secao } from './Sons'

// Aba "Pronúncia" do russo: as regras de leitura (dados/russo.ts). Cada cartão toca a palavra de exemplo.
export default function LeituraRusso() {
  const { voz, tocando, tocar } = useTocador('ru-RU')

  return (
    <div className="flex flex-col gap-7">
      {!voz && <AvisoSemVoz lingua="russo" instalar="Russo" />}

      {LEITURA.map((g) => (
        <Secao key={g.nome} titulo={g.nome} descricao={g.descricao}>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
            {g.regras.map((r) => {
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
      ))}

      <p className="m-0 text-xs text-cinza">
        A pronúncia entre aspas é uma aproximação para quem fala português do Brasil. A voz do navegador lê a palavra de exemplo: compare
        com a regra.
      </p>
    </div>
  )
}
