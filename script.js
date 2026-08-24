function mostrarTela(nome) {

    // Esconde todas as telas

    const telas =
        document.querySelectorAll(".tela");

    telas.forEach(function(tela) {

        tela.classList.remove("ativa");

    });


    // Mostra a tela escolhida

    document
        .getElementById(nome)
        .classList.add("ativa");


    // Atualiza título

    const titulos = {

        inicio: [
            "Início",
            "Acompanhe os campeonatos da escola."
        ],

        torneios: [
            "Torneios",
            "Gerencie os campeonatos escolares."
        ],

        equipes: [
            "Equipes / Turmas",
            "Gerencie as equipes participantes."
        ],

        jogos: [
            "Jogos e Locais",
            "Organize horários, locais e confrontos."
        ],

        chaveamento: [
            "Chaveamento",
            "Organize os confrontos do campeonato."
        ],

        classificacao: [
            "Classificação",
            "Acompanhe os resultados do campeonato."
        ]

    };


    document
        .getElementById("titulo")
        .textContent =
        titulos[nome][0];


    document
        .getElementById("descricao")
        .textContent =
        titulos[nome][1];
}


/* =========================
   MODAL
========================= */

function abrirModal() {

    document
        .getElementById("modal")
        .classList.add("aberto");

}


function fecharModal() {

    document
        .getElementById("modal")
        .classList.remove("aberto");

}


/* =========================
   CADASTRAR TORNEIO
========================= */

function salvarTorneio() {

    const nome =
        document
        .getElementById("nomeTorneio")
        .value;


    const modalidade =
        document
        .getElementById("modalidade")
        .value;


    if (nome === "") {

        alert(
            "Digite o nome do torneio."
        );

        return;

    }


    alert(
        "Torneio cadastrado com sucesso!"
    );


    fecharModal();


    console.log(
        "Torneio:",
        nome
    );

    console.log(
        "Modalidade:",
        modalidade
    );

}


/* =========================
   CADASTRAR EQUIPE
========================= */

function cadastrarEquipe() {

    const equipe =
        prompt(
            "Digite o nome da equipe/turma:"
        );


    if (equipe) {

        alert(
            "Equipe " +
            equipe +
            " cadastrada com sucesso!"
        );

    }

}