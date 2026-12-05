/* ==================================================
   BRENNDA VERONEZ
   AR DIGITAL V54

   ANIMACAO EM TEMPO REAL
   ENVELOPE REDUZIDO
   AUDIO NATIVO
   ESTABILIZACAO MANTIDA
================================================== */

"use strict";


/* CONFIGURACOES */

const TOTAL_FRAMES = 220;

const FPS = 25;

const DURACAO_ANIMACAO = TOTAL_FRAMES / FPS;

const DURACAO_CICLO = 10.84;

const ATRASO_INICIO = 1000;

const FRAME_FOLDER = "./Ar_frames_png/";

const BUFFER_SIZE = 16;

const BUFFER_INICIAL = 12;

const MAX_DOWNLOADS = 4;

const LIMITE_CARREGAMENTO = 90000;


/* TEXTURA OTIMIZADA */

const LARGURA_CANVAS = 880;

const ALTURA_CANVAS = 1000;


/* ESTADO GERAL */

let iniciado = false;

let cameraPronta = false;

let carregamentoPronto = false;

let marcadorEncontrado = false;

let falha = false;

let componente = null;

let temporizadorInicio = null;

let temporizadorCarregamento = null;

let audio = null;

let audioDisponivel = false;

let audioAutorizado = false;

let audioPedido = 0;


window.arPronto = false;

window.arFalhou = false;


const $ = id => document.getElementById(id);


/* ==================================================
   CARREGAMENTO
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

        falha ||

        !iniciado ||

        carregamentoPronto

    ) return;


    let framesProntos = 0;


    if (componente) {

        for (

            let i = 1;

            i <= BUFFER_INICIAL;

            i++

        ) {

            if (componente.frames.has(i)) {

                framesProntos++;

            }

        }

    }


    const valor =

        (framesProntos / BUFFER_INICIAL) * 65 +

        (cameraPronta ? 35 : 0);


    progresso(

        valor,

        "A preparar a animação e a câmara..."

    );


    if (

        cameraPronta &&

        framesProntos >= BUFFER_INICIAL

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


        setTimeout(() => {

            if (falha) return;


            $("carregamento-ar").hidden = true;


            $("estado").textContent =

                "Aponta a câmara para o selo dourado.";


            if (marcadorEncontrado) {

                prepararInicio();

            }

        }, 150);

    }

}


/* ==================================================
   ERROS
================================================== */

window.mostrarErroAR = function (mensagem) {

    if (falha) return;


    falha = true;

    window.arFalhou = true;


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

};


/* ==================================================
   AUDIO NATIVO DO NAVEGADOR
================================================== */

function prepararAudio() {

    audio = $("som-envelope");


    if (!audio) return;


    audio.volume = 1;

    audio.loop = false;

    audio.preload = "auto";


    console.log(

        "V54 - Ficheiro de áudio:",

        audio.src

    );


    audio.addEventListener("canplay", () => {

        audioDisponivel = true;

    });


    audio.addEventListener("error", () => {

        audioDisponivel = false;


        console.error(

            "Erro no áudio:",

            audio.src,

            audio.error

        );


        if (marcadorEncontrado) {

            $("estado").textContent =

                "Não foi possível carregar a música.";

            $("ativar-som").hidden = false;

            $("ativar-som").textContent =

                "♫ Tentar carregar som";

        }

    });


    if (audio.readyState >= 2) {

        audioDisponivel = true;

    }

}


/* AUTORIZAR AUDIO NO CLIQUE INICIAL */

async function autorizarAudio() {

    if (!audio) return;


    const pedido = ++audioPedido;


    try {

        audio.muted = false;


        await audio.play();


        if (pedido !== audioPedido) return;


        audio.pause();


        audio.currentTime = 0;


        audioAutorizado = true;


    } catch (erro) {

        audioAutorizado = false;


        console.warn(

            "O áudio necessita de autorização:",

            erro

        );

    }

}


/* REPRODUZIR */

async function reproduzirSom(offset = 0) {

    if (!audio || falha || !marcadorEncontrado) {

        return;

    }


    const pedido = ++audioPedido;


    try {

        audio.pause();


        audio.muted = false;

        audio.volume = 1;


        if (Number.isFinite(audio.duration)) {

            audio.currentTime = Math.min(

                offset,

                Math.max(0, audio.duration - 0.05)

            );

        }


        await audio.play();


        if (

            pedido !== audioPedido ||

            !marcadorEncontrado ||

            falha

        ) {

            if (!marcadorEncontrado || falha) {

                audio.pause();

            }

            return;

        }


        audioDisponivel = true;

        audioAutorizado = true;


        $("ativar-som").hidden = true;


    } catch (erro) {

        if (pedido !== audioPedido) return;


        console.warn(

            "Não foi possível iniciar o som:",

            erro

        );


        $("ativar-som").hidden = false;

        $("ativar-som").textContent =

            "♫ Ativar som";

    }

}


/* PARAR */

function pararSom() {

    audioPedido++;


    if (!audio) return;


    audio.pause();


    try {

        audio.currentTime = 0;

    } catch (erro) {

        console.warn(erro);

    }

}


/* SINCRONIZAR AUDIO */

function sincronizarSom(tempoVisual) {

    if (

        !audio ||

        audio.paused ||

        !audioDisponivel

    ) return;


    if (

        Number.isFinite(audio.duration) &&

        tempoVisual >= audio.duration

    ) return;


    const diferenca = Math.abs(

        audio.currentTime - tempoVisual

    );


    if (diferenca > 0.35) {

        try {

            audio.currentTime = tempoVisual;

        } catch (erro) {

            console.warn(erro);

        }

    }

}


/* ==================================================
   CAMINHOS DOS FRAMES
================================================== */

function caminhoFrame(numero) {

    return FRAME_FOLDER +

        "frame_" +

        String(numero).padStart(4, "0") +

        ".png";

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

            this.downloads = 0;


            this.ativo = false;

            this.frameAtual = 1;

            this.inicioCiclo = 0;

            this.tempoCiclo = 0;

            this.ultimaSincronizacao = 0;


            /* CANVAS OTIMIZADO */

            this.canvas =

                document.createElement("canvas");


            this.canvas.width =

                LARGURA_CANVAS;


            this.canvas.height =

                ALTURA_CANVAS;


            this.ctx =

                this.canvas.getContext(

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


        /* =====================================
           SOLICITAR FRAME
        ====================================== */

        solicitar: function (numero) {

            if (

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
           FILA DE DOWNLOADS
        ====================================== */

        processarFila: function () {

            if (falha) return;


            while (

                this.downloads < MAX_DOWNLOADS &&

                this.fila.length > 0

            ) {

                const numero =

                    this.fila.shift();


                this.downloads++;


                this.carregar(numero);

            }

        },


        /* =====================================
           CARREGAR IMAGEM
        ====================================== */

        carregar: function (numero, tentativa = 1) {

            const imagem = new Image();


            imagem.decoding = "async";


            imagem.onload = async () => {

                if (falha) return;


                let frame = imagem;


                /*
                   Reduzir a memoria necessaria
                   para os frames em cache.
                */

                if (typeof createImageBitmap === "function") {

                    try {

                        frame = await createImageBitmap(

                            imagem,

                            {

                                resizeWidth: LARGURA_CANVAS,

                                resizeHeight: ALTURA_CANVAS,

                                resizeQuality: "high"

                            }

                        );

                    } catch (erro) {

                        frame = imagem;

                    }

                }


                if (falha) {

                    if (frame.close) {

                        frame.close();

                    }

                    return;

                }


                this.frames.set(

                    numero,

                    frame

                );


                this.pendentes.delete(numero);


                this.downloads--;


                atualizarCarregamento();


                this.processarFila();

            };


            imagem.onerror = () => {

                if (falha) return;


                if (tentativa < 3) {

                    setTimeout(() => {

                        this.carregar(

                            numero,

                            tentativa + 1

                        );

                    }, 300 * tentativa);


                    return;

                }


                this.downloads--;


                this.pendentes.delete(numero);


                window.mostrarErroAR(

                    "Não foi possível carregar o frame " +

                    String(numero).padStart(4, "0")

                );

            };


            imagem.src =

                caminhoFrame(numero);

        },


        /* =====================================
           BUFFER DE IMAGENS
        ====================================== */

        prepararFrames: function (inicio = 1) {

            for (

                let i = 0;

                i < BUFFER_SIZE;

                i++

            ) {

                const numero =

                    ((inicio - 1 + i) %

                    TOTAL_FRAMES) + 1;


                this.solicitar(numero);

            }

        },


        /* =====================================
           DESENHAR
        ====================================== */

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


            return true;

        },


        /* =====================================
           LIBERTAR MEMORIA
        ====================================== */

        limparMemoria: function (referencia) {

            const manter = new Set();


            for (

                let i = -3;

                i < BUFFER_SIZE;

                i++

            ) {

                const numero =

                    (

                        (

                            referencia - 1 +

                            i +

                            TOTAL_FRAMES

                        ) % TOTAL_FRAMES

                    ) + 1;


                manter.add(numero);

            }


            manter.add(this.frameAtual);


            for (

                const [numero, imagem]

                of this.frames.entries()

            ) {

                if (!manter.has(numero)) {

                    if (imagem.close) {

                        imagem.close();

                    }


                    this.frames.delete(numero);

                }

            }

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


            this.prepararFrames(1);


            this.frameAtual = 1;

            this.tempoCiclo = 0;

            this.inicioCiclo = 0;

            this.ultimaSincronizacao = 0;

            this.ativo = true;


            this.el.object3D.visible = false;

        },


        /* =====================================
           PARAR ANIMACAO
        ====================================== */

        parar: function () {

            this.ativo = false;

            this.inicioCiclo = 0;

            this.tempoCiclo = 0;


            this.el.object3D.visible = false;


            pararSom();


            if (!falha) {

                this.prepararFrames(1);

            }

        },


        /* =====================================
           LOOP EM TEMPO REAL

           DURACAO DE 8.8 SEGUNDOS
           SEM MOVIMENTO EM CAMARA LENTA
        ====================================== */

        tick: function () {

            if (

                falha ||

                !this.ativo ||

                !marcadorEncontrado

            ) return;


            const agora = performance.now();


            /* PRIMEIRO FRAME */

            if (this.inicioCiclo === 0) {

                if (!this.desenhar(1)) {

                    return;

                }


                this.el.object3D.visible = true;


                this.inicioCiclo = agora;


                this.ultimaSincronizacao = agora;


                reproduzirSom(0);


                $("estado").textContent =

                    "Experiência AR Digital";


                return;

            }


            /* TEMPO REAL */

            this.tempoCiclo =

                (agora - this.inicioCiclo) / 1000;


            const duracaoAudio =

                audio && Number.isFinite(audio.duration)

                    ? audio.duration

                    : DURACAO_CICLO;


            const duracaoCiclo =

                Math.max(

                    DURACAO_ANIMACAO,

                    duracaoAudio

                );


            /* REINICIAR LOOP */

            if (this.tempoCiclo >= duracaoCiclo) {

                pararSom();


                this.iniciar();


                return;

            }


            /* FRAME CORRESPONDENTE AO TEMPO */

            const framePretendido = Math.min(

                TOTAL_FRAMES,

                Math.floor(

                    this.tempoCiclo * FPS

                ) + 1

            );


            /* PREPARAR PROXIMAS IMAGENS */

            this.prepararFrames(framePretendido);


            /* MANTER ULTIMO FRAME DISPONIVEL */

            if (

                framePretendido !== this.frameAtual

            ) {

                if (

                    this.frames.has(framePretendido)

                ) {

                    this.desenhar(framePretendido);


                } else {

                    /*
                       Procurar uma imagem proxima
                       sem recuar na animacao.
                    */

                    for (

                        let i = framePretendido - 1;

                        i > Math.max(

                            this.frameAtual,

                            framePretendido - 4

                        );

                        i--

                    ) {

                        if (this.frames.has(i)) {

                            this.desenhar(i);

                            break;

                        }

                    }

                }

            }


            /* ULTIMO FRAME E NOTA FINAL */

            if (

                this.tempoCiclo >=

                DURACAO_ANIMACAO

            ) {

                if (

                    this.frameAtual !== TOTAL_FRAMES &&

                    this.frames.has(TOTAL_FRAMES)

                ) {

                    this.desenhar(TOTAL_FRAMES);

                }


                this.prepararFrames(1);

            }


            /* LIMPAR MEMORIA PERIODICAMENTE */

            if (

                agora - this.ultimaSincronizacao >

                500

            ) {

                this.limparMemoria(framePretendido);


                sincronizarSom(this.tempoCiclo);


                this.ultimaSincronizacao = agora;

            }

        }

    }

);


/* ==================================================
   SELO RECONHECIDO
================================================== */

function prepararInicio() {

    clearTimeout(temporizadorInicio);


    if (

        falha ||

        !marcadorEncontrado ||

        !carregamentoPronto

    ) return;


    $("estado").textContent =

        "Selo reconhecido.";


    if (componente) {

        componente.prepararFrames(1);

    }


    temporizadorInicio = setTimeout(() => {

        if (

            !marcadorEncontrado ||

            falha

        ) return;


        document.body.classList.add(

            "alvo-encontrado"

        );


        if (componente) {

            componente.iniciar();

        }

    }, ATRASO_INICIO);

}


/* ==================================================
   CONFIGURACAO DA CAMARA

   EQUILIBRIO ENTRE QUALIDADE E DESEMPENHO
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


            let stream;


            const video =

                typeof constraints.video === "object"

                    ? constraints.video

                    : {};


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

                        Object.keys(

                            configuracoes

                        ).length > 0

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

                    console.warn(erro);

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

        console.log("AR DIGITAL - V54");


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

                "A câmara não está disponível. " +

                "Utiliza um endereço HTTPS."

            );


            return;

        }


        configurarCamera();


        /* BOTAO INICIAL */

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


                /*
                   O primeiro clique permite
                   autorizar a reproducao de audio.
                */

                autorizarAudio();


                $("inicio-ar").hidden = true;

                $("carregamento-ar").hidden = false;


                progresso(

                    1,

                    "A iniciar a experiência..."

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

                            "A animação não está preparada."

                        );

                    }


                    componente.prepararFrames(1);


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


        /* CAMARA PRONTA */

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

                if (!audio || !marcadorEncontrado) {

                    return;

                }


                if (audio.error) {

                    audio.load();

                }


                const tempo = componente

                    ? componente.tempoCiclo

                    : 0;


                reproduzirSom(tempo);

            }

        );


        /* ERRO MINDAR */

        cena.addEventListener(

            "arError",

            () => {

                window.mostrarErroAR(

                    "Não foi possível iniciar a câmara. " +

                    "Verifica as permissões."

                );

            }

        );


        /* TENTAR NOVAMENTE */

        $("tentar-novamente").addEventListener(

            "click",

            () => location.reload()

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