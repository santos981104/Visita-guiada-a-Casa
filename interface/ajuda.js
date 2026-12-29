// Primeira página: o que se pode fazer, o que faz cada botão e as escolhas recomendadas

const PASSOS = [
  ['Escolher os métodos', 'Para cada matéria das aulas escolhe-se um método: projeção, reflexão, shading, sombras, texturas…'],
  ['Explorar a casa', 'A casa é desenhada só com esses métodos. Vê-se por fora, sem teto ou por dentro, a qualquer hora do dia.'],
  ['Ver o código', 'Um clique num objeto mostra o código que o constrói e o código que lhe dá a cor.'],
];

const BOTOES = [
  ['↺ Recomeçar', 'Volta à escolha dos métodos e carrega uma casa nova.'],
  ['? Ajuda', 'Abre esta página. A casa fica como está.'],
  ['▶', 'Faz passar o dia. A barra ao lado escolhe a hora.'],
  ['Exterior, Casa sem teto', 'Vista de fora. Arrastar roda, a roda do rato aproxima.'],
  ['Sala, Cozinha, Quartos…', 'Entra nessa divisão. Arrastar olha à volta, W A S D ou as setas andam.'],
  ['Dia', '21 de março, 21 de junho, 21 de dezembro ou outra data.'],
  ['Luzes', 'Automáticas (acendem ao pôr do sol), sempre ligadas ou desligadas.'],
  ['Nuvens', 'Tapam o sol e espalham a luz pelo céu.'],
  ['Exposição', 'Imagem mais clara ou mais escura, como numa máquina fotográfica.'],
  ['Estores', 'Automáticos, que descem quando bate muito sol no vidro, ou à mão. Um clique numa janela mostra a barra só dela.'],
  ['Portas e janelas', 'Um clique abre ou fecha. As portas rodam na dobradiça e as janelas correm. Só se passa pelas que estão abertas.'],
  ['Gato', 'Mostra ou esconde o gato. Passeia ao acaso pela casa e senta-se onde houver sol no chão.'],
  [
    'Pegar e pousar',
    'Arrastar um copo, uma jarra ou um livro pega nele e pousa-o onde o largares. Cadeiras, candeeiros, espelhos e móveis: primeiro um clique, depois arrastar.',
  ],
  ['➚ Atirar', 'Atira em frente o objeto escolhido (tecla T). Também dá largando-o com balanço. O que é de vidro parte-se.'],
  ['⟳ Rodar', 'Roda o objeto escolhido, se houver espaço. A tecla R faz o mesmo.'],
  ['Arrumar tudo', 'Volta a pôr as coisas no sítio, incluindo o que se partiu, sem mudar os métodos.'],
  ['✕ Deixar de selecionar', 'Aparece quando há um objeto escolhido. Tira as linhas verdes. A tecla Esc faz o mesmo.'],
  ['Código do objeto', 'O separador com o código e os valores do último objeto escolhido.'],
];

function mostrarAjuda(inicio) {
  const cartoes = (lista, numerar) =>
    lista
      .map(
        ([nome, texto], i) =>
          `<div class="cartao">${numerar ? `<span class="numero">${i + 1}</span>` : ''}<p><b>${nome}</b>${texto}</p></div>`,
      )
      .join('');
  const melhores = Object.values(METODOS)
    .map((m) => `<li>${m.titulo}: <b>${m.opcoes.find((o) => o.melhor).nome}</b></li>`)
    .join('');
  $('#inicio').hidden = false;
  $('#inicio').innerHTML = `
    <div class="folha">
      <div class="topo">
        <div>
          <p class="etiqueta">computação visual, 2026/2027</p>
          <h1>Visita guiada à Casa</h1>
          <p>A luz do sol e das lâmpadas numa casa junto ao campus da Universidade de Aveiro, com os métodos que quiseres.</p>
        </div>
        <img src="imagens/logo-ua.png" alt="Universidade de Aveiro">
      </div>
      <h2>Como funciona</h2>
      <div class="cartoes">${cartoes(PASSOS, true)}</div>
      <h2>O que faz cada botão</h2>
      <div class="cartoes">${cartoes(BOTOES)}</div>
      <h2>Escolhas recomendadas</h2>
      <div class="recomendados">São as que dão a imagem mais realista e já vêm marcadas no menu.<ul>${melhores}</ul></div>
    </div>
    <div class="rodape"><div>${
      inicio
        ? '<button id="b-recomendadas">Abrir com as recomendadas</button><button id="b-escolher" class="verde">Escolher os métodos</button>'
        : '<button id="b-voltar" class="verde">Voltar à casa</button>'
    }</div></div>`;
  $('#inicio').scrollTop = 0;
  if (inicio) {
    $('#b-recomendadas').onclick = () => carregarCasa(escolhasRecomendadas());
    $('#b-escolher').onclick = () => mostrarMenu(escolhasRecomendadas());
  } else
    $('#b-voltar').onclick = () => {
      $('#inicio').hidden = true;
    };
}
