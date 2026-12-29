# Guia do código

## Coordenadas

* Metros, com z para cima. O chão da casa está em z = 0 e a origem é o centro da casa.
* x acompanha a fachada comprida e y é perpendicular.
* Os eixos do mundo são os da casa. O terreno e os prédios vêm em (este, norte, altura) e são eles que rodam: `M = R · T`, em `geometria/exterior.js`. O sol roda da mesma maneira.

## Do ficheiro de dados ao triângulo

1. `dados/moveis.js` diz, por exemplo, que há uma `mesa` em (4.07, 4.73) com 1,6 por 0,9 m.
2. `mesa()`, em `geometria/moveis.js`, constrói-a à volta da origem com caixas e cilindros.
3. `caixa()` e `cilindro()`, em `geometria/malhas.js`, devolvem uma lista de números, 11 por vértice: posição, normal, coordenadas de textura e tangente.
4. `construirCasa()` junta a matriz que a leva para o sítio: `M = T · R`.
5. `criarVAO()`, em `motor/webgl.js`, manda os números para a placa gráfica.

Uma parede é feita de caixas entre os vãos. Cada triângulo fica associado à divisão para onde está virado, porque é ela que diz que lâmpadas e que luz ambiente recebe.

## Um método

Cada ficheiro de `metodos/` acrescenta um grupo a `METODOS`:

```js
METODOS.tom = {
  aula: 'Aula 10', titulo: 'Tone mapping', texto: '…',
  opcoes: [
    { id: 'reinhard', nome: 'Reinhard', texto: '…', formula: 'c / (1 + c)', glsl: `
vec3 tom(vec3 c) {
  return c / (c + vec3(1.0));
}` },
  ],
};
```

Todas as opções de um grupo definem a mesma função. `motor/shaders.js` copia para o shader só o texto da opção escolhida, por isso um método nunca leva código de outro.

Para acrescentar uma opção basta juntar um elemento à lista. O menu, o painel e o código mostrado atualizam-se sozinhos.

## Uma imagem

`desenhar()`, em `motor/desenhar.js`:

1. **Mapa de sombras do sol**, se a hora mudou ou se o gato se mexeu. Os dos candeeiros fazem-se ao carregar e quando se muda um móvel de sítio. À noite, o da divisão onde está o gato refaz-se em cada imagem.
2. **Espelho**, se houver um à vista: a mesma cena, vista pela câmara refletida, para uma textura.
3. **Reflexos**, se alguma coisa mudou: um mapa de cubo por imagem, até estarem todos feitos.
4. **Cena**, em HDR (`RGBA16F`), com 4 amostras por píxel: céu, objetos opacos e, no fim, os vidros com alpha blending.
5. **Bloom** e **luz média**.
6. **Exposição, tone mapping, gama e vinheta**.
7. **Filtro e segmentação**, se houver.
8. Linhas verdes do objeto escolhido.

A luz está em milhares de lux: cerca de 80 para o sol, 11 para o céu e 0,05 para uma sala à noite.

## Clicar num objeto

`objetoEm()` usa a leitura do ponto debaixo do rato, explicada mais abaixo.

O painel mostra o texto das próprias funções (`String(funcao)`) e os shaders que estão a correr.

## Os espelhos

Estão em `motor/espelho.js`. A imagem num espelho é a que veria uma câmara do outro lado do plano dele:

1. O plano vem da matriz do objeto: `N · p = d`, com N para fora do vidro.
2. A reflexão nesse plano é `p' = p - 2 (N · p - d) N`, que se escreve como uma matriz 4x4 (aula 4).
3. Com `view' = view · R` desenha-se a casa para a textura `reflexo`. O shader deita fora (`discard`) o que está atrás do espelho, senão a parede tapava tudo.
4. Na imagem normal, cada fragmento do vidro lê essa textura na sua posição no ecrã, e perde 10 % da luz.

Só se faz quando há um espelho à vista, porque obriga a desenhar a cena duas vezes. Com o shading "malha" não há reflexo.

## O reflexo de Fresnel

A fórmula está em `metodos/07-fresnel.js` e os mapas de cubo em `motor/reflexos.js`.

1. Há um cubo por divisão e um para o exterior. Cada um são seis imagens de 90 graus, desenhadas a partir do meio da divisão com `desenharCena()`.
2. Do cubo tiram-se cópias cada vez mais pequenas (mipmaps). Uma superfície rugosa lê uma cópia pequena e o reflexo fica desfocado.
3. No fragment shader, `F = F₀ + (1 − F₀)(1 − N·V)⁵` diz que parte da luz é refletida. Essa parte vem do cubo, na direção `reflect(-V, N)`. A parte ambiente é multiplicada por `1 − F`.
4. No vidro, F também diz quanto se deixa de ver através dele: `opaco = mix(alpha, 1, F)`.

Uma janela vista de dentro reflete a divisão; vista da rua, reflete a rua. Quem escolhe é `cuboDaPeca()`.

Quando a hora muda, refaz-se um cubo por imagem. Enquanto um cubo espera, o uniform `nivelCubo` acerta a força dele à luz nova. Sem isso, ao anoitecer a sala ficava com reflexos do dia.

## Saber o que está debaixo do rato

`lerPonto()`, em `motor/desenhar.js`, desenha a cena só para o píxel do rato, numa imagem de 1x1. Cada fragmento escreve a sua posição no mundo, o número do objeto e para que lado está virado. Serve para escolher um objeto e para saber onde pousar o que se leva na mão.

## Pegar, pousar e atirar

Está em `motor/mover.js`. Há dois tipos de objetos:

* **Leves** (copos, livros, cadeiras, candeeiros, espelhos, televisão). Em cada imagem, `levarNaMao()` lê o ponto debaixo do rato e `sitioPara()` calcula o centro do objeto para ele assentar aí. Se ficar metido noutro, `desencravar()` empurra-o para o lado mais perto. Ao largar, `balanco()` mede a velocidade do rato nos últimos 120 ms: devagar pousa, depressa atira.
* **Pesados** (sofá, camas, armários). Deslizam num plano horizontal. `cabeAqui()` compara o retângulo do móvel com a divisão e com os outros móveis. Se não couber, tenta só em x ou só em y.

## Física

Está em `motor/fisica.js`. Um corpo tem posição, rotação, velocidade `v` e velocidade angular `w`. A casa é uma lista de caixas alinhadas com os eixos, uma por peça. A cada passo:

1. `v` ganha a gravidade, `pos` avança `v · dt` e `R` roda `w · dt`, com a fórmula de Rodrigues. Um corpo rápido divide o passo, para nunca andar mais de 8 mm sem verificar.
2. Procuram-se os pontos do corpo que entraram numa caixa ou no chão. A normal é a da face mais perto.
3. Em cada ponto, `chocar()` calcula o impulso: `j = -(1 + e) (v · n) / (1 + |r × n|² / I)`, com `e` = 0,25 de ressalto. O atrito trava o que desliza, até 0,45 `j`.
4. Um corpo quase parado adormece e deixa de gastar contas. Acorda se lhe tocarem ou se tirarem o que o segura.

Se um corpo de vidro bate a mais de 2,4 m/s, `estilhacar()` divide a malha: escolhe pontos ao acaso e cada triângulo vai para o caco do ponto mais perto, como na atribuição do k-means (aula 11). Cada caco é um corpo novo.

## Estores

`moverEstores()`, em `motor/luz.js`, leva cada estore aos poucos até à posição pedida. No modo automático, quem pede é `descidaDoEstore()`: 70 % quando a luz do sol no vidro, `E = E_sol · max(0, N · L)`, passa de 25 000 lux. A luz ambiente da divisão diminui na mesma proporção.

O estore separa duas luzes muito diferentes: a rua tem milhares de lux e a sala fechada poucas centenas. Por isso a face de dentro usa a luz ambiente da divisão e as outras faces usam a do céu.

## O gato

Modelo hierárquico (aula 4). A matriz de cada parte multiplica a da parte onde está presa:

```
M_perna = M_corpo · T(anca) · R(passo)
M_pé    = M_perna · T(joelho) · R(dobra)
```

A fase do passo avança com a distância andada, para os pés não escorregarem.

O passeio está em `motor/passeio.js`:

1. Escolhe uma divisão ao acaso e um ponto livre dentro dela.
2. Encontra o caminho numa grelha de 10 cm, com propagação em largura, como o flood fill da aula 11. Depois tira os pontos a mais, para andar a direito.
3. Três vezes por segundo pergunta se há sol no chão. A resposta vem do mapa de sombras: 12 pontos à volta do gato, com o resultado escrito num píxel que se lê com `readPixels`. Se mais de metade tiver sol, senta-se entre 4 e 12 segundos.
4. Depois anda pelo menos 6 a 15 segundos antes de se voltar a sentar.

À noite, com muitas nuvens ou só com luz ambiente, não se senta, porque não há sol no chão. Com "Sem sombras" o sol chega a todo o lado e senta-se em qualquer sítio.

## Recomeçar

`limparCena()` apaga buffers, texturas, programas e framebuffers. `carregarCasa()` constrói tudo de novo com as escolhas novas.
