// Regras de data e streak.
// Este arquivo não mexe na página: só recebe dados e devolve resultados.
// Assim dá para testar as regras sozinhas (e, na fase 2, reescrever em Python).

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

// Soma (ou subtrai, com n negativo) dias a uma chave de data.
function somarDias(chave, n) {
  const data = deChave(chave);
  data.setDate(data.getDate() + n);
  return chaveData(data);
}

// Recebe a lista de registros e devolve o conjunto de dias estudados.
// Regra 1: um dia conta se tiver pelo menos um registro, de qualquer idioma.
function diasEstudados(registros) {
  return new Set(registros.map(r => r.data));
}

// Calcula streak atual, recorde e total a partir dos dias estudados.
function calcularStreak(dias, hoje) {
  // Regras 2 e 3: conta para trás a partir de hoje;
  // se hoje ainda está vazio, começa por ontem (não zera antes da meia-noite).
  let atual = 0;
  let dia = dias.has(hoje) ? hoje : somarDias(hoje, -1);
  while (dias.has(dia)) {
    atual++;
    dia = somarDias(dia, -1);
  }

  // Regra 4: o recorde é a maior sequência de dias seguidos do histórico.
  // Chaves "AAAA-MM-DD" ordenam certo como texto.
  const ordenados = [...dias].filter(d => d <= hoje).sort();
  let recorde = 0;
  let sequencia = 0;
  let anterior = null;
  for (const d of ordenados) {
    sequencia = anterior && somarDias(anterior, 1) === d ? sequencia + 1 : 1;
    recorde = Math.max(recorde, sequencia);
    anterior = d;
  }

  return { atual, recorde, total: ordenados.length };
}

// Permite usar estas funções no Node (para testes) sem atrapalhar o navegador.
if (typeof module !== "undefined") {
  module.exports = { chaveData, deChave, somarDias, diasEstudados, calcularStreak };
}
