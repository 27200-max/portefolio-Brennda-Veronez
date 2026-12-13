
# Envelope de Segredos — AR Digital

## Identificação

- Autora: Brennda Veronez
- Unidade curricular: Produção Multimédia
- Ano letivo: 2026/2027
- Experiência B — Realidade aumentada digital

## Conceito

Envelope de Segredos é uma experiência de realidade aumentada
que explora os conceitos de mistério, curiosidade e descoberta.

O selo dourado apresentado no portfólio funciona como uma
chave de acesso a uma animação de um envelope vermelho,
acompanhada por uma composição sonora.

## Objetivo

Transformar um elemento gráfico estático em uma experiência
interativa, estabelecendo uma ligação entre a tela do computador
e a câmera do celular.

## Instruções de utilização

1. Abra o portfólio no computador.
2. Localize o selo dourado.
3. Abra a experiência AR Digital no celular.
4. Inicie a experiência e autorize o acesso à câmera.
5. Aponte a câmera para o selo apresentado na tela.
6. Aguarde o reconhecimento e a reprodução da animação.
7. Ative o som, caso seja necessário.

## Tecnologias e ferramentas

- HTML5
- CSS3
- JavaScript
- MindAR 1.2.5
- A-Frame 1.6.0
- Three.js
- Adobe Illustrator
- Adobe After Effects
- Visual Studio Code
- GitHub Pages

## Decisões técnicas

- Reconhecimento de imagens através do MindAR.
- Utilização de um único marcador digital.
- Tela de entrada antes da ativação da câmera.
- Sistema de carregamento e mensagens de erro.
- Estados de busca, reconhecimento e perda do marcador.
- Preferência pela câmera traseira do celular.
- Controles de foco, exposição e zoom, quando disponíveis.
- Utilização de vídeo com máscara de opacidade.
- Atraso de 1 segundo após o reconhecimento do marcador.
- Reprodução em ciclo durante o reconhecimento.
- Interrupção da animação quando o marcador é perdido.
- Disponibilização de uma versão sem câmera.

## Ficha técnica

| Característica | Informação |
|---|---|
| Marcador | Selo dourado digital |
| Arquivo do marcador | target selo.mind |
| Tamanho do marcador | 710 kB |
| Arquivo da animação | envelope-ar-final.mp4 |
| Formato | MP4 — H.264 |
| Duração | 13,25 segundos |
| Total de quadros | 265 |
| FPS nominais | 20 FPS |
| Tamanho do vídeo AR | 1,92 MB |
| Resolução da versão sem câmera | 880 × 1000 pixels |
| Tamanho da versão sem câmera | 1,30 MB |
| Áudio | Estéreo — 48 kHz |
| Taxa de bits do áudio | Aproximadamente 196 kbps |

## Configuração do reconhecimento

| Parâmetro | Valor |
|---|---|
| Marcadores simultâneos | 1 |
| filterMinCF | 0.00005 |
| filterBeta | 0.5 |
| warmupTolerance | 10 |
| missTolerance | 2 |
| Atraso após reconhecimento | 1 segundo |
| Resolução solicitada à câmera | 1280 × 720 |
| Taxa solicitada à câmera | 30 FPS |

As configurações efetivas dependem das características
do dispositivo e do navegador.

## Testes realizados

Os testes foram realizados em celulares Android e,
complementarmente, em um computador Windows,
utilizando o Google Chrome.

O reconhecimento do marcador, a reprodução da animação
e a reprodução sonora foram confirmados.

Os modelos específicos dos equipamentos não foram registrados.

## Resultados de desempenho

### Teste em dispositivo móvel

| Indicador | Resultado |
|---|---|
| FPS nominais | 20 |
| FPS observados | 9,4 |
| Tempo até o primeiro quadro observado | 1,16 s |
| Quadro registrado | 75/265 |
| Tempo de reprodução registrado | 3,72 s |

### Teste complementar de carregamento

Data: 13 de dezembro de 2026.

Ferramenta: Chrome DevTools — Network.

Ambiente: Windows e Google Chrome.

Condições: cache desativada e sem limitação artificial de rede.

| Indicador | Resultado |
|---|---|
| Requisições | 15 |
| Dados transferidos | 3,1 MB |
| Tamanho total dos recursos | 6,3 MB |
| DOMContentLoaded | 10,84 s |
| Load | 10,85 s |
| Finish | Aproximadamente 1,2 minutos |

As medições correspondem a observações pontuais.

O tempo até o primeiro quadro inclui o atraso programado
de 1 segundo após o reconhecimento do marcador.

O indicador Finish inclui o intervalo global dos pedidos
de rede e o período de interação necessário para iniciar
a experiência, não representando o tempo de reconhecimento.

## O que a experiência ganha ao estar ancorada no marcador
## que não ganharia em um vídeo convencional?

O selo dourado deixa de ser apenas um elemento decorativo
e passa a funcionar como uma chave de acesso a um conteúdo
oculto.

Ao contrário de um vídeo convencional, a descoberta depende
da participação do visitante e do reconhecimento do marcador.

Essa interação reforça os conceitos de mistério, curiosidade
e surpresa, estabelecendo uma relação entre a identidade
visual do portfólio e a animação digital.

## Melhorias futuras

- Melhorar o desempenho em dispositivos móveis.
- Ampliar os testes em diferentes equipamentos.
- Otimizar o carregamento dos recursos audiovisuais.
- Melhorar a estabilidade do reconhecimento em diferentes
  condições de iluminação.

## Créditos e referências

- Conceito e identidade visual: Brennda Veronez.
- Desenvolvimento gráfico: Adobe Illustrator.
- Animação: Adobe After Effects.
- Elementos gráficos: majoritariamente de autoria própria.
- Imagens de fundo: Pinterest.
- Tipografias: Chomsky e Máquina Elegante.

### Bibliotecas e plataformas

- MindAR: https://github.com/hiukim/mind-ar-js
- Documentação: https://hiukim.github.io/mind-ar-js-doc/
- A-Frame: https://aframe.io/docs/1.6.0/
- Three.js: https://threejs.org/
- GitHub Pages: https://pages.github.com/
- Pinterest: https://www.pinterest.com/

### Tipografias

- https://www.dafont.com/chomsky.font
- https://www.dafont.com/elegant-typewriter.font

### Trilha sonora

- Título: A completar.
- Autor: A completar.
- Link original: A completar.
- Licença de utilização: A completar.

## Acesso à experiência

[Página do projeto](./projeto.html)

[Iniciar realidade aumentada](./ar.html)
