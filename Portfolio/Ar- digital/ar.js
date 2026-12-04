"use strict";

// ==================================================
// BRENNDA VERONEZ
// AR DIGITAL V40
// MINDAR + SEQUENCIA PNG + MUSICA SINCRONIZADA
// ==================================================

(() => {

    // ==============================================
    // CONFIGURACAO
    // ==============================================

    const TOTAL_FRAMES = 220;
    const FPS = 25;

    const DURACAO_ANIMACAO =
        TOTAL_FRAMES / FPS;

    const TEMPO_ANTES = 2;
    const TEMPO_DEPOIS = 2;

    const DURACAO_TOTAL =
        TEMPO_ANTES +
        DURACAO_ANIMACAO +
        TEMPO_DEPOIS;

    const PASTA_FRAMES = new URL(
        "./Ar_frames_png/",
        document.baseURI
    ).href;

    const CAMINHO_MUSICA = new URL(
        "./musica.mp3",
        document.baseURI
    ).href;

    const CANVAS_WIDTH = 880;
    const CANVAS_HEIGHT = 1000;

    const BUFFER_INICIAL = 8;
    const BUFFER_SEGUINTE = 30;
    const MAX_DOWNLOADS = 6;

    const VOLUME_MUSICA = 0.85;

    const $ = id =>
        document.getElementById(id);


    // ==============================================
    // ESTADOS DA EXPERIENCIA
    // ==============================================

    let cena = null;
    let marcador = null;
    let plano = null;

    let preparada = false;
    let iniciada = false;
    let alvoEncontrado = false;

    let aReproduzir = false;
    let reproduzida = false;

    let cameraPronta = false;

    let inicioRelogio = 0;
    let usarRelogioAudio = false;

    let contextoAudio = null;
    let bufferAudio = null;
    let fonteAudio = null;
    let ganhoAudio = null;

    let limiteCarregamento = null;

    let framesIniciaisProntos = 0;

    window.arPronto = false;
    window.arFalhou = false;


    // ==============================================
    // CAMINHO DAS IMAGENS
    // ==============================================

    function caminhoFrame(numero) {

        return PASTA_FRAMES +

            "frame_" +

            String(numero).padStart(4, "0") +

            ".png";

    }

    console.log("AR DIGITAL V40");

    console.log(
        "Primeira imagem:",
        caminhoFrame(1)
    );

    console.log(
        "Última imagem:",
        caminhoFrame(TOTAL_FRAMES)
    );


    // ==============================================
    // ECRA DE CARREGAMENTO
    // ==============================================

    function atualizarProgresso(
        valor,
        mensagem
    ) {

        valor = Math.max(
            0,
            Math.min(100, valor)
        );

        $("percentagem").textContent =
            Math.round(valor) + "%";

        $("barra-progresso").style.width =
            valor + "%";

        $("circulo-progresso")
            .style.strokeDashoffset =

                326.7256 *
                (1 - valor / 100);

        $("texto-carregamento").textContent =
            mensagem;

    }


    function atualizarCarregamento() {

        if (
            !iniciada ||
            preparada ||
            window.arFalhou
        ) return;

        const progresso =

            5 +

            (cameraPronta ? 45 : 0) +

            (
                framesIniciaisProntos /
                (BUFFER_INICIAL + 1)
            ) * 45;

        atualizarProgresso(

            progresso,

            !cameraPronta

                ? "A iniciar a câmara..."

                : "A preparar a animação..."

        );

    }


    // ==============================================
    // PARAR MUSICA
    // ==============================================

    function pararMusica() {

        if (fonteAudio) {

            try {

                fonteAudio.stop();

            } catch (erro) {}

            try {

                fonteAudio.disconnect();

            } catch (erro) {}

        }

        if (ganhoAudio) {

            try {

                ganhoAudio.disconnect();

            } catch (erro) {}

        }

        fonteAudio = null;
        ganhoAudio = null;

    }


    // ==============================================
    // PARAR ANIMACAO
    // ==============================================

    function pararExperiencia() {

        aReproduzir = false;

        pararMusica();

        if (plano) {

            plano.setAttribute(
                "visible",
                false
            );

        }

        document.body.classList.remove(
            "alvo-encontrado"
        );

    }


    // ==============================================
    // ECRA DE ERRO
    // ==============================================

    window.mostrarErroAR = function (
        mensagem
    ) {

        if (window.arFalhou) return;

        window.arFalhou = true;
        window.arPronto = false;

        clearTimeout(
            limiteCarregamento
        );

        pararExperiencia();

        $("inicio-ar").hidden = true;

        $("carregamento-ar").hidden = true;

        $("erro-ar").hidden = false;

        $("mensagem-erro").textContent =
            mensagem;

        try {

            cena
                ?.systems?.["mindar-image-system"]
                ?.stop();

        } catch (erro) {}

        document
            .querySelectorAll("video")
            .forEach(video => {

                video.srcObject
                    ?.getTracks()
                    .forEach(track => {

                        track.stop();

                    });

            });

        console.error(
            "AR V40:",
            mensagem
        );

    };


    // ==============================================
    // PREPARAR SOM
    // ==============================================

    async function prepararMusica() {

        try {

            const AudioContextClass =

                window.AudioContext ||

                window.webkitAudioContext;

            if (!AudioContextClass) {

                console.warn(
                    "Web Audio indisponível."
                );

                return;

            }

            contextoAudio =
                new AudioContextClass();

            // Autorizacao atraves do clique inicial.

            await contextoAudio.resume();

            const controlador =
                new AbortController();

            const limite = setTimeout(() => {

                controlador.abort();

            }, 8000);

            try {

                const resposta = await fetch(

                    CAMINHO_MUSICA,

                    {
                        signal: controlador.signal
                    }

                );

                if (!resposta.ok) {

                    throw new Error(
                        "Ficheiro de música não encontrado."
                    );

                }

                const dados =
                    await resposta.arrayBuffer();

                bufferAudio =
                    await contextoAudio.decodeAudioData(
                        dados
                    );

                console.log(

                    "Música preparada:",

                    bufferAudio.duration,

                    "segundos"

                );

            } finally {

                clearTimeout(limite);

            }

        } catch (erro) {

            // A falta de musica nao impede a AR.

            bufferAudio = null;

            console.warn(

                "AR disponível sem música:",

                erro

            );

        }

    }


    // ==============================================
    // INICIAR MUSICA
    // ==============================================

    function iniciarMusica() {

        pararMusica();

        usarRelogioAudio = false;

        if (
            !contextoAudio ||
            !bufferAudio ||
            contextoAudio.state !== "running"
        ) {

            inicioRelogio =
                performance.now() / 1000;

            return;

        }

        try {

            fonteAudio =
                contextoAudio.createBufferSource();

            ganhoAudio =
                contextoAudio.createGain();

            fonteAudio.buffer =
                bufferAudio;

            // Se a musica for curta, repete
            // ate completar a experiencia.

            fonteAudio.loop =

                bufferAudio.duration <
                DURACAO_TOTAL;

            fonteAudio.connect(
                ganhoAudio
            );

            ganhoAudio.connect(
                contextoAudio.destination
            );

            const agora =
                contextoAudio.currentTime;

            ganhoAudio.gain.setValueAtTime(

                VOLUME_MUSICA,

                agora

            );

            // Terminar suavemente nos ultimos
            // 0,25 segundos.

            ganhoAudio.gain.setValueAtTime(

                VOLUME_MUSICA,

                agora + DURACAO_TOTAL - 0.25

            );

            ganhoAudio.gain.linearRampToValueAtTime(

                0,

                agora + DURACAO_TOTAL

            );

            fonteAudio.start(
                agora
            );

            fonteAudio.stop(
                agora + DURACAO_TOTAL
            );

            inicioRelogio = agora;

            usarRelogioAudio = true;

        } catch (erro) {

            pararMusica();

            usarRelogioAudio = false;

            inicioRelogio =
                performance.now() / 1000;

            console.warn(
                "Não foi possível reproduzir o áudio.",
                erro
            );

        }

    }


    // ==============================================
    // RELOGIO SINCRONIZADO
    // ==============================================

    function tempoDecorrido() {

        if (
            usarRelogioAudio &&
            contextoAudio
        ) {

            return (

                contextoAudio.currentTime -

                inicioRelogio

            );

        }

        return (

            performance.now() / 1000 -

            inicioRelogio

        );

    }


    // ==============================================
    // COMPONENTE A-FRAME
    // ==============================================

    if (window.AFRAME) {

        AFRAME.registerComponent(
            "sequencia-envelope",
            {

                init: function () {

                    const THREE =
                        AFRAME.THREE;

                    this.frames =
                        new Map();

                    this.downloadsAtivos = 0;

                    this.fila =
                        new Set();

                    this.ultimoFrame = -1;

                    this.removido = false;

                    this.canvas =
                        document.createElement(
                            "canvas"
                        );

                    this.canvas.width =
                        CANVAS_WIDTH;

                    this.canvas.height =
                        CANVAS_HEIGHT;

                    this.ctx =
                        this.canvas.getContext(
                            "2d",
                            {
                                alpha: true
                            }
                        );

                    this.ctx.imageSmoothingEnabled =
                        true;

                    this.texture =
                        new THREE.CanvasTexture(
                            this.canvas
                        );

                    this.texture.colorSpace =
                        THREE.SRGBColorSpace;

                    this.texture.generateMipmaps =
                        false;

                    this.texture.minFilter =
                        THREE.LinearFilter;

                    this.texture.magFilter =
                        THREE.LinearFilter;

                    this.material =
                        new THREE.MeshBasicMaterial({

                            map: this.texture,

                            transparent: true,

                            depthWrite: false,

                            side: THREE.DoubleSide

                        });

                    this.aplicarMaterial = () => {

                        const mesh =
                            this.el.getObject3D(
                                "mesh"
                            );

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

                    this.el.setAttribute(
                        "visible",
                        false
                    );

                },


                // ==================================
                // CARREGAR UMA IMAGEM
                // ==================================

                carregarFrame: function (numero) {

                    if (
                        this.frames.has(numero)
                    ) {

                        return this.frames
                            .get(numero)
                            .promessa;

                    }

                    const imagem =
                        new Image();

                    imagem.decoding =
                        "async";

                    if (numero === 1) {

                        imagem.fetchPriority =
                            "high";

                    }

                    const dados = {

                        imagem: imagem,

                        pronto: false,

                        falhou: false,

                        promessa: null

                    };

                    this.frames.set(
                        numero,
                        dados
                    );

                    this.downloadsAtivos++;

                    dados.promessa =
                        new Promise(
                            (resolve, reject) => {

                                const limite =
                                    setTimeout(() => {

                                        imagem.onload = null;

                                        imagem.onerror = null;

                                        dados.falhou = true;

                                        reject(
                                            new Error(
                                                caminhoFrame(numero)
                                            )
                                        );

                                    }, 20000);

                                imagem.onload = () => {

                                    clearTimeout(
                                        limite
                                    );

                                    dados.pronto =
                                        true;

                                    resolve(imagem);

                                };

                                imagem.onerror = () => {

                                    clearTimeout(
                                        limite
                                    );

                                    dados.falhou =
                                        true;

                                    reject(
                                        new Error(
                                            caminhoFrame(numero)
                                        )
                                    );

                                };

                                imagem.src =
                                    caminhoFrame(numero);

                            }

                        ).finally(() => {

                            this.downloadsAtivos--;

                        });

                    return dados.promessa;

                },


                // ==================================
                // PREPARAR PRIMEIROS FRAMES
                // ==================================

                prepararPrimeirosFrames:
                    async function () {

                        framesIniciaisProntos = 0;

                        const numeros = [];

                        for (
                            let i = 1;
                            i <= BUFFER_INICIAL;
                            i++
                        ) {

                            numeros.push(i);

                        }

                        // Guardar tambem o envelope
                        // fechado no ultimo frame.

                        numeros.push(
                            TOTAL_FRAMES
                        );

                        for (
                            let i = 0;
                            i < numeros.length;
                            i += MAX_DOWNLOADS
                        ) {

                            const grupo =
                                numeros.slice(

                                    i,

                                    i + MAX_DOWNLOADS

                                );

                            await Promise.all(

                                grupo.map(numero =>

                                    this.carregarFrame(
                                        numero
                                    ).then(() => {

                                        framesIniciaisProntos++;

                                        atualizarCarregamento();

                                    })

                                )

                            );

                        }

                        this.desenharFrame(1);

                    },


                // ==================================
                // PRE-CARREGAMENTO CONTINUO
                // ==================================

                prepararSeguintes: function (
                    numero
                ) {

                    const manter =
                        new Set();

                    // Manter os primeiros frames
                    // para permitir novo arranque.

                    for (
                        let i = 1;
                        i <= BUFFER_INICIAL;
                        i++
                    ) {

                        manter.add(i);

                    }

                    manter.add(
                        TOTAL_FRAMES
                    );

                    // Manter as imagens seguintes.

                    for (
                        let i = numero;
                        i <= Math.min(

                            TOTAL_FRAMES,

                            numero + BUFFER_SEGUINTE

                        );
                        i++
                    ) {

                        manter.add(i);

                    }

                    // Libertar memoria.

                    for (
                        const [n, dados] of this.frames
                    ) {

                        if (

                            !manter.has(n) &&

                            (
                                dados.pronto ||
                                dados.falhou
                            )

                        ) {

                            this.frames.delete(n);

                        }

                    }

                    this.fila = manter;

                    this.processarFila();

                },


                processarFila: function () {

                    if (
                        this.removido ||
                        window.arFalhou
                    ) return;

                    for (
                        const numero of this.fila
                    ) {

                        if (

                            this.downloadsAtivos >=
                            MAX_DOWNLOADS

                        ) break;

                        if (
                            this.frames.has(numero)
                        ) continue;

                        this.carregarFrame(
                            numero
                        )

                        .catch(erro => {

                            console.error(

                                "Erro num frame:",

                                erro.message

                            );

                        })

                        .finally(() => {

                            this.processarFila();

                        });

                    }

                },


                // ==================================
                // DESENHAR FRAME
                // ==================================

                desenharFrame: function (
                    numero
                ) {

                    const dados =
                        this.frames.get(numero);

                    if (!dados?.pronto) {

                        return false;

                    }

                    if (
                        this.ultimoFrame === numero
                    ) {

                        return true;

                    }

                    this.ctx.clearRect(

                        0,

                        0,

                        CANVAS_WIDTH,

                        CANVAS_HEIGHT

                    );

                    this.ctx.drawImage(

                        dados.imagem,

                        0,

                        0,

                        CANVAS_WIDTH,

                        CANVAS_HEIGHT

                    );

                    this.texture.needsUpdate =
                        true;

                    this.ultimoFrame =
                        numero;

                    return true;

                },


                // ==================================
                // REPRODUCAO SINCRONIZADA
                // ==================================

                tick: function () {

                    if (

                        !aReproduzir ||

                        !alvoEncontrado ||

                        !preparada ||

                        window.arFalhou

                    ) return;

                    if (
                        !marcador?.object3D.visible
                    ) {

                        alvoEncontrado = false;

                        reproduzida = false;

                        pararExperiencia();

                        return;

                    }

                    const tempo =
                        tempoDecorrido();


                    // PRIMEIROS 2 SEGUNDOS:
                    // APENAS MUSICA.

                    if (tempo < TEMPO_ANTES) {

                        this.el.setAttribute(
                            "visible",
                            false
                        );

                        this.prepararSeguintes(1);

                        return;

                    }


                    // ANIMACAO A 25 FPS.

                    const tempoAnimacao =

                        tempo - TEMPO_ANTES;

                    if (

                        tempoAnimacao <
                        DURACAO_ANIMACAO

                    ) {

                        const numero = Math.min(

                            TOTAL_FRAMES,

                            Math.floor(
                                tempoAnimacao * FPS
                            ) + 1

                        );

                        this.el.setAttribute(
                            "visible",
                            true
                        );

                        const dados =
                            this.frames.get(numero);

                        if (dados?.falhou) {

                            window.mostrarErroAR(

                                "Não foi possível carregar o frame " +

                                numero +

                                " da animação."

                            );

                            return;

                        }

                        this.desenharFrame(numero);

                        this.prepararSeguintes(
                            numero
                        );

                        return;

                    }


                    // ENVELOPE FECHADO.
                    // MUSICA CONTINUA MAIS 2 SEGUNDOS.

                    if (tempo < DURACAO_TOTAL) {

                        this.desenharFrame(
                            TOTAL_FRAMES
                        );

                        this.el.setAttribute(
                            "visible",
                            true
                        );

                        return;

                    }


                    // TERMINAR EXPERIENCIA.

                    pararExperiencia();

                    reproduzida = true;

                    $("estado").textContent =

                        "Afasta a câmara do selo e volta a apontar para repetir.";

                },


                // ==================================
                // LIBERTAR RECURSOS
                // ==================================

                remove: function () {

                    this.removido = true;

                    this.fila.clear();

                    this.frames.clear();

                    this.el.removeEventListener(

                        "object3dset",

                        this.aplicarMaterial

                    );

                    this.texture.dispose();

                    this.material.dispose();

                }

            }

        );

    }


    // ==============================================
    // ACESSO AO COMPONENTE
    // ==============================================

    function componente() {

        return plano
            ?.components?.[
                "sequencia-envelope"
            ];

    }


    // ==============================================
    // INICIAR EXPERIENCIA APOS RECONHECIMENTO
    // ==============================================

    function iniciarReproducao() {

        if (

            !preparada ||

            !alvoEncontrado ||

            aReproduzir ||

            reproduzida ||

            window.arFalhou

        ) return;

        const comp =
            componente();

        if (!comp) return;

        comp.desenharFrame(1);

        comp.prepararSeguintes(1);

        plano.setAttribute(
            "visible",
            false
        );

        aReproduzir = true;

        document.body.classList.add(
            "alvo-encontrado"
        );

        iniciarMusica();

        console.log(

            "Selo reconhecido. Animação em 2 segundos."

        );

    }


    // ==============================================
    // INICIALIZACAO DA PAGINA
    // ==============================================

    document.addEventListener(
        "DOMContentLoaded",
        () => {

            cena =
                $("cena-ar");

            marcador =
                $("marcador");

            plano =
                $("animacao-envelope");

            const botao =
                $("iniciar-experiencia");

            const estado =
                $("estado");


            $("tentar-novamente")
                .addEventListener(
                    "click",
                    () => {

                        location.reload();

                    }
                );


            // VERIFICAR BIBLIOTECAS.

            if (!window.AFRAME) {

                window.mostrarErroAR(

                    "Não foi possível carregar o A-Frame."

                );

                return;

            }

            if (

                !cena ||

                !marcador ||

                !plano ||

                !AFRAME.systems[
                    "mindar-image-system"
                ]

            ) {

                window.mostrarErroAR(

                    "Não foi possível inicializar o MindAR."

                );

                return;

            }


            // ======================================
            // ATIVAR BOTAO INICIAL
            // ======================================

            function prepararBotao() {

                if (window.arFalhou) return;

                if (!componente()) {

                    window.mostrarErroAR(

                        "O componente da animação não foi carregado."

                    );

                    return;

                }

                botao.disabled = false;

                botao.textContent =

                    "Iniciar experiência";

            }

            if (cena.hasLoaded) {

                prepararBotao();

            } else {

                cena.addEventListener(

                    "loaded",

                    prepararBotao,

                    {
                        once: true
                    }

                );

            }


            // ======================================
            // TARGET ENCONTRADO
            // ======================================

            marcador.addEventListener(

                "targetFound",

                () => {

                    if (window.arFalhou) return;

                    alvoEncontrado = true;

                    estado.textContent =

                        "Selo reconhecido!";

                    iniciarReproducao();

                }

            );


            // ======================================
            // TARGET PERDIDO
            // ======================================

            marcador.addEventListener(

                "targetLost",

                () => {

                    alvoEncontrado = false;

                    reproduzida = false;

                    pararExperiencia();

                    componente()
                        ?.prepararSeguintes(1);

                    estado.textContent =

                        "Volta a apontar para o selo dourado.";

                    console.log(

                        "Selo perdido. Animação e música interrompidas."

                    );

                }

            );


            // ======================================
            // ERRO DA CAMARA
            // ======================================

            cena.addEventListener(
                "arError",
                () => {

                    window.mostrarErroAR(

                        "Não foi possível iniciar a câmara ou carregar o marcador MindAR."

                    );

                }
            );


            // ======================================
            // BOTAO INICIAR EXPERIENCIA
            // ======================================

            botao.addEventListener(

                "click",

                async () => {

                    if (

                        iniciada ||

                        window.arFalhou

                    ) return;


                    if (
                        location.protocol === "file:"
                    ) {

                        window.mostrarErroAR(

                            "Abre esta experiência através do Live Server ou do GitHub Pages."

                        );

                        return;

                    }


                    if (
                        !window.isSecureContext
                    ) {

                        window.mostrarErroAR(

                            "A experiência necessita de HTTPS ou localhost."

                        );

                        return;

                    }


                    if (
                        !navigator.mediaDevices
                            ?.getUserMedia
                    ) {

                        window.mostrarErroAR(

                            "O navegador não permite aceder à câmara."

                        );

                        return;

                    }


                    iniciada = true;

                    botao.disabled = true;

                    $("inicio-ar").hidden = true;

                    $("carregamento-ar").hidden =
                        false;

                    atualizarProgresso(

                        5,

                        "A preparar a experiência..."

                    );


                    limiteCarregamento =
                        setTimeout(() => {

                            if (!preparada) {

                                window.mostrarErroAR(

                                    "A experiência demorou demasiado tempo a carregar."

                                );

                            }

                        }, 90000);


                    // PREPARAR AUDIO DURANTE O CLIQUE.

                    const tarefaAudio =
                        prepararMusica();


                    // CARREGAR PRIMEIRAS IMAGENS.

                    const tarefaFrames =

                        componente()
                            .prepararPrimeirosFrames();


                    // INICIALIZAR MINDAR.

                    const tarefaCamera =
                        new Promise(
                            (resolve, reject) => {

                                const sistema =

                                    cena.systems[
                                        "mindar-image-system"
                                    ];

                                cena.addEventListener(

                                    "arReady",

                                    () => {

                                        cameraPronta =
                                            true;

                                        if (window.arFalhou) {

                                            sistema.stop();

                                            return;

                                        }

                                        atualizarCarregamento();

                                        resolve();

                                    },

                                    {
                                        once: true
                                    }

                                );

                                try {

                                    Promise.resolve(

                                        sistema.start()

                                    ).catch(reject);

                                } catch (erro) {

                                    reject(erro);

                                }

                            }
                        );


                    // CARREGAMENTO EM PARALELO.

                    try {

                        await Promise.all([

                            tarefaFrames,

                            tarefaCamera,

                            tarefaAudio

                        ]);

                        if (window.arFalhou) return;

                        preparada = true;

                        window.arPronto = true;

                        clearTimeout(
                            limiteCarregamento
                        );

                        atualizarProgresso(

                            100,

                            "Experiência preparada!"

                        );

                        $("carregamento-ar")
                            .hidden = true;

                        componente()
                            .prepararSeguintes(1);

                        estado.textContent =

                            bufferAudio

                                ? "Aponta a câmara para o selo dourado."

                                : "Aponta para o selo dourado. Áudio indisponível.";

                        if (alvoEncontrado) {

                            iniciarReproducao();

                        }

                    } catch (erro) {

                        console.error(erro);

                        if (
                            erro.name ===
                            "NotAllowedError"
                        ) {

                            window.mostrarErroAR(

                                "O acesso à câmara não foi autorizado."

                            );

                        } else {

                            window.mostrarErroAR(

                                "Não foi possível carregar um recurso da experiência: " +

                                erro.message

                            );

                        }

                    }

                }

            );


            // ======================================
            // PARAR AO SAIR DA PAGINA
            // ======================================

            window.addEventListener(

                "pagehide",

                () => {

                    pararExperiencia();

                    clearTimeout(
                        limiteCarregamento
                    );

                    try {

                        cena.systems[
                            "mindar-image-system"
                        ].stop();

                    } catch (erro) {}

                    document
                        .querySelectorAll("video")
                        .forEach(video => {

                            video.srcObject
                                ?.getTracks()
                                .forEach(track => {

                                    track.stop();

                                });

                        });

                    if (contextoAudio) {

                        contextoAudio.close()
                            .catch(() => {});

                    }

                }

            );


            document.addEventListener(

                "visibilitychange",

                () => {

                    if (document.hidden) {

                        pararExperiencia();

                        reproduzida = true;

                    }

                }

            );

        }

    );

})();