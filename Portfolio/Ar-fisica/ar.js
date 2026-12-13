"use strict";

(() => {

    // Configurações da experiência

    const VIDEO = "./ar%20video/cartao-ar-fisica-elementos.mp4";

    const FPS = 25;
    const ATRASO = 1000;
    const LIMITE = 60000;

    // Escala e alinhamento do cartão físico

    const LARGURA_PC = 4.20;
    const LARGURA_MOBILE = 4.20;

    const POSICAO_X = 0.68;
    const POSICAO_Y = -0.05;
    const POSICAO_Z = 0.001;

    const $ = id => document.getElementById(id);

    const mobile =
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        matchMedia("(pointer: coarse)").matches;

    const debug =
        new URLSearchParams(location.search).get("debug") === "1";

    let cena;
    let marcador;
    let plano;

    let video;
    let textura;
    let material;
    let enderecoVideo;

    let iniciado = false;
    let cameraPronta = false;
    let videoPronto = false;
    let preparado = false;
    let seloEncontrado = false;
    let falha = false;

    let temporizador;
    let limiteCarregamento;
    let pedidoReproducao = 0;

    let tempoInicial = 0;
    let tempoCarregamento = 0;
    let tempoReconhecimento = 0;
    let primeiroFotograma = null;
    let pesoVideo = 0;

    let fotogramasAnteriores = 0;
    let instanteAnterior = 0;
    let pedidoFotograma = null;
    let intervaloDiagnostico = null;

    const controlador = new AbortController();


    // Progresso de carregamento

    function progresso(valor, mensagem) {

        valor = Math.round(Math.max(0, Math.min(100, valor)));

        $("percentagem").textContent = `${valor}%`;

        $("barra-progresso").style.width = `${valor}%`;

        $("circulo-progresso").style.strokeDashoffset =
            326.7256 * (1 - valor / 100);

        $("texto-carregamento").textContent = mensagem;

        document.querySelector(".barra-carregamento")
            .setAttribute("aria-valuenow", valor);
    }

    function verificarCarregamento() {

        if (falha || preparado) return;

        if (videoPronto && cameraPronta) {

            preparado = true;

            tempoCarregamento =
                (performance.now() - tempoInicial) / 1000;

            clearTimeout(limiteCarregamento);

            progresso(100, "Experiência preparada!");

            $("carregamento-ar").hidden = true;
            $("interface-ar").hidden = false;

            $("estado").textContent =
                "Aponta a câmara para o selo castanho.";

            if (seloEncontrado) prepararAnimacao();

        } else if (videoPronto) {

            progresso(70, "A preparar a câmara...");

        } else if (cameraPronta) {

            progresso(40, "A preparar a animação...");
        }
    }


    // Tratamento de erros

    function mostrarErro(mensagem) {

        if (falha) return;

        falha = true;

        clearTimeout(temporizador);
        clearTimeout(limiteCarregamento);

        controlador.abort();

        pararAnimacao();
        libertarCamera();

        $("inicio-ar").hidden = true;
        $("carregamento-ar").hidden = true;
        $("interface-ar").hidden = true;
        $("erro-ar").hidden = false;

        $("mensagem-erro").textContent = mensagem;

        console.error(mensagem);
    }


    // Criação do elemento de vídeo

    function criarVideo() {

        video = document.createElement("video");

        video.id = "video-animacao";

        video.preload = "auto";
        video.loop = true;
        video.muted = true;
        video.playsInline = true;

        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.setAttribute("aria-hidden", "true");

        video.disablePictureInPicture = true;

        const suporte = document.createElement("div");

        suporte.className = "suporte-video";

        suporte.appendChild(video);

        document.body.appendChild(suporte);
    }


    // Localização do ficheiro de vídeo

    async function encontrarVideo() {

        const caminhos = [

            new URL(VIDEO, window.location.href).href,

            new URL(
                "./ar video/cartao-ar-fisica-elementos.mp4",
                window.location.href
            ).href,

            new URL(
                "./ar%20video/cartao-ar-fisica-elementos.mp4",
                "https://27200-max.github.io/portefolio-Brennda-Veronez/Portfolio/Ar-fisica/"
            ).href
        ];

        const caminhosUnicos = [...new Set(caminhos)];

        const erros = [];

        for (const caminho of caminhosUnicos) {

            if (controlador.signal.aborted) {

                throw new Error("Carregamento interrompido.");
            }

            try {

                console.log("A procurar vídeo:", caminho);

                const resposta = await fetch(caminho, {

                    signal: controlador.signal,

                    cache: "no-cache"
                });

                if (!resposta.ok) {

                    erros.push(
                        `${resposta.status} — ${caminho}`
                    );

                    continue;
                }

                const tipo =
                    resposta.headers.get("content-type") || "";

                if (tipo.includes("text/html")) {

                    erros.push(
                        `Resposta HTML — ${caminho}`
                    );

                    continue;
                }

                const ficheiro = await resposta.blob();

                if (ficheiro.size === 0) {

                    erros.push(
                        `Ficheiro vazio — ${caminho}`
                    );

                    continue;
                }

                console.log("Vídeo encontrado:", caminho);

                console.log(
                    "Peso do vídeo:",
                    ficheiro.size,
                    "bytes"
                );

                window.enderecoVideoAR = caminho;

                return ficheiro;

            } catch (erro) {

                if (controlador.signal.aborted) throw erro;

                erros.push(
                    `${erro.message} — ${caminho}`
                );
            }
        }

        console.error("Erros de localização:", erros);

        throw new Error(

            "Não foi possível encontrar o vídeo. " +

            "Confirma se cartao-ar-fisica-elementos.mp4 " +

            "está dentro da pasta ar video e se foi publicado no GitHub."
        );
    }


    // Carregamento do vídeo

    async function carregarVideo() {

        const ficheiro = await encontrarVideo();

        if (falha) return;

        pesoVideo = ficheiro.size;

        enderecoVideo = URL.createObjectURL(

            new Blob([ficheiro], {

                type: "video/mp4"
            })
        );

        await new Promise((resolve, reject) => {

            function limparEventos() {

                video.removeEventListener("loadeddata", pronto);
                video.removeEventListener("canplay", pronto);
                video.removeEventListener("error", erro);

                controlador.signal.removeEventListener(

                    "abort",

                    cancelar
                );
            }

            function pronto() {

                if (video.readyState >= 2) {

                    limparEventos();

                    resolve();
                }
            }

            function erro() {

                limparEventos();

                reject(new Error(

                    "O vídeo foi encontrado, mas o navegador não conseguiu reproduzi-lo."
                ));
            }

            function cancelar() {

                limparEventos();

                reject(new Error("Carregamento interrompido."));
            }

            video.addEventListener("loadeddata", pronto);
            video.addEventListener("canplay", pronto);
            video.addEventListener("error", erro);

            controlador.signal.addEventListener(

                "abort",

                cancelar,

                { once: true }
            );

            video.src = enderecoVideo;

            video.load();

            pronto();
        });

        if (falha) return;

        prepararMaterial();

        videoPronto = true;

        verificarCarregamento();
    }


    // Material com transparência

    function prepararMaterial() {

        const THREE = AFRAME.THREE;

        textura = new THREE.VideoTexture(video);

        textura.minFilter = THREE.LinearFilter;
        textura.magFilter = THREE.LinearFilter;

        textura.generateMipmaps = false;

        textura.colorSpace = THREE.NoColorSpace;

        // A metade esquerda contém a animação.
        // A metade direita contém a transparência.

        material = new THREE.ShaderMaterial({

            uniforms: {

                mapa: { value: textura },

                margem: {

                    value: 0.5 / video.videoWidth
                }
            },

            vertexShader: `
                varying vec2 vUv;

                void main() {

                    vUv = uv;

                    gl_Position =
                        projectionMatrix *
                        modelViewMatrix *
                        vec4(position, 1.0);
                }
            `,

            fragmentShader: `
                uniform sampler2D mapa;
                uniform float margem;

                varying vec2 vUv;

                void main() {

                    vec2 uvCor = vec2(
                        mix(margem, 0.5 - margem, vUv.x),
                        vUv.y
                    );

                    vec2 uvMascara = vec2(
                        mix(0.5 + margem, 1.0 - margem, vUv.x),
                        vUv.y
                    );

                    vec3 cor = texture2D(mapa, uvCor).rgb;

                    float alpha =
                        texture2D(mapa, uvMascara).r;

                    if (alpha < 0.02) discard;

                    cor = clamp(
                        cor / max(alpha, 0.02),
                        0.0,
                        1.0
                    );

                    gl_FragColor = vec4(cor, alpha);
                }
            `,

            transparent: true,

            depthWrite: false,

            side: THREE.DoubleSide,

            toneMapped: false
        });


        // Dimensões da animação

        const largura =
            mobile ? LARGURA_MOBILE : LARGURA_PC;

        const altura =
            largura * video.videoHeight / (video.videoWidth / 2);

        plano.setAttribute("width", largura);

        plano.setAttribute("height", altura);

        // Alinhamento da animação relativamente ao selo

        plano.setAttribute("position", {

            x: POSICAO_X,

            y: POSICAO_Y,

            z: POSICAO_Z
        });

        function aplicarMaterial() {

            const mesh = plano.getObject3D("mesh");

            if (mesh) {

                mesh.material = material;
            }
        }

        plano.addEventListener("object3dset", aplicarMaterial);

        aplicarMaterial();

        if (!plano.getObject3D("mesh")) {

            throw new Error(

                "Não foi possível preparar a animação."
            );
        }

        plano.setAttribute("visible", false);
    }


    // Reprodução da animação e do som

    async function reproduzirAnimacao(reiniciar = true) {

        if (
            !preparado ||
            !seloEncontrado ||
            falha ||
            document.hidden
        ) return;

        const pedido = ++pedidoReproducao;

        if (reiniciar) {

            video.currentTime = 0;
        }

        try {

            video.muted = false;

            await video.play();

        } catch (erro) {

            if (pedido !== pedidoReproducao) return;

            try {

                video.muted = true;

                await video.play();

            } catch (erroVideo) {

                if (pedido !== pedidoReproducao) return;

                $("ativar-som").textContent =
                    "Reproduzir animação";

                $("ativar-som").hidden = false;

                return;
            }
        }

        if (
            pedido !== pedidoReproducao ||
            !seloEncontrado ||
            falha ||
            document.hidden
        ) return;

        plano.setAttribute("visible", true);

        document.body.classList.add("alvo-encontrado");

        $("estado").textContent = "Selo reconhecido.";

        $("ativar-som").textContent = "Ativar som";

        $("ativar-som").hidden = !video.muted;

        if (reiniciar || primeiroFotograma === null) {

            iniciarMedicao();
        }
    }

    function pararAnimacao() {

        pedidoReproducao++;

        if (video) {

            video.pause();

            video.muted = true;

            if (video.readyState >= 1) {

                video.currentTime = 0;
            }

            if (
                pedidoFotograma !== null &&
                video.cancelVideoFrameCallback
            ) {

                video.cancelVideoFrameCallback(pedidoFotograma);
            }
        }

        pedidoFotograma = null;

        clearInterval(intervaloDiagnostico);

        if (plano) {

            plano.setAttribute("visible", false);
        }

        document.body.classList.remove("alvo-encontrado");

        $("ativar-som").hidden = true;

        $("diagnostico-animacao").hidden = true;
    }


    // Reconhecimento do marcador

    function prepararAnimacao() {

        clearTimeout(temporizador);

        if (
            !preparado ||
            !seloEncontrado ||
            falha ||
            document.hidden
        ) return;

        $("estado").textContent = "Selo reconhecido.";

        temporizador = setTimeout(() => {

            reproduzirAnimacao(true);

        }, ATRASO);
    }

    function encontrarSelo() {

        if (falha || seloEncontrado) return;

        seloEncontrado = true;

        tempoReconhecimento = performance.now();

        primeiroFotograma = null;

        prepararAnimacao();
    }

    function perderSelo() {

        seloEncontrado = false;

        clearTimeout(temporizador);

        pararAnimacao();

        $("estado").textContent =

            "Selo perdido. Volta a apresentar o postal à câmara.";
    }


    // Medição do desempenho

    function iniciarMedicao() {

        clearInterval(intervaloDiagnostico);

        if (
            pedidoFotograma !== null &&
            video.cancelVideoFrameCallback
        ) {

            video.cancelVideoFrameCallback(pedidoFotograma);
        }

        primeiroFotograma = null;

        instanteAnterior = performance.now();

        const qualidade = video.getVideoPlaybackQuality?.();

        fotogramasAnteriores = qualidade

            ? qualidade.totalVideoFrames -
              qualidade.droppedVideoFrames

            : null;

        if (video.requestVideoFrameCallback) {

            function medir(agora, dados) {

                if (!seloEncontrado || video.paused || falha) {

                    pedidoFotograma = null;

                    return;
                }

                if (primeiroFotograma === null) {

                    primeiroFotograma =
                        (agora - tempoReconhecimento) / 1000;
                }

                atualizarDiagnostico(

                    agora,

                    dados.presentedFrames
                );

                pedidoFotograma =
                    video.requestVideoFrameCallback(medir);
            }

            pedidoFotograma =
                video.requestVideoFrameCallback(medir);

        } else {

            intervaloDiagnostico = setInterval(() => {

                if (!video.paused && seloEncontrado && !falha) {

                    atualizarDiagnostico(performance.now());
                }

            }, 1000);
        }
    }

    function atualizarDiagnostico(agora, apresentados) {

        const intervalo = agora - instanteAnterior;

        const qualidade = video.getVideoPlaybackQuality?.();

        const total = qualidade

            ? qualidade.totalVideoFrames -
              qualidade.droppedVideoFrames

            : apresentados;

        if (fotogramasAnteriores === null) {

            if (Number.isFinite(total)) {

                fotogramasAnteriores = total;

                instanteAnterior = agora;
            }

            return;
        }

        if (intervalo < 1000) return;

        const fps = Number.isFinite(total)

            ? (total - fotogramasAnteriores) * 1000 / intervalo

            : null;

        if (Number.isFinite(total)) {

            fotogramasAnteriores = total;
        }

        instanteAnterior = agora;

        const totalFrames =
            Math.round(video.duration * FPS);

        const frameAtual = Math.min(

            totalFrames,

            Math.floor(video.currentTime * FPS) + 1
        );

        const recursos =
            performance.getEntriesByType("resource");

        const bytesTransferidos = recursos.reduce(

            (total, recurso) =>
                total + (recurso.transferSize || 0),

            0
        );

        window.diagnosticoAR = {

            experiencia: "AR Física",

            dispositivo: mobile
                ? "Telemóvel"
                : "Computador",

            fpsVideo: fps === null
                ? null
                : Number(fps.toFixed(1)),

            fotogramasPerdidos:
                qualidade?.droppedVideoFrames ?? null,

            tempoPrimeiroFotograma: primeiroFotograma,

            tempoCarregamento:
                Number(tempoCarregamento.toFixed(2)),

            pesoVideo,

            bytesTransferidosObservaveis:
                bytesTransferidos,

            duracao: video.duration,

            frameAtual,

            totalFrames
        };

        if (!debug) return;

        $("diagnostico-animacao").hidden = false;

        $("diagnostico-animacao").textContent = [

            "AR Física",

            `Frame: ${frameAtual}/${totalFrames}`,

            `FPS: ${fps === null ? "N/D" : fps.toFixed(1)}`,

            `Tempo: ${video.currentTime.toFixed(2)} s`,

            `Arranque: ${
                primeiroFotograma === null
                    ? "N/D"
                    : primeiroFotograma.toFixed(2) + " s"
            }`,

            `Vídeo: ${(pesoVideo / 1000000).toFixed(2)} MB`,

            `Som: ${video.muted ? "Desativado" : "Ativo"}`

        ].join(" | ");
    }


    // Libertação dos recursos

    function libertarCamera() {

        try {

            cena?.systems["mindar-image-system"]?.stop();

        } catch (erro) {

            console.warn("Câmara:", erro);
        }

        document.querySelectorAll("video").forEach(elemento => {

            elemento.srcObject?.getTracks()
                .forEach(track => track.stop());
        });

        window.ControloCamera?.libertar();
    }

    function libertarRecursos() {

        falha = true;

        clearTimeout(temporizador);
        clearTimeout(limiteCarregamento);

        controlador.abort();

        pararAnimacao();

        libertarCamera();

        textura?.dispose();

        material?.dispose();

        if (video) {

            video.removeAttribute("src");

            video.load();
        }

        if (enderecoVideo) {

            URL.revokeObjectURL(enderecoVideo);

            enderecoVideo = null;
        }
    }


    // Inicialização da experiência

    document.addEventListener("DOMContentLoaded", () => {

        cena = document.querySelector("a-scene");

        marcador = $("marcador");

        plano = $("animacao-cartao");

        const botao = $("iniciar-experiencia");

        $("tentar-novamente").addEventListener("click", () => {

            location.reload();
        });

        if (
            !window.AFRAME ||
            !AFRAME.systems["mindar-image-system"]
        ) {

            mostrarErro(

                "Não foi possível carregar as bibliotecas de realidade aumentada."
            );

            return;
        }

        if (
            !window.isSecureContext ||
            !navigator.mediaDevices?.getUserMedia
        ) {

            mostrarErro(

                "Utiliza um navegador compatível e uma ligação HTTPS."
            );

            return;
        }

        criarVideo();

        window.ControloCamera?.configurar();


        function ativarBotao() {

            if (falha) return;

            clearTimeout(limiteCarregamento);

            botao.disabled = false;

            botao.textContent = "Iniciar experiência";
        }

        limiteCarregamento = setTimeout(() => {

            mostrarErro(

                "Não foi possível preparar a realidade aumentada."
            );

        }, LIMITE);

        if (cena.hasLoaded) {

            ativarBotao();

        } else {

            cena.addEventListener("loaded", ativarBotao, {

                once: true
            });
        }


        // Iniciar a câmara após autorização

        botao.addEventListener("click", async () => {

            if (iniciado || falha) return;

            iniciado = true;

            botao.disabled = true;

            tempoInicial = performance.now();

            $("inicio-ar").hidden = true;

            $("carregamento-ar").hidden = false;

            progresso(5, "A preparar os recursos...");

            limiteCarregamento = setTimeout(() => {

                mostrarErro(

                    !cameraPronta

                        ? "A câmara não terminou a inicialização. Verifica as permissões."

                        : "Não foi possível preparar o vídeo."
                );

            }, LIMITE);

            try {

                await Promise.all([

                    cena.systems["mindar-image-system"].start(),

                    carregarVideo()
                ]);

            } catch (erro) {

                mostrarErro(

                    erro.name === "NotAllowedError"

                        ? "O acesso à câmara foi recusado. Autoriza a câmara nas definições do navegador."

                        : erro.message ||
                          "Não foi possível iniciar a experiência."
                );
            }
        });


        // Câmara preparada

        cena.addEventListener("arReady", () => {

            if (falha) {

                libertarCamera();

                return;
            }

            cameraPronta = true;

            verificarCarregamento();
        });


        // Erros da experiência

        cena.addEventListener("arError", () => {

            mostrarErro(

                window.ControloCamera?.ultimoErro === "NotAllowedError"

                    ? "O acesso à câmara foi recusado. Autoriza a câmara e tenta novamente."

                    : "Não foi possível iniciar a câmara ou carregar o marcador."
            );
        });


        // Estados do marcador

        marcador.addEventListener(

            "targetFound",

            encontrarSelo
        );

        marcador.addEventListener(

            "targetLost",

            perderSelo
        );


        // Ativação manual do som

        $("ativar-som").addEventListener("click", () => {

            reproduzirAnimacao(false);
        });


        // Suspensão da animação

        document.addEventListener("visibilitychange", () => {

            if (document.hidden) {

                clearTimeout(temporizador);

                pararAnimacao();

            } else if (seloEncontrado && preparado && !falha) {

                tempoReconhecimento = performance.now();

                prepararAnimacao();
            }
        });

        window.addEventListener(

            "pagehide",

            libertarRecursos
        );

        window.addEventListener("pageshow", evento => {

            if (evento.persisted) {

                location.reload();
            }
        });

    });

})();