const $ = (s) => document.querySelector(s),
  K = "atendimentos-v1";
let db = { proc: [], at: [] },
  tab = "Dashboard",
  mes = "";
try {
  db = JSON.parse(localStorage.getItem(K)) || db;
} catch (e) {}
db.gastos = db.gastos || [];
db.cats = db.cats || [];
["gesturestart", "dblclick"].forEach((t) =>
  document.addEventListener(t, (e) => e.preventDefault(), {
    passive: false,
  }),
);
document.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false },
);
function save() {
  try {
    localStorage.setItem(K, JSON.stringify(db));
  } catch (e) {
    setTimeout(() =>
      abre(
        "<p>Não foi possível salvar neste navegador.</p><button onclick=\"$('#dlg').close()\">Entendi</button>",
      ),
    );
  }
  $("#dlg").close();
  render();
}
const R = (n) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (s) => {
  s = String(s).trim();
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  return Math.max(0, parseFloat(s) || 0);
};
const br = (n) =>
  n == null
    ? ""
    : n.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
document.addEventListener("input", (e) => {
  const i = e.target;
  if (i.name != "preco" && i.name != "valor") return;
  const d = i.value.replace(/\D/g, "").slice(0, 11);
  i.value = d ? br(d / 100) : "";
});
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => "&#" + c.charCodeAt(0) + ";");
const id = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const hoje = () => new Date().toLocaleDateString("sv");
const soma = (l, k) => l.reduce((t, x) => t + x[k], 0);
const linha = (t, v, s = "") =>
  `<div class="card"><span>${t}<small>${s}</small></span><b>${v}</b></div>`;
const verTudo = {};
// mostra só os 3 primeiros até tocar em "Ver mais"
const curta = (k, html, n) =>
  `<div class="${verTudo[k] ? "" : "curta"}">${html}</div>${n > 3 ? `<button type="button" class="alt add" onclick="verTudo.${k}=!verTudo.${k};render()">${verTudo[k] ? "Ver menos" : `Ver mais (${n - 3})`}</button>` : ""}`;
let fp = "",
  fc = "";
function barras(l, k, cor) {
  const o = {};
  l.forEach((x) => {
    const n = x[k];
    o[n] = o[n] || [0, 0];
    o[n][0] += x.valor;
    o[n][1]++;
  });
  const max = Math.max(1, ...Object.values(o).map((v) => v[0]));
  return (
    Object.entries(o)
      .sort((a, b) => b[1][0] - a[1][0])
      .map(
        ([n, v]) =>
          `<div class="bar"><div><em>${v[1]}</em><span><b>${esc(n)}</b></span><strong>${R(v[0])}</strong></div><i style="width:${(v[0] / max) * 100}%;background:${cor}"></i></div>`,
      )
      .join("") || "<p>Sem registros neste período.</p>"
  );
}
const sel = (todos, nomes, v, k) =>
  `<select aria-label="${todos}" onchange="${k}=this.value;render()"><option value="">${todos}</option>${[...new Set(nomes)].map((n) => `<option ${n == v ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
const mini = (t, v) => `<div class="box"><small>${t}</small><b>${v}</b></div>`;
const atual = () => mes || hoje().slice(0, 7);
let modo = "mes",
  de = "",
  ate = "";
const dentro = (x) =>
  modo == "tudo" ||
  (modo == "datas"
    ? x.data >= de && x.data <= ate
    : x.data.startsWith(atual()));
const dia = (d) => d.split("-").reverse().join("/");
const nomeTotal = (t) =>
  t + { mes: " do mês", datas: " do período", tudo: " geral" }[modo];
const filtro = () => {
  const m = atual(),
    [t, sub] =
      modo == "tudo"
        ? ["Todo o período", "Todos os meses"]
        : modo == "datas"
          ? [dia(de), "até " + dia(ate)]
          : [
              new Date(m + "-15T12:00").toLocaleDateString("pt-BR", {
                month: "long",
              }),
              m.slice(0, 4),
            ];
  return `<button class="mes" onclick="periodo()"><b>${t}</b><small>${sub} ▾</small></button>`;
};
function periodo() {
  const [a, m] = atual().split("-"),
    y = +hoje().slice(0, 4),
    anos = [
      ...new Set([
        +a,
        ...Array.from({ length: 8 }, (_, i) => y + 1 - i),
        ...[...db.at, ...db.gastos].map((x) => +x.data.slice(0, 4)),
      ]),
    ].sort((a, b) => b - a);
  abre(
    `<form id="f"><h2>Escolher período</h2><label>Filtrar por<select name="t"><option value="mes">Um mês</option><option value="datas">De um dia até outro</option><option value="tudo">Todo o período</option></select></label><div id="pm"><label>Mês<select name="m">${Array.from({ length: 12 }, (_, i) => `<option value="${String(i + 1).padStart(2, "0")}" ${i + 1 == +m ? "selected" : ""}>${new Date(2000, i, 15).toLocaleDateString("pt-BR", { month: "long" })}</option>`).join("")}</select></label><label>Ano<select name="a">${anos.map((x) => `<option ${x == a ? "selected" : ""}>${x}</option>`).join("")}</select></label></div><div id="pd"><label>De<input type="date" name="de" value="${de || a + "-" + m + "-01"}"></label><label>Até<input type="date" name="ate" value="${ate || hoje()}"></label></div>${fim.replace("Salvar", "Ver período")}`,
  );
  const f = $("#f").elements,
    troca = () => {
      $("#pm").hidden = f.t.value != "mes";
      $("#pd").hidden = f.t.value != "datas";
      f.de.required = f.ate.required = f.t.value == "datas";
    };
  f.t.value = modo;
  f.t.onchange = troca;
  troca();
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    modo = f.t.value;
    mes = f.a.value + "-" + f.m.value;
    if (modo == "datas") {
      [de, ate] = [f.de.value, f.ate.value].sort();
    }
    $("#dlg").close();
    render();
  };
}
const mostra = (d) => {
  if (!dentro({ data: d })) {
    modo = "mes";
    mes = d.slice(0, 7);
  }
};
const itens = (a) => a.itens || [{ proc: a.proc, valor: a.valor }];
function painel() {
  const a = db.at.filter(dentro),
    g = db.gastos.filter(dentro),
    f = soma(a, "valor"),
    s = soma(g, "valor"),
    dias = new Set(a.map((x) => x.data)).size;
  const af = a
      .flatMap((x) => itens(x).map((p) => ({ ...p, id: x.id })))
      .filter((x) => !fp || x.proc == fp),
    gf = g.filter((x) => !fc || x.cat == fc);
  return `<div class="topo"><h1>Dashboard</h1><button class="alt" onclick="cores()">🎨 Cores</button></div>${filtro()}<div class="total">${nomeTotal("Lucro")}<b>${R(f - s)}</b></div><div class="grid">${mini("Faturamento", R(f))}${mini("Gastos", R(s))}${mini("Média de ganho por dia", R(dias ? f / dias : 0))}${mini("Margem média", f ? Math.round(((f - s) / f) * 100) + "%" : "0%")}</div>
<section><h2>Atendimentos</h2>${sel("Todos os procedimentos", [...db.proc.map((x) => x.nome), ...db.at.flatMap(itens).map((x) => x.proc)], fp, "fp")}${curta("at", barras(af, "proc", "var(--g)"), new Set(af.map((x) => x.proc)).size)}<p class="res"><span><small>Total de atendimentos</small><b class="n">${new Set(af.map((x) => x.id)).size}</b></span><b>${R(soma(af, "valor"))}</b></p></section>
<section><h2>Gastos</h2>${sel("Todas as despesas", [...db.cats.map((x) => x.nome), ...db.gastos.map((x) => x.cat)], fc, "fc")}${curta("gastos", barras(gf, "cat", "var(--red)"), new Set(gf.map((x) => x.cat)).size)}<p class="res"><span><small>Total de gastos</small><b class="n">${gf.length}</b></span><b>${R(soma(gf, "valor"))}</b></p></section>`;
}
const opcoes = (l, v) =>
  [...new Set(v ? [...l, v] : l)]
    .map((n) => `<option ${n == v ? "selected" : ""}>${esc(n)}</option>`)
    .join("");
function categoria(i) {
  const c = db.cats.find((x) => x.id == i) || {};
  abre(
    `<form id="f"><h2>${i ? "Editar" : "Nova"} despesa</h2><label>Nome<input name="nome" required value="${esc(c.nome || "")}"></label><label>Valor fixo (opcional)<input name="valor" inputmode="numeric" placeholder="0,00" value="${c.valor ? br(c.valor) : ""}"></label>${fim}`,
  );
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const n = e.target.elements.nome.value.trim(),
      valor = num(e.target.elements.valor.value);
    if (
      !n ||
      db.cats.some((x) => x !== c && x.nome.toLowerCase() == n.toLowerCase())
    )
      return;
    if (i) {
      db.gastos.forEach((g) => {
        if (g.cat == c.nome) g.cat = n;
      });
      if (fc == c.nome) fc = n;
      c.nome = n;
      c.valor = valor;
    } else db.cats.push({ id: id(), nome: n, valor });
    save();
  };
}
const fixo = (n) => {
  const c = db.cats.find((c) => c.nome == n);
  return c && c.valor ? br(c.valor) : "";
};
function gasto(i) {
  const g = db.gastos.find((x) => x.id == i) || {};
  if (!i && !db.cats.length) {
    tab = "Despesas";
    render();
    return categoria();
  }
  abre(
    `<form id="f"><h2>${i ? "Editar" : "Novo"} gasto</h2><label>Despesa<select name="cat">${opcoes(
      db.cats.map((c) => c.nome),
      g.cat,
    )}</select></label><label>Descrição (opcional)<input name="desc" value="${esc(g.desc || "")}"></label><label>Data<input name="data" type="date" required value="${g.data || hoje()}"></label><label>Valor<input name="valor" inputmode="numeric" placeholder="0,00" required value="${i ? br(g.valor) : fixo(db.cats[0].nome)}"></label>${fim}`,
  );
  const c = $("#f").elements;
  c.cat.onchange = () => (c.valor.value = fixo(c.cat.value));
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target.elements,
      n = {
        id: i || id(),
        cat: f.cat.value,
        desc: f.desc.value.trim(),
        data: f.data.value,
        valor: num(f.valor.value),
      };
    i ? Object.assign(g, n) : db.gastos.push(n);
    mostra(n.data);
    save();
  };
}
function porDia(l) {
  const at = l == "at";

  // Ordena atendimentos e gastos pela data mais recente
  const lista = (at ? db.at : db.gastos)
    .filter(dentro)
    .sort((a, b) => b.data.localeCompare(a.data));

  return (
    '<div class="dia">' +
    (lista
      .map((x) => {
        const extra = at ? x.cliente : x.desc;
        const mc = new Date(x.data + "T12:00")
          .toLocaleDateString("pt-BR", { month: "short" })
          .replace(".", "");

        const botoes = `<button class="alt" onclick="${at ? "atender" : "gasto"}('${x.id}')">Editar</button><button class="del" onclick="apaga(this,'${l}','${x.id}')">Excluir</button>`;

        const data = `<time datetime="${x.data}"><b>${x.data.slice(8)}</b>${mc}</time>`;

        if (at)
          return `<article class="at"><header><div><small>Cliente</small><p>${esc(extra || "Não informado")}</p></div>${data}</header><small>Procedimento</small><ul>${itens(
            x,
          )
            .map(
              (p) =>
                `<li><span>${esc(p.proc)}</span><span>${R(p.valor)}</span></li>`,
            )
            .join(
              "",
            )}</ul><div class="valor"><span>Total</span><strong>${R(x.valor)}</strong></div><footer>${botoes}</footer></article>`;

        return `<article><div class="info">${data}<span><b>${esc(x.cat)}</b>${extra ? `<small>${esc(extra)}</small>` : ""}</span><strong>${R(x.valor)}</strong></div><footer>${botoes}</footer></article>`;
      })
      .join("") ||
      `<p>Nenhum ${at ? "atendimento" : "gasto"} neste período.</p>`) +
    "</div>"
  );
}
function render() {
  let h;
  if (tab == "Dashboard") h = painel();
  else if (tab == "Gastos")
    h =
      `<h1>Gastos</h1>${filtro()}<div class="total">${nomeTotal("Total")}<b>${R(soma(db.gastos.filter(dentro), "valor"))}</b></div><button class="add" onclick="gasto()">Adicionar gasto</button>` +
      porDia("gastos");
  else if (tab == "Backup")
    h = `<h1>Backup</h1><section><h2>Exportar</h2><p>Baixe um arquivo JSON com procedimentos, atendimentos, gastos e despesas.</p><button class="add" onclick="exportar()">Exportar dados</button></section><section><h2>Importar</h2><p>Restaure um backup. Os dados atuais serão substituídos.</p><label class="imp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg><b>Escolher arquivo de backup</b><small>Formato JSON</small><input type="file" accept=".json,application/json" onchange="importar(this)"></label></section><section class="perigo"><h2>Apagar todos os dados</h2><p>Atenção: isso apaga procedimentos, atendimentos, gastos e despesas.</p><p>Não é possível desfazer. Exporte um backup antes.</p><button class="add" onclick="zerar()">Apagar todos os dados</button></section>`;
  else if (tab == "Despesas") {
    h =
      `<h1>Despesas</h1><button class="add" onclick="categoria()">Nova despesa</button><div class="dia">` +
      (db.cats
        .map(
          (c) =>
            `<article><div class="info"><span><b>${esc(c.nome)}</b></span>${c.valor ? `<strong>${R(c.valor)}</strong>` : ""}</div><footer><button class="alt" onclick="categoria('${c.id}')">Editar</button><button class="del" onclick="apaga(this,'cats','${c.id}')">Excluir</button></footer></article>`,
        )
        .join("") ||
        "<p>Crie sua primeira despesa, como Material ou Aluguel.</p>") +
      "</div>";
  } else if (tab == "Atendimentos") {
    const mes = db.at.filter(dentro);
    h =
      `<h1>Atendimentos</h1>${filtro()}<div class="total">${nomeTotal("Total")}<b>${R(mes.reduce((t, a) => t + a.valor, 0))}</b></div><button class="add" onclick="atender()">Adicionar atendimento</button>` +
      porDia("at");
  } else {
    h =
      `<h1>Procedimentos</h1><button class="add" onclick="proc()">Novo procedimento</button><div class="dia">` +
      (db.proc
        .map(
          (p) =>
            `<article><div class="info"><span><b>${esc(p.nome)}</b></span><strong>${R(p.preco)}</strong></div><footer><button class="alt" onclick="proc('${p.id}')">Editar</button><button class="del" onclick="apaga(this,'proc','${p.id}')">Excluir</button></footer></article>`,
        )
        .join("") || "<p>Cadastre seu primeiro procedimento.</p>") +
      "</div>";
  }
  $("#app").innerHTML = h;
  const IC = {
    Dashboard: "M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z",
    Atendimentos: "M5 5h14v16H5zM9 3h6v4H9zM9 14l2 2 4-4",
    Procedimentos: "M4 8l8-5 8 5v8l-8 5-8-5zM4 8l8 5 8-5M12 13v8",
    Gastos: "M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM8 8h8M8 12h8",
    Despesas: "M3 3h8l10 10-8 8L3 11zM7.5 7.5h.01",
    Backup: "M12 3v12M7 10l5 5 5-5M4 21h16",
  };
  $("#nav").innerHTML = Object.keys(IC)
    .map(
      (t) =>
        `<button ${t == tab ? 'aria-current="page"' : ""} onclick="tab='${t}';mes='';modo='mes';de=ate='';render();scrollTo(0,0)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[t]}"/></svg>${t}</button>`,
    )
    .join("");
}
function apaga(b, l, i) {
  if (!b.dataset.ok) {
    b.dataset.ok = 1;
    b.textContent = "Confirmar?";
    return;
  }
  db[l] = db[l].filter((x) => x.id != i);
  save();
}
let rolagem = null;
function trava() {
  if (rolagem != null) return;
  rolagem = scrollY;
  const b = document.body.style;
  b.top = document.body.getBoundingClientRect().top + "px";
  b.position = "fixed";
  b.width = "100%";
}
$("#dlg").addEventListener("close", () => {
  if ($("#dlg").open || rolagem == null) return;
  document.body.style.cssText = "";
  scrollTo(0, rolagem);
  rolagem = null;
});
function abre(h) {
  trava();
  $("#dlg").innerHTML = h;
  $("#dlg").showModal();
  $("#dlg").focus();
}
const fim =
  '<div class="acts"><button>Salvar</button><button type="button" class="alt" onclick="$(\'#dlg\').close()">Cancelar</button></div></form>';
function proc(i) {
  const p = db.proc.find((x) => x.id == i) || {};
  abre(
    `<form id="f"><h2>${i ? "Editar" : "Novo"} procedimento</h2><label>Nome<input name="nome" required value="${esc(p.nome || "")}"></label><label>Preço<input name="preco" inputmode="numeric" placeholder="0,00" required value="${br(p.preco)}"></label>${fim}`,
  );
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target.elements,
      n = {
        id: i || id(),
        nome: f.nome.value.trim(),
        preco: num(f.preco.value),
      };
    if (i) {
      db.at.forEach((a) => {
        if (a.itens) {
          a.itens.forEach((x) => {
            if (x.proc == p.nome) x.proc = n.nome;
          });
          a.proc = a.itens.map((x) => x.proc).join(" + ");
        } else if (a.proc == p.nome) a.proc = n.nome;
      });
      if (fp == p.nome) fp = n.nome;
      Object.assign(p, n);
    } else db.proc.push(n);
    save();
  };
}
function atender(i) {
  const a = db.at.find((x) => x.id == i) || {};
  if (!i && !db.proc.length) {
    tab = "Procedimentos";
    render();
    return proc();
  }
  const preco = (n) => br((db.proc.find((p) => p.nome == n) || {}).preco);
  const nomes = db.proc.map((p) => p.nome),
    linhaProc = (x) =>
      `<div class="item"><label>Procedimento<select name="p">${opcoes(nomes, x.proc)}</select></label><label>Valor<input name="valor" inputmode="numeric" placeholder="0,00" required value="${x.valor}"></label><button type="button" class="del tira">Remover</button></div>`,
    novoItem = () => ({ proc: nomes[0], valor: preco(nomes[0]) });
  abre(
    `<form id="f"><h2>${i ? "Editar" : "Novo"} atendimento</h2><label>Cliente<input name="cliente" value="${esc(a.cliente || "")}"></label><label>Data<input name="data" type="date" required value="${a.data || hoje()}"></label><div id="itens">${(i ? itens(a).map((x) => ({ proc: x.proc, valor: br(x.valor) })) : [novoItem()]).map(linhaProc).join("")}</div><button type="button" class="alt add" id="mais">+ Adicionar procedimento</button><p class="soma">Total <b id="tot"></b></p>${fim}`,
  );
  const f = $("#f"),
    linhas = () => [...f.querySelectorAll(".item")],
    ler = () =>
      linhas().map((l) => ({
        proc: l.querySelector("select").value,
        valor: num(l.querySelector("input").value),
      })),
    atualiza = () => {
      $("#tot").textContent = R(soma(ler(), "valor"));
      linhas().forEach(
        (l) => (l.querySelector(".tira").hidden = linhas().length < 2),
      );
    };
  $("#mais").onclick = () => {
    $("#itens").insertAdjacentHTML("beforeend", linhaProc(novoItem()));
    atualiza();
    linhas().at(-1).scrollIntoView({ block: "nearest" });
  };
  f.onclick = (e) => {
    if (!e.target.classList.contains("tira")) return;
    e.target.closest(".item").remove();
    atualiza();
  };
  f.onchange = (e) => {
    if (e.target.name == "p")
      e.target.closest(".item").querySelector("input").value = preco(
        e.target.value,
      );
    atualiza();
  };
  // espera a máscara de moeda formatar o valor
  f.oninput = () => setTimeout(atualiza);
  atualiza();
  f.onsubmit = (e) => {
    e.preventDefault();
    const l = ler(),
      n = {
        id: i || id(),
        proc: l.map((x) => x.proc).join(" + "),
        itens: l,
        cliente: f.elements.cliente.value.trim(),
        data: f.elements.data.value,
        valor: soma(l, "valor"),
      };
    i ? Object.assign(a, n) : db.at.push(n);
    mostra(n.data);
    save();
  };
}
const baixar = window.claude && claude.use ? claude.use("downloads") : null;
const aviso = (t) =>
  abre(`<p>${esc(t)}</p><button onclick="$('#dlg').close()">Entendi</button>`);
async function exportar() {
  const filename = "backup-financas-" + hoje() + ".json",
    data = JSON.stringify(db, null, 2);
  try {
    if (baixar) {
      const d = await baixar;
      if (!d) return aviso("Não é possível baixar arquivos nesta tela.");
      await d.save({ filename, data });
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([data], { type: "application/json" }),
      );
      a.download = filename;
      a.click();
    }
  } catch (e) {
    aviso("O backup não foi salvo.");
  }
}
function valida(d) {
  const txt = (v) => typeof v == "string",
    ok = {
      proc: (x) => txt(x.nome) && x.preco >= 0,
      at: (x) =>
        txt(x.proc) &&
        x.valor >= 0 &&
        (x.itens === undefined ||
          (Array.isArray(x.itens) &&
            x.itens.every(
              (p) =>
                p && txt(p.proc) && typeof p.valor == "number" && p.valor >= 0,
            ))),
      gastos: (x) => txt(x.cat) && x.valor >= 0,
      cats: (x) => txt(x.nome),
    };
  for (const k in ok) {
    if (
      !Array.isArray(d[k]) ||
      !d[k].every(
        (x) =>
          x &&
          /^[a-z0-9]+$/i.test(x.id) &&
          ok[k](x) &&
          ((k != "at" && k != "gastos") ||
            /^\d{4}-\d{2}-\d{2}$/.test(x.data)) &&
          ["preco", "valor"].every(
            (n) => x[n] === undefined || typeof x[n] == "number",
          ),
      )
    )
      throw 0;
  }
  return { proc: d.proc, at: d.at, gastos: d.gastos, cats: d.cats };
}
let novo;
function zerar() {
  abre(
    `<div class="perigo"><h2>Apagar tudo?</h2><p>Todos os seus dados serão apagados para sempre.</p><div class="acts"><button onclick="db={proc:[],at:[],gastos:[],cats:[]};fp=fc='';save()">Sim, apagar tudo</button><button class="alt" onclick="$('#dlg').close()">Cancelar</button></div></div>`,
  );
}
async function importar(i) {
  const f = i.files[0];
  if (!f) return;
  try {
    novo = valida(JSON.parse(await f.text()));
    abre(
      `<h2>Importar backup?</h2><p>${novo.at.length} atendimentos, ${novo.gastos.length} gastos, ${novo.proc.length} procedimentos e ${novo.cats.length} despesas. Os dados atuais serão substituídos.</p><div class="acts"><button onclick="db=novo;save()">Substituir dados</button><button class="alt" onclick="$('#dlg').close()">Cancelar</button></div>`,
    );
  } catch (e) {
    aviso("Este arquivo não é um backup válido deste app.");
  }
  i.value = "";
}
const CORES = {
  Verde: ["#0b6e4f", "#4cc795"],
  Azul: ["#1a5fb4", "#78aeed"],
  Roxo: ["#6b3fa0", "#c3a0ee"],
  Rosa: ["#b4286a", "#f58cbc"],
  Vinho: ["#8c2338", "#ee8fa0"],
  Laranja: ["#a64d00", "#ffa04d"],
  Turquesa: ["#00707a", "#4fd0d8"],
  Grafite: ["#343a40", "#c5ccd3"],
};
let cor = "Verde";
try {
  cor = localStorage.getItem(K + "-cor") || cor;
} catch (e) {}
function pinta(n) {
  if (!CORES[n]) n = "Verde";
  cor = n;
  const s = document.documentElement.style;
  s.setProperty("--l", CORES[n][0]);
  s.setProperty("--d", CORES[n][1]);
  try {
    localStorage.setItem(K + "-cor", n);
  } catch (e) {}
}
function cores() {
  abre(
    `<h2>Cor do app</h2><div class="grid">${Object.entries(CORES)
      .map(
        ([n, c]) =>
          `<button class="cor" style="background:${c[0]}" aria-pressed="${n == cor}" onclick="pinta('${n}');$('#dlg').close()">${n == cor ? "✓ " : ""}${n}</button>`,
      )
      .join(
        "",
      )}</div><div class="acts"><button class="alt" onclick="$('#dlg').close()">Fechar</button></div>`,
  );
}
pinta(cor);
render();

// botão de tema claro/escuro
{
  const raiz = document.documentElement,
    bt = document.querySelector("#tema"),
    escuro = () =>
      raiz.dataset.theme
        ? raiz.dataset.theme == "dark"
        : matchMedia("(prefers-color-scheme: dark)").matches,
    icone = () => {
      bt.textContent = escuro() ? "☀️" : "🌙";
      bt.setAttribute(
        "aria-label",
        escuro() ? "Usar tema claro" : "Usar tema escuro",
      );
    };
  try {
    const t = localStorage.getItem("tema");
    if (t) raiz.dataset.theme = t;
  } catch {}
  bt.onclick = () => {
    raiz.dataset.theme = escuro() ? "light" : "dark";
    try {
      localStorage.setItem("tema", raiz.dataset.theme);
    } catch {}
    icone();
  };
  icone();
}
