// Datas sempre no horário local (nunca UTC), no formato que a API usa: "2026-12-10".

export const DIAS_CURTOS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']

export function paraISO(dia: Date): string {
  const mes = String(dia.getMonth() + 1).padStart(2, '0')
  const d = String(dia.getDate()).padStart(2, '0')
  return `${dia.getFullYear()}-${mes}-${d}`
}

export function somarDias(dia: Date, quantos: number): Date {
  const novo = new Date(dia)
  novo.setDate(novo.getDate() + quantos)
  return novo
}

// Segunda-feira da semana do dia (getDay: domingo = 0, segunda = 1 ...)
export function segundaDaSemana(dia: Date): Date {
  const voltar = (dia.getDay() + 6) % 7
  return somarDias(new Date(dia.getFullYear(), dia.getMonth(), dia.getDate()), -voltar)
}

// "Quinta, 10 de dezembro"
export function tituloDoDia(dia: Date): string {
  const semana = dia.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '')
  const resto = dia.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
  return semana.charAt(0).toUpperCase() + semana.slice(1) + ', ' + resto
}

// "2026-12-10" → Date no horário local (new Date("2026-12-10") seria meia-noite UTC: um dia antes no Brasil!)
export function deISO(iso: string): Date {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

// "Dezembro de 2026" (mes começa em 0: janeiro = 0)
export function tituloDoMes(ano: number, mes: number): string {
  const texto = new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
