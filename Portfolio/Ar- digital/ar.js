
/* ==================================================
   BRENNDA VERONEZ
   AR DIGITAL - V58 MULTIPLATAFORMA

   PNG ORIGINAL
   220 FRAMES / 20 FPS
   RESOLUCAO ADAPTATIVA
   REPRODUCAO SEQUENCIAL
   AUDIO SEM CORTES ARTIFICIAIS
   ESTABILIZACAO MANTIDA
================================================== */

"use strict";

(() => {

    /* ==================================================
       CONFIGURACOES
    ================================================== */

    const TOTAL_FRAMES = 220;
    const FPS = 20;
    const FRAME_MS = 1000 / FPS;
    const DURACAO_CICLO = 11;

    const FRAME_FOLDER = "./Ar_frames_png/";

    const AUDIO_PATH =
        "./musica/ar-digital-sincronizada.wav";

    const ATRASO_INICIO = 1000;

    const MAX_DOWNLOADS = 4;
    const LIMITE_CARREGAMENTO = 300000;

    const DEBUG = new URLSearchParams(
        location.search
    ).get("debug") === "1";


    /* ==================================================
       IDENTIFICAR O DISPOSITIVO
    ================================================== */

    const MOBILE =

        /Android|iPhone|iPad|iPod/i.test(
            navigator.userAgent
        ) ||

        (
            navigator.maxTouchPoints > 1 &&
            window.matchMedia(
                "(pointer: coarse)"
            ).matches
        );


    const LARGURA_CANVAS =
        MOBILE ? 550 : 1100;

    const ALTURA_CANVAS =
        MOBILE ? 625 : 1250;


    const LARGURA_ENVELOPE =
        MOBILE ? 1.90 : 2.208;

    const ALTURA_ENVELOPE =
        LARGURA_ENVELOPE * 1250 / 1100;

    const POSICAO_ENVELOPE =
        LARGURA_ENVELOPE * 1.548 / 4.60;


    /*
       Limite de memoria estimada para as imagens
       descodificadas.
    */

    const LIMITE_MEMORIA =
        MOBILE ? 220 * 1024 * 1024
               : 350 * 1024 * 1024;


    /* ==================================================
       ESTADO
    ================================================== */

    let iniciado = false;
    let cameraPronta = false;
    let carregamentoPronto = false;
    let marcadorEncontrado = false;
    let falha = false;

    let componente = null;
    let audio = null;

    let audioPedido = 0;

    let temporizadorInicio = null;
    let temporizadorCarregamento = null;

    let totalDescarregado = 0;
    let totalPreparado = 0;

    let larguraReal = LARGURA_CANVAS;
    let alturaReal = ALTURA_CANVAS;

    const ficheiros = new Map();
    const imagensPreparadas = new Map();

    const controlador = new AbortController();

    const $ = id => document.getElementById(id);

    window.arPronto = false;
    window.arFalhou = false;


    /* ==================================================
       CAMINHOS
    ================================================== */

    function caminhoFrame(numero) {

        return FRAME_FOLDER +
            "frame_" +
            String(numero).padStart(4, "0") +
            ".png";

    }


    function aguardar(ms) {

        return new Promise(resolve =>

            setTimeout(resolve, ms)

        );

    }


    /* ==================================================
       PROGRESSO
    ================================================== */

    function progresso(valor, mensagem) {

        valor = Math.max(
            0,
            Math.min(100, Math.round(valor))
        );

        $("percentagem").textContent =
            valor + "%";

        $("barra-progresso").style.width =
            valor + "%";

        $("circulo-progresso")
            .style.strokeDashoffset =

                326.7256 * (1 - valor / 100);

        $("texto-carregamento").textContent =
            mensagem;

    }


    function atualizarCarregamento() {

        if (
            !iniciado ||
            falha ||
            carregamentoPronto
        ) return;


        const valor =

            (totalDescarregado / TOTAL_FRAMES) * 55 +

            (totalPreparado / TOTAL_FRAMES) * 35 +

            (cameraPronta ? 10 : 0);


        let mensagem;


        if (totalDescarregado < TOTAL_FRAMES) {

            mensagem =

                "A carregar animação: " +

                totalDescarregado +

                " de 220 imagens.";

        } else if (totalPreparado < TOTAL_FRAMES) {

            mensagem =

                "A preparar animação: " +

                totalPreparado +

                " de 220 imagens.";

        } else {

            mensagem = "A preparar a câmara.";

        }


        progresso(valor, mensagem);


        if (

            cameraPronta &&

            totalPreparado === TOTAL_FRAMES

        ) {

            carregamentoPronto = true;

            window.arPronto = true;


            clearTimeout(
                temporizadorCarregamento
            );


            progresso(
                100,
                "Experiência preparada!"
            );


            $("carregamento-ar").hidden = true;


            $("estado").textContent =

                "Aponta a câmara para o selo dourado.";


            if (marcadorEncontrado) {

                prepararInicio();

            }

        }

    }


    /* ==================================================
       ERROS
    ================================================== */

    window.mostrarErroAR = function (mensagem) {

        if (falha) return;

        falha = true;

        window.arFalhou = true;


        controlador.abort();


        clearTimeout(temporizadorInicio);

        clearTimeout(temporizadorCarregamento);


        pararSom();


        if (componente) {

            componente.parar();

        }


        $("inicio-ar").hidden = true;

        $("carregamento-ar").hidden = true;

        $("erro-ar").hidden = false;

        $("ativar-som").hidden = true;


        $("mensagem-erro").textContent =
            mensagem;


        try {

            document.querySelector("a-scene")

                .systems["mindar-image-system"]

                .stop();

        } catch (erro) {

            console.warn(erro);

        }


        document.querySelectorAll("video")

            .forEach(video => {

                if (video.srcObject) {

                    video.srcObject

                        .getTracks()

                        .forEach(track => track.stop());

                }

            });


        console.error("AR V58:", mensagem);

    };


    /* ==================================================
       AUDIO
    ================================================== */

    function prepararAudio() {

        audio = $("som-envelope");

        if (!audio) return;


        audio.src = AUDIO_PATH;

        audio.preload = "auto";

        audio.loop = false;

        audio.volume = 1;

        audio.muted = true;


        audio.addEventListener("error", () => {

            console.warn(
                "Erro no áudio:",
                audio.error
            );


            if (marcadorEncontrado) {

                $("ativar-som").hidden = false;

            }

        });

    }


    /* AUTORIZAR AUDIO SEM SOM NO CARREGAMENTO */

    async function autorizarAudio() {

        if (!audio) return;


        const pedido = ++audioPedido;


        try {

            audio.muted = true;


            await audio.play();


            if (pedido !== audioPedido) return;


            audio.pause();

            audio.currentTime = 0;


        } catch (erro) {

            console.warn(
                "Autorização de som:",
                erro
            );

        }

    }


    /* REPRODUZIR SOM APENAS DURANTE A EXPERIENCIA */

    async function reproduzirSom(offset = 0) {

        if (

            !audio ||

            falha ||

            !carregamentoPronto ||

            !marcadorEncontrado ||

            !componente?.ativo

        ) return;


        if (

            Number.isFinite(audio.duration) &&

            offset >= audio.duration

        ) return;


        const pedido = ++audioPedido;


        try {

            audio.muted = false;

            audio.volume = 1;


            audio.currentTime = offset;


            await audio.play();


            if (pedido !== audioPedido) return;


            if (

                !marcadorEncontrado ||

                !componente?.ativo ||

                falha

            ) {

                audio.pause();

                return;

            }


            $("ativar-som").hidden = true;


        } catch (erro) {

            if (pedido !== audioPedido) return;


            $("ativar-som").hidden = false;


            $("ativar-som").textContent =
                "♫ Ativar som";


            console.warn(
                "Reprodução de som:",
                erro
            );

        }

    }


    /* PARAR SOM */

    function pararSom() {

        audioPedido++;


        if (!audio) return;


        audio.pause();

        audio.muted = true;


        try {

            audio.currentTime = 0;

        } catch (erro) {

            console.warn(erro);

        }

    }


    /* ==================================================
       DESCARREGAR PNG
    ================================================== */

    async function descarregarFrame(numero) {

        const endereco = caminhoFrame(numero);


        for (
            let tentativa = 1;
            tentativa <= 3;
            tentativa++
        ) {

            if (falha) return;


            try {

                const resposta = await fetch(

                    endereco,

                    {
                        cache: "default",
                        signal: controlador.signal
                    }

                );


                if (!resposta.ok) {

                    throw new Error(
                        "HTTP " + resposta.status
                    );

                }


                const blob = await resposta.blob();


                const assinatura = new Uint8Array(

                    await blob.slice(0, 8).arrayBuffer()

                );


                const png = [

                    137, 80, 78, 71, 13, 10, 26, 10

                ];


                if (

                    !png.every(
                        (valor, i) =>
                            assinatura[i] === valor
                    )

                ) {

                    throw new Error(
                        "PNG inválido."
                    );

                }


                ficheiros.set(numero, blob);


                totalDescarregado++;


                atualizarCarregamento();


                return;


            } catch (erro) {

                if (falha) return;


                if (tentativa === 3) {

                    throw new Error(

                        endereco +

                        ": " +

                        erro.message

                    );

                }


                await aguardar(
                    tentativa * 400
                );

            }

        }

    }


    /* DESCARREGAR SEQUENCIA COMPLETA */

    async function descarregarAnimacao() {

        let seguinte = 1;


        async function trabalhador() {

            while (

                seguinte <= TOTAL_FRAMES &&

                !falha

            ) {

                const numero = seguinte++;


                await descarregarFrame(numero);

            }

        }


        await Promise.all(

            Array.from(

                { length: MAX_DOWNLOADS },

                () => trabalhador()

            )

        );


        if (falha) return;


        if (
            totalDescarregado !== TOTAL_FRAMES
        ) {

            throw new Error(

                "A sequência PNG está incompleta."

            );

        }

    }


    /* ==================================================
       IDENTIFICAR IMAGENS REPETIDAS

       Preserva as pausas originais sem guardar
       varias copias da mesma imagem em memoria.
    ================================================== */

    async function identificarImagens() {

        const referencias = new Map();

        const hashes = new Map();

        const unicas = new Map();


        for (
            let numero = 1;
            numero <= TOTAL_FRAMES;
            numero++
        ) {

            if (falha) return null;


            const blob = ficheiros.get(numero);


            let chave;


            if (window.crypto?.subtle) {

                const dados =
                    await blob.arrayBuffer();


                const hash =
                    await crypto.subtle.digest(

                        "SHA-256",
                        dados

                    );


                chave = Array.from(

                    new Uint8Array(hash),

                    b => b.toString(16).padStart(2, "0")

                ).join("");


            } else {

                chave = "frame-" + numero;

            }


            if (!hashes.has(chave)) {

                hashes.set(chave, numero);

                unicas.set(numero, blob);

            }


            referencias.set(

                numero,

                hashes.get(chave)

            );

        }


        ficheiros.clear();


        return {

            referencias,

            unicas

        };

    }


    /* ==================================================
       AJUSTAR RESOLUCAO A MEMORIA DISPONIVEL
    ================================================== */

    function ajustarResolucao(totalUnicas) {

        const memoriaEstimada =

            totalUnicas *

            larguraReal *

            alturaReal *

            4;


        if (
            memoriaEstimada > LIMITE_MEMORIA
        ) {

            const fator = Math.sqrt(

                LIMITE_MEMORIA /
                memoriaEstimada

            );


            larguraReal = Math.max(

                1,

                Math.floor(larguraReal * fator)

            );


            alturaReal = Math.max(

                1,

                Math.round(

                    larguraReal * 1250 / 1100

                )

            );

        }


        console.log(

            "V58 - Resolução adaptada:",

            larguraReal,

            alturaReal,

            "Imagens únicas:",

            totalUnicas

        );

    }


    /* ==================================================
       DESCODIFICAR PNG
    ================================================== */

    async function descodificarPNG(blob) {

        if (
            typeof createImageBitmap === "function"
        ) {

            try {

                return await createImageBitmap(

                    blob,

                    {

                        resizeWidth: larguraReal,

                        resizeHeight: alturaReal,

                        resizeQuality: "high"

                    }

                );

            } catch (erro) {

                console.warn(

                    "Descodificação alternativa."

                );

            }

        }


        /* ALTERNATIVA COMPATIVEL COM MOBILE */

        const url = URL.createObjectURL(blob);


        try {

            const imagem = await new Promise(

                (resolve, reject) => {

                    const img = new Image();


                    img.onload = () => resolve(img);


                    img.onerror = () => reject(

                        new Error(

                            "Não foi possível preparar o PNG."

                        )

                    );


                    img.src = url;

                }

            );


            const canvas =
                document.createElement("canvas");


            canvas.width = larguraReal;

            canvas.height = alturaReal;


            const ctx = canvas.getContext("2d");


            ctx.imageSmoothingEnabled = true;

            ctx.imageSmoothingQuality = "high";


            ctx.drawImage(

                imagem,

                0,

                0,

                larguraReal,

                alturaReal

            );


            return canvas;


        } finally {

            URL.revokeObjectURL(url);

        }

    }


    /* ==================================================
       PREPARAR TODAS AS IMAGENS ANTES DA AR
    ================================================== */

    async function prepararAnimacao() {

        const resultado =
            await identificarImagens();


        if (!resultado || falha) return;


        const {

            referencias,

            unicas

        } = resultado;


        ajustarResolucao(unicas.size);


        componente.configurarCanvas();


        const preparados = new Map();

        const contagem = new Map();


        for (
            const referencia of referencias.values()
        ) {

            contagem.set(

                referencia,

                (contagem.get(referencia) || 0) + 1

            );

        }


        for (
            const [numero, blob] of unicas
        ) {

            if (falha) return;


            const imagem =
                await descodificarPNG(blob);


            if (falha) {

                if (imagem.close) imagem.close();

                return;

            }


            preparados.set(numero, imagem);


            unicas.delete(numero);


            totalPreparado +=
                contagem.get(numero);


            atualizarCarregamento();


            /*
               Permitir que o navegador atualize
               o ecrã de carregamento.
            */

            if (totalPreparado % 5 === 0) {

                await aguardar(0);

            }

        }


        for (
            const [numero, referencia] of referencias
        ) {

            imagensPreparadas.set(

                numero,

                preparados.get(referencia)

            );

        }


        console.log(

            "V58 - Animação preparada:",

            imagensPreparadas.size,

            "frames."

        );

    }


    /* ==================================================
       COMPONENTE AFRAME
    ================================================== */

    AFRAME.registerComponent(

        "sequencia-envelope",

        {

            init: function () {

                componente = this;


                const THREE = AFRAME.THREE;


                this.ativo = false;

                this.frameAtual = 1;

                this.tempoCiclo = 0;

                this.acumulado = 0;

                this.ultimoTick = 0;

                this.inicioCiclo = false;


                this.framesExibidos = 0;

                this.ultimoDiagnostico =
                    performance.now();


                /* TAMANHO RESPONSIVO */

                this.el.setAttribute(

                    "width",

                    LARGURA_ENVELOPE

                );


                this.el.setAttribute(

                    "height",

                    ALTURA_ENVELOPE

                );


                this.el.setAttribute(

                    "position",

                    {

                        x: 0,

                        y: POSICAO_ENVELOPE,

                        z: 0.001

                    }

                );


                /* CANVAS */

                this.canvas =
                    document.createElement("canvas");


                this.canvas.width = larguraReal;

                this.canvas.height = alturaReal;


                this.ctx = this.canvas.getContext(

                    "2d",

                    { alpha: true }

                );


                this.configurarCanvas();


                /* TEXTURA */

                this.textura =
                    new THREE.CanvasTexture(

                        this.canvas

                    );


                this.textura.colorSpace =
                    THREE.SRGBColorSpace;


                this.textura.minFilter =
                    THREE.LinearFilter;


                this.textura.magFilter =
                    THREE.LinearFilter;


                this.textura.generateMipmaps =
                    false;


                /* MATERIAL */

                this.material =
                    new THREE.MeshBasicMaterial({

                        map: this.textura,

                        transparent: true,

                        opacity: 1,

                        side: THREE.DoubleSide,

                        depthWrite: false,

                        toneMapped: false

                    });


                this.aplicarMaterial = () => {

                    const mesh =
                        this.el.getObject3D("mesh");


                    if (mesh) {

                        mesh.material =
                            this.material;

                    }

                };


                this.el.addEventListener(

                    "object3dset",

                    this.aplicarMaterial

                );


                this.aplicarMaterial();


                this.el.object3D.visible = false;

            },


            /* CONFIGURAR RESOLUCAO */

            configurarCanvas: function () {

                this.canvas.width = larguraReal;

                this.canvas.height = alturaReal;


                this.ctx.imageSmoothingEnabled =
                    true;


                this.ctx.imageSmoothingQuality =
                    "high";


                if (this.textura) {

                    this.textura.needsUpdate = true;

                }

            },


            /* DESENHAR FRAME */

            desenhar: function (numero) {

                const imagem =
                    imagensPreparadas.get(numero);


                if (!imagem) {

                    return false;

                }


                /*
                   Nao redesenhar imagens repetidas
                   durante as pausas da animacao.
                */

                if (this.ultimaImagem !== imagem) {

                    this.ctx.clearRect(

                        0,

                        0,

                        larguraReal,

                        alturaReal

                    );


                    this.ctx.drawImage(

                        imagem,

                        0,

                        0,

                        larguraReal,

                        alturaReal

                    );


                    this.textura.needsUpdate = true;


                    this.ultimaImagem = imagem;

                }


                this.frameAtual = numero;

                this.framesExibidos++;


                return true;

            },


            /* INICIAR CICLO */

            iniciar: function () {

                if (

                    falha ||

                    !marcadorEncontrado ||

                    !carregamentoPronto ||

                    document.hidden

                ) return;


                pararSom();


                this.ativo = true;

                this.frameAtual = 1;

                this.tempoCiclo = 0;

                this.acumulado = 0;

                this.ultimoTick = 0;

                this.inicioCiclo = false;

                this.ultimaImagem = null;


                this.el.object3D.visible = false;

            },


            /* PARAR */

            parar: function () {

                this.ativo = false;

                this.inicioCiclo = false;

                this.ultimoTick = 0;

                this.tempoCiclo = 0;

                this.acumulado = 0;


                this.el.object3D.visible = false;


                pararSom();

            },


            /* DIAGNOSTICO */

            atualizarDiagnostico: function (agora) {

                const intervalo =

                    agora - this.ultimoDiagnostico;


                if (intervalo < 1000) return;


                const fpsReal =

                    this.framesExibidos *

                    1000 /

                    intervalo;


                this.framesExibidos = 0;

                this.ultimoDiagnostico = agora;


                if (!DEBUG) return;


                const painel =
                    $("diagnostico-animacao");


                painel.hidden = false;


                painel.textContent = [

                    "V58",

                    MOBILE ? "Mobile" : "Desktop",

                    "Frame: " +
                        this.frameAtual +
                        "/220",

                    "FPS: " +
                        fpsReal.toFixed(1),

                    "Preparados: " +
                        imagensPreparadas.size +
                        "/220",

                    "Resolução: " +
                        larguraReal +
                        "x" +
                        alturaReal,

                    "Tempo: " +
                        this.tempoCiclo.toFixed(2) +
                        "s",

                    "Omitidos: 0"

                ].join(" | ");

            },


            /* ==================================================
               LOOP PRINCIPAL

               NAO SALTAR FRAMES
               NAO INTERROMPER O AUDIO
               TODAS AS IMAGENS JA PREPARADAS
            ================================================== */

            tick: function () {

                if (

                    falha ||

                    !this.ativo ||

                    !marcadorEncontrado

                ) return;


                const agora = performance.now();


                /* PRIMEIRO FRAME */

                if (!this.inicioCiclo) {

                    if (!this.desenhar(1)) return;


                    this.el.object3D.visible = true;


                    this.inicioCiclo = true;

                    this.ultimoTick = agora;

                    this.tempoCiclo = 0;


                    reproduzirSom(0);


                    $("estado").textContent =

                        "Experiência AR Digital";


                    return;

                }


                /* TEMPO ENTRE ATUALIZACOES */

                const delta =

                    agora - this.ultimoTick;


                this.ultimoTick = agora;


                this.acumulado += delta;


                if (
                    this.acumulado < FRAME_MS
                ) {

                    this.atualizarDiagnostico(agora);

                    return;

                }


                /*
                   Manter apenas um frame de atraso
                   para evitar acelerar abruptamente.
                */

                this.acumulado = Math.min(

                    this.acumulado - FRAME_MS,

                    FRAME_MS

                );


                /* AVANCAR UM FRAME DE CADA VEZ */

                if (
                    this.frameAtual < TOTAL_FRAMES
                ) {

                    const seguinte =
                        this.frameAtual + 1;


                    if (
                        !this.desenhar(seguinte)
                    ) {

                        window.mostrarErroAR(

                            "Frame não preparado: " +

                            seguinte

                        );

                        return;

                    }


                    this.tempoCiclo =

                        (this.frameAtual - 1) / FPS;


                } else {

                    /*
                       O ciclo so reinicia depois
                       do ultimo frame e do fim do som.
                    */

                    const somTerminado =

                        !audio ||

                        audio.ended ||

                        audio.paused;


                    if (somTerminado) {

                        this.iniciar();

                    }

                }


                this.atualizarDiagnostico(agora);

            },


            /* LIBERTAR RECURSOS */

            remove: function () {

                this.ativo = false;


                this.textura.dispose();

                this.material.dispose();


                this.el.removeEventListener(

                    "object3dset",

                    this.aplicarMaterial

                );

            }

        }

    );


    /* ==================================================
       RECONHECIMENTO DO SELO
    ================================================== */

    function prepararInicio() {

        clearTimeout(temporizadorInicio);


        if (

            falha ||

            !marcadorEncontrado ||

            !carregamentoPronto ||

            document.hidden

        ) return;


        $("estado").textContent =
            "Selo reconhecido.";


        temporizadorInicio = setTimeout(() => {

            if (

                falha ||

                !marcadorEncontrado ||

                document.hidden

            ) return;


            document.body.classList.add(

                "alvo-encontrado"

            );


            componente.iniciar();


        }, ATRASO_INICIO);

    }


    /* ==================================================
       CAMARA

       MANTER CONFIGURACAO DE ESTABILIDADE
    ================================================== */

    function configurarCamera() {

        const original =

            navigator.mediaDevices.getUserMedia

                .bind(navigator.mediaDevices);


        navigator.mediaDevices.getUserMedia =

            async function (constraints) {


                if (!constraints.video) {

                    return original(constraints);

                }


                const video =

                    typeof constraints.video === "object"

                        ? constraints.video

                        : {};


                let stream;


                try {

                    stream = await original({

                        ...constraints,

                        video: {

                            ...video,

                            width: { ideal: 1280 },

                            height: { ideal: 720 },

                            frameRate: {

                                ideal: 30,

                                max: 30

                            },

                            ...(

                                video.deviceId

                                    ? {}

                                    : {

                                        facingMode: {

                                            ideal: "environment"

                                        }

                                    }

                            )

                        }

                    });


                } catch (erro) {

                    if (

                        erro.name === "NotAllowedError" ||

                        erro.name === "SecurityError"

                    ) {

                        throw erro;

                    }


                    stream =
                        await original(constraints);

                }


                const track =
                    stream.getVideoTracks()[0];


                if (track) {

                    try {

                        const capacidades =

                            track.getCapabilities

                                ? track.getCapabilities()

                                : {};


                        const configuracoes = {};


                        if (

                            capacidades.focusMode?.includes(

                                "continuous"

                            )

                        ) {

                            configuracoes.focusMode =
                                "continuous";

                        }


                        if (

                            capacidades.exposureMode?.includes(

                                "continuous"

                            )

                        ) {

                            configuracoes.exposureMode =
                                "continuous";

                        }


                        if (

                            Object.keys(configuracoes).length

                        ) {

                            await track.applyConstraints({

                                advanced: [configuracoes]

                            });

                        }


                        window.diagnosticoCamera = {

                            ...track.getSettings(),

                            capacidades

                        };


                    } catch (erro) {

                        console.warn(

                            "Configuração da câmara:",

                            erro

                        );

                    }

                }


                return stream;

            };

    }


    /* ==================================================
       INICIALIZACAO
    ================================================== */

    document.addEventListener(

        "DOMContentLoaded",

        () => {

            console.log(

                "AR DIGITAL V58",

                MOBILE ? "MOBILE" : "DESKTOP"

            );


            const cena =
                document.querySelector("a-scene");


            const marcador = $("marcador");


            const botao =
                $("iniciar-experiencia");


            prepararAudio();


            if (

                !navigator.mediaDevices ||

                !navigator.mediaDevices.getUserMedia

            ) {

                window.mostrarErroAR(

                    "A câmara não está disponível. Utiliza HTTPS."

                );

                return;

            }


            configurarCamera();


            /* ATIVAR BOTAO */

            function ativarBotao() {

                botao.disabled = false;

                botao.textContent =
                    "Iniciar experiência";

            }


            if (cena.hasLoaded) {

                ativarBotao();

            } else {

                cena.addEventListener(

                    "loaded",

                    ativarBotao,

                    { once: true }

                );

            }


            /* INICIAR EXPERIENCIA */

            botao.addEventListener(

                "click",

                async () => {

                    if (iniciado || falha) return;


                    iniciado = true;


                    autorizarAudio();


                    $("inicio-ar").hidden = true;


                    $("carregamento-ar").hidden = false;


                    progresso(

                        1,

                        "A preparar a experiência..."

                    );


                    temporizadorCarregamento =

                        setTimeout(() => {

                            if (!carregamentoPronto) {

                                window.mostrarErroAR(

                                    "O carregamento demorou demasiado."

                                );

                            }

                        }, LIMITE_CARREGAMENTO);


                    try {

                        if (!componente) {

                            throw new Error(

                                "A animação não está disponível."

                            );

                        }


                        /* DESCARREGAR TODOS OS PNG */

                        await descarregarAnimacao();


                        if (falha) return;


                        /* PREPARAR TODAS AS IMAGENS */

                        await prepararAnimacao();


                        if (falha) return;


                        /* SO AGORA INICIAR A CAMARA */

                        await cena.systems[

                            "mindar-image-system"

                        ].start();


                    } catch (erro) {

                        window.mostrarErroAR(

                            erro.message ||

                            "Não foi possível iniciar a experiência."

                        );

                    }

                }

            );


            /* CAMERA PRONTA */

            cena.addEventListener(

                "arReady",

                () => {

                    cameraPronta = true;

                    atualizarCarregamento();

                }

            );


            /* TARGET ENCONTRADO */

            marcador.addEventListener(

                "targetFound",

                () => {

                    marcadorEncontrado = true;


                    if (carregamentoPronto) {

                        prepararInicio();

                    }

                }

            );


            /* TARGET PERDIDO */

            marcador.addEventListener(

                "targetLost",

                () => {

                    marcadorEncontrado = false;


                    clearTimeout(

                        temporizadorInicio

                    );


                    document.body.classList.remove(

                        "alvo-encontrado"

                    );


                    $("estado").textContent =

                        "Volta a apontar para o selo dourado.";


                    $("ativar-som").hidden = true;


                    $("diagnostico-animacao").hidden =
                        true;


                    if (componente) {

                        componente.parar();

                    }


                    pararSom();

                }

            );


            /* ATIVAR SOM */

            $("ativar-som").addEventListener(

                "click",

                () => {

                    if (

                        !audio ||

                        !marcadorEncontrado ||

                        !componente?.ativo

                    ) return;


                    if (audio.error) {

                        audio.load();

                    }


                    reproduzirSom(

                        componente.tempoCiclo

                    );

                }

            );


            /* ERROS MINDAR */

            cena.addEventListener(

                "arError",

                () => {

                    window.mostrarErroAR(

                        "Não foi possível iniciar a câmara. Verifica as permissões."

                    );

                }

            );


            /* REINICIAR */

            $("tentar-novamente").addEventListener(

                "click",

                () => location.reload()

            );


            /* PAGINA OCULTA */

            document.addEventListener(

                "visibilitychange",

                () => {

                    if (document.hidden) {

                        clearTimeout(

                            temporizadorInicio

                        );


                        if (componente) {

                            componente.parar();

                        }


                        pararSom();


                    } else if (

                        marcadorEncontrado &&

                        carregamentoPronto &&

                        !falha

                    ) {

                        prepararInicio();

                    }

                }

            );


            /* SAIR DA PAGINA */

            window.addEventListener(

                "pagehide",

                () => {

                    clearTimeout(

                        temporizadorInicio

                    );


                    clearTimeout(

                        temporizadorCarregamento

                    );


                    controlador.abort();


                    pararSom();


                    if (componente) {

                        componente.ativo = false;

                    }


                    try {

                        cena.systems[

                            "mindar-image-system"

                        ].stop();


                    } catch (erro) {

                        console.warn(erro);

                    }


                    const imagensUnicas = new Set(

                        imagensPreparadas.values()

                    );


                    for (
                        const imagem of imagensUnicas
                    ) {

                        if (imagem?.close) {

                            imagem.close();

                        }

                    }


                    imagensPreparadas.clear();

                    ficheiros.clear();

                }

            );

        }

    );

})();
