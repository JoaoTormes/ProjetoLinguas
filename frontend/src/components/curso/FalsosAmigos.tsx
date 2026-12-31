import type { Curso } from '../../api'
import TextoRico from './TextoRico'

// Palavras que parecem português, mas querem dizer outra coisa.

export default function FalsosAmigos({ curso }: { curso: Curso }) {
  const marca = curso.lingua === 'russo' ? '**' : '*' // assim o TextoRico transforma a palavra em botão de áudio
  return (
    <div className="flex flex-col gap-4">
      <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2.5 p-0 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        {curso.falsos_amigos.itens.map((f) => (
          <li key={f.termo} className="flex flex-col gap-1 rounded-xl border border-borda bg-white px-3.5 py-3">
            <span className="font-titulo text-lg font-bold not-italic">
              <TextoRico texto={`${marca}${f.termo}${marca}`} />
            </span>
            <span className="text-sm">
              <span className="text-cinza line-through decoration-coral">parece "{f.parece}"</span>
              <span className="mx-1.5 text-cinza">→</span>
              <b className="text-marinho">{f.significa}</b>
            </span>
            {f.certa && (
              <span className="text-sm text-cinza">
                O que você queria: <TextoRico texto={f.certa} />
              </span>
            )}
          </li>
        ))}
      </ul>
      {curso.falsos_amigos.nota && (
        <p className="m-0 text-sm text-cinza">
          <TextoRico texto={curso.falsos_amigos.nota} />
        </p>
      )}
    </div>
  )
}
