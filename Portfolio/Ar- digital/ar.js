/* ==================================================
   BRENNDA VERONEZ
   AR DIGITAL - V57

   PNG ORIGINAL
   220 FRAMES / 20 FPS / 11 SEGUNDOS
   PRE-CARREGAMENTO INTEGRAL
   AUDIO CONTINUO
   ENVELOPE REDUZIDO EM 20%
   ESTABILIZACAO MANTIDA
================================================== */

"use strict";

(() => {

    /* CONFIGURACOES */

    const TOTAL_FRAMES = 220;
    const FPS = 20;
    const DURACAO = 11;

    const FRAME_FOLDER = "./Ar_frames_png/";

    const AUDIO_PATH =
        "./musica/ar-digital-sincronizada.wav";

    const ATRASO_INICIO = 1000;

    const MAX_DOWNLOADS = 6;
    const MAX_DECODIFICACOES = 3;

    const BUFFER_SIZE = 30;
    const BUFFER_INICIAL = 24;

    const LIMITE_CARREGAMENTO = 300000;

    const LARGURA_CANVAS = 880;
    const ALTURA_CANVAS = 1000;

    const DEBUG = new URLSearchParams(
        location.search
    ).get("debug") === "1";


    /* ESTADO */

    let iniciado = false;
    let cameraPronta = false;
    let carregamentoPronto = false;
    let marcadorEncontrado = false;
    let falha = false;

    let componente = null;
    let audio = null;

    let audioPedido = 0;
    let somBloqueado = false;

    let temporizadorInicio = null;
    let temporizadorCarregamento = null;

    let framesDescarregados = 0;

    const ficheiros = new Map();

    const controlador = new AbortController();

    const $ = id => document.getElementById(id);

    window.arPronto = false;
    window.arFalhou = false;


    /* CAMINHOS */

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


    /* PROGRESSO */

    function progresso(valor, mensagem) {

        valor = Math.max(
            0,
            Math.min(100, Math.round(valor))
        );

        $("percentagem").textContent =
            valor + "%";

        $("barra-progresso").style.width =
            valor + "%";

        $("circulo-progresso").style.strokeDashoffset =
            326.7256 * (1 - valor / 100);

        $("texto-carregamento").textContent =
            mensagem;

    }


    function atualizarCarregamento() {

        if (!iniciado || falha || carregamentoPronto) {
            return;
        }

        const preparados = componente
            ? componente.contarBufferInicial()
            : 0;

        const valor =
            (framesDescarregados / TOTAL_FRAMES) * 80 +
            (preparados / BUFFER_INICIAL) * 10 +
            (cameraPronta ? 10 : 0);

        let mensagem;

        if (framesDescarregados < TOTAL_FRAMES) {

            mensagem =
                "A carregar animação: " +
                framesDescarregados +
                " de 220 imagens.";

        } else if (preparados < BUFFER_INICIAL) {

            mensagem =
                "A preparar a animação...";

        } else {

            mensagem =
                "A preparar a câmara...";

        }

        progresso(valor, mensagem);

        if (
            cameraPronta &&
            framesDescarregados === TOTAL_FRAMES &&
            preparados >= BUFFER_INICIAL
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


    /* ERROS */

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

        console.error("AR V57:", mensagem);

    };


    /* ==================================================
       AUDIO
       SEM SOM DURANTE O CARREGAMENTO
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

            console.error(
                "Erro no áudio:",
                audio.src,
                audio.error
            );

            if (marcadorEncontrado) {

                $("ativar-som").hidden = false;

            }

        });

    }


    /* AUTORIZAR SEM REPRODUZIR SOM AUDIVEL */

    async function autorizarAudio() {

        if (!audio) return;

        const pedido = ++audioPedido;

        try {

            audio.muted = true;

            await audio.play();

            if (pedido !== audioPedido) return;

            audio.pause();

            audio.currentTime = 0;

            somBloqueado = false;

        } catch (erro) {

            somBloqueado = true;

            console.warn(
                "Autorização de áudio:",
                erro
            );

        }

    }


    /* REPRODUZIR APENAS QUANDO APARECE O ENVELOPE */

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
                falha ||
                !componente?.ativo
            ) {

                audio.pause();

                return;

            }

            somBloqueado = false;

            $("ativar-som").hidden = true;

        } catch (erro) {

            if (pedido !== audioPedido) return;

            somBloqueado = true;

            $("ativar-som").hidden = false;

            $("ativar-som").textContent =
                "♫ Ativar som";

            console.warn(
                "Reprodução de áudio:",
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
       DESCARREGAR PNG ANTES DA EXPERIENCIA
       SEM DESCODIFICAR TODOS AO MESMO TEMPO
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

                framesDescarregados++;

                atualizarCarregamento();

                return;

            } catch (erro) {

                if (falha) return;

                if (tentativa === 3) {

                    throw new Error(
                        endereco + ": " + erro.message
                    );

                }

                await aguardar(
                    tentativa * 400
                );

            }

        }

    }


    /* DESCARREGAR A SEQUENCIA COMPLETA */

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

        if (framesDescarregados !== TOTAL_FRAMES) {

            throw new Error(
                "A sequência PNG está incompleta."
            );

        }

        componente.prepararBuffer(1);

        atualizarCarregamento();

    }


    /* ==================================================
       DESCODIFICACAO DE IMAGENS
    ================================================== */

    async function descodificarPNG(blob) {

        if (typeof createImageBitmap === "function") {

            try {

                return await createImageBitmap(

                    blob,

                    {
                        resizeWidth: LARGURA_CANVAS,
                        resizeHeight: ALTURA_CANVAS,
                        resizeQuality: "high"
                    }

                );

            } catch (erro) {

                console.warn(
                    "Descodificação alternativa."
                );

            }

        }

        return new Promise((resolve, reject) => {

            const url = URL.createObjectURL(blob);

            const imagem = new Image();

            imagem.onload = () => {

                URL.revokeObjectURL(url);

                resolve(imagem);

            };

            imagem.onerror = () => {

                URL.revokeObjectURL(url);

                reject(

                    new Error(
                        "Não foi possível preparar o PNG."
                    )

                );

            };

            imagem.src = url;

        });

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

                this.frames = new Map();
                this.pendentes = new Set();
                this.necessarios = new Set();

                this.fila = [];

                this.descodificacoes = 0;

                this.ativo = false;
                this.emEspera = false;

                this.frameAtual = 1;

                this.tempoCiclo = 0;
                this.inicioCiclo = 0;

                this.framesExibidos = 0;
                this.framesOmitidos = 0;

                this.ultimoDiagnostico =
                    performance.now();


                /* TAMANHO DO ENVELOPE */

                this.el.setAttribute(
                    "width",
                    2.208
                );

                this.el.setAttribute(
                    "height",
                    2.509091
                );

                this.el.setAttribute(

                    "position",

                    {
                        x: 0,
                        y: 0.74304,
                        z: 0.001
                    }

                );


                /* CANVAS */

                this.canvas =
                    document.createElement("canvas");

                this.canvas.width =
                    LARGURA_CANVAS;

                this.canvas.height =
                    ALTURA_CANVAS;

                this.ctx = this.canvas.getContext(

                    "2d",

                    { alpha: true }

                );

                this.ctx.imageSmoothingEnabled =
                    true;

                this.ctx.imageSmoothingQuality =
                    "high";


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


            /* CONTAR BUFFER INICIAL */

            contarBufferInicial: function () {

                let total = 0;

                for (
                    let i = 1;
                    i <= BUFFER_INICIAL;
                    i++
                ) {

                    if (this.frames.has(i)) {

                        total++;

                    }

                }

                return total;

            },


            /* SOLICITAR FRAME */

            solicitar: function (numero) {

                if (

                    falha ||

                    numero < 1 ||

                    numero > TOTAL_FRAMES ||

                    this.frames.has(numero) ||

                    this.pendentes.has(numero) ||

                    !ficheiros.has(numero)

                ) return;

                this.pendentes.add(numero);

                this.fila.push(numero);

                this.processarFila();

            },


            /* PROCESSAR FILA */

            processarFila: function () {

                if (falha) return;

                while (

                    this.descodificacoes <
                        MAX_DECODIFICACOES &&

                    this.fila.length > 0

                ) {

                    const numero =
                        this.fila.shift();

                    this.descodificacoes++;

                    this.descodificar(numero);

                }

            },


            /* DESCODIFICAR FRAME */

            descodificar: async function (numero) {

                try {

                    const blob =
                        ficheiros.get(numero);

                    const imagem =
                        await descodificarPNG(blob);

                    if (

                        falha ||

                        !this.necessarios.has(numero)

                    ) {

                        if (imagem.close) {

                            imagem.close();

                        }

                        return;

                    }

                    this.frames.set(
                        numero,
                        imagem
                    );

                    atualizarCarregamento();

                } catch (erro) {

                    if (!falha) {

                        window.mostrarErroAR(

                            "Erro no frame " +
                            numero +
                            ": " +
                            erro.message

                        );

                    }

                } finally {

                    this.pendentes.delete(numero);

                    this.descodificacoes--;

                    this.processarFila();

                }

            },


            /* PREPARAR BUFFER */

            prepararBuffer: function (inicio = 1) {

                const necessarios = new Set();

                for (
                    let i = 0;
                    i < BUFFER_SIZE;
                    i++
                ) {

                    const numero =

                        ((inicio - 1 + i) %
                        TOTAL_FRAMES) + 1;

                    necessarios.add(numero);

                }

                this.necessarios =
                    necessarios;


                /* RETIRAR PEDIDOS ANTIGOS */

                this.fila = this.fila.filter(numero => {

                    if (necessarios.has(numero)) {

                        return true;

                    }

                    this.pendentes.delete(numero);

                    return false;

                });


                /* PEDIR IMAGENS */

                for (const numero of necessarios) {

                    this.solicitar(numero);

                }


                /* LIBERTAR MEMORIA */

                for (
                    const [numero, imagem]
                    of this.frames
                ) {

                    if (

                        !necessarios.has(numero) &&

                        numero !== this.frameAtual

                    ) {

                        if (imagem.close) {

                            imagem.close();

                        }

                        this.frames.delete(numero);

                    }

                }

            },


            /* DESENHAR */

            desenhar: function (numero) {

                const imagem =
                    this.frames.get(numero);

                if (!imagem) {

                    this.solicitar(numero);

                    return false;

                }

                this.ctx.clearRect(

                    0,

                    0,

                    LARGURA_CANVAS,

                    ALTURA_CANVAS

                );

                this.ctx.drawImage(

                    imagem,

                    0,

                    0,

                    LARGURA_CANVAS,

                    ALTURA_CANVAS

                );

                this.textura.needsUpdate = true;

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

                this.emEspera = false;

                this.frameAtual = 1;

                this.tempoCiclo = 0;

                this.inicioCiclo = 0;

                this.el.object3D.visible = false;

                this.prepararBuffer(1);

            },


            /* PARAR */

            parar: function () {

                this.ativo = false;

                this.emEspera = false;

                this.inicioCiclo = 0;

                this.tempoCiclo = 0;

                this.el.object3D.visible = false;

                pararSom();

                if (!falha) {

                    this.prepararBuffer(1);

                }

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

                    "V57 PNG",

                    "Carregados: " +
                        framesDescarregados +
                        "/220",

                    "Frame: " +
                        this.frameAtual +
                        "/220",

                    "FPS: " +
                        fpsReal.toFixed(1),

                    "Buffer: " +
                        this.frames.size,

                    "Omitidos: " +
                        this.framesOmitidos,

                    "Tempo: " +
                        this.tempoCiclo.toFixed(2) +
                        "s",

                    "Som: " +
                        (
                            audio && !audio.paused
                                ? "Ativo"
                                : "Parado"
                        )

                ].join(" | ");

            },


            /* ==================================================
               LOOP PRINCIPAL

               AUDIO SEM INTERRUPCOES ARTIFICIAIS
               VELOCIDADE ORIGINAL DE 20 FPS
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

                    if (
                        this.contarBufferInicial() <
                        BUFFER_INICIAL
                    ) {

                        this.prepararBuffer(1);

                        return;

                    }

                    if (!this.desenhar(1)) {

                        return;

                    }

                    this.el.object3D.visible = true;

                    this.inicioCiclo = agora;

                    this.tempoCiclo = 0;

                    this.framesOmitidos = 0;

                    reproduzirSom(0);

                    $("estado").textContent =
                        "Experiência AR Digital";

                    return;

                }


                /* TEMPO REAL */

                this.tempoCiclo =

                    (agora - this.inicioCiclo) /
                    1000;


                /* AUDIO COMO REFERENCIA */

                if (

                    audio &&

                    !audio.paused &&

                    !audio.seeking &&

                    !audio.ended &&

                    audio.readyState >= 2 &&

                    !somBloqueado

                ) {

                    this.tempoCiclo =
                        audio.currentTime;

                    this.inicioCiclo =

                        agora -
                        audio.currentTime * 1000;

                }


                /* TERMINAR O CICLO */

                const duracaoCiclo =

                    audio &&
                    Number.isFinite(audio.duration)

                        ? Math.max(
                            DURACAO,
                            audio.duration
                        )

                        : DURACAO;

                if (
                    this.tempoCiclo >= duracaoCiclo
                ) {

                    this.iniciar();

                    return;

                }


                /* FRAME PRETENDIDO */

                const pretendido = Math.min(

                    TOTAL_FRAMES,

                    Math.floor(
                        this.tempoCiclo * FPS
                    ) + 1

                );


                /* PREPARAR IMAGENS SEGUINTES */

                this.prepararBuffer(pretendido);


                /* APRESENTAR FRAME */

                if (
                    pretendido > this.frameAtual
                ) {

                    let disponivel = pretendido;

                    /*
                       Se o frame exato ainda nao estiver
                       preparado, procurar um frame recente.

                       Nao parar nem reposicionar o audio.
                    */

                    while (

                        disponivel > this.frameAtual &&

                        !this.frames.has(disponivel)

                    ) {

                        disponivel--;

                    }

                    if (
                        disponivel > this.frameAtual
                    ) {

                        this.framesOmitidos +=

                            Math.max(

                                0,

                                disponivel -
                                this.frameAtual -
                                1

                            );

                        this.desenhar(disponivel);

                    }

                }


                this.atualizarDiagnostico(agora);

            },


            /* LIBERTAR RECURSOS */

            remove: function () {

                this.ativo = false;

                for (
                    const imagem of this.frames.values()
                ) {

                    if (imagem.close) {

                        imagem.close();

                    }

                }

                this.frames.clear();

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

        componente.prepararBuffer(1);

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
       CONFIGURACAO MANTIDA DA V56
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

            console.log("AR DIGITAL V57");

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


                    /* AUDIO SILENCIADO */

                    autorizarAudio();

                    $("inicio-ar").hidden = true;

                    $("carregamento-ar").hidden = false;

                    progresso(

                        1,

                        "A descarregar a animação..."

                    );

                    temporizadorCarregamento =

                        setTimeout(() => {

                            if (!carregamentoPronto) {

                                window.mostrarErroAR(

                                    "O carregamento demorou demasiado. Verifica a Internet."

                                );

                            }

                        }, LIMITE_CARREGAMENTO);

                    try {

                        if (!componente) {

                            throw new Error(

                                "A animação não está disponível."

                            );

                        }


                        /* DESCARREGAR OS 220 PNG */

                        await descarregarAnimacao();

                        if (falha) return;


                        /* INICIAR CAMERA */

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


            /* ATIVAR SOM MANUALMENTE */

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


            /* ERROS DA CAMERA */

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

                    ficheiros.clear();

                }

            );

        }

    );

})();