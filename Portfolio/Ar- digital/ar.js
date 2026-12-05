/* ==================================================
   BRENNDA VERONEZ
   AR DIGITAL V52

   MINDAR
   ESTABILIZACAO REFORCADA
   ANIMACAO SEQUENCIAL
   AUDIO SINCRONIZADO
================================================== */

"use strict";


/* ==================================================
   CONFIGURACOES
================================================== */

const TOTAL_FRAMES = 220;

const FPS = 25;

const FRAME_DURATION = 1000 / FPS;

const FRAME_FOLDER = "./Ar_frames_png/";

const AUDIO_PATH =
    "./m%C3%BAsica/ar-digital-sincronizada.wav";

const ATRASO_INICIO = 3000;

const BUFFER_SIZE = 24;

const BUFFER_INICIAL = 12;

const MAX_DOWNLOADS = 4;

const LIMITE_CARREGAMENTO = 90000;

const DURACAO_ANIMACAO =
    TOTAL_FRAMES * FRAME_DURATION;

const LARGURA_CANVAS = 1100;

const ALTURA_CANVAS = 1250;


/* ==================================================
   ESTADO GERAL
================================================== */

let cameraPreparada = false;

let experienciaIniciada = false;

let carregamentoConcluido = false;

let marcadorEncontrado = false;

let falha = false;

let temporizadorInicio = null;

let temporizadorCarregamento = null;

let audioContext = null;

let audioBuffer = null;

let audioSource = null;

let audioInicio = 0;

let audioOffset = 0;

let audioAtivo = false;

let audioPreparado = false;

let framesIniciais = 0;

let componenteAnimacao = null;

window.arPronto = false;

window.arFalhou = false;


const $ = id => document.getElementById(id);


/* ==================================================
   CARREGAMENTO VISUAL
================================================== */

function atualizarProgresso(valor, mensagem) {

    valor = Math.max(
        0,
        Math.min(100, Math.round(valor))
    );

    $("percentagem").textContent =
        `${valor}%`;

    $("barra-progresso").style.width =
        `${valor}%`;

    $("circulo-progresso").style.strokeDashoffset =
        326.7256 * (1 - valor / 100);

    if (mensagem) {

        $("texto-carregamento").textContent =
            mensagem;

    }

}


function verificarCarregamento() {

    if (
        falha ||
        carregamentoConcluido ||
        !experienciaIniciada
    ) return;


    const progressoFrames =
        Math.min(
            1,
            framesIniciais / BUFFER_INICIAL
        ) * 45;

    const progressoCamera =
        cameraPreparada ? 35 : 0;

    const progressoAudio =
        audioPreparado ? 19 : 0;


    const progresso =
        1 +
        progressoFrames +
        progressoCamera +
        progressoAudio;


    atualizarProgresso(
        progresso,
        "A preparar a animação, a câmara e o som..."
    );


    if (

        cameraPreparada &&

        audioPreparado &&

        framesIniciais >= BUFFER_INICIAL

    ) {

        carregamentoConcluido = true;

        window.arPronto = true;

        clearTimeout(
            temporizadorCarregamento
        );


        atualizarProgresso(
            100,
            "Experiência preparada!"
        );


        setTimeout(() => {

            if (falha) return;

            $("carregamento-ar").hidden = true;

            $("estado").textContent =
                "Aponta a câmara para o selo dourado.";

            if (marcadorEncontrado) {

                prepararInicioAnimacao();

            }

        }, 250);

    }

}


/* ==================================================
   CONTROLO DE ERROS
================================================== */

window.mostrarErroAR = function (mensagem) {

    if (falha) return;

    falha = true;

    window.arFalhou = true;


    clearTimeout(temporizadorInicio);

    clearTimeout(temporizadorCarregamento);


    pararAudio(true);


    if (componenteAnimacao) {

        componenteAnimacao.parar();

    }


    $("inicio-ar").hidden = true;

    $("carregamento-ar").hidden = true;

    $("erro-ar").hidden = false;

    $("mensagem-erro").textContent =
        mensagem;


    try {

        const cena =
            document.querySelector("a-scene");

        cena.systems[
            "mindar-image-system"
        ].stop();

    } catch (erro) {

        console.warn(erro);

    }


    document.querySelectorAll("video")
        .forEach(video => {

            const stream = video.srcObject;

            if (stream) {

                stream.getTracks()
                    .forEach(track => track.stop());

            }

        });

};


/* ==================================================
   PREPARACAO DO AUDIO
================================================== */

async function prepararAudio() {

    const AudioContextClass =

        window.AudioContext ||

        window.webkitAudioContext;


    if (!AudioContextClass) {

        throw new Error(
            "O navegador não suporta Web Audio."
        );

    }


    audioContext = new AudioContextClass();


    await audioContext.resume();


    const resposta =
        await fetch(AUDIO_PATH);

    if (!resposta.ok) {

        throw new Error(
            "Não foi possível encontrar a música na pasta música."
        );

    }


    const dados =
        await resposta.arrayBuffer();


    audioBuffer =
        await audioContext.decodeAudioData(dados);


    audioPreparado = true;


    verificarCarregamento();

}


/* ==================================================
   REPRODUZIR AUDIO
================================================== */

function reproduzirAudio(offset = 0) {

    if (!audioContext || !audioBuffer) return;


    pararAudio(false);


    audioOffset = Math.max(
        0,
        Math.min(
            offset,
            audioBuffer.duration - 0.001
        )
    );


    audioSource =
        audioContext.createBufferSource();


    audioSource.buffer = audioBuffer;

    audioSource.loop = false;


    audioSource.connect(
        audioContext.destination
    );


    audioInicio =
        audioContext.currentTime - audioOffset;


    audioSource.start(0, audioOffset);

    audioAtivo = true;

}


function tempoAudio() {

    if (!audioContext || !audioAtivo) {

        return audioOffset;

    }

    return Math.min(

        audioBuffer.duration,

        audioContext.currentTime - audioInicio

    );

}


/* ==================================================
   PAUSAR AUDIO
================================================== */

function pararAudio(reiniciar = false) {

    if (audioAtivo && audioContext) {

        audioOffset = tempoAudio();

    }


    if (audioSource) {

        try {

            audioSource.stop();

            audioSource.disconnect();

        } catch (erro) {

            // Audio ja terminado.

        }

        audioSource = null;

    }


    audioAtivo = false;


    if (reiniciar) {

        audioOffset = 0;

    }

}


/* ==================================================
   CAMINHOS DOS FRAMES
================================================== */

function caminhoFrame(numero) {

    const nome =
        String(numero).padStart(4, "0");

    return `${FRAME_FOLDER}frame_${nome}.png`;

}


/* ==================================================
   COMPONENTE AFRAME

   ANIMACAO SEM SALTAR FRAMES
================================================== */

AFRAME.registerComponent(
    "sequencia-envelope",
    {

        init: function () {

            componenteAnimacao = this;


            const THREE = AFRAME.THREE;


            this.frames = new Map();

            this.pendentes = new Set();

            this.fila = [];

            this.downloadsAtivos = 0;


            this.frameAtual = 1;

            this.ativo = false;

            this.emEspera = false;

            this.tempoAcumulado = 0;

            this.tempoCiclo = 0;

            this.tempoUltimoFrame = 0;


            this.canvas =
                document.createElement("canvas");


            this.canvas.width = LARGURA_CANVAS;

            this.canvas.height = ALTURA_CANVAS;


            this.ctx = this.canvas.getContext(
                "2d",
                {
                    alpha: true
                }
            );


            this.ctx.imageSmoothingEnabled =
                true;


            this.ctx.imageSmoothingQuality =
                "high";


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
           FILA DE CARREGAMENTO
        ====================================== */

        solicitarFrame: function (numero) {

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


        processarFila: function () {

            if (falha) return;


            while (

                this.downloadsAtivos <
                    MAX_DOWNLOADS &&

                this.fila.length > 0

            ) {

                const numero =
                    this.fila.shift();


                this.downloadsAtivos++;


                this.carregarFrame(numero);

            }

        },


        carregarFrame: function (numero) {

            const imagem = new Image();

            imagem.decoding = "async";


            imagem.onload = () => {

                this.frames.set(numero, imagem);


                this.pendentes.delete(numero);


                this.downloadsAtivos--;


                if (!carregamentoConcluido) {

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

                    framesIniciais = total;

                    verificarCarregamento();

                }


                this.processarFila();

            };


            imagem.onerror = () => {

                this.pendentes.delete(numero);

                this.downloadsAtivos--;


                window.mostrarErroAR(

                    "Não foi possível carregar o frame " +

                    String(numero).padStart(4, "0") +

                    ". Verifica a pasta Ar_frames_png."

                );

            };


            imagem.src =
                caminhoFrame(numero);

        },


        /* =====================================
           BUFFER DA ANIMACAO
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


                this.solicitarFrame(numero);

            }

        },


        /* =====================================
           DESENHAR FRAME
        ====================================== */

        desenharFrame: function (numero) {

            const imagem =
                this.frames.get(numero);


            if (!imagem) {

                this.solicitarFrame(numero);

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


            return true;

        },


        /* =====================================
           LIBERTAR MEMORIA
        ====================================== */

        limparFrames: function () {

            const manter = new Set();


            for (
                let i = -2;
                i < BUFFER_SIZE;
                i++
            ) {

                const numero =

                    (
                        (
                            this.frameAtual - 1 +
                            i +
                            TOTAL_FRAMES
                        ) % TOTAL_FRAMES
                    ) + 1;


                manter.add(numero);

            }


            for (const numero of this.frames.keys()) {

                if (!manter.has(numero)) {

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

                !carregamentoConcluido

            ) return;


            this.frameAtual = 1;

            this.tempoCiclo = 0;

            this.tempoAcumulado = 0;

            this.emEspera = false;


            this.prepararFrames(1);


            if (!this.desenharFrame(1)) {

                this.ativo = true;

                this.emEspera = true;

                return;

            }


            this.el.object3D.visible = true;


            this.ativo = true;


            reproduzirAudio(0);

        },


        /* =====================================
           PARAR ANIMACAO
        ====================================== */

        parar: function () {

            this.ativo = false;

            this.emEspera = false;

            this.frameAtual = 1;

            this.tempoCiclo = 0;

            this.tempoAcumulado = 0;


            this.el.object3D.visible = false;


            pararAudio(true);


            this.prepararFrames(1);

        },


        /* =====================================
           LOOP PRINCIPAL
        ====================================== */

        tick: function (tempo, delta) {

            if (

                !this.ativo ||

                !marcadorEncontrado ||

                falha

            ) return;


            /* AGUARDAR FRAME INICIAL */

            if (!this.el.object3D.visible) {

                if (!this.desenharFrame(1)) {

                    return;

                }


                this.el.object3D.visible =
                    true;


                this.emEspera = false;


                reproduzirAudio(0);


                return;

            }


            /* FINAL DA ANIMACAO */

            if (
                this.tempoCiclo >=
                DURACAO_ANIMACAO
            ) {

                const duracaoAudio =
                    audioBuffer
                        ? audioBuffer.duration
                        : 10.84;


                this.tempoCiclo =
                    tempoAudio() * 1000;


                if (

                    tempoAudio() >=
                    duracaoAudio - 0.025

                ) {

                    this.iniciar();

                }


                return;

            }


            const proximoFrame = Math.min(

                TOTAL_FRAMES,

                this.frameAtual + 1

            );


            /* FRAME AINDA NAO DISPONIVEL */

            if (

                this.emEspera

            ) {

                if (
                    !this.frames.has(proximoFrame)
                ) {

                    return;

                }


                this.emEspera = false;


                reproduzirAudio(

                    this.tempoCiclo / 1000

                );


                return;

            }


            /* SINCRONIZACAO */

            this.tempoAcumulado +=
                Math.min(delta, 80);


            if (
                this.tempoAcumulado <
                FRAME_DURATION
            ) {

                return;

            }


            this.tempoAcumulado -=
                FRAME_DURATION;


            /* GARANTIR QUE NENHUM FRAME E OMITIDO */

            if (
                this.frameAtual <
                TOTAL_FRAMES
            ) {

                if (
                    !this.frames.has(proximoFrame)
                ) {

                    pararAudio(false);

                    this.emEspera = true;

                    this.solicitarFrame(
                        proximoFrame
                    );

                    return;

                }


                this.frameAtual =
                    proximoFrame;


                this.desenharFrame(
                    this.frameAtual
                );


                this.tempoCiclo =

                    (this.frameAtual - 1) *

                    FRAME_DURATION;


                this.prepararFrames(

                    this.frameAtual

                );


                this.limparFrames();


                /* CORRIGIR DESVIOS DO AUDIO */

                const tempoVisual =
                    this.tempoCiclo / 1000;


                const diferenca = Math.abs(

                    tempoAudio() -
                    tempoVisual

                );


                if (diferenca > 0.20) {

                    reproduzirAudio(
                        tempoVisual
                    );

                }

            } else {

                this.tempoCiclo =
                    DURACAO_ANIMACAO;


                this.prepararFrames(1);


                if (
                    Math.abs(
                        tempoAudio() - 8.8
                    ) > 0.20
                ) {

                    reproduzirAudio(8.8);

                }

            }

        }

    }

);


/* ==================================================
   INICIO APOS RECONHECIMENTO
================================================== */

function prepararInicioAnimacao() {

    clearTimeout(temporizadorInicio);


    if (

        !marcadorEncontrado ||

        !carregamentoConcluido ||

        falha

    ) return;


    $("estado").textContent =

        "Selo reconhecido. A preparar a animação...";


    if (componenteAnimacao) {

        componenteAnimacao.prepararFrames(1);

    }


    temporizadorInicio = setTimeout(() => {

        if (

            !marcadorEncontrado ||

            falha

        ) return;


        document.body.classList.add(

            "alvo-encontrado"

        );


        if (componenteAnimacao) {

            componenteAnimacao.iniciar();

        }

    }, ATRASO_INICIO);

}


/* ==================================================
   PREPARAR A CAMARA
================================================== */

function melhorarCamera() {

    const originalGetUserMedia =

        navigator.mediaDevices.getUserMedia

        .bind(navigator.mediaDevices);


    navigator.mediaDevices.getUserMedia =

        async function (constraints) {


            let stream;


            const video =
                typeof constraints.video === "object"

                    ? constraints.video

                    : {};


            try {

                stream = await originalGetUserMedia({

                    ...constraints,

                    video: {

                        ...video,

                        width: {

                            ideal: 1920

                        },

                        height: {

                            ideal: 1080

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
                    await originalGetUserMedia(
                        constraints
                    );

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

                        capacidades.focusMode &&

                        capacidades.focusMode.includes(
                            "continuous"
                        )

                    ) {

                        configuracoes.focusMode =
                            "continuous";

                    }


                    if (

                        capacidades.exposureMode &&

                        capacidades.exposureMode.includes(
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

                            advanced: [
                                configuracoes
                            ]

                        });

                    }


                    window.diagnosticoCamera = {

                        ...track.getSettings(),

                        capacidades

                    };


                } catch (erro) {

                    console.warn(

                        "Configuração automática da câmara:",

                        erro

                    );

                }

            }


            return stream;

        };

}


/* ==================================================
   INICIALIZACAO DA EXPERIENCIA
================================================== */

document.addEventListener(

    "DOMContentLoaded",

    () => {

        const cena =
            document.querySelector("a-scene");

        const marcador = $("marcador");

        const botao =
            $("iniciar-experiencia");


        if (
            !navigator.mediaDevices ||
            !navigator.mediaDevices.getUserMedia
        ) {

            window.mostrarErroAR(

                "A câmara não está disponível. " +

                "Abre a experiência através de HTTPS."

            );

            return;

        }


        melhorarCamera();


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

                if (
                    experienciaIniciada ||
                    falha
                ) return;


                experienciaIniciada = true;


                $("inicio-ar").hidden = true;

                $("carregamento-ar").hidden = false;


                atualizarProgresso(

                    1,

                    "A iniciar a experiência..."

                );


                temporizadorCarregamento =
                    setTimeout(() => {

                        if (!carregamentoConcluido) {

                            window.mostrarErroAR(

                                "O carregamento demorou demasiado. " +

                                "Verifica a Internet e a câmara."

                            );

                        }

                    }, LIMITE_CARREGAMENTO);


                try {

                    if (!componenteAnimacao) {

                        throw new Error(

                            "A animação ainda não está preparada."

                        );

                    }


                    /* AUDIO AUTORIZADO PELO CLIQUE */

                    const promessaAudio =
                        prepararAudio();


                    /* CARREGAR OS PRIMEIROS FRAMES */

                    componenteAnimacao.prepararFrames(1);


                    /* INICIAR MINDAR */

                    const sistema =
                        cena.systems[
                            "mindar-image-system"
                        ];


                    await Promise.all([

                        promessaAudio,

                        sistema.start()

                    ]);


                } catch (erro) {

                    window.mostrarErroAR(

                        erro.message ||

                        "Não foi possível iniciar a experiência."

                    );

                }

            }

        );


        /* CAMARA PREPARADA */

        cena.addEventListener(

            "arReady",

            () => {

                cameraPreparada = true;

                verificarCarregamento();

            }

        );


        /* MARCADOR RECONHECIDO */

        marcador.addEventListener(

            "targetFound",

            () => {

                marcadorEncontrado = true;


                if (carregamentoConcluido) {

                    prepararInicioAnimacao();

                }

            }

        );


        /* MARCADOR PERDIDO */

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


                if (componenteAnimacao) {

                    componenteAnimacao.parar();

                }


                pararAudio(true);

            }

        );


        /* ERRO MINDAR */

        cena.addEventListener(

            "arError",

            () => {

                window.mostrarErroAR(

                    "Não foi possível iniciar a câmara. " +

                    "Verifica as permissões do navegador."

                );

            }

        );


        /* TENTAR NOVAMENTE */

        $("tentar-novamente").addEventListener(

            "click",

            () => location.reload()

        );


        /* PARAR AO SAIR DA PAGINA */

        window.addEventListener(

            "pagehide",

            () => {

                clearTimeout(
                    temporizadorInicio
                );

                clearTimeout(
                    temporizadorCarregamento
                );


                pararAudio(true);


                try {

                    cena.systems[
                        "mindar-image-system"
                    ].stop();

                } catch (erro) {

                    console.warn(erro);

                }


                if (audioContext) {

                    audioContext.close()
                        .catch(() => {});

                }

            }

        );

    }

);