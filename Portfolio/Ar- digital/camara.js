
"use strict";

(() => {

    const $ = id => document.getElementById(id);
    const media = navigator.mediaDevices;

    const CHAVE_CAMERA = "ar-camera-selecionada";

    let track = null;
    let video = null;
    let capacidades = {};
    let ajustes = {};

    let seloEncontrado = false;
    let ocupado = false;
    let configurado = false;
    let encerrado = false;

    let atualizacao;
    let temporizadorPonto;

    let cameraEscolhida = "";

    try {

        cameraEscolhida =
            sessionStorage.getItem(CHAVE_CAMERA) || "";

    } catch (erro) {}


    // Configuração da câmera

    function configurar() {

        if (configurado || !media?.getUserMedia) return;

        configurado = true;

        const original = media.getUserMedia.bind(media);

        media.getUserMedia = async constraints => {

            if (!constraints?.video) {
                return original(constraints);
            }

            const preferencias =
                typeof constraints.video === "object"
                    ? { ...constraints.video }
                    : {};

            const configuracao = {

                ...preferencias,

                width: { ideal: 1280 },
                height: { ideal: 720 },

                frameRate: {
                    ideal: 30,
                    max: 30
                }
            };

            if (cameraEscolhida) {

                delete configuracao.facingMode;

                configuracao.deviceId = {
                    exact: cameraEscolhida
                };

            } else if (!configuracao.deviceId) {

                configuracao.facingMode = {
                    ideal: "environment"
                };
            }

            let stream;

            try {

                stream = await original({
                    ...constraints,
                    video: configuracao
                });

            } catch (erro) {

                window.ControloCamera.ultimoErro = erro.name;

                if (
                    erro.name === "NotAllowedError" ||
                    erro.name === "SecurityError"
                ) throw erro;

                cameraEscolhida = "";

                try {

                    sessionStorage.removeItem(CHAVE_CAMERA);

                } catch (e) {}

                try {

                    stream = await original(constraints);

                } catch (erroAlternativo) {

                    window.ControloCamera.ultimoErro =
                        erroAlternativo.name;

                    throw erroAlternativo;
                }
            }

            if (encerrado) {

                stream.getTracks().forEach(t => t.stop());

                throw new Error(
                    "A experiência foi interrompida."
                );
            }

            const camera = stream.getVideoTracks()[0];

            if (camera) {

                try {

                    const suportadas =
                        camera.getCapabilities?.() || {};

                    const automaticos = {};

                    if (
                        suportadas.focusMode?.includes("continuous")
                    ) {

                        automaticos.focusMode = "continuous";
                    }

                    if (
                        suportadas.exposureMode?.includes("continuous")
                    ) {

                        automaticos.exposureMode = "continuous";
                    }

                    if (Object.keys(automaticos).length) {

                        await camera.applyConstraints({

                            ...camera.getConstraints(),

                            advanced: [automaticos]
                        });
                    }

                } catch (erro) {

                    console.warn(
                        "Ajustes automáticos indisponíveis.",
                        erro
                    );
                }
            }

            if (encerrado) {

                stream.getTracks().forEach(t => t.stop());

                throw new Error(
                    "A experiência foi interrompida."
                );
            }

            window.ControloCamera.ultimoErro = "";

            return stream;
        };
    }


    // Mensagens do painel

    function mensagem(texto) {

        $("camera-mensagem").textContent = texto;
    }


    // Diagnóstico da câmera

    function atualizarDiagnostico() {

        if (!track || !video) return;

        const dados = track.getSettings();

        $("diag-camera").textContent =
            track.label || "Não identificada";

        $("diag-resolucao").textContent =
            `${video.videoWidth || dados.width || "?"} × ` +
            `${video.videoHeight || dados.height || "?"}`;

        $("diag-fps").textContent =
            dados.frameRate
                ? Math.round(dados.frameRate)
                : "Não informado";

        $("diag-foco").textContent =
            dados.focusMode || "Não suportado";

        $("diag-exposicao").textContent =
            dados.exposureMode || "Não suportada";

        $("diag-zoom").textContent =
            dados.zoom !== undefined
                ? `${dados.zoom.toFixed(1)}×`
                : "Não suportado";

        $("diag-target").textContent =
            seloEncontrado
                ? "Selo reconhecido"
                : "Procurando o selo";

        $("diag-target").classList.toggle(
            "reconhecido",
            seloEncontrado
        );

        window.diagnosticoCamera = {

            camera: track.label,

            configuracoes: dados,

            capacidades,

            largura: video.videoWidth,

            altura: video.videoHeight,

            seloEncontrado
        };
    }


    // Aplicar ajustes sem reiniciar a experiência

    async function aplicarConfiguracao(novas) {

        if (!track || ocupado) return false;

        ocupado = true;

        const pretendidos = {
            ...ajustes,
            ...novas
        };

        try {

            const atuais = track.getConstraints();

            await track.applyConstraints({

                ...atuais,

                advanced: [pretendidos]
            });

            ajustes = pretendidos;

            atualizarDiagnostico();

            return true;

        } catch (erro) {

            mensagem(
                "O navegador não aceitou este ajuste."
            );

            console.warn(erro);

            return false;

        } finally {

            ocupado = false;
        }
    }


    // Foco e exposição automáticos

    async function ativarAutomatico(propriedade, nome) {

        if (!capacidades[propriedade]?.includes("continuous")) {

            mensagem(
                `O modo contínuo de ${nome.toLowerCase()} não é suportado.`
            );

            return;
        }

        const sucesso = await aplicarConfiguracao({

            [propriedade]: "continuous"
        });

        if (!sucesso) return;

        mensagem(

            track.getSettings()[propriedade] === "continuous"

                ? `Modo contínuo de ${nome.toLowerCase()} ativado.`

                : "Ajuste solicitado, mas não confirmado."
        );
    }


    // Controles deslizantes

    function prepararSlider(id, valorId, propriedade) {

        const slider = $(id);
        const intervalo = capacidades[propriedade];

        if (
            !intervalo ||
            !Number.isFinite(intervalo.min) ||
            !Number.isFinite(intervalo.max) ||
            intervalo.min === intervalo.max
        ) {

            slider.disabled = true;

            $(valorId).textContent = "Não suportado";

            return;
        }

        const dados = track.getSettings();

        slider.min = intervalo.min;
        slider.max = intervalo.max;

        slider.step =
            intervalo.step > 0 ? intervalo.step : 0.1;

        slider.value =
            dados[propriedade] ??
            Math.max(

                intervalo.min,

                Math.min(
                    intervalo.max,
                    propriedade === "zoom" ? 1 : 0
                )
            );

        slider.disabled = false;

        $(valorId).textContent =
            Number(slider.value).toFixed(1);

        slider.oninput = () => {

            $(valorId).textContent =
                Number(slider.value).toFixed(1);
        };

        slider.onchange = async () => {

            const sucesso = await aplicarConfiguracao({

                [propriedade]: Number(slider.value)
            });

            const valorReal = track.getSettings()[propriedade];

            if (valorReal !== undefined) {

                slider.value = valorReal;

                $(valorId).textContent =
                    Number(valorReal).toFixed(1);
            }

            if (sucesso) {

                mensagem(
                    valorReal !== undefined
                        ? "Configuração atualizada."
                        : "Ajuste solicitado, mas não confirmado."
                );
            }
        };
    }


    // Seleção de câmeras

    async function listarCamaras() {

        try {

            const dispositivos =
                await media.enumerateDevices();

            const cameras = dispositivos.filter(dispositivo =>

                dispositivo.kind === "videoinput" &&
                dispositivo.deviceId
            );

            const lista = $("camera-lista");

            lista.replaceChildren();

            cameras.forEach((camera, indice) => {

                const opcao =
                    document.createElement("option");

                opcao.value = camera.deviceId;

                opcao.textContent =
                    camera.label || `Câmera ${indice + 1}`;

                lista.appendChild(opcao);
            });

            lista.value = track.getSettings().deviceId || "";

            $("camera-trocar").disabled =
                cameras.length < 2;

        } catch (erro) {

            mensagem(
                "Não foi possível listar as câmeras."
            );
        }
    }

    function trocarCamera() {

        const escolha = $("camera-lista").value;

        if (!escolha) return;

        try {

            sessionStorage.setItem(CHAVE_CAMERA, escolha);

            location.reload();

        } catch (erro) {

            mensagem(
                "Não foi possível salvar a câmera selecionada."
            );
        }
    }


    // Ajuste de foco por toque na tela

    function suportaFocoToque() {

        const suportadas =
            media.getSupportedConstraints?.() || {};

        return Boolean(

            suportadas.pointsOfInterest &&

            capacidades.focusMode?.some(modo =>

                modo === "single-shot" ||
                modo === "continuous"
            )
        );
    }

    async function focarNoPonto(evento) {

        if (!track || !video || ocupado) return;

        if (!$("camera-toque").checked) return;

        if (!suportaFocoToque()) return;

        if ($("interface-ar").hidden) return;

        if (

            evento.target.closest?.(
                "#camera-painel, #camera-abrir, a, button"
            )

        ) return;

        const rect = video.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        const x =
            (evento.clientX - rect.left) / rect.width;

        const y =
            (evento.clientY - rect.top) / rect.height;

        if (x < 0 || x > 1 || y < 0 || y > 1) return;

        const novas = {

            pointsOfInterest: [{ x, y }]
        };

        if (

            capacidades.focusMode?.includes("single-shot")

        ) {

            novas.focusMode = "single-shot";
        }

        const sucesso =
            await aplicarConfiguracao(novas);

        if (!sucesso) return;

        mensagem("Solicitação de ajuste de foco enviada.");

        mostrarPonto(evento.clientX, evento.clientY);
    }

    function mostrarPonto(x, y) {

        const ponto = $("camera-ponto");

        clearTimeout(temporizadorPonto);

        ponto.style.left = `${x}px`;
        ponto.style.top = `${y}px`;

        ponto.hidden = false;

        temporizadorPonto = setTimeout(() => {

            ponto.hidden = true;

        }, 800);
    }


    // Inicialização do painel

    async function iniciarPainel(cena) {

        if (encerrado) return;

        const sistema =
            cena.systems["mindar-image-system"];

        video = sistema.video ||

            [...document.querySelectorAll("video")]
                .find(elemento =>
                    elemento.srcObject?.getVideoTracks().length
                );

        track = video?.srcObject?.getVideoTracks()[0];

        if (!track) return;

        try {

            capacidades = track.getCapabilities?.() || {};

        } catch (erro) {

            capacidades = {};
        }

        const dados = track.getSettings();

        ajustes = {};

        for (const propriedade of [

            "focusMode",
            "exposureMode",
            "exposureCompensation",
            "zoom"

        ]) {

            if (
                capacidades[propriedade] !== undefined &&
                dados[propriedade] !== undefined
            ) {

                ajustes[propriedade] =
                    dados[propriedade];
            }
        }

        $("camera-abrir").hidden = false;

        $("camera-foco").disabled =
            !capacidades.focusMode?.includes("continuous");

        $("camera-exposicao-auto").disabled =
            !capacidades.exposureMode?.includes("continuous");

        $("camera-toque").disabled =
            !suportaFocoToque();

        prepararSlider(

            "camera-exposicao",
            "valor-exposicao",
            "exposureCompensation"
        );

        prepararSlider(

            "camera-zoom",
            "valor-zoom",
            "zoom"
        );

        await listarCamaras();

        if (encerrado) return;

        atualizarDiagnostico();

        mensagem("Configurações atuais da câmera.");

        clearInterval(atualizacao);

        atualizacao = setInterval(() => {

            if (
                track?.readyState === "live" &&
                !$("camera-painel").hidden
            ) {

                atualizarDiagnostico();
            }

        }, 1000);
    }

    function abrirPainel(aberto) {

        $("camera-painel").hidden = !aberto;

        $("camera-abrir").setAttribute(
            "aria-expanded",
            String(aberto)
        );

        if (aberto) atualizarDiagnostico();
    }


    // Liberação dos recursos

    function libertar() {

        encerrado = true;

        clearInterval(atualizacao);
        clearTimeout(temporizadorPonto);

        track?.stop();

        track = null;
        video = null;

        $("camera-painel").hidden = true;
        $("camera-abrir").hidden = true;
        $("camera-ponto").hidden = true;
    }


    // Comunicação com ar.js

    window.ControloCamera = {

        configurar,
        libertar,
        ultimoErro: ""
    };


    // Eventos da interface

    document.addEventListener("DOMContentLoaded", () => {

        const cena = document.querySelector("a-scene");

        $("camera-abrir").onclick = () => {

            abrirPainel($("camera-painel").hidden);
        };

        $("camera-fechar").onclick = () => {

            abrirPainel(false);
        };

        $("camera-trocar").onclick = trocarCamera;

        $("camera-foco").onclick = () => {

            ativarAutomatico("focusMode", "Foco");
        };

        $("camera-exposicao-auto").onclick = () => {

            ativarAutomatico("exposureMode", "Exposição");
        };

        $("camera-atualizar").onclick =
            atualizarDiagnostico;

        document.addEventListener(
            "pointerdown",
            focarNoPonto
        );

        cena.addEventListener("arReady", () => {

            iniciarPainel(cena).catch(erro => {

                console.warn(
                    "Diagnóstico da câmera indisponível.",
                    erro
                );
            });
        });

        $("marcador").addEventListener("targetFound", () => {

            seloEncontrado = true;

            atualizarDiagnostico();
        });

        $("marcador").addEventListener("targetLost", () => {

            seloEncontrado = false;

            atualizarDiagnostico();
        });

        window.addEventListener("pagehide", libertar);

    });

})();
