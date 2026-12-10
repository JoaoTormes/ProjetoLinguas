// Telas e ações do site. Desde a fase 2 os dados vêm da API (api/main.py),
// que guarda tudo no SQLite e calcula o streak em Python.

const NOMES_MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// ---------- Estado da tela ----------

let estado = { idiomas: [], atividades: [], registros: [] };
let streak = { atual: 0, recorde: 0, total: 0, estudou_hoje: false };
let hoje = chaveData(new Date());   // trocado pela data do servidor ao carregar
let diaSelecionado = hoje;
let mesVisivel = deChave(hoje.slice(0, 8) + "01");
let idiomaAtual = null;              // id numérico do idioma da aba aberta
let ocupado = false;                 // evita cliques repetidos enquanto a API responde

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

// ---------- Conversa com a API ----------

// Chama a API e devolve o JSON. Se a resposta for erro, lança um Error com a mensagem dela.
async function api(caminho, opcoes = {}) {
  const resposta = await fetch("/api" + caminho, { headers: { "Content-Type": "application/json" }, ...opcoes });
  if (resposta.status === 204) return null;
  const corpo = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const detalhe = corpo && corpo.detail;
    throw new Error(typeof detalhe === "string" ? detalhe : `a API respondeu ${resposta.status}`);
  }
  return corpo;
}

const enviar = (metodo, corpo) => ({ method: metodo, body: JSON.stringify(corpo) });

async function carregarTudo() {
  const [idiomas, atividades, registros, s] = await Promise.all([
    api("/idiomas"), api("/atividades"), api("/registros"), api("/streak"),
  ]);
  estado = { idiomas, atividades, registros };
  streak = s;
  hoje = s.hoje;
}

function mostrarErro(erro) {
  console.error(erro);
  $("aviso-streak").textContent = location.protocol === "file:"
    ? "Abra o site pelo servidor: rode a API e acesse http://localhost:8000"
    : `Algo deu errado: ${erro.message}`;
}

// Roda uma ação (salvar algo na API), depois recarrega tudo e redesenha.
async function agir(acao) {
  if (ocupado) return;
  ocupado = true;
  try {
    await acao();
    await carregarTudo();
    desenharTudo();
  } catch (erro) {
    mostrarErro(erro);
    desenharTudo();  // volta a tela ao que está salvo
  } finally {
    ocupado = false;
  }
}

// ---------- Desenho da tela ----------

function desenharNumeros() {
  $("n-atual").textContent = streak.atual;
  $("n-recorde").textContent = streak.recorde;
  $("n-total").textContent = streak.total;
  let aviso = "";
  if (!streak.estudou_hoje && streak.atual > 0) aviso = `Falta estudar hoje para o streak virar ${streak.atual + 1}.`;
  else if (streak.estudou_hoje) aviso = "Hoje já está carimbado.";
  else if (estado.idiomas.length === 0) aviso = "Comece adicionando um idioma lá embaixo.";
  $("aviso-streak").textContent = aviso;
}

function desenharCalendario() {
  const ano = mesVisivel.getFullYear();
  const mes = mesVisivel.getMonth();
  $("mes-titulo").textContent = `${NOMES_MESES[mes]} ${ano}`;

  const vaziosAntes = (new Date(ano, mes, 1).getDay() + 6) % 7; // semana começa na segunda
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
  $("mes-seguinte").disabled = chaveData(new Date(ano, mes + 1, 1)) > hoje;
}

function desenharChecklist() {
  const [a, m, d] = diaSelecionado.split("-");
  $("check-titulo").textContent = diaSelecionado === hoje ? "Checklist de hoje" : `Checklist de ${d}/${m}/${a}`;

  const ativos = idiomasAtivos();
  if (!ativos.some(i => i.id === idiomaAtual)) idiomaAtual = ativos[0]?.id ?? null;

  if (idiomaAtual === null) {
    $("abas").innerHTML = "";
    $("checklist").innerHTML = `<li class="vazio-msg">Nenhum idioma ativo. Adicione um na seção Idiomas.</li>`;
    return;
  }

  $("abas").innerHTML = ativos.map(i => {
    const feitas = estado.registros.filter(r => r.data === diaSelecionado && r.idioma_id === i.id).length;
    return `<button type="button" class="aba" data-idioma="${i.id}" aria-pressed="${i.id === idiomaAtual}">
      <span class="bolinha" style="background:${esc(i.cor)}"></span>${esc(i.nome)} · ${feitas}/${estado.atividades.length}</button>`;
  }).join("");

  $("checklist").innerHTML = estado.atividades.map(at => {
    const reg = acharRegistro(diaSelecionado, idiomaAtual, at.id);
    const minutos = reg
      ? `<input class="minutos" type="number" min="0" max="600" placeholder="min" aria-label="Minutos em ${esc(at.nome)}"
           id="min-${at.id}" data-min="${reg.id}" value="${reg.minutos ?? ""}">`
      : "";
    return `<li class="item"><label for="at-${at.id}"><input type="checkbox" id="at-${at.id}" data-atividade="${at.id}" ${reg ? "checked" : ""}>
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
      <button type="button" class="botao secundario" data-alternar="${i.id}">${i.ativo ? "Arquivar" : "Reativar"}</button></li>`;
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
  idiomaAtual = Number(aba.dataset.idioma);
  desenharChecklist();
});

$("checklist").addEventListener("change", e => {
  const caixa = e.target.closest("[data-atividade]");
  if (caixa) {
    const atividadeId = Number(caixa.dataset.atividade);
    agir(async () => {
      if (caixa.checked) {
        await api("/registros", enviar("POST", { data: diaSelecionado, idioma_id: idiomaAtual, atividade_id: atividadeId }));
      } else {
        const reg = acharRegistro(diaSelecionado, idiomaAtual, atividadeId);
        if (reg) await api(`/registros/${reg.id}`, { method: "DELETE" });
      }
    });
    return;
  }
  const campo = e.target.closest("[data-min]");
  if (campo) {
    const valor = parseInt(campo.value, 10);
    const minutos = Number.isFinite(valor) && valor >= 0 ? Math.min(valor, 600) : null;
    agir(() => api(`/registros/${campo.dataset.min}`, enviar("PATCH", { minutos })));
  }
});

$("form-idioma").addEventListener("submit", e => {
  e.preventDefault();
  const nome = $("idioma-nome").value.trim();
  if (!nome) return;
  agir(async () => {
    try {
      const novo = await api("/idiomas", enviar("POST", { nome, cor: $("idioma-cor").value }));
      idiomaAtual = novo.id;
      $("idioma-nome").value = "";
    } catch (erro) {
      $("idioma-nome").setCustomValidity(erro.message);  // ex.: "Esse idioma já existe."
      $("idioma-nome").reportValidity();
    }
  });
});
$("idioma-nome").addEventListener("input", e => e.target.setCustomValidity(""));

$("lista-idiomas").addEventListener("click", e => {
  const botao = e.target.closest("[data-alternar]");
  if (!botao) return;
  const idioma = idiomaPorId(Number(botao.dataset.alternar));
  // Arquivar não apaga os registros antigos.
  agir(() => api(`/idiomas/${idioma.id}`, enviar("PATCH", { ativo: !idioma.ativo })));
});

$("exportar").addEventListener("click", async () => {
  try {
    const dados = await api("/exportar");
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `linguas-backup-${hoje}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    $("msg-dados").textContent = `Backup exportado: ${dados.registros.length} registros.`;
  } catch (erro) {
    $("msg-dados").textContent = `Não consegui exportar: ${erro.message}.`;
  }
});

$("importar").addEventListener("change", async e => {
  const arquivo = e.target.files[0];
  e.target.value = ""; // permite importar o mesmo arquivo de novo
  if (!arquivo) return;
  try {
    const dados = JSON.parse(await arquivo.text());
    const qtd = Array.isArray(dados.registros) ? dados.registros.length : 0;
    if (!confirm(`Substituir TODOS os dados atuais por este backup (${qtd} registros)?`)) return;
    const r = await api("/importar", enviar("POST", dados));
    await carregarTudo();
    desenharTudo();
    $("msg-dados").textContent = `Backup importado: ${r.registros} registros` + (r.ignorados ? `, ${r.ignorados} ignorados.` : ".");
  } catch (erro) {
    $("msg-dados").textContent = `Não consegui importar: ${erro.message}.`;
  }
});

// ---------- Início ----------

(async () => {
  try {
    await carregarTudo();
    diaSelecionado = hoje;
    mesVisivel = deChave(hoje.slice(0, 8) + "01");
    desenharTudo();
  } catch (erro) {
    desenharTudo();
    mostrarErro(erro);
  }
})();
