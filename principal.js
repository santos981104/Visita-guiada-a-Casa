// Ponto de entrada: liga a página ao desenho

const $ = (s) => document.querySelector(s);
let aCorrer = false,
  passaODia = false,
  ultimo = 0;

function carregarCasa(escolhas) {
  $('#inicio').hidden = true;
  $('#espera').hidden = false;
  // um instante de espera, para o aviso aparecer antes de começar o trabalho pesado
  setTimeout(() => {
    try {
      aCorrer = false;
      limparCena();
      reporDados();
      estado.escolhas = escolhas;
      estado.selecionado = null;
      Object.assign(DETALHE, opcaoDe('malha', escolhas).detalhe);
      cena.objetos = construirCasa();
      prepararCena();
      irPara(estado.vista);
      mostrarPainel();
      mostrarCodigo();
      abrirAba('casa');
      aCorrer = true;
      $('#espera').hidden = true;
    } catch (erro) {
      $('#espera').innerHTML = '<p>Não foi possível desenhar a casa: ' + erro.message.split('\n')[0] + '</p>';
      throw erro;
    }
  }, 50);
}

function ciclo(agora) {
  const segundos = Math.min(0.1, (agora - ultimo) / 1000);
  ultimo = agora;
  if (aCorrer && $('#inicio').hidden) {
    andar(segundos);
    if (passaODia) {
      estado.hora = (estado.hora + 0.7 * segundos) % 24;
      cena.mudou = true;
      atualizarPainel();
    }
    desenhar(segundos);
  }
  requestAnimationFrame(ciclo);
}

// Posição do rato: em píxeis do canvas (y para cima) e entre -1 e 1
function posicaoDoRato(ev) {
  const r = gl.canvas.getBoundingClientRect(),
    x = (ev.clientX - r.left) / r.width,
    y = (r.bottom - ev.clientY) / r.height;
  return {
    pixel: [Math.floor(x * gl.canvas.width), Math.floor(y * gl.canvas.height)],
    ecra: [2 * x - 1, 2 * y - 1],
    t: ev.timeStamp,
  };
}

function escolherObjeto(ev) {
  estado.selecionado = objetoEm(...posicaoDoRato(ev).pixel);
  if (estado.selecionado && estado.selecionado.abre) abrirOuFechar(estado.selecionado);
  mostrarCodigo();
  if (estado.selecionado) abrirAba('codigo');
}

function deixarDeSelecionar() {
  estado.selecionado = null;
  mostrarCodigo();
  abrirAba('casa');
}

function ligarEventos() {
  const c = $('#canvas');
  let arrasto = null;
  c.onpointerdown = (ev) => {
    arrasto = { x: ev.clientX, y: ev.clientY, andou: 0 };
    // se o rato está em cima do objeto escolhido, arrastar move-o; senão, roda a vista
    // (os objetos pequenos agarram-se logo, sem os escolher antes)
    const rato = posicaoDoRato(ev),
      o = objetoEm(...rato.pixel);
    if (o && podeMover(o) && (o === estado.selecionado || o.solto)) arrasto.alvo = { o, rato };
    c.classList.toggle('mover', !!arrasto.alvo);
    c.setPointerCapture(ev.pointerId);
  };
  c.onpointermove = (ev) => {
    if (!arrasto) return;
    const dx = ev.clientX - arrasto.x,
      dy = ev.clientY - arrasto.y;
    Object.assign(arrasto, { x: ev.clientX, y: ev.clientY, andou: arrasto.andou + Math.abs(dx) + Math.abs(dy) });
    if (arrasto.alvo) {
      if (arrasto.andou < 5) return;
      const { o, rato } = arrasto.alvo;
      if (!arrasto.pegou) cena.pega = pegar(o, rato);
      arrasto.pegou = true;
      if (cena.pega) arrastar(cena.pega, posicaoDoRato(ev));
      return;
    }
    if (camara.modo === 'andar') {
      camara.olhar += dx * 0.2;
      camara.altura = limitar(camara.altura + dy * 0.2, -80, 80);
    } else {
      camara.rumo -= dx * 0.3;
      camara.inclinacao = limitar(camara.inclinacao + dy * 0.3, 3, 89);
    }
  };
  c.onpointerup = (ev) => {
    const pega = cena.pega;
    cena.pega = null;
    if (arrasto && arrasto.andou < 5) escolherObjeto(ev);
    else if (pega && pega.corpo) soltar(pega, ev.timeStamp);
    else if (pega && !pega.o.gato) largar(pega.o);
    arrasto = null;
    c.classList.remove('mover');
  };
  c.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      if (camara.modo === 'andar') camara.angulo = limitar(camara.angulo * Math.exp(ev.deltaY * 0.0005), 30, 90);
      else camara.distancia = limitar(camara.distancia * Math.exp(ev.deltaY * 0.001), 6, 150);
    },
    { passive: false },
  );

  addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && estado.selecionado) deixarDeSelecionar();
    if (/INPUT|SELECT/.test(ev.target.tagName) && ev.target.type !== 'range') return;
    // R e T servem para o objeto que se leva na mão ou, se não houver, para o escolhido
    const o = cena.pega ? cena.pega.o : estado.selecionado;
    if (ev.key.toLowerCase() === 'r') rodarObjeto(o);
    if (ev.key.toLowerCase() === 't') atirar(o);
    if (camara.modo === 'andar' && /^arrow/i.test(ev.key)) ev.preventDefault();
    teclas[ev.key.toLowerCase()] = true;
  });
  addEventListener('keyup', (ev) => {
    teclas[ev.key.toLowerCase()] = false;
  });
  addEventListener('blur', () => {
    for (const t in teclas) teclas[t] = false;
  });

  $('#hora').oninput = (ev) => {
    estado.hora = Math.min(23.99, Number(ev.target.value));
    cena.mudou = true;
    atualizarPainel();
  };
  $('#b-dia').onclick = () => {
    passaODia = !passaODia;
    $('#b-dia').textContent = passaODia ? '❚❚' : '▶';
  };
  $('#b-rodar').onclick = () => rodarObjeto(estado.selecionado);
  $('#b-atirar').onclick = () => atirar(estado.selecionado);
  $('#estore').oninput = (ev) => pedirEstore(Number(ev.target.value), estado.selecionado.vao);
  $('#b-largar').onclick = deixarDeSelecionar;
  $('#b-recomecar').onclick = () => mostrarMenu(estado.escolhas);
  $('#b-ajuda').onclick = () => mostrarAjuda(false);
  $('#painel nav').onclick = (ev) => {
    if (ev.target.dataset.aba) abrirAba(ev.target.dataset.aba);
  };
}

try {
  iniciarWebGL($('#canvas'));
  ligarEventos();
  mostrarAjuda(true);
  requestAnimationFrame(ciclo);
} catch (erro) {
  $('#inicio').innerHTML =
    `<div class="folha"><h1>Não foi possível abrir a casa</h1><p>${erro.message} Experimenta o Chrome, o Edge ou o Firefox com aceleração gráfica ligada.</p></div>`;
}
