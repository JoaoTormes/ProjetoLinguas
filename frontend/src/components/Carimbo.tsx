import { useId } from 'react'

// O "carimbo de passaporte" que marca um dia estudado, desenhado em SVG.
// O desenho usa um quadro de 100 x 100 unidades e é esticado para o tamanho pedido.

type Props = {
  cor: string
  texto: string // símbolo do idioma (中, FR...)
  giro?: number // inclinação em graus
  tamanho?: number | string // px ou qualquer medida CSS ("100%")
  forma?: number // 0 círculo, 1 retângulo, 2 hexágono
  data?: string // "10.12.26"; só aparece a partir da largura md (768px)
  animar?: boolean // "bate" na página ao aparecer
}

// Números "aleatórios" sempre iguais para a mesma semente (gerador de Park-Miller).
function sorteador(semente: number) {
  let s = (Math.abs(semente) % 2147483646) + 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

function sementeDe(texto: string): number {
  let h = 7
  for (const c of texto) h = (h * 31 + c.codePointAt(0)!) % 2147483647
  return h
}

const HEXAGONO = '50,4 90,27 90,73 50,96 10,73 10,27'
const HEXAGONO_DENTRO = '50,12 83,31 83,69 50,88 17,69 17,31'

export default function Carimbo({ cor, texto, giro = 0, tamanho = 40, forma = 0, data, animar = false }: Props) {
  // useId gera um id único por carimbo (a máscara SVG precisa de id); tiramos os ":" que ele traz.
  const idMascara = 'falhas' + useId().replace(/[^a-zA-Z0-9]/g, '')

  // Falhas de tinta: pontinhos "apagados" no desenho, sorteados a partir do texto e da inclinação.
  const sortear = sorteador(sementeDe(texto) + giro * 101)
  const falhas = Array.from({ length: 48 }, () => ({ x: sortear() * 100, y: sortear() * 100, r: 0.5 + sortear() * 1.8 }))

  const letras = [...texto].length // [...texto] conta 中 como 1
  const fonte = letras <= 1 ? 40 : letras === 2 ? 30 : 23

  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 ${animar ? 'animate-carimbar' : ''}`}
      style={{ width: tamanho, height: tamanho, rotate: `${giro}deg`, color: cor }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" className="block overflow-visible">
        <defs>
          <mask id={idMascara}>
            <rect width="100" height="100" fill="white" />
            {falhas.map((f, i) => <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="black" />)}
          </mask>
        </defs>
        <g mask={`url(#${idMascara})`} fill="none" stroke="currentColor" opacity="0.92">
          {forma === 1 ? (
            <>
              <rect x="5" y="14" width="90" height="72" rx="10" strokeWidth="4.5" />
              <rect x="12.5" y="21.5" width="75" height="57" rx="5" strokeWidth="1.6" />
            </>
          ) : forma === 2 ? (
            <>
              <polygon points={HEXAGONO} strokeWidth="4.5" strokeLinejoin="round" />
              <polygon points={HEXAGONO_DENTRO} strokeWidth="1.6" strokeLinejoin="round" />
            </>
          ) : (
            <>
              <circle cx="50" cy="50" r="45" strokeWidth="4.5" />
              <circle cx="50" cy="50" r="37" strokeWidth="1.6" />
            </>
          )}
          <text
            x="50"
            y={data ? 46 : 51}
            textAnchor="middle"
            dominantBaseline="central"
            fill="currentColor"
            stroke="none"
            fontSize={fonte}
            fontWeight="800"
            fontFamily="Archivo, 'Noto Sans SC', 'Microsoft YaHei', sans-serif"
          >
            {texto}
          </text>
          {data && (
            <text
              className="hidden md:inline"
              x="50"
              y="71"
              textAnchor="middle"
              dominantBaseline="central"
              fill="currentColor"
              stroke="none"
              fontSize="10"
              fontWeight="700"
              letterSpacing="0.5"
              fontFamily="Archivo, sans-serif"
            >
              {data}
            </text>
          )}
        </g>
      </svg>
    </span>
  )
}
