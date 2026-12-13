'use strict';

/* ==============================================================
   INTERAÇÕES DO PORTFÓLIO
   ============================================================== */

const menuFixo = document.querySelector('.menu-fixo');

const linksDoMenu = [
    ...document.querySelectorAll('.menu-fixo a')
];

const secoesDoPortfolio = [
    ...document.querySelectorAll('.secao-portfolio')
];

const tamanhoMinimoRem = 0.78;

let pedidoAtualizacao = null;
let pedidoNavegacao = null;


/* ==============================================================
   ALTURA DO MENU
   ============================================================== */

function atualizarAlturaDoMenu() {

    if (!menuFixo) return;

    const altura = menuFixo.getBoundingClientRect().height;

    if (!Number.isFinite(altura) || altura <= 0) return;

    document.documentElement.style.setProperty(
        '--altura-menu-medida',
        `${altura}px`
    );

}


/* ==============================================================
   NAVEGAÇÃO ENTRE SECÇÕES
   ============================================================== */

function definirLinkAtivo(identificador) {

    for (const link of linksDoMenu) {

        if (link.hash === `#${identificador}`) {

            link.setAttribute('aria-current', 'location');

        } else {

            link.removeAttribute('aria-current');

        }

    }

}


function obterIdentificadorDaSecao(secao) {

    if (!secao) return '';

    return secao.classList.contains('secao-galeria')
        ? 'trabalhos'
        : secao.id;

}


function destacarSecaoAtual() {

    if (!secoesDoPortfolio.length) return;

    const alturaMenu =
        menuFixo?.getBoundingClientRect().height || 0;

    const pontoDeLeitura =
        alturaMenu +
        (window.innerHeight - alturaMenu) * 0.35;

    let secaoAtual = secoesDoPortfolio[0];

    for (const secao of secoesDoPortfolio) {

        const limites = secao.getBoundingClientRect();

        if (
            limites.top <= pontoDeLeitura &&
            limites.bottom >= pontoDeLeitura
        ) {

            secaoAtual = secao;
            break;

        }

        if (limites.top < pontoDeLeitura) {

            secaoAtual = secao;

        }

    }

    definirLinkAtivo(
        obterIdentificadorDaSecao(secaoAtual)
    );

}


function acompanharNavegacao() {

    if (pedidoNavegacao !== null) return;

    pedidoNavegacao = requestAnimationFrame(() => {

        destacarSecaoAtual();

        pedidoNavegacao = null;

    });

}


/* ==============================================================
   AJUSTE DOS TEXTOS
   ============================================================== */

function ajustarTextosDosCartoes() {

    const textosDosCartoes = document.querySelectorAll(
        '.biografia, .texto-formacao, ' +
        '.etiqueta-programa .conteudo-caixa, ' +
        '.legenda .conteudo-caixa'
    );

    const tamanhoBase = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize
    );

    if (
        !Number.isFinite(tamanhoBase) ||
        tamanhoBase <= 0
    ) return;


    for (const caixaDeTexto of textosDosCartoes) {

        caixaDeTexto.style.removeProperty('font-size');

        let tamanhoDoTexto = Number.parseFloat(
            getComputedStyle(caixaDeTexto).fontSize
        );

        if (!Number.isFinite(tamanhoDoTexto)) continue;

        const tamanhoMinimo = Math.min(
            tamanhoDoTexto,
            tamanhoMinimoRem * tamanhoBase
        );


        for (let tentativa = 0; tentativa < 60; tentativa++) {

            const alturaCabe =
                caixaDeTexto.scrollHeight <=
                caixaDeTexto.clientHeight + 1;

            const larguraCabe =
                caixaDeTexto.scrollWidth <=
                caixaDeTexto.clientWidth + 1;

            if (alturaCabe && larguraCabe) break;

            if (tamanhoDoTexto <= tamanhoMinimo) break;

            tamanhoDoTexto = Math.max(
                tamanhoMinimo,
                tamanhoDoTexto * 0.96
            );

            caixaDeTexto.style.fontSize =
                `${tamanhoDoTexto / tamanhoBase}rem`;

        }

    }

}


/* ==============================================================
   ATUALIZAÇÃO DA PÁGINA
   ============================================================== */

function atualizarPagina() {

    atualizarAlturaDoMenu();

    ajustarTextosDosCartoes();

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


/* ==============================================================
   INICIALIZAÇÃO
   ============================================================== */

atualizarPagina();


window.addEventListener(
    'scroll',
    acompanharNavegacao,
    { passive: true }
);


window.addEventListener(
    'resize',
    agendarAtualizacao,
    { passive: true }
);


window.addEventListener(
    'load',
    atualizarPagina,
    { once: true }
);


if (document.fonts && document.fonts.ready) {

    document.fonts.ready.then(atualizarPagina);

}


if ('ResizeObserver' in window && menuFixo) {

    const observadorDoMenu = new ResizeObserver(() => {

        atualizarAlturaDoMenu();

        destacarSecaoAtual();

    });

    observadorDoMenu.observe(menuFixo);

}