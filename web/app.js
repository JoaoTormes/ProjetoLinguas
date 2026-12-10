// Telas, checklist e salvamento. As regras de streak estão em streak.js.

const CHAVE_STORAGE = "linguas:v1";
const ATIVIDADES_PADRAO = [
  "Vocabulário",
  "Ouvir áudio ou podcast",
  "Ler um texto curto",
  "Escrever frases",
  "Falar em voz alta",
];
const NOMES_MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// ---------- Dados ----------

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function estadoInicial() {
  return {
    versao: 1,
    idiomas: [],
    atividades: ATIVIDADES_PADRAO.map((nome, i) => ({ id: "a" + (i + 1), nome, ordem: i + 1 })),
    registros: [],
  };
}

// Confere se um objeto tem o formato que o site espera (usado ao carregar e importar).
function dadosValidos(d) {
  return d && typeof d === "object"
    && Array.isArray(d.idiomas) && Array.isArray(d.atividades) && Array.isArray(d.registros)
    && d.registros.every(r => typeof r.data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.data));
}

function carregar() {
  try {
    const texto = localStorage.getItem(CHAVE_STORAGE);
    if (!texto) return estadoInicial();
    const dados = JSON.parse(texto);
    if (dadosValidos(dados)) return dados;
    // Formato estranho: guarda uma cópia antes de recomeçar, para não perder nada.
    localStorage.setItem(CHAVE_STORAGE + ":corrompido", texto);
  } catch (erro) {
    console.error("Não consegui ler os dados salvos:", erro);
  }
  return estadoInicial();
}

function salvar() {
  try {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado));
  } catch (erro) {
    console.error("Não consegui salvar:", erro);
  }
}

// ---------- Estado da tela ----------

let estado = carregar();
const hoje = chaveData(new Date());
let diaSelecionado = hoje;
let mesVisivel = deChave(hoje.slice(0, 8) + "01");
let idiomaAtual = null;

const $ = id => document.getElementById(id);

// Escapa texto digitado pelo usuário antes de colocar no HTML.
function esc(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const idiomasAtivos = () => estado.idiomas.filter(i => i.ativo);
const idiomaPorId = id => estado.idiomas.find(i => i.id === id);
const sigla = nome => nome.trim().slice(0, 2).toUpperCase();

function acharRegistro(data, idiomaId, atividadeId) {
  return estado.registros.find(r => r.data === data && r.idioma_id === idiomaId && r.atividade_id === atividadeId);
}

// ---------- Desenho da tela ----------

function desenharNumeros() {
  const dias = diasEstudados(estado.registros);
  const { atual, recorde, total } = calcularStreak(dias, hoje);
  $("n-atual").textContent = atual;
  $("n-recorde").textContent = recorde;
  $("n-total").textContent = total;
  let aviso = "";
  if (!dias.has(hoje) && atual > 0) aviso = `Falta estudar hoje para o streak virar ${atual + 1}.`;
  else if (dias.has(hoje)) aviso = "Hoje já está carimbado.";
  else if (estado.idiomas.length === 0) aviso = "Comece adicionando um idioma lá embaixo.";
  $("aviso-streak").textContent = aviso;
}

function desenharCalendario() {
  const ano = mesVisivel.getFullYear();
  const mes = mesVisivel.getMonth();
  $("mes-titulo").textContent = `${NOMES_MESES[mes]} ${ano}`;

  const primeiro = new Date(ano, mes, 1);
  const vaziosAntes = (primeiro.getDay() + 6) % 7; // semana começa na segunda
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();

  let html = "";
  for (let i = 0; i < vaziosAntes; i++) html += `<span class="dia vazio"></span>`;
  for (let d = 1; d <= diasNoMes; d++) {
    const chave = chaveData(new Date(ano, mes, d));
    const doDia = estado.registros.filter(r => r.data === chave);
    const idioma = doDia.length ? idiomaPorId(doDia[0].idioma_id) : null;
    const giro = (d * 37) % 30 - 15; // inclinação fixa por dia, para parecer carimbo
    const carimbo = idioma
      ? `<span class="carimbo" style="color:${esc(idioma.cor)};transform:rotate(${giro}deg)">${esc(sigla(idioma.nome))}</span>`
      : "";
    const classes = ["dia", chave === hoje && "hoje", chave === diaSelecionado && "selecionado"].filter(Boolean).join(" ");
    html += `<button type="button" class="${classes}" data-dia="${chave}" ${chave > hoje ? "disabled" : ""}
      aria-label="${d} de ${NOMES_MESES[mes]}${doDia.length ? ", estudado" : ""}"><span class="num">${d}</span>${carimbo}</button>`;
  }
  $("calendario").innerHTML = html;
  // Não deixa avançar para meses futuros.
  $("mes-seguinte").disabled = chaveData(new Date(ano, mes + 1, 1)) > hoje;
}

function desenharChecklist() {
  const [a, m, d] = diaSelecionado.split("-");
  $("check-titulo").textContent = diaSelecionado === hoje ? "Checklist de hoje" : `Checklist de ${d}/${m}/${a}`;

  const ativos = idiomasAtivos();
  if (!ativos.some(i => i.id === idiomaAtual)) idiomaAtual = ativos[0]?.id ?? null;

  if (!idiomaAtual) {
    $("abas").innerHTML = "";
    $("checklist").innerHTML = `<li class="vazio-msg">Nenhum idioma ativo. Adicione um na seção Idiomas.</li>`;
    return;
  }

  $("abas").innerHTML = ativos.map(i => {
    const feitas = estado.registros.filter(r => r.data === diaSelecionado && r.idioma_id === i.id).length;
    return `<button type="button" class="aba" data-idioma="${esc(i.id)}" aria-pressed="${i.id === idiomaAtual}">
      <span class="bolinha" style="background:${esc(i.cor)}"></span>${esc(i.nome)} · ${feitas}/${estado.atividades.length}</button>`;
  }).join("");

  const atividades = [...estado.atividades].sort((x, y) => x.ordem - y.ordem);
  $("checklist").innerHTML = atividades.map(at => {
    const reg = acharRegistro(diaSelecionado, idiomaAtual, at.id);
    const idCampo = `at-${at.id}`;
    const minutos = reg
      ? `<input class="minutos" type="number" min="0" max="600" placeholder="min" aria-label="Minutos em ${esc(at.nome)}"
           id="min-${at.id}" data-min="${esc(at.id)}" value="${reg.minutos ?? ""}">`
      : "";
    return `<li class="item"><label for="${idCampo}"><input type="checkbox" id="${idCampo}" data-atividade="${esc(at.id)}" ${reg ? "checked" : ""}>
      <span>${esc(at.nome)}</span></label>${minutos}</li>`;
  }).join("");
}

function desenharIdiomas() {
  if (estado.idiomas.length === 0) {
    $("lista-idiomas").innerHTML = `<li class="vazio-msg">Nenhum idioma ainda.</li>`;
    return;
  }
  $("lista-idiomas").innerHTML = estado.idiomas.map(i => {
    const dias = new Set(estado.registros.filter(r => r.idioma_id === i.id).map(r => r.data)).size;
    return `<li class="${i.ativo ? "" : "arquivado"}">
      <span class="bolinha" style="background:${esc(i.cor)}"></span><b>${esc(i.nome)}</b>
      <span class="info">${dias} ${dias === 1 ? "dia" : "dias"} estudados${i.ativo ? "" : " · arquivado"}</span>
      <button type="button" class="botao secundario" data-alternar="${esc(i.id)}">${i.ativo ? "Arquivar" : "Reativar"}</button></li>`;
  }).join("");
}

function desenharTudo() {
  desenharNumeros();
  desenharCalendario();
  desenharChecklist();
  desenharIdiomas();
}

// ---------- Ações ----------

$("mes-anterior").addEventListener("click", () => {
  mesVisivel = new Date(mesVisivel.getFullYear(), mesVisivel.getMonth() - 1, 1);
  desenharCalendario();
});
$("mes-seguinte").addEventListener("click", () => {
  mesVisivel = new Date(mesVisivel.getFullYear(), mesVisivel.getMonth() + 1, 1);
  desenharCalendario();
});

$("calendario").addEventListener("click", e => {
  const botao = e.target.closest("[data-dia]");
  if (!botao || botao.disabled) return;
  diaSelecionado = botao.dataset.dia;
  desenharCalendario();
  desenharChecklist();
});

$("abas").addEventListener("click", e => {
  const aba = e.target.closest("[data-idioma]");
  if (!aba) return;
  idiomaAtual = aba.dataset.idioma;
  desenharChecklist();
});

$("checklist").addEventListener("change", e => {
  const caixa = e.target.closest("[data-atividade]");
  if (caixa) {
    const atividadeId = caixa.dataset.atividade;
    if (caixa.checked) {
      estado.registros.push({ id: novoId(), data: diaSelecionado, idioma_id: idiomaAtual, atividade_id: atividadeId, minutos: null, nota: "" });
    } else {
      estado.registros = estado.registros.filter(r => !(r.data === diaSelecionado && r.idioma_id === idiomaAtual && r.atividade_id === atividadeId));
    }
    salvar();
    desenharTudo();
    return;
  }
  const campo = e.target.closest("[data-min]");
  if (campo) {
    const reg = acharRegistro(diaSelecionado, idiomaAtual, campo.dataset.min);
    const valor = parseInt(campo.value, 10);
    if (reg) reg.minutos = Number.isFinite(valor) && valor >= 0 ? valor : null;
    salvar();
  }
});

$("form-idioma").addEventListener("submit", e => {
  e.preventDefault();
  const nome = $("idioma-nome").value.trim();
  if (!nome) return;
  if (estado.idiomas.some(i => i.nome.toLowerCase() === nome.toLowerCase())) {
    $("idioma-nome").setCustomValidity("Esse idioma já existe.");
    $("idioma-nome").reportValidity();
    return;
  }
  const novo = { id: novoId(), nome, cor: $("idioma-cor").value, ativo: true };
  estado.idiomas.push(novo);
  idiomaAtual = novo.id;
  salvar();
  $("idioma-nome").value = "";
  desenharTudo();
});
$("idioma-nome").addEventListener("input", e => e.target.setCustomValidity(""));

$("lista-idiomas").addEventListener("click", e => {
  const botao = e.target.closest("[data-alternar]");
  if (!botao) return;
  const idioma = idiomaPorId(botao.dataset.alternar);
  idioma.ativo = !idioma.ativo; // arquivar não apaga os registros antigos
  salvar();
  desenharTudo();
});

$("exportar").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(estado, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `linguas-backup-${hoje}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  $("msg-dados").textContent = `Backup exportado: ${estado.registros.length} registros.`;
});

$("importar").addEventListener("change", async e => {
  const arquivo = e.target.files[0];
  e.target.value = ""; // permite importar o mesmo arquivo de novo
  if (!arquivo) return;
  try {
    const dados = JSON.parse(await arquivo.text());
    if (!dadosValidos(dados)) throw new Error("formato inválido");
    if (!confirm(`Substituir os dados atuais por este backup (${dados.registros.length} registros)?`)) return;
    estado = dados;
    salvar();
    desenharTudo();
    $("msg-dados").textContent = "Backup importado.";
  } catch (erro) {
    $("msg-dados").textContent = `Não consegui importar: ${erro.message}.`;
  }
});

desenharTudo();
