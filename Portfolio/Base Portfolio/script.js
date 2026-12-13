'use strict';

/* Versão 1 */

const menu = document.querySelector('.menu-fixo');
const links = document.querySelectorAll('.menu-fixo a');
const secoes = document.querySelectorAll('.secao-portfolio');

const textos = document.querySelectorAll(
    '.biografia, .texto-formacao, ' +
    '.etiqueta-programa .conteudo-caixa, ' +
    '.legenda .conteudo-caixa'
);

const tamanhoMinimoRem = 0.78;

let pedidoAtualizacao = null;
let pedidoNavegacao = null;

/* Altura do menu */

function atualizarAlturaMenu() {
    if (!menu) return;

    const altura = menu.getBoundingClientRect().height;

    if (!Number.isFinite(altura) || altura <= 0) return;

    document.documentElement.style.setProperty(
        '--altura-menu-medida',
        `${altura}px`
    );
}

/* Secção ativa */

function destacarSecaoAtual() {
    if (!secoes.length) return;

    const alturaMenu = menu?.getBoundingClientRect().height || 0;

    const pontoLeitura =
        alturaMenu + (window.innerHeight - alturaMenu) * 0.35;

    let secaoAtual = secoes[0];

    for (const secao of secoes) {
        const limites = secao.getBoundingClientRect();

        if (limites.top <= pontoLeitura &&
            limites.bottom >= pontoLeitura) {
            secaoAtual = secao;
            break;
        }

        if (limites.top < pontoLeitura) {
            secaoAtual = secao;
        }
    }

    const identificador = secaoAtual.classList.contains('secao-galeria')
        ? 'trabalhos'
        : secaoAtual.id;

    for (const link of links) {
        if (link.hash === `#${identificador}`) {
            link.setAttribute('aria-current', 'location');
        } else {
            link.removeAttribute('aria-current');
        }
    }
}

/* Ajuste dos textos */

function ajustarTextos() {
    const tamanhoBase = parseFloat(
        getComputedStyle(document.documentElement).fontSize
    );

    if (!Number.isFinite(tamanhoBase) || tamanhoBase <= 0) return;

    for (const texto of textos) {
        texto.style.removeProperty('font-size');

        let tamanho = parseFloat(getComputedStyle(texto).fontSize);

        if (!Number.isFinite(tamanho)) continue;

        const minimo = Math.min(
            tamanho,
            tamanhoMinimoRem * tamanhoBase
        );

        for (let tentativa = 0; tentativa < 60; tentativa++) {
            const alturaCabe =
                texto.scrollHeight <= texto.clientHeight + 1;

            const larguraCabe =
                texto.scrollWidth <= texto.clientWidth + 1;

            if ((alturaCabe && larguraCabe) || tamanho <= minimo) {
                break;
            }

            tamanho = Math.max(minimo, tamanho * 0.96);

            texto.style.fontSize = `${tamanho / tamanhoBase}rem`;
        }
    }
}

/* Atualização da página */

function atualizarPagina() {
    atualizarAlturaMenu();
    ajustarTextos();
    destacarSecaoAtual();
}

function agendarAtualizacao() {
    if (pedidoAtualizacao !== null) {
        cancelAnimationFrame(pedidoAtualizacao);
    }

    pedidoAtualizacao = requestAnimationFrame(() => {
        atualizarPagina();
        pedidoAtualizacao = null;
    });
}

function acompanharNavegacao() {
    if (pedidoNavegacao !== null) return;

    pedidoNavegacao = requestAnimationFrame(() => {
        destacarSecaoAtual();
        pedidoNavegacao = null;
    });
}

/* Inicialização */

atualizarPagina();

window.addEventListener('scroll', acompanharNavegacao, {
    passive: true
});

window.addEventListener('resize', agendarAtualizacao, {
    passive: true
});

window.addEventListener('load', atualizarPagina, {
    once: true
});

document.fonts?.ready.then(atualizarPagina);

if ('ResizeObserver' in window && menu) {
    const observador = new ResizeObserver(() => {
        atualizarAlturaMenu();
        destacarSecaoAtual();
    });

    observador.observe(menu);
}