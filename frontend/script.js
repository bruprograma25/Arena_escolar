// ======================================================
// ARENA ESCOLAR
// SCRIPT PRINCIPAL
// ======================================================

const API = "http://127.0.0.1:5000/api";

let alunos = [];
let times = [];
let campeonatos = [];
let partidas = [];

let usuarioAtual = null;


// ======================================================
// REQUISIÇÃO PADRÃO
// ======================================================

async function apiFetch(url, options = {}) {

    const configuracao = {
        credentials: "include",
        ...options
    };

    const resposta = await fetch(
        url,
        configuracao
    );

    let dados = {};

    try {
        dados = await resposta.json();
    } catch (erro) {
        dados = {};
    }

    if (!resposta.ok) {

        throw new Error(
            dados.erro ||
            dados.mensagem ||
            `Erro HTTP ${resposta.status}`
        );
    }

    return dados;
}


// ======================================================
// INICIALIZAÇÃO
// ======================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        configurarFormularios();

        verificarLogin();

    }
);


// ======================================================
// VERIFICAR LOGIN
// ======================================================

async function verificarLogin() {

    try {

        const resposta =
            await apiFetch(`${API}/me`);

        if (
            resposta.logado &&
            resposta.usuario
        ) {

            usuarioAtual =
                resposta.usuario;

            salvarUsuarioLocal();

            mostrarSistema();

        } else {

            mostrarLogin();

        }

    } catch (erro) {

        console.error(
            "Erro ao verificar login:",
            erro
        );

        mostrarLogin();

    }

}


// ======================================================
// LOCAL STORAGE
// ======================================================

function salvarUsuarioLocal() {

    if (!usuarioAtual) {
        return;
    }

    localStorage.setItem(
        "arena_usuario",
        JSON.stringify(usuarioAtual)
    );

}


function apagarUsuarioLocal() {

    localStorage.removeItem(
        "arena_usuario"
    );

}


// ======================================================
// LOGIN
// ======================================================

function mostrarLogin() {

    document
        .getElementById("telaLogin")
        ?.classList.remove("escondido");

    document
        .getElementById("telaCadastro")
        ?.classList.add("escondido");

    document
        .getElementById("sistema")
        ?.classList.add("escondido");

}


function mostrarCadastro() {

    document
        .getElementById("telaLogin")
        ?.classList.add("escondido");

    document
        .getElementById("telaCadastro")
        ?.classList.remove("escondido");

}


async function fazerLogin(event) {

    event.preventDefault();

    const email =
        document
            .getElementById("loginEmail")
            .value
            .trim()
            .toLowerCase();

    const senha =
        document
            .getElementById("loginSenha")
            .value;

    const mensagem =
        document.getElementById(
            "mensagemLogin"
        );


    if (!email || !senha) {

        mostrarMensagem(
            mensagem,
            "Preencha e-mail e senha.",
            "erro"
        );

        return;

    }


    try {

        const resposta =
            await apiFetch(
                `${API}/login`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        email: email,
                        senha: senha
                    })
                }
            );


        /*
         * O Flask devolve:
         *
         * {
         *   sucesso: true,
         *   mensagem: "...",
         *   dados: {...}
         * }
         */

        usuarioAtual =
            resposta.dados;


        salvarUsuarioLocal();


        document
            .getElementById("formLogin")
            .reset();


        mensagem.textContent = "";


        mostrarSistema();


        mostrarToast(
            "Login realizado com sucesso!"
        );


    } catch (erro) {

        console.error(erro);

        mostrarMensagem(
            mensagem,
            erro.message,
            "erro"
        );

    }

}


// ======================================================
// CADASTRO
// ======================================================

async function fazerCadastro(event) {

    event.preventDefault();


    const nome =
        document
            .getElementById("cadastroNome")
            .value
            .trim();

    const email =
        document
            .getElementById("cadastroEmail")
            .value
            .trim()
            .toLowerCase();

    const senha =
        document
            .getElementById("cadastroSenha")
            .value;

    const confirmar =
        document
            .getElementById(
                "cadastroConfirmarSenha"
            )
            .value;


    const mensagem =
        document.getElementById(
            "mensagemCadastro"
        );


    if (
        !nome ||
        !email ||
        !senha ||
        !confirmar
    ) {

        mostrarMensagem(
            mensagem,
            "Preencha todos os campos.",
            "erro"
        );

        return;

    }


    if (nome.length < 3) {

        mostrarMensagem(
            mensagem,
            "O nome precisa ter pelo menos 3 caracteres.",
            "erro"
        );

        return;

    }


    if (senha.length < 6) {

        mostrarMensagem(
            mensagem,
            "A senha precisa ter pelo menos 6 caracteres.",
            "erro"
        );

        return;

    }


    if (senha !== confirmar) {

        mostrarMensagem(
            mensagem,
            "As senhas não coincidem.",
            "erro"
        );

        return;

    }


    try {

        const resposta =
            await apiFetch(
                `${API}/cadastro`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        nome: nome,

                        email: email,

                        senha: senha,

                        confirmar_senha:
                            confirmar

                    })
                }
            );


        document
            .getElementById(
                "formCadastro"
            )
            .reset();


        mostrarMensagem(
            mensagem,
            "Conta criada com sucesso! Você já pode entrar.",
            "sucesso"
        );


        setTimeout(
            function () {

                mostrarLogin();

                document
                    .getElementById(
                        "loginEmail"
                    )
                    .value = email;

            },
            1200
        );


    } catch (erro) {

        console.error(erro);

        mostrarMensagem(
            mensagem,
            erro.message,
            "erro"
        );

    }

}


// ======================================================
// MOSTRAR SISTEMA
// ======================================================

function mostrarSistema() {

    document
        .getElementById("telaLogin")
        ?.classList.add("escondido");

    document
        .getElementById("telaCadastro")
        ?.classList.add("escondido");

    document
        .getElementById("sistema")
        ?.classList.remove("escondido");


    atualizarUsuario();

    atualizarTudo();

}


// ======================================================
// USUÁRIO
// ======================================================

function atualizarUsuario() {

    if (!usuarioAtual) {
        return;
    }


    const nome =
        usuarioAtual.nome ||
        "Usuário";

    const email =
        usuarioAtual.email ||
        "";


    const nomeUsuario =
        document.getElementById(
            "nomeUsuario"
        );

    const emailUsuario =
        document.getElementById(
            "emailUsuario"
        );

    const usuarioTopo =
        document.getElementById(
            "usuarioTopo"
        );


    if (nomeUsuario) {

        nomeUsuario.textContent =
            nome;

    }


    if (emailUsuario) {

        emailUsuario.textContent =
            email;

    }


    if (usuarioTopo) {

        usuarioTopo.textContent =
            nome;

    }

}


// ======================================================
// LOGOUT
// ======================================================

async function fazerLogout() {

    const confirmar =
        confirm(
            "Deseja realmente sair da sua conta?"
        );


    if (!confirmar) {
        return;
    }


    try {

        await apiFetch(
            `${API}/logout`,
            {
                method: "POST"
            }
        );

    } catch (erro) {

        console.error(erro);

    }


    usuarioAtual = null;

    apagarUsuarioLocal();

    mostrarLogin();

    mostrarToast(
        "Você saiu do sistema."
    );

}


// ======================================================
// FORMULÁRIOS
// ======================================================

function configurarFormularios() {

    document
        .getElementById("formLogin")
        ?.addEventListener(
            "submit",
            fazerLogin
        );


    document
        .getElementById("formCadastro")
        ?.addEventListener(
            "submit",
            fazerCadastro
        );


    document
        .getElementById("formAluno")
        ?.addEventListener(
            "submit",
            salvarAluno
        );


    document
        .getElementById("formTime")
        ?.addEventListener(
            "submit",
            salvarTime
        );


    document
        .getElementById("formCampeonato")
        ?.addEventListener(
            "submit",
            salvarCampeonato
        );


    document
        .getElementById("formPartida")
        ?.addEventListener(
            "submit",
            salvarPartida
        );

}


// ======================================================
// NAVEGAÇÃO
// ======================================================

function mostrarTela(nome) {

    document
        .querySelectorAll(".tela")
        .forEach(
            function (tela) {

                tela.classList.remove(
                    "ativa"
                );

            }
        );


    const tela =
        document.getElementById(nome);


    if (tela) {

        tela.classList.add("ativa");

    }


    const titulos = {

        inicio:
            "Início",

        alunos:
            "Alunos",

        times:
            "Times",

        campeonatos:
            "Campeonatos",

        partidas:
            "Partidas",

        classificacao:
            "Classificação"

    };


    const subtitulos = {

        inicio:
            "Bem-vindo ao Arena Escolar!",

        alunos:
            "Gerencie os alunos participantes.",

        times:
            "Gerencie as equipes esportivas.",

        campeonatos:
            "Organize os campeonatos da escola.",

        partidas:
            "Agende e acompanhe as partidas.",

        classificacao:
            "Veja o desempenho dos times."

    };


    const titulo =
        document.getElementById(
            "tituloTela"
        );

    const subtitulo =
        document.getElementById(
            "subtituloTela"
        );


    if (titulo) {

        titulo.textContent =
            titulos[nome] ||
            "Arena Escolar";

    }


    if (subtitulo) {

        subtitulo.textContent =
            subtitulos[nome] ||
            "";

    }


    atualizarMenu(nome);

    fecharSidebar();


    if (nome === "classificacao") {

        carregarClassificacao();

    }

}


// ======================================================
// MENU LATERAL
// ======================================================

function alternarSidebar() {

    const sidebar =
        document.querySelector(
            ".sidebar"
        );

    const overlay =
        document.getElementById(
            "overlayMenu"
        );


    if (!sidebar) {
        return;
    }


    sidebar.classList.toggle(
        "aberta"
    );


    if (overlay) {

        overlay.classList.toggle(
            "aberto"
        );

    }

}


function fecharSidebar() {

    const sidebar =
        document.querySelector(
            ".sidebar"
        );

    const overlay =
        document.getElementById(
            "overlayMenu"
        );


    if (sidebar) {

        sidebar.classList.remove(
            "aberta"
        );

    }


    if (overlay) {

        overlay.classList.remove(
            "aberto"
        );

    }

}


// ======================================================
// MENU ATIVO
// ======================================================

function atualizarMenu(nome) {

    document
        .querySelectorAll(
            ".menu-item"
        )
        .forEach(
            function (botao) {

                botao.classList.remove(
                    "ativo"
                );

                const texto =
                    botao.textContent
                        .toLowerCase();

                if (
                    (nome === "inicio" &&
                        texto.includes("início"))
                    ||
                    (nome === "alunos" &&
                        texto.includes("alunos"))
                    ||
                    (nome === "times" &&
                        texto.includes("times"))
                    ||
                    (nome === "campeonatos" &&
                        texto.includes("campeonatos"))
                    ||
                    (nome === "partidas" &&
                        texto.includes("partidas"))
                    ||
                    (nome === "classificacao" &&
                        texto.includes("classificação"))
                ) {

                    botao.classList.add(
                        "ativo"
                    );

                }

            }
        );

}


// ======================================================
// ALUNOS
// ======================================================

async function carregarAlunos() {

    try {

        alunos =
            await apiFetch(
                `${API}/alunos`
            );


        atualizarAlunos();


    } catch (erro) {

        console.error(erro);

        mostrarErroLista(
            "listaAlunos",
            erro.message
        );

    }

}


function abrirModalAluno() {

    const form =
        document.getElementById(
            "formAluno"
        );

    if (form) {
        form.reset();
    }


    document.getElementById(
        "idAluno"
    ).value = "";


    document.getElementById(
        "modalAluno"
    ).classList.add("aberto");

}


function editarAluno(id) {

    const aluno =
        alunos.find(
            function (item) {

                return item.id === id;

            }
        );


    if (!aluno) {
        return;
    }


    document.getElementById(
        "idAluno"
    ).value = aluno.id;


    document.getElementById(
        "nomeAluno"
    ).value = aluno.nome || "";


    document.getElementById(
        "turmaAluno"
    ).value = aluno.turma || "";


    document.getElementById(
        "modalAluno"
    ).classList.add("aberto");

}


async function salvarAluno(event) {

    event.preventDefault();


    const id =
        document.getElementById(
            "idAluno"
        ).value;


    const nome =
        document.getElementById(
            "nomeAluno"
        ).value.trim();


    const turma =
        document.getElementById(
            "turmaAluno"
        ).value.trim();


    if (!nome) {

        alert(
            "Digite o nome do aluno."
        );

        return;

    }


    try {

        const url =
            id
                ? `${API}/alunos/${id}`
                : `${API}/alunos`;


        const resposta =
            await apiFetch(
                url,
                {
                    method:
                        id
                            ? "PUT"
                            : "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({
                            nome: nome,
                            turma: turma
                        })
                }
            );


        fecharModal(
            "modalAluno"
        );


        await carregarAlunos();


        mostrarToast(
            resposta.mensagem ||
            "Aluno salvo com sucesso!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


async function excluirAluno(id) {

    const aluno =
        alunos.find(
            item => item.id === id
        );


    if (!aluno) {
        return;
    }


    if (
        !confirm(
            `Excluir o aluno "${aluno.nome}"?`
        )
    ) {

        return;

    }


    try {

        await apiFetch(
            `${API}/alunos/${id}`,
            {
                method: "DELETE"
            }
        );


        await carregarAlunos();


        mostrarToast(
            "Aluno excluído com sucesso!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


function atualizarAlunos() {

    const lista =
        document.getElementById(
            "listaAlunos"
        );


    if (!lista) {
        return;
    }


    if (!alunos.length) {

        lista.innerHTML = `
            <div class="mensagem-vazia">
                👨‍🎓 Nenhum aluno cadastrado.
            </div>
        `;

        return;

    }


    lista.innerHTML =
        alunos.map(
            function (aluno) {

                return `

                    <div class="item">

                        <div>

                            <strong>
                                ${escaparHTML(
                                    aluno.nome
                                )}
                            </strong>

                            <p>
                                Turma:
                                ${escaparHTML(
                                    aluno.turma ||
                                    "Não informada"
                                )}
                            </p>

                        </div>

                        <div class="acoes">

                            <button
                                class="botao-editar"
                                onclick="editarAluno(${aluno.id})"
                            >
                                ✏️ Editar
                            </button>

                            <button
                                class="botao-excluir"
                                onclick="excluirAluno(${aluno.id})"
                            >
                                🗑️ Excluir
                            </button>

                        </div>

                    </div>

                `;

            }
        ).join("");

}


// ======================================================
// PESQUISA ALUNOS
// ======================================================

function filtrarAlunos() {

    const campo =
        document.getElementById(
            "pesquisaAluno"
        );


    if (!campo) {
        return;
    }


    const termo =
        campo.value
            .toLowerCase()
            .trim();


    document
        .querySelectorAll(
            "#listaAlunos .item"
        )
        .forEach(
            function (item) {

                item.style.display =
                    item.textContent
                        .toLowerCase()
                        .includes(termo)
                        ? ""
                        : "none";

            }
        );

}


// ======================================================
// TIMES
// ======================================================

async function carregarTimes() {

    try {

        times =
            await apiFetch(
                `${API}/times`
            );


        atualizarTimes();

        atualizarClassificacao();

        atualizarSelectsTimes();


    } catch (erro) {

        console.error(erro);

        mostrarErroLista(
            "listaTimes",
            erro.message
        );

    }

}


function abrirModalTime() {

    document
        .getElementById("formTime")
        .reset();


    document
        .getElementById("idTime")
        .value = "";


    document
        .getElementById(
            "modalTime"
        )
        .classList.add("aberto");

}


function editarTime(id) {

    const time =
        times.find(
            item => item.id === id
        );


    if (!time) {
        return;
    }


    document
        .getElementById("idTime")
        .value = time.id;


    document
        .getElementById("nomeTime")
        .value = time.nome || "";


    document
        .getElementById("esporteTime")
        .value = time.esporte || "";


    document
        .getElementById(
            "modalTime"
        )
        .classList.add("aberto");

}


async function salvarTime(event) {

    event.preventDefault();


    const id =
        document
            .getElementById(
                "idTime"
            )
            .value;


    const nome =
        document
            .getElementById(
                "nomeTime"
            )
            .value
            .trim();


    const esporte =
        document
            .getElementById(
                "esporteTime"
            )
            .value;


    if (!nome || !esporte) {

        alert(
            "Preencha nome e esporte."
        );

        return;

    }


    try {

        const resposta =
            await apiFetch(
                id
                    ? `${API}/times/${id}`
                    : `${API}/times`,
                {
                    method:
                        id
                            ? "PUT"
                            : "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({
                            nome: nome,
                            esporte: esporte
                        })
                }
            );


        fecharModal(
            "modalTime"
        );


        await carregarTimes();


        mostrarToast(
            resposta.mensagem ||
            "Time salvo com sucesso!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


async function excluirTime(id) {

    const time =
        times.find(
            item => item.id === id
        );


    if (!time) {
        return;
    }


    if (
        !confirm(
            `Excluir o time "${time.nome}"?`
        )
    ) {

        return;

    }


    try {

        await apiFetch(
            `${API}/times/${id}`,
            {
                method: "DELETE"
            }
        );


        await carregarTimes();


        mostrarToast(
            "Time excluído com sucesso!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


function atualizarTimes() {

    const lista =
        document.getElementById(
            "listaTimes"
        );


    if (!lista) {
        return;
    }


    if (!times.length) {

        lista.innerHTML = `
            <div class="mensagem-vazia">
                ⚽ Nenhum time cadastrado.
            </div>
        `;

        return;

    }


    lista.innerHTML =
        times.map(
            function (time) {

                return `

                    <div class="item">

                        <div>

                            <strong>
                                ⚽
                                ${escaparHTML(
                                    time.nome
                                )}
                            </strong>

                            <p>
                                ${escaparHTML(
                                    time.esporte ||
                                    "Esporte não informado"
                                )}
                            </p>

                            <p>
                                🏆
                                ${time.pontos || 0}
                                pontos
                                •
                                ${time.jogos || 0}
                                jogos
                            </p>

                        </div>

                        <div class="acoes">

                            <button
                                class="botao-editar"
                                onclick="editarTime(${time.id})"
                            >
                                ✏️ Editar
                            </button>

                            <button
                                class="botao-excluir"
                                onclick="excluirTime(${time.id})"
                            >
                                🗑️ Excluir
                            </button>

                        </div>

                    </div>

                `;

            }
        ).join("");

}


function filtrarTimes() {

    const campo =
        document.getElementById(
            "pesquisaTime"
        );


    if (!campo) {
        return;
    }


    const termo =
        campo.value
            .toLowerCase()
            .trim();


    document
        .querySelectorAll(
            "#listaTimes .item"
        )
        .forEach(
            function (item) {

                item.style.display =
                    item.textContent
                        .toLowerCase()
                        .includes(termo)
                        ? ""
                        : "none";

            }
        );

}


// ======================================================
// CAMPEONATOS
// ======================================================

async function carregarCampeonatos() {

    try {

        campeonatos =
            await apiFetch(
                `${API}/campeonatos`
            );


        atualizarCampeonatos();


    } catch (erro) {

        console.error(erro);

        mostrarErroLista(
            "listaCampeonatos",
            erro.message
        );

    }

}


function abrirModalCampeonato() {

    document
        .getElementById(
            "formCampeonato"
        )
        .reset();


    document
        .getElementById(
            "idCampeonato"
        )
        .value = "";


    document
        .getElementById(
            "modalCampeonato"
        )
        .classList.add("aberto");

}


function editarCampeonato(id) {

    const campeonato =
        campeonatos.find(
            item => item.id === id
        );


    if (!campeonato) {
        return;
    }


    document
        .getElementById(
            "idCampeonato"
        )
        .value =
        campeonato.id;


    document
        .getElementById(
            "nomeCampeonato"
        )
        .value =
        campeonato.nome || "";


    document
        .getElementById(
            "esporteCampeonato"
        )
        .value =
        campeonato.esporte || "";


    document
        .getElementById(
            "modalCampeonato"
        )
        .classList.add("aberto");

}


async function salvarCampeonato(event) {

    event.preventDefault();


    const id =
        document
            .getElementById(
                "idCampeonato"
            )
            .value;


    const nome =
        document
            .getElementById(
                "nomeCampeonato"
            )
            .value
            .trim();


    const esporte =
        document
            .getElementById(
                "esporteCampeonato"
            )
            .value;


    if (!nome || !esporte) {

        alert(
            "Preencha nome e esporte."
        );

        return;

    }


    const status =
        document
            .getElementById(
                "statusCampeonato"
            )
            ?.value ||
        "Inscrições abertas";


    try {

        const resposta =
            await apiFetch(
                id
                    ? `${API}/campeonatos/${id}`
                    : `${API}/campeonatos`,
                {
                    method:
                        id
                            ? "PUT"
                            : "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({
                            nome: nome,
                            esporte: esporte,
                            status: status
                        })
                }
            );


        fecharModal(
            "modalCampeonato"
        );


        await carregarCampeonatos();


        mostrarToast(
            resposta.mensagem ||
            "Campeonato salvo!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


async function excluirCampeonato(id) {

    const campeonato =
        campeonatos.find(
            item => item.id === id
        );


    if (!campeonato) {
        return;
    }


    if (
        !confirm(
            `Excluir o campeonato "${campeonato.nome}"?`
        )
    ) {

        return;

    }


    try {

        await apiFetch(
            `${API}/campeonatos/${id}`,
            {
                method: "DELETE"
            }
        );


        await carregarCampeonatos();


        mostrarToast(
            "Campeonato excluído!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


function atualizarCampeonatos() {

    const lista =
        document.getElementById(
            "listaCampeonatos"
        );


    if (!lista) {
        return;
    }


    if (!campeonatos.length) {

        lista.innerHTML = `
            <div class="mensagem-vazia">
                🏆 Nenhum campeonato cadastrado.
            </div>
        `;

        return;

    }


    lista.innerHTML =
        campeonatos.map(
            function (campeonato) {

                return `

                    <div class="item">

                        <div>

                            <strong>
                                🏆
                                ${escaparHTML(
                                    campeonato.nome
                                )}
                            </strong>

                            <p>
                                ${escaparHTML(
                                    campeonato.esporte ||
                                    "Não informado"
                                )}
                            </p>

                            <span class="status">
                                ${escaparHTML(
                                    campeonato.status ||
                                    "Inscrições abertas"
                                )}
                            </span>

                        </div>

                        <div class="acoes">

                            <button
                                class="botao-editar"
                                onclick="editarCampeonato(${campeonato.id})"
                            >
                                ✏️ Editar
                            </button>

                            <button
                                class="botao-excluir"
                                onclick="excluirCampeonato(${campeonato.id})"
                            >
                                🗑️ Excluir
                            </button>

                        </div>

                    </div>

                `;

            }
        ).join("");

}


// ======================================================
// PARTIDAS
// ======================================================

async function carregarPartidas() {

    try {

        partidas =
            await apiFetch(
                `${API}/partidas`
            );


        atualizarPartidas();


    } catch (erro) {

        console.error(erro);

        mostrarErroLista(
            "listaPartidas",
            erro.message
        );

    }

}


function abrirModalPartida() {

    document
        .getElementById(
            "formPartida"
        )
        .reset();


    document
        .getElementById(
            "idPartida"
        )
        .value = "";


    atualizarSelectsTimes();


    document
        .getElementById(
            "modalPartida"
        )
        .classList.add("aberto");

}


function editarPartida(id) {

    const partida =
        partidas.find(
            item => item.id === id
        );


    if (!partida) {
        return;
    }


    atualizarSelectsTimes();


    document
        .getElementById(
            "idPartida"
        )
        .value =
        partida.id;


    document
        .getElementById(
            "timeCasa"
        )
        .value =
        partida.time_casa;


    document
        .getElementById(
            "timeFora"
        )
        .value =
        partida.time_fora;


    document
        .getElementById(
            "dataPartida"
        )
        .value =
        partida.data || "";


    document
        .getElementById(
            "horarioPartida"
        )
        ?.setAttribute(
            "value",
            partida.horario || ""
        );


    const horario =
        document.getElementById(
            "horarioPartida"
        );

    if (horario) {
        horario.value =
            partida.horario || "";
    }


    document
        .getElementById(
            "modalPartida"
        )
        .classList.add("aberto");

}


function atualizarSelectsTimes() {

    const casa =
        document.getElementById(
            "timeCasa"
        );

    const fora =
        document.getElementById(
            "timeFora"
        );


    if (!casa || !fora) {
        return;
    }


    casa.innerHTML =
        `
            <option value="">
                Selecione o time
            </option>
        `;


    fora.innerHTML =
        `
            <option value="">
                Selecione o time
            </option>
        `;


    times.forEach(
        function (time) {

            const opcaoCasa =
                document.createElement(
                    "option"
                );

            opcaoCasa.value =
                time.nome;

            opcaoCasa.textContent =
                time.nome;

            casa.appendChild(
                opcaoCasa
            );


            const opcaoFora =
                document.createElement(
                    "option"
                );

            opcaoFora.value =
                time.nome;

            opcaoFora.textContent =
                time.nome;

            fora.appendChild(
                opcaoFora
            );

        }
    );

}


async function salvarPartida(event) {

    event.preventDefault();


    const id =
        document
            .getElementById(
                "idPartida"
            )
            .value;


    const timeCasa =
        document
            .getElementById(
                "timeCasa"
            )
            .value;


    const timeFora =
        document
            .getElementById(
                "timeFora"
            )
            .value;


    const data =
        document
            .getElementById(
                "dataPartida"
            )
            .value;


    const horario =
        document
            .getElementById(
                "horarioPartida"
            )
            ?.value || "";


    if (!timeCasa || !timeFora) {

        alert(
            "Selecione os dois times."
        );

        return;

    }


    if (timeCasa === timeFora) {

        alert(
            "Os times precisam ser diferentes."
        );

        return;

    }


    if (!data) {

        alert(
            "Selecione a data."
        );

        return;

    }


    try {

        const resposta =
            await apiFetch(
                id
                    ? `${API}/partidas/${id}`
                    : `${API}/partidas`,
                {
                    method:
                        id
                            ? "PUT"
                            : "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({
                            timeCasa:
                                timeCasa,

                            timeFora:
                                timeFora,

                            data:
                                data,

                            horario:
                                horario
                        })
                }
            );


        fecharModal(
            "modalPartida"
        );


        await carregarPartidas();


        mostrarToast(
            resposta.mensagem ||
            "Partida salva!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


async function excluirPartida(id) {

    const partida =
        partidas.find(
            item => item.id === id
        );


    if (!partida) {
        return;
    }


    if (
        !confirm(
            `Excluir ${partida.time_casa} x ${partida.time_fora}?`
        )
    ) {

        return;

    }


    try {

        await apiFetch(
            `${API}/partidas/${id}`,
            {
                method: "DELETE"
            }
        );


        await carregarPartidas();


        mostrarToast(
            "Partida excluída!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


function atualizarPartidas() {

    const lista =
        document.getElementById(
            "listaPartidas"
        );


    if (!lista) {
        return;
    }


    if (!partidas.length) {

        lista.innerHTML = `
            <div class="mensagem-vazia">
                📅 Nenhuma partida cadastrada.
            </div>
        `;

        return;

    }


    lista.innerHTML =
        partidas.map(
            function (partida) {

                let data =
                    "Não informada";


                if (partida.data) {

                    const partes =
                        partida.data.split("-");


                    if (
                        partes.length === 3
                    ) {

                        data =
                            `${partes[2]}/${partes[1]}/${partes[0]}`;

                    }

                }


                const finalizada =
                    partida.status ===
                    "Finalizada";


                const placar =
                    finalizada
                        ? `
                            <span class="placar">
                                ${partida.gols_casa ?? 0}
                                ×
                                ${partida.gols_fora ?? 0}
                            </span>
                          `
                        : "vs";


                return `

                    <div class="item">

                        <div>

                            <strong>

                                ⚽
                                ${escaparHTML(
                                    partida.time_casa
                                )}

                                ${placar}

                                ${escaparHTML(
                                    partida.time_fora
                                )}

                            </strong>

                            <p>
                                📅 ${data}
                                ${
                                    partida.horario
                                        ? ` • ⏰ ${escaparHTML(partida.horario)}`
                                        : ""
                                }
                            </p>

                            <span class="status">
                                ${escaparHTML(
                                    partida.status ||
                                    "Agendada"
                                )}
                            </span>

                        </div>

                        <div class="acoes">

                            ${
                                !finalizada
                                    ? `
                                        <button
                                            class="botao-resultado"
                                            onclick="registrarResultado(${partida.id})"
                                        >
                                            ⚽ Resultado
                                        </button>
                                      `
                                    : ""
                            }

                            <button
                                class="botao-editar"
                                onclick="editarPartida(${partida.id})"
                            >
                                ✏️ Editar
                            </button>

                            <button
                                class="botao-excluir"
                                onclick="excluirPartida(${partida.id})"
                            >
                                🗑️ Excluir
                            </button>

                        </div>

                    </div>

                `;

            }
        ).join("");

}


// ======================================================
// REGISTRAR RESULTADO
// ======================================================

async function registrarResultado(id) {

    const partida =
        partidas.find(
            item => item.id === id
        );


    if (!partida) {
        return;
    }


    const golsCasa =
        prompt(
            `Gols de ${partida.time_casa}:`
        );


    if (golsCasa === null) {
        return;
    }


    const golsFora =
        prompt(
            `Gols de ${partida.time_fora}:`
        );


    if (golsFora === null) {
        return;
    }


    if (
        golsCasa.trim() === "" ||
        golsFora.trim() === ""
    ) {

        alert(
            "Informe os dois placares."
        );

        return;

    }


    if (
        !Number.isInteger(
            Number(golsCasa)
        ) ||
        !Number.isInteger(
            Number(golsFora)
        ) ||
        Number(golsCasa) < 0 ||
        Number(golsFora) < 0
    ) {

        alert(
            "Digite apenas números inteiros válidos."
        );

        return;

    }


    try {

        await apiFetch(
            `${API}/partidas/${id}/resultado`,
            {
                method: "PUT",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify({

                        gols_casa:
                            Number(golsCasa),

                        gols_fora:
                            Number(golsFora)

                    })
            }
        );


        await carregarPartidas();

        await carregarTimes();

        await carregarClassificacao();


        mostrarToast(
            "Resultado registrado!"
        );


    } catch (erro) {

        alert(
            erro.message
        );

    }

}


// ======================================================
// CLASSIFICAÇÃO
// ======================================================

async function carregarClassificacao() {

    try {

        const dados =
            await apiFetch(
                `${API}/classificacao`
            );


        atualizarClassificacao(
            dados
        );


    } catch (erro) {

        console.error(
            erro
        );

    }

}


function atualizarClassificacao(
    dados = times
) {

    const tabela =
        document.getElementById(
            "tabelaClassificacao"
        );


    if (!tabela) {
        return;
    }


    if (!dados.length) {

        tabela.innerHTML = `

            <tr>

                <td colspan="11">

                    Nenhum time cadastrado.

                </td>

            </tr>

        `;

        return;

    }


    tabela.innerHTML =
        dados.map(
            function (time, index) {

                const saldo =
                    Number(
                        time.gols_pro || 0
                    )
                    -
                    Number(
                        time.gols_contra || 0
                    );


                let medalha = "";


                if (index === 0) {
                    medalha = "🥇";
                }

                else if (index === 1) {
                    medalha = "🥈";
                }

                else if (index === 2) {
                    medalha = "🥉";
                }


                return `

                    <tr>

                        <td>
                            ${medalha}
                            ${index + 1}º
                        </td>

                        <td>
                            <strong>
                                ${escaparHTML(
                                    time.nome
                                )}
                            </strong>
                        </td>

                        <td>
                            ${escaparHTML(
                                time.esporte ||
                                "-"
                            )}
                        </td>

                        <td>
                            <strong>
                                ${time.pontos || 0}
                            </strong>
                        </td>

                        <td>
                            ${time.jogos || 0}
                        </td>

                        <td>
                            ${time.vitorias || 0}
                        </td>

                        <td>
                            ${time.empates || 0}
                        </td>

                        <td>
                            ${time.derrotas || 0}
                        </td>

                        <td>
                            ${time.gols_pro || 0}
                        </td>

                        <td>
                            ${time.gols_contra || 0}
                        </td>

                        <td>
                            ${saldo}
                        </td>

                    </tr>

                `;

            }
        ).join("");

}


// ======================================================
// DASHBOARD
// ======================================================

async function carregarDashboard() {

    try {

        const dados =
            await apiFetch(
                `${API}/dashboard`
            );


        atualizarNumero(
            "totalAlunos",
            dados.alunos
        );


        atualizarNumero(
            "totalTimes",
            dados.times
        );


        atualizarNumero(
            "totalCampeonatos",
            dados.campeonatos
        );


        atualizarNumero(
            "totalPartidas",
            dados.partidas
        );


        atualizarNumero(
            "resumoAlunos",
            dados.alunos
        );


        atualizarNumero(
            "resumoTimes",
            dados.times
        );


        atualizarNumero(
            "resumoCampeonatos",
            dados.campeonatos
        );


        atualizarNumero(
            "resumoPartidas",
            dados.partidas
        );


    } catch (erro) {

        console.error(
            "Erro no dashboard:",
            erro
        );

    }

}


function atualizarNumero(id, valor) {

    const elemento =
        document.getElementById(id);


    if (elemento) {

        elemento.textContent =
            valor ?? 0;

    }

}


// ======================================================
// ATUALIZAR TUDO
// ======================================================

async function atualizarTudo() {

    if (!usuarioAtual) {
        return;
    }


    await Promise.all([

        carregarAlunos(),

        carregarTimes(),

        carregarCampeonatos(),

        carregarPartidas(),

        carregarDashboard()

    ]);


    await carregarClassificacao();

}


// ======================================================
// MODAL
// ======================================================

function fecharModal(id) {

    const modal =
        document.getElementById(id);


    if (modal) {

        modal.classList.remove(
            "aberto"
        );

    }

}


document.addEventListener(
    "click",
    function (event) {

        if (
            event.target.classList.contains(
                "modal"
            )
        ) {

            event.target.classList.remove(
                "aberto"
            );

        }

    }
);


// ======================================================
// ESC
// ======================================================

document.addEventListener(
    "keydown",
    function (event) {

        if (
            event.key === "Escape"
        ) {

            document
                .querySelectorAll(
                    ".modal.aberto"
                )
                .forEach(
                    function (modal) {

                        modal.classList.remove(
                            "aberto"
                        );

                    }
                );


            fecharSidebar();

        }

    }
);


// ======================================================
// TOAST
// ======================================================

function mostrarToast(texto) {

    let toast =
        document.getElementById(
            "toastArena"
        );


    if (!toast) {

        toast =
            document.createElement(
                "div"
            );

        toast.id =
            "toastArena";

        toast.style.position =
            "fixed";

        toast.style.right =
            "25px";

        toast.style.bottom =
            "25px";

        toast.style.zIndex =
            "9999";

        toast.style.background =
            "#12365c";

        toast.style.color =
            "white";

        toast.style.padding =
            "13px 18px";

        toast.style.borderRadius =
            "10px";

        toast.style.boxShadow =
            "0 10px 30px rgba(0,0,0,.20)";

        document.body.appendChild(
            toast
        );

    }


    toast.textContent =
        texto;


    toast.style.display =
        "block";


    clearTimeout(
        window.toastTimeout
    );


    window.toastTimeout =
        setTimeout(
            function () {

                toast.style.display =
                    "none";

            },
            3000
        );

}


// ======================================================
// ERRO
// ======================================================

function mostrarErroLista(
    id,
    mensagem
) {

    const elemento =
        document.getElementById(id);


    if (!elemento) {
        return;
    }


    elemento.innerHTML = `

        <div class="mensagem-vazia">

            ⚠️
            ${escaparHTML(mensagem)}

        </div>

    `;

}


// ======================================================
// ESCAPAR HTML
// ======================================================

function escaparHTML(valor) {

    if (
        valor === null ||
        valor === undefined
    ) {

        return "";

    }


    return String(valor)

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}