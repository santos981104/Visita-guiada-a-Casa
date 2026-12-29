// Forma dos candeeiros. A posição e a luz estão em dados/candeeiros.js.

function candeeiro(c) {
  const [x, y, z] = c.pos,
    b = c.base || 0;
  if (c.tipo === 'teto')
    return [
      peca(cilindro(x, y, 2.55, 2.7, 0.006), 'preto'),
      peca(
        revolucao(
          x,
          y,
          [
            [0.225, 2.36],
            [0.225, 2.6],
            [0.22, 2.6],
            [0.22, 2.36],
            [0.225, 2.36],
          ],
          false,
        ),
        'abajur',
      ),
      peca(cilindro(x, y, 2.39, 2.4, 0.22), 'abajur'),
    ];
  if (c.tipo === 'pe' || c.tipo === 'mesa') {
    const pe = c.tipo === 'pe',
      r = pe ? 0.2 : 0.13,
      h = pe ? 0.3 : 0.2,
      z0 = z - h / 2;
    const suporte = pe
      ? [peca(cilindro(x, y, b, b + 0.02, 0.14), 'antracite'), peca(cilindro(x, y, b, z, 0.01), 'antracite')]
      : [
          peca(
            revolucao(
              x,
              y,
              [
                [0, 0],
                [0.06, 0],
                [0.075, 0.06],
                [0.07, 0.15],
                [0.03, 0.22],
                [0.01, 0.25],
                [0.01, 0.33],
                [0, 0.33],
              ].map(([a, v]) => [a, b + v]),
            ),
            'ceramica',
          ),
        ];
    return [
      ...suporte,
      peca(
        revolucao(
          x,
          y,
          [
            [r, z0],
            [r * 0.85, z0 + h],
            [r * 0.83, z0 + h],
            [r * 0.98, z0],
            [r, z0],
          ],
          false,
        ),
        'abajur',
      ),
    ];
  }
  if (c.tipo === 'chao')
    // luz para cima, a bater no teto
    return [
      peca(cilindro(x, y, 0, 0.02, 0.14), 'antracite'),
      peca(cilindro(x, y, 0, z, 0.012), 'antracite'),
      peca(
        revolucao(
          x,
          y,
          [
            [0, z - 0.06],
            [0.03, z - 0.06],
            [0.17, z + 0.03],
            [0.165, z + 0.035],
            [0.03, z - 0.045],
            [0, z - 0.045],
          ],
          false,
        ),
        'latao',
      ),
    ];
  if (c.tipo === 'espelho')
    return [
      peca(caixa(x + 0.03, x + 0.085, y - 0.4, y + 0.4, z - 0.02, z + 0.02), 'inox'),
      peca(caixa(x + 0.02, x + 0.03, y - 0.39, y + 0.39, z - 0.017, z + 0.017), 'abajur'),
    ];
  // leitura e foco: um cone virado para o alvo
  const d = normalizar(subtrair(c.alvo, c.pos)),
    M = multiplicar(translacao(x, y, z), rodarPara(d));
  const cone = transformar(
    revolucao(
      0,
      0,
      [
        [0, -0.09],
        [0.03, -0.09],
        [0.075, 0.03],
        [0.07, 0.03],
        [0.025, -0.08],
        [0, -0.08],
      ],
      false,
    ),
    M,
  );
  const pecas = [peca(cone, 'antracite')];
  if (c.tipo === 'leitura')
    pecas.push(
      peca(cilindro(x, y, b, b + 0.02, b ? 0.08 : 0.13), 'antracite'),
      peca(cilindro(x, y, b, z - 0.05, 0.009), 'antracite'),
    );
  return pecas;
}

// rotação que leva o eixo z para a direção d
function rodarPara(d) {
  const a = normalizar(externo(Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], d)),
    b = externo(d, a);
  return [...a, 0, ...b, 0, ...d, 0, 0, 0, 0, 1];
}
