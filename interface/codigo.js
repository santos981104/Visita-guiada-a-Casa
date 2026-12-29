// Painel "Código do objeto". O código mostrado é o que está mesmo a correr:
// o JavaScript vem das próprias funções e os shaders são os que foram compilados.

const FUNCOES = {
  face,
  caixa,
  caixaRedonda,
  revolucao,
  cilindro,
  esfera,
  transformar,
  rodar,
  frentes,
  pe,
  deRevolucao,
  torneira,
  trocoDeParede,
  altura,
  triangular,
  rodarPara,
  barraDaJanela,
  folhaDeCorrer,
};

// em que ficheiro está cada função
const FICHEIROS = {
  'geometria/malhas.js': [face, caixa, caixaRedonda, revolucao, cilindro, esfera, transformar, rodar],
  'geometria/moveis.js': [...Object.values(FUNCOES_MOVEIS), frentes, pe, torneira],
  'geometria/objetos.js': [...Object.values(FUNCOES_OBJETOS), deRevolucao],
  'geometria/candeeiros.js': [candeeiro, rodarPara],
  'geometria/gato.js': [gato, poseDoGato],
  'motor/passeio.js': [passearGato, destinoAoAcaso, caminhoAte, endireitar, semObstaculos],
  'motor/desenhar.js': [temSolNoChao],
  'motor/espelho.js': [planoDoEspelho, matrizDeReflexao, camaraRefletida],
  'geometria/exterior.js': [terreno, ruas, predio, altura, triangular],
  'motor/fisica.js': [moverCorpo, resolverContactos, saidaDaCaixa, chocar, estilhacar, dividirTriangulos, aplicarCorpo],
  'motor/mover.js': [levarNaMao, sitioPara, balanco, abrirOuFechar, moverVaos],
  'motor/luz.js': [descidaDoEstore, moverEstores],
};
const ficheiroDe = (f) => Object.keys(FICHEIROS).find((nome) => FICHEIROS[nome].includes(f)) || 'geometria/casa.js';

const PALAVRAS =
  'function|const|let|return|for|if|else|while|new|void|float|int|vec2|vec3|vec4|mat3|mat4|uniform|in|out|flat|layout|struct|sampler2D|precision|highp';

function colorir(codigo) {
  const seguro = codigo.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // comentários, textos, palavras da linguagem ou números
  const partes = new RegExp(`(//.*)|('[^'\\n]*')|\\b(${PALAVRAS})\\b|\\b(\\d+\\.?\\d*)\\b`, 'g');
  return seguro.replace(partes, (t, comentario, texto, palavra) => {
    const classe = comentario ? 'com' : texto ? 'tex' : palavra ? 'pal' : 'num';
    return `<span class="c-${classe}">${t}</span>`;
  });
}
const bloco = (codigo, ficheiro) =>
  (ficheiro ? `<p class="ficheiro">${ficheiro}</p>` : '') + `<pre>${colorir(codigo.trim())}</pre>`;

// Funções usadas por outra, para se ver tudo até aos triângulos
function funcoesUsadas(f, vistas = new Set()) {
  for (const nome in FUNCOES) {
    const g = FUNCOES[nome],
      usada = new RegExp('\\b' + nome + '\\(').test(String(f));
    if (g === f || vistas.has(g) || !usada) continue;
    vistas.add(g);
    funcoesUsadas(g, vistas);
  }
  return vistas;
}

function codigoDeConstrucao(o) {
  const escrever = (v) =>
    JSON.stringify(v, (k, x) => (k === 'contorno' && x.length > 12 ? [...x.slice(0, 12), '…'] : x)).replace(/"/g, "'");
  let s = `// chamada\n${o.funcao.name}(${o.medidas.map(escrever).join(', ')})`;
  if (o.corpo) {
    const n = (v) => +v.toFixed(2);
    s += `\n\n// colocação na casa: M = T(posição) · R · T(-centro)\nposição = [${o.corpo.pos.map(n).join(', ')}]\ncentro = [${o.corpo.centro.map(n).join(', ')}]`;
  } else if (o.movel) {
    const m = o.movel;
    s += `\n\n// colocação na casa: M = T · R\nM = multiplicar(translacao(${+m.x.toFixed(2)}, ${+m.y.toFixed(2)}, 0), rotacaoZ(${ANGULO_FRENTE[m.frente]}))`;
  }
  if (o.exterior)
    s +=
      '\n\n// dos eixos do terreno para os da casa: M = R · T\nM = multiplicar(rotacaoZ(-LOCAL.rotacao), translacao(-LOCAL.este, -LOCAL.norte, -altura))';
  let html = bloco(s) + bloco(String(o.funcao), ficheiroDe(o.funcao));
  if (o.gato)
    html +=
      '<p class="nota">Como se mexe</p>' +
      [poseDoGato, passearGato, destinoAoAcaso, caminhoAte, endireitar, temSolNoChao]
        .map((f) => bloco(String(f), ficheiroDe(f)))
        .join('');
  if (o.funcao === espelho)
    html +=
      '<p class="nota">Como reflete</p>' +
      [planoDoEspelho, matrizDeReflexao, camaraRefletida].map((f) => bloco(String(f), ficheiroDe(f))).join('') +
      bloco(FS_ESPELHO, ficheiroDe(planoDoEspelho));
  if (o.abre)
    html +=
      '<p class="nota">Como abre e fecha</p>' +
      [o.abre[1].tipo === 'janela' ? matrizDaFolhaDeCorrer : matrizDaFolha, suave, abrirOuFechar, moverVaos]
        .map((f) => bloco(String(f), ficheiroDe(f)))
        .join('');
  if (o.estore) html += [matrizEstore, moverEstores, descidaDoEstore].map((f) => bloco(String(f), ficheiroDe(f))).join('');
  if (o.corpo)
    html +=
      '<p class="nota">Como se pega, cai e bate</p>' +
      [
        levarNaMao,
        sitioPara,
        balanco,
        moverCorpo,
        resolverContactos,
        chocar,
        ...(o.corpo.vidro ? [estilhacar, dividirTriangulos] : []),
      ]
        .map((f) => bloco(String(f), ficheiroDe(f)))
        .join('');
  const usadas = [...funcoesUsadas(o.funcao)];
  if (usadas.length) html += '<p class="nota">Funções usadas</p>' + usadas.map((f) => bloco(String(f), ficheiroDe(f))).join('');
  return html;
}

function mostrarCodigo() {
  const o = estado.selecionado,
    e = estado.escolhas;
  $('#escolhido').hidden = !o;
  $('#b-rodar').hidden = !podeRodar(o);
  $('#b-atirar').hidden = !(o && o.corpo);
  $('#estore-daqui').hidden = !(o && o.vao);
  if (o && o.vao) $('#estore').value = o.vao.pedido || 0;
  atualizarPainel();
  if (!o) {
    $('#aba-codigo').innerHTML =
      '<h2>Nenhum objeto escolhido</h2><p class="nota">Clica num objeto da casa: um móvel, uma parede, uma janela, o chão, o gato…</p>';
    return;
  }
  const sala = SALAS.find((s) => s.id === o.sala),
    triangulos = o.pecas.reduce((s, p) => s + p.vao.n / 3, 0);
  const materiais = [...new Set(o.pecas.map((p) => p.material))];
  const grupos = ['reflexao', 'shading', 'sombras', 'ambiente', 'fresnel', 'texturas', 'relevo'];
  const usados = grupos.map((g) => `<tr><td>${METODOS[g].titulo}</td><td><b>${opcaoDe(g, e).nome}</b></td></tr>`).join('');
  const parte = (n, titulo, dentro, aberto) => `
    <details ${aberto ? 'open' : ''}>
      <summary><span class="numero">${n}</span>${titulo}</summary>
      <div>${dentro}</div>
    </details>`;
  $('#aba-codigo').innerHTML = `
    <p class="etiqueta">${sala ? sala.nome.toLowerCase() : o.exterior ? 'exterior' : 'casa'}</p>
    <h2>${o.nome}</h2>
    <p class="nota">${triangulos.toLocaleString('pt-PT')} triângulos, ${materiais.length} ${materiais.length === 1 ? 'material' : 'materiais'}</p>
    ${parte(1, 'Como é construído', codigoDeConstrucao(o), true)}
    ${parte(2, 'Métodos que lhe dão a cor', `<table class="lista">${usados}</table>`, true)}
    ${parte(3, 'Vertex shader', '<p class="nota">Corre uma vez por vértice.</p>' + bloco(shaderDeVertices(e), 'montado em motor/shaders.js'))}
    ${parte(4, 'Fragment shader', '<p class="nota">Corre uma vez por fragmento.</p>' + bloco(shaderDeFragmentos(e), 'montado em motor/shaders.js'))}
    ${parte(5, 'Valores do material', '<div id="valores"></div>', true)}`;
  mostrarValores(materiais, materiais[0]);
}

// Valores enviados ao shader. Mudam-se aqui e veem-se logo na casa.
function mostrarValores(materiais, nome) {
  const m = MATERIAIS[nome],
    e = estado.escolhas;
  const campos = [];
  if (e.reflexao === 'phong' || e.reflexao === 'blinn')
    campos.push(['ks', 'k<sub>s</sub>, força do reflexo', 0, 1, 0.01], ['n', 'n, expoente', 1, 200, 1]);
  if (e.reflexao === 'pbr' || e.fresnel !== 'sem') campos.push(['rug', 'Rugosidade', 0.05, 1, 0.01], ['metal', 'Metal', 0, 1, 0.05]);
  const opcoes = materiais.map((x) => `<option ${x === nome ? 'selected' : ''}>${x}</option>`).join('');
  const casas = (campo) => (campo === 'n' ? 0 : 2);
  const barra = ([c, texto, a, b, passo]) => `
    <label class="linha"><span>${texto}</span>
      <span><input type="range" data-campo="${c}" min="${a}" max="${b}" step="${passo}" value="${m[c]}"> <output>${virgula(m[c], casas(c))}</output></span>
    </label>`;
  $('#valores').innerHTML = `
    <label class="linha">Material <select id="material">${opcoes}</select></label>
    <label class="linha"><span>k<sub>d</sub>, cor</span> <input type="color" id="cor" value="${m.cor}"></label>
    ${campos.map(barra).join('')}
    <p class="nota">Mudam todos os objetos com este material. Estão em dados/materiais.js.</p>`;
  $('#material').onchange = (ev) => mostrarValores(materiais, ev.target.value);
  $('#cor').oninput = (ev) => {
    m.cor = ev.target.value;
    m.linear = corLinear(m.cor);
    cena.mudou = true; // também nos reflexos
  };
  for (const r of document.querySelectorAll('[data-campo]'))
    r.oninput = () => {
      m[r.dataset.campo] = Number(r.value);
      cena.mudou = true;
      r.nextElementSibling.textContent = virgula(m[r.dataset.campo], casas(r.dataset.campo));
    };
}
