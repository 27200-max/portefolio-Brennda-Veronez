/* ==================================================
   BRENNDA VERONEZ
   AR DIGITAL - V56

   PNG ORIGINAL
   220 FRAMES
   20 FPS
   11 SEGUNDOS
   AUDIO SINCRONIZADO
   BUFFER PROGRESSIVO
   ESTABILIZACAO MANTIDA
================================================== */

"use strict";


/* ==================================================
   CONFIGURACOES
================================================== */

const TOTAL_FRAMES = 220;

const FPS = 20;

const FRAME_MS = 1000 / FPS;

const DURACAO_CICLO = TOTAL_FRAMES / FPS;

const ATRASO_INICIO = 1000;


/* PASTA ORIGINAL DOS PNG */

const FRAME_FOLDER = "./Ar_frames_png/";

const FRAME_EXTENSION = ".png";


/* CARREGAMENTO */

const BUFFER_SIZE = 32;

const BUFFER_INICIAL = 24;

const MAX_DOWNLOADS = 4;

const LIMITE_CARREGAMENTO = 180000;

const LIMITE_ESPERA_FRAME = 45000;


/* RESOLUCAO INTERNA */

const LARGURA_CANVAS = 880;

const ALTURA_CANVAS = 1000;


/* DIAGNOSTICO */

const MODO_DIAGNOSTICO =

    new URLSearchParams(location.search)

        .get("debug") === "1";


/* ==================================================
   ESTADO GERAL
================================================== */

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


const controladorDownloads = new AbortController();


window.arPronto = false;

window.arFalhou = false;


const $ = id => document.getElementById(id);


/* ==================================================
   CAMINHOS DOS PNG
================================================== */

function caminhoFrame(numero) {

    return FRAME_FOLDER +

        "frame_" +

        String(numero).padStart(4, "0") +

        FRAME_EXTENSION;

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


    $("circulo-progresso").style.strokeDashoffset =

        326.7256 * (1 - valor / 100);


    if (mensagem) {

        $("texto-carregamento").textContent =

            mensagem;

    }

}


function atualizarCarregamento() {

    if (

        !iniciado ||

        falha ||

        carregamentoPronto

    ) return;


    const preparados = componente

        ? componente.contarBufferInicial()

        : 0;


    const valor =

        (preparados / BUFFER_INICIAL) * 80 +

        (cameraPronta ? 20 : 0);


    progresso(

        valor,

        "A preparar animação: " +

        preparados +

        " de " +

        BUFFER_INICIAL +

        " imagens iniciais."

    );


    if (

        cameraPronta &&

        preparados >= BUFFER_INICIAL

    ) {

        carregamentoPronto = true;

        window.arPronto = true;


        clearTimeout(temporizadorCarregamento);


        progresso(

            100,

            "Experiência preparada!"

        );


        setTimeout(() => {

            if (falha) return;


            $("carregamento-ar").hidden = true;


            $("estado").textContent =

                "Aponta a câmara para o selo dourado.";


            if (marcadorEncontrado) {

                prepararInicio();

            }

        }, 200);

    }

}


/* ==================================================
   ERROS
================================================== */

window.mostrarErroAR = function (mensagem) {

    if (falha) return;


    falha = true;

    window.arFalhou = true;


    controladorDownloads.abort();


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


    $("mensagem-erro").textContent = mensagem;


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


    console.error(

        "AR DIGITAL V56:",

        mensagem

    );

};


/* ==================================================
   AUDIO
================================================== */

function prepararAudio() {

    audio = $("som-envelope");


    if (!audio) return;


    audio.volume = 1;

    audio.loop = false;

    audio.preload = "auto";


    audio.addEventListener("error", () => {

        console.error(

            "Erro no áudio:",

            audio.src,

            audio.error

        );


        if (marcadorEncontrado) {

            $("ativar-som").hidden = false;

            $("ativar-som").textContent =

                "♫ Ativar som";

        }

    });

}


/* AUTORIZAR AUDIO */

async function autorizarAudio() {

    if (!audio) return;


    const pedido = ++audioPedido;


    try {

        audio.muted = false;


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


/* REPRODUZIR AUDIO */

async function reproduzirSom(offset = 0) {

    if (

        !audio ||

        falha ||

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


        if (

            Number.isFinite(audio.duration) &&

            Math.abs(audio.currentTime - offset) > 0.08

        ) {

            audio.currentTime = offset;

        }


        await audio.play();


        if (pedido !== audioPedido) return;


        if (

            !marcadorEncontrado ||

            falha ||

            !componente?.ativo ||

            componente.emEspera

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

            "Erro de reprodução:",

            erro

        );

    }

}


/* PAUSAR AUDIO */

function pausarSom() {

    audioPedido++;


    if (audio) {

        audio.pause();

    }

}


/* PARAR AUDIO */

function pararSom() {

    pausarSom();


    if (!audio) return;


    try {

        audio.currentTime = 0;

    } catch (erro) {

        console.warn(erro);

    }

}


/* ==================================================
   CARREGAR E DESCODIFICAR PNG
================================================== */

async function carregarPNG(numero) {

    const endereco = caminhoFrame(numero);


    for (let tentativa = 1; tentativa <= 3; tentativa++) {

        if (falha) {

            throw new Error("Carregamento interrompido.");

        }


        try {

            const resposta = await fetch(

                endereco,

                {

                    cache: "default",

                    signal: controladorDownloads.signal

                }

            );


            if (!resposta.ok) {

                throw new Error(

                    "HTTP " + resposta.status

                );

            }


            const blob = await resposta.blob();


            if (blob.size < 8) {

                throw new Error(

                    "Ficheiro PNG incompleto."

                );

            }


            /* VALIDAR ASSINATURA PNG */

            const assinatura = new Uint8Array(

                await blob.slice(0, 8).arrayBuffer()

            );


            const assinaturaPNG = [

                137, 80, 78, 71, 13, 10, 26, 10

            ];


            const pngValido = assinaturaPNG.every(

                (valor, indice) =>

                    assinatura[indice] === valor

            );


            if (!pngValido) {

                throw new Error(

                    "O ficheiro não é um PNG válido."

                );

            }


            /* DESCODIFICACAO OTIMIZADA */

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

                        "A utilizar descodificação alternativa."

                    );

                }

            }


            /* ALTERNATIVA PARA MOBILE */

            return await new Promise((resolve, reject) => {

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

                            "Não foi possível descodificar a imagem."

                        )

                    );

                };


                imagem.src = url;

            });


        } catch (erro) {

            if (

                falha ||

                controladorDownloads.signal.aborted

            ) {

                throw erro;

            }


            if (tentativa === 3) {

                throw new Error(

                    "Erro ao carregar " +

                    endereco +

                    ": " +

                    erro.message

                );

            }


            await aguardar(tentativa * 400);

        }

    }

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

            this.fila = [];

            this.necessarios = new Set();

            this.downloads = 0;


            this.ativo = false;

            this.emEspera = false;

            this.frameAtual = 1;

            this.tempoCiclo = 0;

            this.ultimoTick = 0;

            this.inicioEspera = 0;


            this.framesExibidos = 0;

            this.fpsReal = 0;

            this.ultimoDiagnostico = performance.now();


            /* CANVAS */

            this.canvas = document.createElement("canvas");


            this.canvas.width = LARGURA_CANVAS;

            this.canvas.height = ALTURA_CANVAS;


            this.ctx = this.canvas.getContext(

                "2d",

                {

                    alpha: true

                }

            );


            this.ctx.imageSmoothingEnabled = true;

            this.ctx.imageSmoothingQuality = "high";


            /* TEXTURA */

            this.textura = new THREE.CanvasTexture(

                this.canvas

            );


            this.textura.colorSpace =

                THREE.SRGBColorSpace;


            this.textura.minFilter =

                THREE.LinearFilter;


            this.textura.magFilter =

                THREE.LinearFilter;


            this.textura.generateMipmaps = false;


            /* MATERIAL */

            this.material = new THREE.MeshBasicMaterial({

                map: this.textura,

                transparent: true,

                opacity: 1,

                side: THREE.DoubleSide,

                depthWrite: false,

                toneMapped: false

            });


            this.aplicarMaterial = () => {

                const mesh = this.el.getObject3D("mesh");


                if (mesh) {

                    mesh.material = this.material;

                }

            };


            this.el.addEventListener(

                "object3dset",

                this.aplicarMaterial

            );


            this.aplicarMaterial();


            this.el.object3D.visible = false;

        },


        /* =====================================
           CONTAR FRAMES INICIAIS
        ====================================== */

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


        /* =====================================
           SOLICITAR IMAGEM
        ====================================== */

        solicitar: function (numero) {

            if (

                falha ||

                numero < 1 ||

                numero > TOTAL_FRAMES ||

                this.frames.has(numero) ||

                this.pendentes.has(numero)

            ) return;


            this.pendentes.add(numero);


            this.fila.push(numero);


            this.processarFila();

        },


        /* =====================================
           PROCESSAR FILA
        ====================================== */

        processarFila: function () {

            if (falha) return;


            while (

                this.downloads < MAX_DOWNLOADS &&

                this.fila.length > 0

            ) {

                const numero = this.fila.shift();


                this.downloads++;


                this.carregar(numero);

            }

        },


        /* =====================================
           CARREGAR PNG
        ====================================== */

        carregar: async function (numero) {

            try {

                const imagem = await carregarPNG(numero);


                if (

                    falha ||

                    (

                        !this.necessarios.has(numero) &&

                        numero !== this.frameAtual

                    )

                ) {

                    if (imagem.close) imagem.close();


                    return;

                }


                this.frames.set(

                    numero,

                    imagem

                );


                atualizarCarregamento();


            } catch (erro) {

                if (falha) return;


                if (

                    this.necessarios.has(numero) ||

                    numero === this.frameAtual

                ) {

                    window.mostrarErroAR(

                        erro.message

                    );

                }


            } finally {

                this.downloads--;


                this.pendentes.delete(numero);


                this.processarFila();

            }

        },


        /* =====================================
           BUFFER PROGRESSIVO
        ====================================== */

        prepararBuffer: function (inicio = 1) {

            const necessarios = new Set();


            for (

                let i = 0;

                i < BUFFER_SIZE;

                i++

            ) {

                const numero =

                    ((inicio - 1 + i) % TOTAL_FRAMES) + 1;


                necessarios.add(numero);

            }


            this.necessarios = necessarios;


            /* REMOVER PEDIDOS ANTIGOS */

            this.fila = this.fila.filter(numero => {

                if (necessarios.has(numero)) {

                    return true;

                }


                this.pendentes.delete(numero);


                return false;

            });


            /* CARREGAR FRAMES */

            for (const numero of necessarios) {

                this.solicitar(numero);

            }


            /* LIBERTAR MEMORIA */

            for (

                const [numero, imagem]

                of this.frames.entries()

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


        /* =====================================
           DESENHAR FRAME
        ====================================== */

        desenhar: function (numero) {

            const imagem = this.frames.get(numero);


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


        /* =====================================
           INICIAR ANIMACAO
        ====================================== */

        iniciar: function () {

            if (

                falha ||

                !marcadorEncontrado ||

                !carregamentoPronto

            ) return;


            pararSom();


            this.frameAtual = 1;

            this.tempoCiclo = 0;

            this.ultimoTick = 0;

            this.inicioEspera = 0;

            this.emEspera = false;

            this.ativo = true;


            this.el.object3D.visible = false;


            this.prepararBuffer(1);

        },


        /* =====================================
           PARAR ANIMACAO
        ====================================== */

        parar: function () {

            this.ativo = false;

            this.emEspera = false;

            this.tempoCiclo = 0;

            this.ultimoTick = 0;

            this.inicioEspera = 0;


            this.el.object3D.visible = false;


            pararSom();


            if (!falha) {

                this.prepararBuffer(1);

            }

        },


        /* =====================================
           DIAGNOSTICO
        ====================================== */

        atualizarDiagnostico: function (agora) {

            const intervalo =

                agora - this.ultimoDiagnostico;


            if (intervalo < 1000) return;


            this.fpsReal =

                this.framesExibidos * 1000 / intervalo;


            this.framesExibidos = 0;


            this.ultimoDiagnostico = agora;


            if (!MODO_DIAGNOSTICO) return;


            const painel = $("diagnostico-animacao");


            painel.hidden = false;


            painel.textContent = [

                "V56 PNG",

                "Frame: " + this.frameAtual + "/220",

                "FPS: " + this.fpsReal.toFixed(1),

                "Buffer: " + this.frames.size,

                "Downloads: " + this.downloads,

                "Tempo: " + this.tempoCiclo.toFixed(2) + "s",

                this.emEspera

                    ? "A aguardar imagem"

                    : "Em reprodução"

            ].join(" | ");

        },


        /* =====================================
           LOOP PRINCIPAL

           PNG ORIGINAL
           20 FPS
           SEM OMITIR FRAMES
        ====================================== */

        tick: function () {

            if (

                falha ||

                !this.ativo ||

                !marcadorEncontrado

            ) return;


            const agora = performance.now();


            this.atualizarDiagnostico(agora);


            /* PRIMEIRO FRAME */

            if (!this.ultimoTick) {

                if (!this.desenhar(1)) {

                    return;

                }


                this.el.object3D.visible = true;


                this.ultimoTick = agora;


                this.tempoCiclo = 0;


                reproduzirSom(0);


                $("estado").textContent =

                    "Experiência AR Digital";


                return;

            }


            const delta =

                (agora - this.ultimoTick) / 1000;


            this.ultimoTick = agora;


            /* AGUARDAR FRAME */

            if (this.emEspera) {

                const seguinte =

                    this.frameAtual + 1;


                if (!this.frames.has(seguinte)) {

                    this.prepararBuffer(seguinte);


                    if (

                        agora - this.inicioEspera >

                        LIMITE_ESPERA_FRAME

                    ) {

                        window.mostrarErroAR(

                            "Não foi possível preparar o frame " +

                            seguinte +

                            ". Verifica a ligação à Internet."

                        );

                    }


                    return;

                }


                this.emEspera = false;

                this.inicioEspera = 0;


                if (!somBloqueado) {

                    reproduzirSom(

                        this.tempoCiclo

                    );

                }


                $("estado").textContent =

                    "Experiência AR Digital";


                return;

            }


            /* RELOGIO DA ANIMACAO */

            const tempoPretendido =

                Math.min(

                    DURACAO_CICLO,

                    this.tempoCiclo +

                    Math.min(delta, 0.10)

                );


            /* TERMINAR LOOP */

            if (

                this.frameAtual === TOTAL_FRAMES &&

                tempoPretendido >= DURACAO_CICLO

            ) {

                this.iniciar();


                return;

            }


            /* CALCULAR FRAME */

            const framePretendido = Math.min(

                TOTAL_FRAMES,

                Math.floor(

                    tempoPretendido * FPS

                ) + 1

            );


            if (

                framePretendido >

                this.frameAtual

            ) {

                const seguinte =

                    this.frameAtual + 1;


                /* NAO SALTAR IMAGENS */

                if (!this.frames.has(seguinte)) {

                    this.emEspera = true;


                    this.inicioEspera = agora;


                    pausarSom();


                    this.prepararBuffer(seguinte);


                    $("estado").textContent =

                        "A preparar a animação...";


                    return;

                }


                /* AVANCAR */

                this.desenhar(seguinte);


                this.prepararBuffer(seguinte);


                this.tempoCiclo = Math.min(

                    tempoPretendido,

                    seguinte / FPS

                );


            } else {

                this.tempoCiclo = tempoPretendido;

            }


            /* SINCRONIZAR AUDIO */

            if (

                audio &&

                !audio.paused &&

                !audio.seeking &&

                Number.isFinite(audio.duration) &&

                this.tempoCiclo < audio.duration &&

                Math.abs(

                    audio.currentTime -

                    this.tempoCiclo

                ) > 0.35

            ) {

                try {

                    audio.currentTime =

                        this.tempoCiclo;

                } catch (erro) {

                    console.warn(erro);

                }

            }

        },


        /* =====================================
           LIBERTAR RECURSOS
        ====================================== */

        remove: function () {

            this.ativo = false;


            for (const imagem of this.frames.values()) {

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
   CONFIGURACAO DA CAMARA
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

                        width: {

                            ideal: 1280

                        },

                        height: {

                            ideal: 720

                        },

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


                stream = await original(constraints);

            }


            const track = stream.getVideoTracks()[0];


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

            "AR DIGITAL V56 - PNG ORIGINAL"

        );


        const cena =

            document.querySelector("a-scene");


        const marcador = $("marcador");


        const botao = $("iniciar-experiencia");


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


                    /* CARREGAR PNG INICIAIS */

                    componente.prepararBuffer(1);


                    /* INICIAR MINDAR */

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


                clearTimeout(temporizadorInicio);


                document.body.classList.remove(

                    "alvo-encontrado"

                );


                $("estado").textContent =

                    "Volta a apontar para o selo dourado.";


                $("ativar-som").hidden = true;


                $("diagnostico-animacao").hidden = true;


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

                    !componente?.ativo ||

                    componente.emEspera

                ) return;


                if (audio.error) {

                    audio.load();

                }


                reproduzirSom(

                    componente.tempoCiclo

                );

            }

        );


        /* ERRO MINDAR */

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

                clearTimeout(temporizadorInicio);

                clearTimeout(temporizadorCarregamento);


                controladorDownloads.abort();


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

            }

        );

    }

);