// A frase de exemplo de uma palavra (guardada quando você a adiciona pela Leitura).
// A palavra vem marcada com ** (como no Markdown): "Je suis **étudiante**." -> a parte marcada sai em negrito.

export default function Exemplo({ frase, lingua }: { frase: string; lingua?: string }) {
  if (!frase) return null
  return (
    // Chinês não tem itálico de verdade (o navegador só inclina as letras): fica reto.
    <span lang={lingua} className={`text-base text-cinza ${lingua?.startsWith('zh') ? '' : 'italic'}`}>
      {frase.split('**').map((trecho, i) =>
        i % 2 === 1 ? (
          <b key={i} className="font-bold text-tinta not-italic">
            {trecho}
          </b>
        ) : (
          <span key={i}>{trecho}</span>
        ),
      )}
    </span>
  )
}
