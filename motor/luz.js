// Fontes de luz. As iluminâncias estão em milhares de lux.

// Posição do sol: algoritmo da NOAA. Devolve graus.
function posicaoDoSol(mes, dia, hora) {
  // de verão a hora legal está uma hora à frente (último domingo de março a último de outubro, em 2026)
  const verao = (mes > 3 && mes < 10) || (mes === 3 && dia >= 29) || (mes === 10 && dia < 25);
  const horaUTC = hora - (verao ? 1 : 0);
  const sen = (g) => Math.sin(g * RAD),
    cos = (g) => Math.cos(g * RAD);

  const seculos = (Date.UTC(2026, mes - 1, dia) / 86400000 + horaUTC / 24 - 10957.5) / 36525; // desde 1/1/2000 às 12h
  const L0 = 280.46646 + 36000.76983 * seculos; // longitude média
  const m = 357.52911 + 35999.05029 * seculos; // anomalia média
  const longitude =
    L0 + 1.914602 * sen(m) + 0.019993 * sen(2 * m) + 0.000289 * sen(3 * m) - 0.00569 - 0.00478 * sen(125.04 - 1934.136 * seculos);
  const eixo = 23.4393 - 0.013 * seculos; // inclinação da Terra
  const declinacao = Math.asin(sen(eixo) * sen(longitude)) / RAD;

  const y = Math.tan((eixo * RAD) / 2) ** 2,
    e = 0.016709;
  const equacaoDoTempo =
    (4 / RAD) *
    (y * sen(2 * L0) -
      2 * e * sen(m) +
      4 * e * y * sen(m) * cos(2 * L0) -
      ((y * y) / 2) * sen(4 * L0) -
      1.25 * e * e * sen(2 * m));
  const angulo = (horaUTC * 60 + equacaoDoTempo + 4 * LOCAL.longitude) / 4 - 180; // ângulo horário

  // vetor para o sol em (este, norte, cima)
  const f = LOCAL.latitude;
  const este = -cos(declinacao) * sen(angulo);
  const norte = sen(declinacao) * cos(f) - cos(declinacao) * sen(f) * cos(angulo);
  const cima = sen(f) * sen(declinacao) + cos(f) * cos(declinacao) * cos(angulo);
  return {
    altura: Math.asin(cima) / RAD,
    azimute: (Math.atan2(este, norte) / RAD + 360) % 360,
    direcao: aplicar(rotacaoZ(-LOCAL.rotacao), [este, norte, cima], 0),
  }; // nos eixos da casa
}

// Luz direta e luz do céu a uma dada hora
function luzDoDia({ mes, dia, hora, nuvens }) {
  const sol = posicaoDoSol(mes, dia, hora),
    n = nuvens,
    h = sol.altura;
  const luz = { sol, direcao: sol.direcao, deNoite: h < 0 };
  if (h > 0) {
    // quanto mais baixo o sol, mais ar a luz atravessa; o azul perde-se primeiro
    const ar = 1 / (Math.sin(h * RAD) + 0.5057 * (h + 6.08) ** -1.6364);
    const direta = [0.17, 0.21, 0.33].map((k) => 128 * Math.exp(-k * ar) * Math.min(1, h / 1.5));
    const vertical = Math.sin(h * RAD),
      ceu = 0.8 + 15.5 * Math.sqrt(vertical);
    // nuvens (Kasten e Czeplak): o total desce para G = G0 (1 - 0,75 n^3,4) e a direta fica com (1 - n)
    const total = (direta[1] * vertical + ceu) * (1 - 0.75 * n ** 3.4);
    luz.corSol = vezes(direta, 1 - n);
    luz.ceu = Math.max(0.5, total - luz.corSol[1] * vertical);
  } else {
    // à noite: lua cheia, do lado oposto ao sol, e o clarão da cidade
    luz.direcao = vezes(sol.direcao, -1);
    luz.corSol = vezes([0.8, 0.9, 1.1], 0.00025 * limitar(-h / 5, 0, 1) * (1 - n));
    luz.ceu = 0.8 * Math.exp(h * 0.95) + 0.0004 * (1 + 2 * n);
  }
  const quente = limitar(1 - h / 12, 0, 1) * limitar(1 + h / 8, 0, 1); // ao nascer e ao pôr do sol
  luz.quente = quente;
  luz.corCeu = [0.92 + 0.25 * quente, 0.99, 1.12 - 0.2 * quente].map((c) => c * luz.ceu);
  return luz;
}

// Cor aproximada de uma lâmpada pela temperatura
const COR_KELVIN = { 2700: [1.18, 0.96, 0.66], 3000: [1.14, 0.97, 0.72], 3500: [1.09, 0.98, 0.82], 4000: [1.05, 0.99, 0.9] };

// Luz que um candeeiro manda. Teto: para todos os lados. Foco: num cone.
function luzDoCandeeiro(c) {
  const cor = COR_KELVIN[c.K];
  if (c.tipo === 'teto') return { pos: c.pos, cor: vezes(cor, c.lm / (4 * Math.PI) / 1000), cone: [0, 0, -1, -2] };
  const cosseno = Math.cos(c.angulo * RAD),
    candelas = Math.min(c.lm, 700) / (2 * Math.PI * (1 - cosseno));
  return { pos: c.pos, cor: vezes(cor, candelas / 1000), cone: [...normalizar(subtrair(c.alvo, c.pos)), cosseno] };
}

// Janelas de uma divisão: área e para onde estão viradas
function janelasDe(sala) {
  const lista = [];
  for (const p of PAREDES)
    if (p.exterior)
      for (const v of p.vaos)
        if (v.tipo === 'janela') {
          const s = Math.sign(p.em),
            N = p.eixo === 'x' ? [0, s, 0] : [s, 0, 0],
            x = p.eixo === 'x' ? v.c : p.em - s * 0.4,
            y = p.eixo === 'x' ? p.em - s * 0.4 : v.c;
          if (salaEm(x, y) === sala.id) lista.push({ area: v.l * (v.z1 - v.z0), N, vao: v });
        }
  return lista;
}

// Luz ambiente de uma divisão: a que entra pelas janelas e a das lâmpadas, espalhada pelas
// superfícies. Com reflexões sucessivas soma-se ρ + ρ² + ... = ρ / (1 - ρ).
function ambienteDaSala(sala, luz, acesas, { vista }) {
  const [x0, x1, y0, y1] = sala.ret,
    a = x1 - x0,
    b = y1 - y0,
    H = PLANTA.peDireito;
  const superficie = 2 * a * b + 2 * (a + b) * H,
    rho = 0.5,
    volta = rho / (1 - rho) / superficie;
  // o que chega das outras divisões; sem teto entra também luz do céu por cima
  let E = vezes(luz.corCeu, vista === 'semTeto' ? 0.2 : 0.015);
  for (const j of janelasDe(sala)) {
    const aberto = 0.8 * (1 - (j.vao.descida || 0));
    E = somar(E, vezes(luz.corCeu, 0.5 * j.area * aberto * (1 / superficie + volta)));
    E = somar(E, vezes(luz.corSol, 0.55 * Math.max(0, interno(j.N, luz.direcao)) * j.area * aberto * volta));
  }
  if (acesas)
    for (const c of CANDEEIROS)
      if (c.sala === sala.id) E = somar(E, vezes(COR_KELVIN[c.K], (c.lm / 1000) * volta * (c.tipo === 'chao' ? 1.6 : 1)));
  return E;
}

// Estores automáticos: descem 70 % quando batem no vidro mais de 25 000 lux
function descidaDoEstore(N, luz) {
  return luz.corSol[1] * Math.max(0, interno(N, luz.direcao)) > 25 ? 0.7 : 0;
}

// Leva cada estore, aos poucos, até onde deve estar: o que o sol pede ou o que o utilizador pediu.
// Em cada vão, descida é a posição atual e pedido a que se escolheu à mão (0 = em cima, 1 = em baixo).
function moverEstores(segundos, luz) {
  for (const o of cena.objetos) {
    if (!o.estore) continue;
    const [p, v] = o.estore,
      s = Math.sign(p.em),
      N = p.eixo === 'x' ? [0, s, 0] : [s, 0, 0];
    if (estado.estores === 'auto') v.pedido = descidaDoEstore(N, luz);
    const falta = (v.pedido || 0) - (v.descida || 0);
    if (!falta && o.pronto) continue;
    v.descida = (v.descida || 0) + limitar(falta, -0.5 * segundos, 0.5 * segundos);
    o.M = matrizEstore(p, v, v.descida);
    o.pronto = cena.mudou = true;
  }
}
