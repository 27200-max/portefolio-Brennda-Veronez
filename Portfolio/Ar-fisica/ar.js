"use strict";

// V34 - PRE-VISUALIZACAO DA AR FISICA

// O MindAR fisico sera integrado quando
// o marcador e a sequencia de animacao
// estiverem confirmados.

const estado =
    new URLSearchParams(location.search).get("preview");

if (
    estado === "loading" ||
    estado === "erro"
) {

    document.getElementById(
        "inicio-ar"
    ).hidden = true;

    document.getElementById(

        estado === "loading"

            ? "carregamento-ar"

            : "erro-ar"

    ).hidden = false;


    if (estado === "loading") {

        document.getElementById(
            "percentagem"
        ).textContent = "42%";

        document.getElementById(
            "barra-progresso"
        ).style.width = "42%";

        document.getElementById(
            "circulo-progresso"
        ).style.strokeDashoffset =
            326.7256 * 0.58;

    }

}


document.getElementById(
    "tentar-novamente"
).addEventListener("click", () => {

    location.href = "ar-fisica.html";

});