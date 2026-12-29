// Painel "Casa": vista, dia, luz e métodos em uso

const DIAS = [
  [3, 21, '21 mar'],
  [6, 21, '21 jun'],
  [12, 21, '21 dez'],
];
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const horaTexto = (h) => {
  const m = Math.round(h * 60) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
const virgula = (v, casas = 2) => v.toFixed(casas).replace('.', ',');

function mostrarPainel() {
  const e = estado.escolhas;
  const linhaDoMetodo = (g) => {
    const o = opcaoDe(g, e),
      formula = o.formula ? `<br><span class="formula">${indices(o.formula)}</span>` : '';
    return `<tr><td>${METODOS[g].titulo}</td><td><b>${o.nome}</b>${formula}</td></tr>`;
  };
  $('#aba-casa').innerHTML = `
    <h3>Ver</h3>
    <div class="grelha" id="vistas">${Object.entries(VISTAS)
      .map(([id, v]) => `<button data-vista="${id}">${v.nome}</button>`)
      .join('')}</div>
    <h3>Dia</h3>
    <div class="grelha tres" id="dias">${DIAS.map(([m, d, nome]) => `<button data-dia="${m}-${d}">${nome}</button>`).join('')}</div>
    <label class="linha">Outra data <input id="data" type="date" min="2026-01-01" max="2026-12-31"></label>
    <h3>Luz</h3>
    <div class="grelha tres" id="luzes">
      <button data-luzes="auto">Automáticas</button><button data-luzes="sim">Ligadas</button><button data-luzes="nao">Desligadas</button>
    </div>
    <label class="linha">Nuvens <input id="nuvens" type="range" min="0" max="1" step="0.05" value="${estado.nuvens}"></label>
    <label class="linha">Exposição <input id="ev" type="range" min="-3" max="3" step="0.1" value="${estado.ev}"></label>
    <table class="lista" id="valores-luz"></table>
    <h3>Estores</h3>
    <div class="grelha" id="estores">
      <button data-estores="auto">Automáticos</button><button data-estores="mao">À mão</button>
    </div>
    <label class="linha">Descer todos <input id="todos-estores" type="range" min="0" max="1" step="0.02" value="0"></label>
    <p class="nota">Automáticos: descem quando bate muito sol no vidro. Para um só, clica na janela.</p>
    <h3>Casa</h3>
    <label class="linha">Gato <input id="gato" type="checkbox" ${estado.gato ? 'checked' : ''}></label>
    <button id="b-arrumar" title="Volta a pôr tudo no sítio, incluindo o que se partiu">Arrumar tudo</button>
    <h3>Métodos em uso</h3>
    <table class="lista">${Object.keys(METODOS).map(linhaDoMetodo).join('')}</table>`;

  const mudar = (campo, valor) => {
    estado[campo] = valor;
    cena.mudou = true;
    atualizarPainel();
  };
  $('#vistas').onclick = (ev) => {
    const v = ev.target.dataset.vista;
    if (v) {
      irPara(v);
      mudar('vista', v);
    }
  };
  $('#dias').onclick = (ev) => {
    if (ev.target.dataset.dia) {
      const [m, d] = ev.target.dataset.dia.split('-').map(Number);
      estado.mes = m;
      mudar('dia', d);
    }
  };
  $('#data').onchange = (ev) => {
    const [, m, d] = ev.target.value.split('-').map(Number);
    if (d) {
      estado.mes = m;
      mudar('dia', d);
    }
  };
  $('#luzes').onclick = (ev) => {
    if (ev.target.dataset.luzes) mudar('luzes', ev.target.dataset.luzes);
  };
  for (const campo of ['nuvens', 'ev']) $('#' + campo).oninput = (ev) => mudar(campo, Number(ev.target.value));
  $('#gato').onchange = (ev) => mudar('gato', ev.target.checked);
  $('#estores').onclick = (ev) => {
    if (ev.target.dataset.estores) mudar('estores', ev.target.dataset.estores);
  };
  $('#todos-estores').oninput = (ev) => pedirEstore(Number(ev.target.value));
  $('#b-arrumar').onclick = () => carregarCasa(estado.escolhas);
  atualizarPainel();
}

// Descer ou subir à mão o estore de um vão ou, sem vão, todos
function pedirEstore(quanto, vao) {
  estado.estores = 'mao';
  for (const o of cena.objetos) if (o.estore && (!vao || o.vao === vao)) o.vao.pedido = quanto;
  atualizarPainel();
}

function atualizarPainel() {
  const luz = luzDoDia(estado),
    lux = (v) => (v * 1000 >= 100 ? (Math.round(v * 10) * 100).toLocaleString('pt-PT') : virgula(v * 1000, 1)) + ' lux';
  for (const b of document.querySelectorAll('[data-vista]')) b.classList.toggle('ativa', b.dataset.vista === estado.vista);
  for (const b of document.querySelectorAll('[data-dia]'))
    b.classList.toggle('ativa', b.dataset.dia === estado.mes + '-' + estado.dia);
  for (const b of document.querySelectorAll('[data-luzes]')) b.classList.toggle('ativa', b.dataset.luzes === estado.luzes);
  for (const b of document.querySelectorAll('[data-estores]')) b.classList.toggle('ativa', b.dataset.estores === estado.estores);
  $('#data').value = `2026-${String(estado.mes).padStart(2, '0')}-${String(estado.dia).padStart(2, '0')}`;
  $('#hora').value = estado.hora;
  $('#hora-texto').textContent = horaTexto(estado.hora);
  $('#relogio').textContent = `${estado.dia} de ${MESES[estado.mes - 1]}, ${horaTexto(estado.hora)}`;
  const o = estado.selecionado,
    vista = VISTAS[estado.vista].sala ? 'W A S D anda, arrastar olha' : 'Arrastar roda, a roda do rato aproxima';
  $('#dica').textContent =
    o && o.corpo
      ? 'Arrasta para pegar. Larga devagar para pousar, com balanço para atirar'
      : o && o.abre
        ? 'Um clique numa porta ou numa janela abre-a ou fecha-a'
        : podeMover(o)
        ? 'Arrasta o objeto escolhido para o mudar de sítio'
        : `${vista}, um clique escolhe um objeto`;
  $('#valores-luz').innerHTML = `<tr><td>Altura do sol</td><td>${virgula(luz.sol.altura, 1)}°</td></tr>
    <tr><td>${luz.deNoite ? 'Luar' : 'Sol'}</td><td>${lux(luz.corSol[1])}</td></tr><tr><td>Céu</td><td>${lux(luz.ceu)}</td></tr>`;
}

function abrirAba(nome) {
  for (const b of document.querySelectorAll('[data-aba]')) b.classList.toggle('ativa', b.dataset.aba === nome);
  $('#aba-casa').hidden = nome !== 'casa';
  $('#aba-codigo').hidden = nome !== 'codigo';
  $('#painel').classList.toggle('largo', nome === 'codigo');
}
