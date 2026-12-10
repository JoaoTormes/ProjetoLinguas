// O "carimbo de passaporte" que marca um dia estudado.

export default function Carimbo({ cor, texto, giro = 0, tamanho = 40 }: { cor: string; texto: string; giro?: number; tamanho?: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid place-items-center rounded-full border-2 bg-white font-titulo font-bold"
      style={{
        width: tamanho,
        height: tamanho,
        borderColor: cor,
        color: cor,
        boxShadow: `inset 0 0 0 3px #fff, inset 0 0 0 4px ${cor}`,
        transform: `rotate(${giro}deg)`,
        fontSize: Math.round(tamanho * 0.3),
      }}
    >
      {texto}
    </span>
  )
}
