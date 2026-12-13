
# Postal Encantado — AR Física

## Identificação

- Autora: Brennda Veronez
- Unidade curricular: Produção Multimédia
- Ano letivo: 2026/2027
- Experiência A — Realidade aumentada física

## Conceito

Postal Encantado é uma experiência de realidade aumentada
que estabelece uma ligação entre um cartão impresso
e uma composição audiovisual digital.

O selo floral presente no verso do cartão funciona como
marcador, permitindo revelar uma animação acompanhada
por som através da webcam do computador.

## Objetivo

Transformar um objeto gráfico impresso em uma experiência
interativa, acrescentando movimento, som e uma nova camada
de informação visual ao cartão.

## Instruções de utilização

1. Baixe o cartão disponibilizado em PDF.
2. Imprima o cartão, preservando suas proporções.
3. Abra a experiência AR Física no computador.
4. Inicie a experiência e autorize o acesso à webcam.
5. Posicione o verso do cartão diante da câmera.
6. Mantenha o selo floral visível.
7. Aguarde o reconhecimento e a reprodução da animação.
8. Ative o som, caso seja necessário.

Recomenda-se a utilização de papel fosco e condições
adequadas de iluminação.

## Tecnologias e ferramentas

- HTML5
- CSS3
- JavaScript
- MindAR 1.2.5
- A-Frame 1.6.0
- Three.js
- Adobe Illustrator
- ChatGPT — OpenAI
- Visual Studio Code
- GitHub Pages

## Decisões técnicas

- Reconhecimento de imagens através do MindAR.
- Utilização de um único marcador físico.
- Preferência pela webcam do computador.
- Tela de entrada antes da ativação da câmera.
- Sistema de carregamento e mensagens de erro.
- Estados de busca, reconhecimento e perda do marcador.
- Controles de câmera, quando suportados pelo equipamento.
- Utilização de vídeo com máscara de opacidade.
- Ajuste da escala e do posicionamento da animação.
- Preservação das proporções da composição audiovisual.
- Atraso de 1 segundo após o reconhecimento.
- Reprodução em ciclo durante o reconhecimento.
- Interrupção da animação quando o marcador é perdido.
- Disponibilização de uma versão sem câmera.

## Ficha técnica

| Característica | Informação |
|---|---|
| Marcador | Selo floral vintage |
| Suporte | Verso do cartão impresso |
| Arquivo do marcador | targets selo castanho.mind |
| Tamanho do marcador | 858,16 kB |
| Arquivo da animação | cartao-ar-fisica-elementos.mp4 |
| Formato | MP4 — H.264 |
| Resolução do vídeo AR | 1196 × 418 pixels |
| Resolução da composição | 598 × 418 pixels |
| Resolução da máscara | 598 × 418 pixels |
| Duração | 4 segundos |
| Total de quadros | 100 |
| FPS nominais | 25 FPS |
| Tamanho do vídeo AR | 627,32 kB |
| Tamanho da versão sem câmera | 550,01 kB |
| Áudio | AAC — Estéreo |
| Frequência de amostragem | 48 kHz |
| Taxa de bits do áudio | 192,8 kbps |

## Configuração do reconhecimento

| Parâmetro | Valor |
|---|---|
| Marcadores simultâneos | 1 |
| filterMinCF | 0.0001 |
| filterBeta | 2 |
| warmupTolerance | 5 |
| missTolerance | 1 |
| Atraso após reconhecimento | 1 segundo |
| Resolução solicitada à câmera | 1280 × 720 |
| Taxa solicitada à câmera | 30 FPS |

## Configuração do plano virtual

| Parâmetro | Valor |
|---|---|
| Largura | 4,20 |
| Altura | 2,9358 |
| Posição X | 0,68 |
| Posição Y | -0,05 |
| Posição Z | 0,001 |

As dimensões são relativas ao marcador.

A altura é calculada a partir das proporções da animação,
evitando deformações na composição visual.

## Testes realizados

Os testes foram realizados em um computador Windows,
com webcam e navegador Google Chrome.

As medições de desempenho foram inicialmente realizadas
com o marcador apresentado em uma tela.

O funcionamento com o cartão físico impresso também
foi testado e confirmado.

O modelo específico do computador não foi registrado.

## Resultados de desempenho

| Indicador | Teste 1 | Teste 2 |
|---|---|---|
| FPS nominais | 25 | 25 |
| FPS observados | 23,6 | 24,8 |
| Tempo até o primeiro quadro | 1,11 s | 1,09 s |
| Quadro registrado | 24/100 | 50/100 |
| Tempo de reprodução | 0,95 s | 1,99 s |
| Áudio | Ativo | Ativo |

No segundo teste, a taxa de reprodução observada
correspondeu a 99,2% da taxa nominal da animação.

## Resultados de carregamento

Data: 13 de dezembro de 2026.

Ferramenta: Chrome DevTools — Network.

Ambiente: Windows e Google Chrome.

Condições: cache desativada e sem limitação artificial de rede.

| Indicador | Carregamento inicial | Após ativação |
|---|---|---|
| Requisições | 10 | 15 |
| Dados transferidos | 838 kB | 1,9 MB |
| Recursos | 3,6 MB | 5,2 MB |
| DOMContentLoaded | 3,48 s | 5,31 s |
| Load | 3,82 s | 6,29 s |
| Finish | 3,82 s | 29,56 s |

Os resultados correspondem a medições pontuais realizadas
durante o desenvolvimento.

O tempo até o primeiro quadro inclui o atraso programado
de 1 segundo após o reconhecimento do marcador.

O indicador Finish corresponde ao intervalo global
dos pedidos de rede, incluindo o período de interação
necessário para iniciar a experiência.

## O que a experiência ganha ao estar ancorada no objeto
## que não ganharia em um vídeo convencional?

A realidade aumentada transforma o cartão impresso
em um elemento ativo da experiência.

Ao contrário de um vídeo convencional, a animação depende
da presença do objeto físico e da interação do visitante
com o selo floral.

O cartão pode ser tocado, guardado, transportado
e compartilhado, mantendo a possibilidade de revelar
uma composição audiovisual digital.

Essa ligação entre o papel e a realidade aumentada
reforça a sensação de surpresa e descoberta.

## Melhorias futuras

- Ampliar os testes em diferentes computadores e webcams.
- Experimentar diferentes materiais de impressão.
- Melhorar o reconhecimento em condições variadas de luz.
- Explorar novas possibilidades de interação com o cartão.

## Créditos e referências

- Conceito e identidade visual: Brennda Veronez.
- Desenvolvimento gráfico: Adobe Illustrator.
- Animação: produzida com auxílio do ChatGPT — OpenAI.
- Elementos gráficos: majoritariamente de autoria própria.
- Imagens de fundo: Pinterest.
- Títulos gráficos e imagem de apresentação:
  desenvolvidos com auxílio de inteligência artificial.
- Tipografias: Chomsky e Máquina Elegante.

### Bibliotecas e plataformas

- MindAR: https://github.com/hiukim/mind-ar-js
- Documentação: https://hiukim.github.io/mind-ar-js-doc/
- A-Frame: https://aframe.io/docs/1.6.0/
- Three.js: https://threejs.org/
- ChatGPT: https://chatgpt.com/
- GitHub Pages: https://pages.github.com/
- Pinterest: https://www.pinterest.com/

### Tipografias

- https://www.dafont.com/chomsky.font
- https://www.dafont.com/elegant-typewriter.font

### Trilha sonora e efeitos sonoros

- Títulos: A completar.
- Autores: A completar.
- Links originais: A completar.
- Licenças de utilização: A completar.

## Acesso à experiência

[Página do projeto](./projeto.html)

[Iniciar realidade aumentada](./ar.html)
