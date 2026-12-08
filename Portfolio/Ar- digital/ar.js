
"use strict";

(() => {

    // Configurações da experiência

    const VIDEO = "./ar%20video/envelope-ar-final.mp4";
    const FPS = 20;
    const ATRASO = 1000;
    const LIMITE = 60000;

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

    let tempoReconhecimento = 0;
    let primeiroFotograma = null;
    let tempoInicial = 0;
    let pesoVideo = 0;

    let fotogramasAnteriores = 0;
    let instanteAnterior = 0;
    let pedidoFotograma = null;

    const controlador = new AbortController();


    // Progresso do carregamento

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

            clearTimeout(limiteCarregamento);

            progresso(100, "Experiência pronta!");

            $("carregamento-ar").hidden = true;
            $("interface-ar").hidden = false;

            $("estado").textContent =
                "Aponte a câmera para o selo dourado.";

            if (seloEncontrado) prepararAnimacao();

        } else if (videoPronto) {

            progresso(70, "Preparando a câmera...");

        } else if (cameraPronta) {

            progresso(40, "Preparando a animação...");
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


    // Preparação do vídeo

    function criarVideo() {

        video = document.createElement("video");

        video.id = "video-animacao";
        video.preload = "auto";
        video.loop = true;
        video.muted = true;
        video.playsInline = true;

        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");

        video.disablePictureInPicture = true;
        video.setAttribute("aria-hidden", "true");

        const suporte = document.createElement("div");

        suporte.className = "suporte-video";

        suporte.appendChild(video);
        document.body.appendChild(suporte);
    }

    async function carregarVideo() {

        const resposta = await fetch(VIDEO, {
            signal: controlador.signal
        });

        if (!resposta.ok) {

            throw new Error(
                "Não foi possível encontrar o vídeo da animação."
            );
        }

        const ficheiro = await resposta.blob();

        if (falha) return;

        pesoVideo = ficheiro.size;

        enderecoVideo = URL.createObjectURL(ficheiro);

        await new Promise((resolve, reject) => {

            function pronto() {

                if (video.readyState >= 2) {
                    limparEventos();
                    resolve();
                }
            }

            function erro() {

                limparEventos();

                reject(new Error(
                    "Não foi possível decodificar o vídeo."
                ));
            }

            function limparEventos() {

                video.removeEventListener("loadeddata", pronto);
                video.removeEventListener("canplay", pronto);
                video.removeEventListener("error", erro);
            }

            video.addEventListener("loadeddata", pronto);
            video.addEventListener("canplay", pronto);
            video.addEventListener("error", erro);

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
        // A metade direita contém a máscara de transparência.

        material = new THREE.ShaderMaterial({

            uniforms: {
                mapa: { value: textura },
                margem: { value: 0.5 / video.videoWidth }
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


        // Tamanho da animação em cada dispositivo

        const largura = mobile ? 1.90 : 2.208;

        plano.setAttribute("width", largura);

        plano.setAttribute(
            "height",
            largura * 1250 / 1100
        );

        plano.setAttribute("position", {
            x: 0,
            y: largura * 1.548 / 4.60,
            z: 0.001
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
                "Não foi possível preparar o plano da animação."
            );
        }

        plano.setAttribute("visible", false);
    }


    // Reprodução do vídeo e do som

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

            // Alguns navegadores exigem interação para ativar o som.

            try {

                video.muted = true;

                await video.play();

            } catch (erroVideo) {

                if (pedido !== pedidoReproducao) return;

                $("ativar-som").textContent = "Reproduzir animação";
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

        if (plano) {
            plano.setAttribute("visible", false);
        }

        document.body.classList.remove("alvo-encontrado");

        $("ativar-som").hidden = true;
        $("diagnostico-animacao").hidden = true;
    }


    // Estados do marcador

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
            "Selo perdido. Aponte novamente a câmera para o selo dourado.";
    }


    // Medição do desempenho

    function iniciarMedicao() {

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
            ? qualidade.totalVideoFrames - qualidade.droppedVideoFrames
            : 0;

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
        }
    }

    function atualizarDiagnostico(agora, apresentados) {

        const intervalo = agora - instanteAnterior;

        if (intervalo < 1000) return;

        const qualidade = video.getVideoPlaybackQuality?.();

        const total = qualidade
            ? qualidade.totalVideoFrames - qualidade.droppedVideoFrames
            : apresentados;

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

            dispositivo: mobile ? "Celular" : "Computador",

            fpsVideo: fps === null
                ? null
                : Number(fps.toFixed(1)),

            fotogramasPerdidos:
                qualidade?.droppedVideoFrames ?? null,

            tempoPrimeiroFotograma: primeiroFotograma,

            tempoCarregamento:
                Number(tempoCarregamento.toFixed(2)),

            pesoVideo,

            bytesTransferidosObservaveis: bytesTransferidos,

            duracao: video.duration,

            frameAtual,

            totalFrames
        };

        if (!debug) return;

        $("diagnostico-animacao").hidden = false;

        $("diagnostico-animacao").textContent = [

            `Quadro: ${frameAtual}/${totalFrames}`,

            `FPS: ${fps === null ? "N/D" : fps.toFixed(1)}`,

            `Tempo: ${video.currentTime.toFixed(2)} s`,

            `Inicialização: ${
                primeiroFotograma === null
                    ? "N/D"
                    : primeiroFotograma.toFixed(2) + " s"
            }`,

            `Vídeo: ${(pesoVideo / 1000000).toFixed(2)} MB`,

            `Som: ${video.muted ? "Desativado" : "Ativo"}`

        ].join(" | ");
    }

    let tempoCarregamento = 0;

    const diagnosticoAlternativo = setInterval(() => {

        if (
            !video ||
            video.requestVideoFrameCallback ||
            !preparado ||
            !seloEncontrado ||
            video.paused ||
            falha
        ) return;

        atualizarDiagnostico(performance.now());

    }, 1000);


    // Liberação dos recursos

    function libertarCamera() {

        try {

            cena?.systems["mindar-image-system"]?.stop();

        } catch (erro) {

            console.warn("Câmera:", erro);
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
        clearInterval(diagnosticoAlternativo);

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
        }
    }


    // Inicialização

    document.addEventListener("DOMContentLoaded", () => {

        cena = document.querySelector("a-scene");
        marcador = $("marcador");
        plano = $("animacao-envelope");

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
                "A experiência precisa de um navegador compatível e de uma conexão HTTPS."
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
                "Não foi possível preparar a cena de realidade aumentada."
            );

        }, LIMITE);

        if (cena.hasLoaded) {

            ativarBotao();

        } else {

            cena.addEventListener("loaded", ativarBotao, {
                once: true
            });
        }


        // O acesso à câmera só é solicitado após o clique no botão.

        botao.addEventListener("click", async () => {

            if (iniciado || falha) return;

            iniciado = true;
            botao.disabled = true;

            tempoInicial = performance.now();

            $("inicio-ar").hidden = true;
            $("carregamento-ar").hidden = false;

            progresso(5, "Preparando os recursos...");

            limiteCarregamento = setTimeout(() => {

                mostrarErro(
                    !cameraPronta
                        ? "A câmera não concluiu a inicialização. Verifique as permissões."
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
                        ? "O acesso à câmera foi negado. Permita o acesso à câmera nas configurações do navegador."
                        : erro.message ||
                          "Não foi possível iniciar a experiência."
                );
            }
        });


        // Câmera pronta

        cena.addEventListener("arReady", () => {

            if (falha) {

                libertarCamera();

                return;
            }

            cameraPronta = true;

            verificarCarregamento();
        });


        // Erros da câmera ou do marcador

        cena.addEventListener("arError", () => {

            mostrarErro(
                window.ControloCamera?.ultimoErro === "NotAllowedError"
                    ? "O acesso à câmera foi negado. Permita o acesso à câmera e tente novamente."
                    : "Não foi possível iniciar a câmera ou carregar o selo. Verifique as permissões e a conexão."
            );
        });


        // Reconhecimento do selo

        marcador.addEventListener("targetFound", encontrarSelo);
        marcador.addEventListener("targetLost", perderSelo);


        // Ativação manual do som

        $("ativar-som").addEventListener("click", () => {

            reproduzirAnimacao(false);
        });


        // Registrar o tempo de carregamento

        const observador = new MutationObserver(() => {

            if (preparado) {

                tempoCarregamento =
                    (performance.now() - tempoInicial) / 1000;

                observador.disconnect();
            }
        });

        observador.observe($("carregamento-ar"), {
            attributes: true,
            attributeFilter: ["hidden"]
        });


        // Suspender a animação quando a página estiver oculta

        document.addEventListener("visibilitychange", () => {

            if (document.hidden) {

                clearTimeout(temporizador);

                pararAnimacao();

            } else if (seloEncontrado && preparado && !falha) {

                tempoReconhecimento = performance.now();

                prepararAnimacao();
            }
        });

        window.addEventListener("pagehide", libertarRecursos);

        window.addEventListener("pageshow", evento => {

            if (evento.persisted) {
                location.reload();
            }
        });

    });

})();
