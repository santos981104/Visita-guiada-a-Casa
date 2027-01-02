# Visita guiada à Casa

Projeto de Computação Visual 2026/2027, Universidade de Aveiro
João Santos, Joana Mendes e Pedro Pereira

Uma casa junto ao campus da UA, em Santiago, vista ao longo do dia. Para cada matéria das aulas escolhe-se um método (Phong ou PBR, sombras duras ou suaves, Reinhard ou ACES) e a casa é desenhada só com esses métodos. Ao clicar num objeto aparece o código que o constrói e o código que lhe dá a cor.

![A sala, com os métodos recomendados](imagens/sala.jpg)

## Vídeo

[`video/Visita_guiada_a_Casa.mp4`](video/Visita_guiada_a_Casa.mp4) (5:56, narrado e com legendas, 90 MB) percorre a casa e mostra, em cada divisão, um método com o código, a equação e o efeito na imagem. Se o GitHub não o mostrar na página, é preciso descarregá-lo.

## Abrir

Há duas maneiras, no Chrome, no Edge ou no Firefox. Não é preciso instalar nada nem ter internet.

* **`Visita_guiada_a_Casa.html`**: tem tudo num só ficheiro. Abre sozinho em qualquer sítio.
* **`index.html`**: usa os ficheiros das pastas. Num zip, é preciso primeiro escolher "Extrair tudo".

Precisa de WebGL 2 e de aceleração gráfica ligada no browser.

## Usar

1. **Primeira página.** Explica cada botão e mostra as escolhas recomendadas. Dá para abrir logo com elas ou ir escolher.
2. **Métodos.** Um por matéria. Quando uma escolha deixa outra sem efeito (por exemplo, sombras só com luz ambiente), o grupo fica a cinzento e diz porquê.
3. **Casa.** Por fora, sem teto ou dentro de cada divisão.

| Controlo | O que faz |
|---|---|
| Arrastar | Roda a vista ou, dentro de casa, olha à volta |
| Roda do rato | Aproxima e afasta |
| W A S D ou setas | Anda dentro de casa |
| Clique num objeto | Mostra o código e os valores do material |
| Arrastar um copo, uma jarra, um livro | Pega nele. Larga-se devagar para o pousar e com balanço para o atirar |
| Arrastar o objeto escolhido | O mesmo com cadeiras, candeeiros, espelhos, televisão, móveis e o gato |
| ➚ Atirar, ou T | Atira em frente o objeto escolhido. O que é de vidro parte-se |
| ⟳ Rodar, ou R | Roda o objeto escolhido, se houver espaço |
| Clique numa janela | Mostra a barra que desce ou sobe o estore dela |
| ✕ Deixar de selecionar, ou Esc | Tira a seleção do objeto |
| ▶ e barra de baixo | Faz passar o dia ou escolhe a hora |
| ↺ Recomeçar | Volta à escolha dos métodos e carrega uma casa nova |
| ? Ajuda | Volta à explicação dos botões |

Os objetos leves pousam onde o rato estiver: em cima de uma mesa, numa prateleira, no chão. Se forem largados no ar, caem. Os móveis pesados (sofá, camas, armários) só deslizam pelo chão, não atravessam nada e levam o que têm em cima. Os espelhos e a televisão penduram-se em qualquer parede com espaço. São de vidro os copos, a garrafa, as jarras transparentes, os espelhos e o ecrã da televisão. Partem-se com uma pancada a mais de 2,4 m/s, como uma queda de 30 cm.

Os estores, no painel, podem ser automáticos (descem quando batem no vidro mais de 25 000 lux) ou à mão, todos ou um de cada vez. "Arrumar tudo" volta a pôr as coisas no sítio, incluindo o que se partiu.

No painel da direita estão também o dia do ano, as luzes, as nuvens, a exposição e o gato, que passeia ao acaso pela casa e se senta onde houver sol no chão. À noite faz sombra com cada candeeiro da divisão.

## Métodos

A escolha recomendada está a negrito.

| Matéria | Aula | Opções | Ficheiro |
|---|---|---|---|
| Projeção | 5 | **perspetiva**, ortográfica | `metodos/05-projecao.js` |
| Modelo de reflexão | 6 e 7 | ambiente, difusa, Phong, Blinn-Phong, **PBR** | `metodos/06-reflexao.js` |
| Shading | 6 | malha, flat, Gouraud, **Phong** | `metodos/06-shading.js` |
| Sombras | 5, 6 e 10 | sem, duras, **suaves** | `metodos/06-sombras.js` |
| Luz ambiente | 7 | constante, **com oclusão** | `metodos/07-ambiente.js` |
| Reflexo de Fresnel | 7 | sem, igual de todos os lados, **Fresnel (Schlick)** | `metodos/07-fresnel.js` |
| Texturas | 7 | cor lisa, texel mais perto, bilinear, **mipmaps** | `metodos/07-texturas.js` |
| Relevo | 8 | liso, **mapa de normais** | `metodos/08-relevo.js` |
| Densidade da malha | 8 | poucos, média, **muitos triângulos** | `metodos/08-malha.js` |
| Adaptação à luz | 2 | fixa, **automática** | `metodos/10-exposicao.js` |
| Tone mapping | 10 | sem curva, Reinhard, **ACES** | `metodos/10-tonemapping.js` |
| Pós-processamento | 10 | nenhum, vinheta, **bloom**, os dois | `metodos/10-efeitos.js` |
| Processamento de imagem | 9 | **nenhum**, cinzento, média, nitidez, Sobel | `metodos/09-filtros.js` |
| Segmentação | 11 | **nenhuma**, Otsu, Otsu e abertura, k-means | `metodos/11-segmentacao.js` |

A mesma janela às 21h, nas três opções do reflexo de Fresnel: sem reflexo, igual de todos os lados e Schlick. Na última, o reflexo aumenta para a direita, onde o vidro é visto de lado.

![Uma janela à noite com as três opções do reflexo](imagens/fresnel.jpg)

As matrizes, a hierarquia do gato e a reflexão dos espelhos são da aula 4. As fórmulas e o que se deve ver em cada opção estão em [documentos/metodos.md](documentos/metodos.md).

## Pastas

```
index.html        a página; diz por que ordem se carregam os ficheiros
Visita_guiada_a_Casa.html   a mesma página num só ficheiro
juntar.py         cria esse ficheiro a partir dos outros
estilo.css        aspeto da página
principal.js      liga a página ao desenho: rato, teclado e ciclo de imagens

dados/            números, sem contas
  planta.js         paredes, vãos e divisões
  moveis.js         que móveis há, onde estão e com que medidas
  objetos.js        copos, jarras, taças e livros
  candeeiros.js     posição, fluxo e cor de cada lâmpada
  materiais.js      cor, brilho e rugosidade
  terreno.js        alturas do terreno
  predios.js        prédios e ruas

matematica/       vetores e matrizes 4x4
geometria/        funções que constroem as malhas
  malhas.js         face, caixa, caixa redonda, cilindro, esfera
  casa.js           paredes, janelas, chão, teto, cobertura, estores
  moveis.js         uma função por móvel
  objetos.js        objetos pequenos
  candeeiros.js, gato.js, exterior.js

metodos/          um ficheiro por matéria, com o número da aula
motor/            o que põe a imagem no ecrã
  webgl.js          programas, buffers, texturas e framebuffers
  luz.js            sol, céu, lua, lâmpadas, luz ambiente das divisões e estores
  shaders.js        junta os pedaços dos métodos escolhidos
  camara.js         à volta da casa ou a andar
  passeio.js        o passeio do gato: destino, caminho e sentar ao sol
  espelho.js        câmara refletida no plano do espelho
  reflexos.js       mapas de cubo para o reflexo de Fresnel
  mover.js          pegar nos objetos, pousá-los, atirá-los e rodá-los
  fisica.js         queda, choques e vidro a partir
  desenhar.js       os passos de cada imagem

interface/        ajuda, menu dos métodos, painel e código do objeto
documentos/       explicações mais longas
imagens/          logótipo e capturas
video/            o vídeo da visita
```

Para perceber o código, a ordem mais fácil é `matematica/matrizes.js`, `geometria/malhas.js`, `geometria/casa.js`, um ficheiro de `metodos/`, `motor/shaders.js` e `motor/desenhar.js`. Há um guia em [documentos/codigo.md](documentos/codigo.md).

Depois de mudar o código, correr `python juntar.py` para atualizar a versão num só ficheiro.

## Bibliotecas

Nenhuma. Os shaders são GLSL e o resto é JavaScript com as funções do WebGL 2, que são as do OpenGL usado nos hands-on. As texturas são geradas por código.

## Uso de IA

Neste trabalho usámos inteligência artificial para:

1. **Código:** escrita do código em JavaScript, GLSL e HTML.
2. **Métodos:** apoio na compreensão dos métodos usados.
3. **Vídeo:** edição do vídeo e introdução das legendas. As vozes são nossas.

## Origem dos dados

* A planta, os móveis e os candeeiros são os do repositório [CV---Casa-Virtual](https://github.com/joanampmendes/CV---Casa-Virtual).
* Prédios e ruas: OpenStreetMap (© contribuidores do OpenStreetMap, licença ODbL).
* Relevo do terreno: AWS Terrain Tiles.
* Posição do sol: equações da NOAA. Nuvens: Kasten e Czeplak (1980).

## Simplificações

* A lua está sempre cheia e do lado oposto ao sol.
* Todos os candeeiros fazem sombra. Com flat e Gouraud, em que a luz se calcula nos vértices, só o de teto.
* A luz que se reflete nas paredes é uma média por divisão.
* Num espelho não se vê a imagem de outro espelho, e dentro de um reflexo de Fresnel não se veem outros reflexos.
* O reflexo de Fresnel mostra a divisão vista do meio dela, por isso não fica exatamente no sítio certo. O gato não aparece.
* Na física, cada objeto roda como se a massa estivesse espalhada por igual, e a casa é feita de caixas. O vidro das janelas não se parte.
* Os objetos de vidro não fazem sombra nem desviam a luz.
* Os candeeiros de teto, os focos da cozinha, a luz do espelho, as portas e as janelas não se movem.
