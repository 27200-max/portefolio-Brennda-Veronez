/* ==================================================
   BRENNDA VERONEZ
   AR DIGITAL V53
   AUDIO CORRIGIDO
   MINDAR
   ESTABILIZACAO REFORCADA
================================================== */

"use strict";


/* CONFIGURACOES */

const TOTAL_FRAMES = 220;

const FPS = 25;

const FRAME_MS = 1000 / FPS;

const DURACAO_ANIMACAO = TOTAL_FRAMES / FPS;

const DURACAO_CICLO = 10.84;

const ATRASO_INICIO = 3000;

const FRAME_FOLDER = "./Ar_frames_png/";

const BUFFER_SIZE = 24;

const BUFFER_INICIAL = 12;

const MAX_DOWNLOADS = 4;

const LIMITE_CARREGAMENTO = 90000;

const LARGURA_CANVAS = 1100;

const ALTURA_CANVAS = 1250;


/* ESTADO */

let iniciado = false;

let cameraPronta = false;

let carregamentoPronto = false;

let marcadorEncontrado = false;

let falha = false;

let audioVerificado = false;

let audioDisponivel = false;

let avisoAudio = "";

let componente = null;

let temporizadorInicio = null;

let temporizadorCarregamento = null;

let audio = null;

let audioContext = null;

let audioBuffer = null;

let audioSource = null;

let audioInicio = 0;

let audioOffset = 0;

window.arPronto = false;

window.arFalhou = false;


const $ = id => document.getElementById(id);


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
        falha ||
        !iniciado ||
        carregamentoPronto
    ) return;


    let framesProntos = 0;


    if (componente) {

        for (let i = 1; i <= BUFFER_INICIAL; i++) {

            if (componente.frames.has(i)) {

                framesProntos++;

            }

        }

    }


    const valor =

        (framesProntos / BUFFER_INICIAL) * 55 +

        (cameraPronta ? 35 : 0) +

        (audioVerificado ? 10 : 0);


    progresso(
        valor,
        "A preparar a animação, a câmara e o som..."
    );


    if (

        cameraPronta &&

        audioVerificado &&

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

                audioDisponivel

                    ? "Aponta a câmara para o selo dourado."

                    : "Aponta para o selo. " + avisoAudio;


            if (marcadorEncontrado) {

                prepararInicio();

            }

        }, 200);

    }

}


/* ==================================================
   ERRO GERAL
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

            if (video.srcObject) {

                video.srcObject
                    .getTracks()
                    .forEach(track => track.stop());

            }

        });

};


/* ==================================================
   AUDIO V53

   O CAMINHO E OBTIDO DIRETAMENTE DO HTML
================================================== */

async function prepararAudio() {

    audio = $("som-envelope");


    if (!audio) {

        avisoAudio =
            "Elemento de áudio inexistente.";

        audioVerificado = true;

        atualizarCarregamento();

        return;

    }


    const endereco = new URL(

        audio.getAttribute("src"),

        document.baseURI

    ).href;


    console.log(
        "V53 - Endereço do áudio:",
        endereco
    );


    const AudioContextClass =

        window.AudioContext ||

        window.webkitAudioContext;


    let controlador = null;

    let timeout = null;


    try {

        if (!AudioContextClass) {

            throw new Error(
                "O navegador não suporta Web Audio."
            );

        }


        audioContext =
            new AudioContextClass();


        // Autorizacao atraves do clique inicial.

        await audioContext.resume();


        controlador =
            new AbortController();


        timeout = setTimeout(() => {

            controlador.abort();

        }, 25000);


        const resposta = await fetch(

            endereco,

            {
                cache: "no-cache",
                signal: controlador.signal
            }

        );


        if (!resposta.ok) {

            throw new Error(

                "Erro HTTP " +

                resposta.status +

                " no ficheiro de música."

            );

        }


        const dados =
            await resposta.arrayBuffer();


        if (dados.byteLength < 44) {

            throw new Error(
                "O ficheiro de áudio está vazio ou incompleto."
            );

        }


        // Verificar se e realmente um ficheiro WAV.

        const cabecalho =
            new Uint8Array(dados, 0, 12);


        const riff =
            String.fromCharCode(
                ...cabecalho.slice(0, 4)
            );


        const wave =
            String.fromCharCode(
                ...cabecalho.slice(8, 12)
            );


        if (riff !== "RIFF" || wave !== "WAVE") {

            throw new Error(

                "O endereço não devolveu um ficheiro WAV válido."

            );

        }


        try {

            audioBuffer =
                await audioContext.decodeAudioData(
                    dados
                );

        } catch (erro) {

            throw new Error(

                "O áudio existe, mas não foi possível descodificá-lo."

            );

        }


        audioDisponivel = true;


        console.log(

            "Áudio preparado:",

            audioBuffer.duration,

            "segundos"

        );


    } catch (erro) {

        audioDisponivel = false;


        avisoAudio =

            erro.name === "AbortError"

                ? "O carregamento da música excedeu o tempo limite."

                : erro.message;


        console.error(

            "V53 - Erro de áudio:",

            avisoAudio,

            endereco

        );


    } finally {

        clearTimeout(timeout);

        audioVerificado = true;

        atualizarCarregamento();

    }

}


/* ==================================================
   REPRODUZIR SOM
================================================== */

function reproduzirSom(offset = 0) {

    if (

        !audioDisponivel ||

        !audioContext ||

        !audioBuffer

    ) return;


    pararSom();


    if (offset >= audioBuffer.duration) {

        return;

    }


    try {

        audioSource =
            audioContext.createBufferSource();


        audioSource.buffer =
            audioBuffer;


        audioSource.loop = false;


        audioSource.connect(
            audioContext.destination
        );


        audioOffset = offset;


        audioInicio =
            audioContext.currentTime - offset;


        audioSource.start(0, offset);


    } catch (erro) {

        console.warn(
            "Erro ao reproduzir áudio:",
            erro
        );

    }

}


function pararSom() {

    if (audioSource) {

        try {

            audioSource.stop();

            audioSource.disconnect();

        } catch (erro) {

            // O som ja pode ter terminado.

        }

        audioSource = null;

    }

}


function tempoSom() {

    if (!audioContext || !audioSource) {

        return audioOffset;

    }

    return audioContext.currentTime -
        audioInicio;

}


/* ==================================================
   FRAMES
================================================== */

function caminhoFrame(numero) {

    return FRAME_FOLDER +

        "frame_" +

        String(numero).padStart(4, "0") +

        ".png";

}


/* ==================================================
   COMPONENTE DE ANIMACAO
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

            this.emEspera = false;

            this.frameAtual = 1;

            this.tempoCiclo = 0;

            this.acumulado = 0;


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


        /* CARREGAR IMAGENS */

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


        carregar: function (numero, tentativa = 1) {

            const imagem = new Image();


            imagem.decoding = "async";


            imagem.onload = async () => {

                try {

                    if (imagem.decode) {

                        await imagem.decode();

                    }

                } catch (erro) {

                    // A imagem pode ja estar descodificada.

                }


                if (falha) return;


                this.frames.set(
                    numero,
                    imagem
                );


                this.pendentes.delete(numero);


                this.downloads--;


                atualizarCarregamento();


                this.processarFila();

            };


            imagem.onerror = () => {

                if (tentativa < 3) {

                    setTimeout(() => {

                        this.carregar(
                            numero,
                            tentativa + 1
                        );

                    }, 350 * tentativa);


                    return;

                }


                this.downloads--;


                this.pendentes.delete(numero);


                window.mostrarErroAR(

                    "Não foi possível carregar: " +

                    caminhoFrame(numero)

                );

            };


            imagem.src =
                caminhoFrame(numero);

        },


        /* BUFFER */

        prepararFrames: function (inicio = 1) {

            for (let i = 0; i < BUFFER_SIZE; i++) {

                const numero =

                    ((inicio - 1 + i) %
                    TOTAL_FRAMES) + 1;


                this.solicitar(numero);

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


            return true;

        },


        /* GESTAO DA MEMORIA */

        limparMemoria: function () {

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


        /* INICIO */

        iniciar: function () {

            if (

                falha ||

                !marcadorEncontrado ||

                !carregamentoPronto

            ) return;


            pararSom();


            this.frameAtual = 1;

            this.tempoCiclo = 0;

            this.acumulado = 0;

            this.emEspera = false;

            this.ativo = true;


            this.prepararFrames(1);


            if (this.desenhar(1)) {

                this.el.object3D.visible = true;

                reproduzirSom(0);

            } else {

                this.el.object3D.visible = false;

                this.emEspera = true;

            }

        },


        /* PARAR */

        parar: function () {

            this.ativo = false;

            this.emEspera = false;

            this.frameAtual = 1;

            this.tempoCiclo = 0;

            this.acumulado = 0;


            this.el.object3D.visible = false;


            pararSom();


            if (!falha) {

                this.prepararFrames(1);

            }

        },


        /* LOOP PRINCIPAL */

        tick: function (tempo, delta) {

            if (

                falha ||

                !this.ativo ||

                !marcadorEncontrado

            ) return;


            /* AGUARDAR PRIMEIRA IMAGEM */

            if (!this.el.object3D.visible) {

                if (!this.desenhar(1)) {

                    return;

                }


                this.el.object3D.visible = true;

                this.emEspera = false;


                reproduzirSom(0);


                return;

            }


            /* FASE FINAL DO AUDIO */

            if (

                this.frameAtual === TOTAL_FRAMES &&

                this.tempoCiclo >= DURACAO_ANIMACAO

            ) {

                this.tempoCiclo +=

                    Math.min(delta, 80) / 1000;


                const duracao =

                    audioDisponivel && audioBuffer

                        ? Math.max(

                            DURACAO_ANIMACAO,

                            audioBuffer.duration

                        )

                        : DURACAO_CICLO;


                if (this.tempoCiclo >= duracao) {

                    this.iniciar();

                }


                return;

            }


            /* PROXIMO FRAME */

            const proximo = Math.min(

                TOTAL_FRAMES,

                this.frameAtual + 1

            );


            /* ESPERAR SEM SALTAR IMAGENS */

            if (this.emEspera) {

                if (!this.frames.has(proximo)) {

                    return;

                }


                this.emEspera = false;


                reproduzirSom(
                    this.tempoCiclo
                );


                return;

            }


            this.acumulado +=
                Math.min(delta, 80);


            if (this.acumulado < FRAME_MS) {

                return;

            }


            this.acumulado -= FRAME_MS;


            /* COMPLETAR ULTIMO FRAME */

            if (this.frameAtual === TOTAL_FRAMES) {

                this.tempoCiclo =
                    DURACAO_ANIMACAO;


                this.prepararFrames(1);


                if (

                    audioDisponivel &&

                    Math.abs(

                        tempoSom() -

                        DURACAO_ANIMACAO

                    ) > 0.25

                ) {

                    reproduzirSom(
                        DURACAO_ANIMACAO
                    );

                }


                return;

            }


            /* FRAME INDISPONIVEL */

            if (!this.frames.has(proximo)) {

                pararSom();


                this.emEspera = true;


                this.solicitar(proximo);


                return;

            }


            /* AVANCAR SEM OMITIR FRAMES */

            this.frameAtual = proximo;


            this.desenhar(
                this.frameAtual
            );


            this.tempoCiclo =

                (this.frameAtual - 1) / FPS;


            this.prepararFrames(
                this.frameAtual
            );


            this.limparMemoria();


            /* SINCRONIZAR O AUDIO */

            if (audioDisponivel && audioSource) {

                const diferenca = Math.abs(

                    tempoSom() -

                    this.tempoCiclo

                );


                if (diferenca > 0.25) {

                    reproduzirSom(
                        this.tempoCiclo
                    );

                }

            }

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

        !carregamentoPronto

    ) return;


    $("estado").textContent =

        "Selo reconhecido. A preparar a animação...";


    if (componente) {

        componente.prepararFrames(1);

    }


    temporizadorInicio = setTimeout(() => {

        if (!marcadorEncontrado || falha) {

            return;

        }


        document.body.classList.add(

            "alvo-encontrado"

        );


        if (componente) {

            componente.iniciar();

        }

    }, ATRASO_INICIO);

}


/* ==================================================
   MELHORAR CAMERA
================================================== */

function configurarCamera() {

    const original =

        navigator.mediaDevices.getUserMedia

        .bind(navigator.mediaDevices);


    navigator.mediaDevices.getUserMedia =

        async function (constraints) {


            let stream;


            if (!constraints.video) {

                return original(constraints);

            }


            const video =

                typeof constraints.video === "object"

                    ? constraints.video

                    : {};


            try {

                stream = await original({

                    ...constraints,

                    video: {

                        ...video,

                        width: { ideal: 1920 },

                        height: { ideal: 1080 },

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
            "AR DIGITAL - V53"
        );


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

                "Utiliza um endereço HTTPS."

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


        /* INICIAR */

        botao.addEventListener(

            "click",

            async () => {

                if (iniciado || falha) return;


                iniciado = true;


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

                                "O carregamento demorou demasiado. " +

                                "Verifica a Internet e a câmara."

                            );

                        }

                    }, LIMITE_CARREGAMENTO);


                try {

                    if (!componente) {

                        throw new Error(

                            "Não foi possível preparar a animação."

                        );

                    }


                    // O audio e autorizado pelo clique.

                    const promessaAudio =
                        prepararAudio();


                    // Carregar frames.

                    componente.prepararFrames(1);


                    // Iniciar MindAR.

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


        /* CAMERA PRONTA */

        cena.addEventListener(

            "arReady",

            () => {

                cameraPronta = true;

                atualizarCarregamento();

            }

        );


        /* SELO ENCONTRADO */

        marcador.addEventListener(

            "targetFound",

            () => {

                marcadorEncontrado = true;


                if (carregamentoPronto) {

                    prepararInicio();

                }

            }

        );


        /* SELO PERDIDO */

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


                if (componente) {

                    componente.parar();

                }


                pararSom();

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


        /* REINICIAR */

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


                if (audioContext) {

                    audioContext.close()
                        .catch(() => {});

                }

            }

        );

    }

);