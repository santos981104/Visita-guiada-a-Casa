// Escolha de um método para cada matéria

// k_d passa a k com o d em baixo
const indices = (t) => t.replace(/\b([kLN])_(\w)\b/g, '$1<sub>$2</sub>');

function mostrarMenu(escolhas) {
  const e = { ...escolhas };
  const opcao = (grupo, o) => `
    <label class="opcao">
      <input type="radio" name="${grupo}" value="${o.id}" ${e[grupo] === o.id ? 'checked' : ''}>
      ${o.melhor ? '<em>recomendado</em>' : ''}<b>${o.nome}</b><span>${indices(o.texto)}</span>
      ${o.formula ? `<span class="formula">${indices(o.formula)}</span>` : ''}
    </label>`;
  const grupos = Object.entries(METODOS)
    .map(
      ([g, m], i) => `
    <fieldset class="grupo" id="grupo-${g}">
      <legend><span class="numero">${i + 1}</span><span><b>${m.titulo}</b> <small>${m.aula}. ${m.texto}</small></span></legend>
      <p class="aviso"></p>
      <div class="opcoes">${m.opcoes.map((o) => opcao(g, o)).join('')}</div>
    </fieldset>`,
    )
    .join('');

  $('#inicio').hidden = false;
  $('#inicio').innerHTML = `
    <div class="folha">
      <div class="topo">
        <div><p class="etiqueta">métodos</p><h1>Que métodos queres usar?</h1>
          <p>Escolhe um em cada matéria. A casa é desenhada só com o que escolheres.</p></div>
        <img src="imagens/logo-ua.png" alt="Universidade de Aveiro">
      </div>
      ${grupos}
    </div>
    <div class="rodape"><div>
      <button id="b-repor">Repor as recomendadas</button>
      <button id="b-carregar" class="verde">Carregar a casa</button>
    </div></div>`;
  $('#inicio').scrollTop = 0;

  // grupos sem efeito nas escolhas atuais ficam a cinzento e com o motivo
  const avisos = () => {
    for (const g in METODOS) {
      const motivo = METODOS[g].depende && METODOS[g].depende(acertarEscolhas(e));
      $('#grupo-' + g).classList.toggle('sem-efeito', !!motivo);
      $('#grupo-' + g + ' .aviso').textContent = motivo || '';
    }
  };
  avisos();
  $('#inicio').onchange = (ev) => {
    if (ev.target.name) {
      e[ev.target.name] = ev.target.value;
      avisos();
    }
  };
  $('#b-repor').onclick = () => mostrarMenu(escolhasRecomendadas());
  $('#b-carregar').onclick = () => carregarCasa(acertarEscolhas(e));
}
