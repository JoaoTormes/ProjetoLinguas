// Ajudantes de data para o calendário.
// O cálculo do streak saiu daqui na fase 2: agora é feito pela API (api/streak.py).

// Converte um Date na chave "AAAA-MM-DD" usando a data LOCAL (nunca UTC).
function chaveData(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// Faz o caminho inverso: "AAAA-MM-DD" vira um Date local à meia-noite.
// (new Date("2026-12-10") leria a data como UTC, por isso montamos à mão.)
function deChave(chave) {
  const [ano, mes, dia] = chave.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}
