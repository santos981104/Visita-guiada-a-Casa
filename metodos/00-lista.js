// Lista dos métodos que se podem escolher. Cada ficheiro desta pasta junta um grupo:
//   aula, titulo, texto
//   opcoes   id, nome, texto, formula; melhor: true na recomendada; glsl: o código do método
//   depende  (escolhas) => motivo, se nessas escolhas o grupo não tiver efeito
//   vazio    opção que fica quando o grupo não tem efeito

const METODOS = {};

const opcaoDe = (grupo, escolhas) => METODOS[grupo].opcoes.find((o) => o.id === escolhas[grupo]);

function escolhasRecomendadas() {
  const e = {};
  for (const g in METODOS) e[g] = METODOS[g].opcoes.find((o) => o.melhor).id;
  return e;
}

// Tira o que não tem efeito com as outras escolhas (por exemplo, sombras sem luz direta)
function acertarEscolhas(escolhas) {
  const e = { ...escolhas };
  for (const g in METODOS) if (METODOS[g].depende && METODOS[g].depende(e)) e[g] = METODOS[g].vazio;
  return e;
}
