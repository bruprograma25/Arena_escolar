from flask import Flask, request, jsonify, session, send_from_directory
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import re
import os


# ============================================================
# CONFIGURAÇÃO
# ============================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.abspath(
    os.path.join(BASE_DIR, "..", "frontend")
)

DATABASE = os.path.join(BASE_DIR, "banco.db")

app = Flask(__name__)

app.config["SECRET_KEY"] = "arena-escolar-chave-2026"

CORS(
    app,
    supports_credentials=True,
    origins=[
        "http://127.0.0.1:5000",
        "http://localhost:5000",
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ]
)


# ============================================================
# CONEXÃO COM BANCO
# ============================================================

def conectar_banco():
    conexao = sqlite3.connect(DATABASE)
    conexao.row_factory = sqlite3.Row
    conexao.execute("PRAGMA foreign_keys = ON")
    return conexao


# ============================================================
# VERIFICAR / ADICIONAR COLUNAS
# ============================================================

def coluna_existe(cursor, tabela, coluna):

    cursor.execute(
        f"PRAGMA table_info({tabela})"
    )

    colunas = cursor.fetchall()

    return any(
        item["name"] == coluna
        for item in colunas
    )


def adicionar_coluna(cursor, tabela, coluna, tipo):

    if not coluna_existe(
        cursor,
        tabela,
        coluna
    ):
        cursor.execute(
            f"ALTER TABLE {tabela} ADD COLUMN {coluna} {tipo}"
        )


# ============================================================
# CRIAR BANCO
# ============================================================

def criar_banco():

    conexao = conectar_banco()
    cursor = conexao.cursor()

    # --------------------------------------------------------
    # TIMES
    # --------------------------------------------------------

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS times (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            esporte TEXT DEFAULT '',
            categoria TEXT DEFAULT '',
            professor TEXT DEFAULT '',
            capitao TEXT DEFAULT '',
            escudo TEXT DEFAULT '',
            pontos INTEGER DEFAULT 0,
            jogos INTEGER DEFAULT 0,
            vitorias INTEGER DEFAULT 0,
            empates INTEGER DEFAULT 0,
            derrotas INTEGER DEFAULT 0,
            gols_pro INTEGER DEFAULT 0,
            gols_contra INTEGER DEFAULT 0,
            criado_em TEXT
        )
    """)

    # --------------------------------------------------------
    # ALUNOS
    # --------------------------------------------------------

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS alunos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            turma TEXT DEFAULT '',
            serie TEXT DEFAULT '',
            matricula TEXT DEFAULT '',
            email TEXT DEFAULT '',
            telefone TEXT DEFAULT '',
            esporte TEXT DEFAULT '',
            time_id INTEGER,
            ativo INTEGER DEFAULT 1,
            criado_em TEXT,
            FOREIGN KEY (time_id)
                REFERENCES times(id)
                ON DELETE SET NULL
        )
    """)

    # --------------------------------------------------------
    # USUÁRIOS
    # --------------------------------------------------------

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            senha TEXT NOT NULL,
            tipo TEXT NOT NULL DEFAULT 'aluno',
            ativo INTEGER DEFAULT 1,
            criado_em TEXT
        )
    """)

    # --------------------------------------------------------
    # CAMPEONATOS
    # --------------------------------------------------------

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS campeonatos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            esporte TEXT DEFAULT '',
            categoria TEXT DEFAULT '',
            data_inicio TEXT DEFAULT '',
            data_fim TEXT DEFAULT '',
            local TEXT DEFAULT '',
            status TEXT DEFAULT 'Inscrições abertas',
            criado_em TEXT
        )
    """)

    # --------------------------------------------------------
    # PARTIDAS
    # --------------------------------------------------------

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS partidas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            time_casa TEXT NOT NULL,
            time_fora TEXT NOT NULL,
            data TEXT DEFAULT '',
            horario TEXT DEFAULT '',
            local TEXT DEFAULT '',
            campeonato_id INTEGER,
            rodada TEXT DEFAULT '',
            gols_casa INTEGER,
            gols_fora INTEGER,
            status TEXT DEFAULT 'Agendada',
            criado_em TEXT,
            FOREIGN KEY (campeonato_id)
                REFERENCES campeonatos(id)
                ON DELETE SET NULL
        )
    """)

    # ========================================================
    # MIGRAÇÕES
    # ========================================================

    colunas_alunos = [
        ("serie", "TEXT DEFAULT ''"),
        ("matricula", "TEXT DEFAULT ''"),
        ("email", "TEXT DEFAULT ''"),
        ("telefone", "TEXT DEFAULT ''"),
        ("esporte", "TEXT DEFAULT ''"),
        ("time_id", "INTEGER"),
        ("ativo", "INTEGER DEFAULT 1"),
        ("criado_em", "TEXT")
    ]

    for nome_coluna, tipo in colunas_alunos:
        adicionar_coluna(
            cursor,
            "alunos",
            nome_coluna,
            tipo
        )

    colunas_times = [
        ("categoria", "TEXT DEFAULT ''"),
        ("professor", "TEXT DEFAULT ''"),
        ("capitao", "TEXT DEFAULT ''"),
        ("escudo", "TEXT DEFAULT ''"),
        ("vitorias", "INTEGER DEFAULT 0"),
        ("empates", "INTEGER DEFAULT 0"),
        ("derrotas", "INTEGER DEFAULT 0"),
        ("gols_pro", "INTEGER DEFAULT 0"),
        ("gols_contra", "INTEGER DEFAULT 0"),
        ("criado_em", "TEXT")
    ]

    for nome_coluna, tipo in colunas_times:
        adicionar_coluna(
            cursor,
            "times",
            nome_coluna,
            tipo
        )

    colunas_campeonatos = [
        ("categoria", "TEXT DEFAULT ''"),
        ("data_inicio", "TEXT DEFAULT ''"),
        ("data_fim", "TEXT DEFAULT ''"),
        ("local", "TEXT DEFAULT ''"),
        ("status", "TEXT DEFAULT 'Inscrições abertas'"),
        ("criado_em", "TEXT")
    ]

    for nome_coluna, tipo in colunas_campeonatos:
        adicionar_coluna(
            cursor,
            "campeonatos",
            nome_coluna,
            tipo
        )

    colunas_partidas = [
        ("horario", "TEXT DEFAULT ''"),
        ("local", "TEXT DEFAULT ''"),
        ("campeonato_id", "INTEGER"),
        ("rodada", "TEXT DEFAULT ''"),
        ("gols_casa", "INTEGER"),
        ("gols_fora", "INTEGER"),
        ("status", "TEXT DEFAULT 'Agendada'"),
        ("criado_em", "TEXT")
    ]

    for nome_coluna, tipo in colunas_partidas:
        adicionar_coluna(
            cursor,
            "partidas",
            nome_coluna,
            tipo
        )

    # ========================================================
    # DATAS
    # ========================================================

    for tabela in [
        "alunos",
        "times",
        "usuarios",
        "campeonatos",
        "partidas"
    ]:

        cursor.execute(
            f"""
            UPDATE {tabela}
            SET criado_em = CURRENT_TIMESTAMP
            WHERE criado_em IS NULL
            """
        )

    conexao.commit()
    conexao.close()


# ============================================================
# RESPOSTAS
# ============================================================

def resposta_erro(mensagem, status=400):

    return jsonify({
        "sucesso": False,
        "erro": mensagem
    }), status


def resposta_sucesso(
    mensagem,
    dados=None,
    status=200
):

    resposta = {
        "sucesso": True,
        "mensagem": mensagem
    }

    if dados is not None:
        resposta["dados"] = dados

    return jsonify(resposta), status


# ============================================================
# UTILITÁRIOS
# ============================================================

def email_valido(email):

    padrao = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

    return bool(
        re.match(
            padrao,
            email
        )
    )


def usuario_json(usuario):

    if not usuario:
        return None

    return {
        "id": usuario["id"],
        "nome": usuario["nome"],
        "email": usuario["email"],
        "tipo": usuario["tipo"],
        "ativo": usuario["ativo"],
        "criado_em": usuario["criado_em"]
    }


# ============================================================
# SERVIR FRONTEND
# ============================================================

@app.route("/")
def pagina_inicial():

    return send_from_directory(
        FRONTEND_DIR,
        "index.html"
    )


@app.route("/<path:arquivo>")
def arquivos_frontend(arquivo):

    caminho = os.path.join(
        FRONTEND_DIR,
        arquivo
    )

    if os.path.isfile(caminho):

        return send_from_directory(
            FRONTEND_DIR,
            arquivo
        )

    return jsonify({
        "erro": "Arquivo não encontrado."
    }), 404


# ============================================================
# STATUS
# ============================================================

@app.route("/api/status")
def status_api():

    return jsonify({
        "sucesso": True,
        "mensagem": "Arena Escolar API funcionando!",
        "status": "online",
        "versao": "2.0"
    })


# ============================================================
# CADASTRO
# ============================================================

@app.route(
    "/api/cadastro",
    methods=["POST"]
)
def cadastro():

    dados = request.get_json(
        silent=True
    ) or {}

    nome = str(
        dados.get(
            "nome",
            ""
        )
    ).strip()

    email = str(
        dados.get(
            "email",
            ""
        )
    ).strip().lower()

    senha = str(
        dados.get(
            "senha",
            ""
        )
    )

    confirmar = str(
        dados.get(
            "confirmar_senha",
            dados.get(
                "confirmarSenha",
                ""
            )
        )
    )

    if not nome:
        return resposta_erro(
            "O nome é obrigatório."
        )

    if len(nome) < 3:
        return resposta_erro(
            "O nome precisa ter pelo menos 3 caracteres."
        )

    if not email_valido(email):
        return resposta_erro(
            "Digite um e-mail válido."
        )

    if len(senha) < 6:
        return resposta_erro(
            "A senha precisa ter pelo menos 6 caracteres."
        )

    if senha != confirmar:
        return resposta_erro(
            "As senhas não coincidem."
        )

    conexao = conectar_banco()

    existente = conexao.execute("""
        SELECT id
        FROM usuarios
        WHERE email = ?
    """, (
        email,
    )).fetchone()

    if existente:

        conexao.close()

        return resposta_erro(
            "Este e-mail já está cadastrado.",
            409
        )

    senha_hash = generate_password_hash(
        senha
    )

    cursor = conexao.execute("""
        INSERT INTO usuarios
        (
            nome,
            email,
            senha,
            tipo,
            ativo,
            criado_em
        )
        VALUES (
            ?, ?, ?, 'aluno', 1,
            CURRENT_TIMESTAMP
        )
    """, (
        nome,
        email,
        senha_hash
    ))

    conexao.commit()

    usuario = conexao.execute("""
        SELECT *
        FROM usuarios
        WHERE id = ?
    """, (
        cursor.lastrowid,
    )).fetchone()

    conexao.close()

    return resposta_sucesso(
        "Conta criada com sucesso!",
        usuario_json(usuario),
        201
    )


# ============================================================
# LOGIN
# ============================================================

@app.route(
    "/api/login",
    methods=["POST"]
)
def login():

    dados = request.get_json(
        silent=True
    ) or {}

    email = str(
        dados.get(
            "email",
            ""
        )
    ).strip().lower()

    senha = str(
        dados.get(
            "senha",
            ""
        )
    )

    if not email or not senha:

        return resposta_erro(
            "E-mail e senha são obrigatórios."
        )

    conexao = conectar_banco()

    usuario = conexao.execute("""
        SELECT *
        FROM usuarios
        WHERE email = ?
    """, (
        email,
    )).fetchone()

    conexao.close()

    if not usuario:

        return resposta_erro(
            "E-mail ou senha incorretos.",
            401
        )

    if usuario["ativo"] != 1:

        return resposta_erro(
            "Usuário desativado.",
            403
        )

    if not check_password_hash(
        usuario["senha"],
        senha
    ):

        return resposta_erro(
            "E-mail ou senha incorretos.",
            401
        )

    session.clear()

    session["usuario_id"] = usuario["id"]
    session["usuario_tipo"] = usuario["tipo"]

    return resposta_sucesso(
        "Login realizado com sucesso!",
        usuario_json(usuario)
    )


# ============================================================
# ME
# ============================================================

@app.route(
    "/api/me",
    methods=["GET"]
)
def me():

    usuario_id = session.get(
        "usuario_id"
    )

    if not usuario_id:

        return jsonify({
            "logado": False
        })

    conexao = conectar_banco()

    usuario = conexao.execute("""
        SELECT *
        FROM usuarios
        WHERE id = ?
    """, (
        usuario_id,
    )).fetchone()

    conexao.close()

    if not usuario:

        session.clear()

        return jsonify({
            "logado": False
        })

    return jsonify({
        "logado": True,
        "usuario": usuario_json(usuario)
    })


# ============================================================
# LOGOUT
# ============================================================

@app.route(
    "/api/logout",
    methods=["POST"]
)
def logout():

    session.clear()

    return resposta_sucesso(
        "Logout realizado com sucesso!"
    )


# ============================================================
# USUÁRIOS
# ============================================================

@app.route(
    "/api/usuarios",
    methods=["GET"]
)
def listar_usuarios():

    conexao = conectar_banco()

    usuarios = conexao.execute("""
        SELECT
            id,
            nome,
            email,
            tipo,
            ativo,
            criado_em
        FROM usuarios
        ORDER BY id DESC
    """).fetchall()

    conexao.close()

    return jsonify([
        dict(usuario)
        for usuario in usuarios
    ])


# ============================================================
# ALUNOS
# ============================================================

@app.route(
    "/api/alunos",
    methods=["GET"]
)
def listar_alunos():

    conexao = conectar_banco()

    alunos = conexao.execute("""
        SELECT
            a.*,
            t.nome AS time_nome
        FROM alunos a
        LEFT JOIN times t
            ON a.time_id = t.id
        ORDER BY a.id DESC
    """).fetchall()

    conexao.close()

    return jsonify([
        dict(aluno)
        for aluno in alunos
    ])


@app.route(
    "/api/alunos",
    methods=["POST"]
)
def adicionar_aluno():

    dados = request.get_json(
        silent=True
    ) or {}

    nome = str(
        dados.get(
            "nome",
            ""
        )
    ).strip()

    turma = str(
        dados.get(
            "turma",
            ""
        )
    ).strip()

    if not nome:

        return resposta_erro(
            "Nome do aluno é obrigatório."
        )

    conexao = conectar_banco()

    cursor = conexao.execute("""
        INSERT INTO alunos
        (
            nome,
            turma,
            criado_em
        )
        VALUES (
            ?, ?,
            CURRENT_TIMESTAMP
        )
    """, (
        nome,
        turma
    ))

    conexao.commit()

    conexao.close()

    return resposta_sucesso(
        "Aluno cadastrado com sucesso!",
        {
            "id": cursor.lastrowid
        },
        201
    )


@app.route(
    "/api/alunos/<int:id>",
    methods=["PUT"]
)
def editar_aluno(id):

    dados = request.get_json(
        silent=True
    ) or {}

    nome = str(
        dados.get(
            "nome",
            ""
        )
    ).strip()

    turma = str(
        dados.get(
            "turma",
            ""
        )
    ).strip()

    if not nome:

        return resposta_erro(
            "Nome do aluno é obrigatório."
        )

    conexao = conectar_banco()

    aluno = conexao.execute("""
        SELECT id
        FROM alunos
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not aluno:

        conexao.close()

        return resposta_erro(
            "Aluno não encontrado.",
            404
        )

    conexao.execute("""
        UPDATE alunos
        SET
            nome = ?,
            turma = ?
        WHERE id = ?
    """, (
        nome,
        turma,
        id
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Aluno atualizado com sucesso!"
    )


@app.route(
    "/api/alunos/<int:id>",
    methods=["DELETE"]
)
def excluir_aluno(id):

    conexao = conectar_banco()

    aluno = conexao.execute("""
        SELECT id
        FROM alunos
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not aluno:

        conexao.close()

        return resposta_erro(
            "Aluno não encontrado.",
            404
        )

    conexao.execute("""
        DELETE FROM alunos
        WHERE id = ?
    """, (
        id,
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Aluno excluído com sucesso!"
    )


# ============================================================
# TIMES
# ============================================================

@app.route(
    "/api/times",
    methods=["GET"]
)
def listar_times():

    conexao = conectar_banco()

    times = conexao.execute("""
        SELECT *
        FROM times
        ORDER BY
            pontos DESC,
            vitorias DESC,
            nome ASC
    """).fetchall()

    conexao.close()

    return jsonify([
        dict(time)
        for time in times
    ])


@app.route(
    "/api/times",
    methods=["POST"]
)
def adicionar_time():

    dados = request.get_json(
        silent=True
    ) or {}

    nome = str(
        dados.get(
            "nome",
            ""
        )
    ).strip()

    esporte = str(
        dados.get(
            "esporte",
            ""
        )
    ).strip()

    if not nome:

        return resposta_erro(
            "Nome do time é obrigatório."
        )

    conexao = conectar_banco()

    cursor = conexao.execute("""
        INSERT INTO times
        (
            nome,
            esporte,
            criado_em
        )
        VALUES (
            ?, ?,
            CURRENT_TIMESTAMP
        )
    """, (
        nome,
        esporte
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Time cadastrado com sucesso!",
        {
            "id": cursor.lastrowid
        },
        201
    )


@app.route(
    "/api/times/<int:id>",
    methods=["PUT"]
)
def editar_time(id):

    dados = request.get_json(
        silent=True
    ) or {}

    nome = str(
        dados.get(
            "nome",
            ""
        )
    ).strip()

    esporte = str(
        dados.get(
            "esporte",
            ""
        )
    ).strip()

    if not nome:

        return resposta_erro(
            "Nome do time é obrigatório."
        )

    conexao = conectar_banco()

    existe = conexao.execute("""
        SELECT id
        FROM times
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not existe:

        conexao.close()

        return resposta_erro(
            "Time não encontrado.",
            404
        )

    conexao.execute("""
        UPDATE times
        SET
            nome = ?,
            esporte = ?
        WHERE id = ?
    """, (
        nome,
        esporte,
        id
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Time atualizado com sucesso!"
    )


@app.route(
    "/api/times/<int:id>",
    methods=["DELETE"]
)
def excluir_time(id):

    conexao = conectar_banco()

    existe = conexao.execute("""
        SELECT id
        FROM times
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not existe:

        conexao.close()

        return resposta_erro(
            "Time não encontrado.",
            404
        )

    conexao.execute("""
        UPDATE alunos
        SET time_id = NULL
        WHERE time_id = ?
    """, (
        id,
    ))

    conexao.execute("""
        DELETE FROM times
        WHERE id = ?
    """, (
        id,
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Time excluído com sucesso!"
    )


# ============================================================
# CAMPEONATOS
# ============================================================

@app.route(
    "/api/campeonatos",
    methods=["GET"]
)
def listar_campeonatos():

    conexao = conectar_banco()

    campeonatos = conexao.execute("""
        SELECT *
        FROM campeonatos
        ORDER BY id DESC
    """).fetchall()

    conexao.close()

    return jsonify([
        dict(campeonato)
        for campeonato in campeonatos
    ])


@app.route(
    "/api/campeonatos",
    methods=["POST"]
)
def adicionar_campeonato():

    dados = request.get_json(
        silent=True
    ) or {}

    nome = str(
        dados.get(
            "nome",
            ""
        )
    ).strip()

    esporte = str(
        dados.get(
            "esporte",
            ""
        )
    ).strip()

    status = str(
        dados.get(
            "status",
            "Inscrições abertas"
        )
    ).strip()

    if not nome:

        return resposta_erro(
            "Nome do campeonato é obrigatório."
        )

    conexao = conectar_banco()

    cursor = conexao.execute("""
        INSERT INTO campeonatos
        (
            nome,
            esporte,
            status,
            criado_em
        )
        VALUES (
            ?, ?, ?,
            CURRENT_TIMESTAMP
        )
    """, (
        nome,
        esporte,
        status
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Campeonato criado com sucesso!",
        {
            "id": cursor.lastrowid
        },
        201
    )


@app.route(
    "/api/campeonatos/<int:id>",
    methods=["PUT"]
)
def editar_campeonato(id):

    dados = request.get_json(
        silent=True
    ) or {}

    nome = str(
        dados.get(
            "nome",
            ""
        )
    ).strip()

    esporte = str(
        dados.get(
            "esporte",
            ""
        )
    ).strip()

    status = str(
        dados.get(
            "status",
            "Inscrições abertas"
        )
    ).strip()

    if not nome:

        return resposta_erro(
            "Nome do campeonato é obrigatório."
        )

    conexao = conectar_banco()

    existe = conexao.execute("""
        SELECT id
        FROM campeonatos
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not existe:

        conexao.close()

        return resposta_erro(
            "Campeonato não encontrado.",
            404
        )

    conexao.execute("""
        UPDATE campeonatos
        SET
            nome = ?,
            esporte = ?,
            status = ?
        WHERE id = ?
    """, (
        nome,
        esporte,
        status,
        id
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Campeonato atualizado com sucesso!"
    )


@app.route(
    "/api/campeonatos/<int:id>",
    methods=["DELETE"]
)
def excluir_campeonato(id):

    conexao = conectar_banco()

    existe = conexao.execute("""
        SELECT id
        FROM campeonatos
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not existe:

        conexao.close()

        return resposta_erro(
            "Campeonato não encontrado.",
            404
        )

    conexao.execute("""
        UPDATE partidas
        SET campeonato_id = NULL
        WHERE campeonato_id = ?
    """, (
        id,
    ))

    conexao.execute("""
        DELETE FROM campeonatos
        WHERE id = ?
    """, (
        id,
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Campeonato excluído com sucesso!"
    )


# ============================================================
# PARTIDAS
# ============================================================

@app.route(
    "/api/partidas",
    methods=["GET"]
)
def listar_partidas():

    conexao = conectar_banco()

    partidas = conexao.execute("""
        SELECT
            p.*,
            c.nome AS campeonato_nome
        FROM partidas p
        LEFT JOIN campeonatos c
            ON c.id = p.campeonato_id
        ORDER BY
            p.data ASC,
            p.id DESC
    """).fetchall()

    conexao.close()

    return jsonify([
        dict(partida)
        for partida in partidas
    ])


@app.route(
    "/api/partidas",
    methods=["POST"]
)
def adicionar_partida():

    dados = request.get_json(
        silent=True
    ) or {}

    time_casa = str(
        dados.get(
            "timeCasa",
            ""
        )
    ).strip()

    time_fora = str(
        dados.get(
            "timeFora",
            ""
        )
    ).strip()

    data = str(
        dados.get(
            "data",
            ""
        )
    ).strip()

    horario = str(
        dados.get(
            "horario",
            ""
        )
    ).strip()

    if not time_casa or not time_fora:

        return resposta_erro(
            "Os dois times são obrigatórios."
        )

    if time_casa.lower() == time_fora.lower():

        return resposta_erro(
            "Os times precisam ser diferentes."
        )

    conexao = conectar_banco()

    cursor = conexao.execute("""
        INSERT INTO partidas
        (
            time_casa,
            time_fora,
            data,
            horario,
            status,
            criado_em
        )
        VALUES (
            ?, ?, ?, ?,
            'Agendada',
            CURRENT_TIMESTAMP
        )
    """, (
        time_casa,
        time_fora,
        data,
        horario
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Partida cadastrada com sucesso!",
        {
            "id": cursor.lastrowid
        },
        201
    )


@app.route(
    "/api/partidas/<int:id>",
    methods=["PUT"]
)
def editar_partida(id):

    dados = request.get_json(
        silent=True
    ) or {}

    time_casa = str(
        dados.get(
            "timeCasa",
            ""
        )
    ).strip()

    time_fora = str(
        dados.get(
            "timeFora",
            ""
        )
    ).strip()

    data = str(
        dados.get(
            "data",
            ""
        )
    ).strip()

    horario = str(
        dados.get(
            "horario",
            ""
        )
    ).strip()

    if not time_casa or not time_fora:

        return resposta_erro(
            "Os dois times são obrigatórios."
        )

    conexao = conectar_banco()

    existe = conexao.execute("""
        SELECT id
        FROM partidas
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not existe:

        conexao.close()

        return resposta_erro(
            "Partida não encontrada.",
            404
        )

    conexao.execute("""
        UPDATE partidas
        SET
            time_casa = ?,
            time_fora = ?,
            data = ?,
            horario = ?
        WHERE id = ?
    """, (
        time_casa,
        time_fora,
        data,
        horario,
        id
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Partida atualizada com sucesso!"
    )


@app.route(
    "/api/partidas/<int:id>",
    methods=["DELETE"]
)
def excluir_partida(id):

    conexao = conectar_banco()

    existe = conexao.execute("""
        SELECT id
        FROM partidas
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not existe:

        conexao.close()

        return resposta_erro(
            "Partida não encontrada.",
            404
        )

    conexao.execute("""
        DELETE FROM partidas
        WHERE id = ?
    """, (
        id,
    ))

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Partida excluída com sucesso!"
    )


# ============================================================
# REGISTRAR RESULTADO
# ============================================================

@app.route(
    "/api/partidas/<int:id>/resultado",
    methods=["PUT"]
)
def registrar_resultado(id):

    dados = request.get_json(
        silent=True
    ) or {}

    gols_casa = dados.get(
        "gols_casa"
    )

    gols_fora = dados.get(
        "gols_fora"
    )

    if gols_casa is None or gols_fora is None:

        return resposta_erro(
            "Informe os gols dos dois times."
        )

    try:

        gols_casa = int(gols_casa)
        gols_fora = int(gols_fora)

    except (TypeError, ValueError):

        return resposta_erro(
            "Os gols precisam ser números inteiros."
        )

    if gols_casa < 0 or gols_fora < 0:

        return resposta_erro(
            "Os gols não podem ser negativos."
        )

    conexao = conectar_banco()

    partida = conexao.execute("""
        SELECT *
        FROM partidas
        WHERE id = ?
    """, (
        id,
    )).fetchone()

    if not partida:

        conexao.close()

        return resposta_erro(
            "Partida não encontrada.",
            404
        )

    conexao.execute("""
        UPDATE partidas
        SET
            gols_casa = ?,
            gols_fora = ?,
            status = 'Finalizada'
        WHERE id = ?
    """, (
        gols_casa,
        gols_fora,
        id
    ))

    recalcular_estatisticas_times(
        conexao
    )

    conexao.commit()
    conexao.close()

    return resposta_sucesso(
        "Resultado registrado com sucesso!"
    )


# ============================================================
# CLASSIFICAÇÃO
# ============================================================

def recalcular_estatisticas_times(conexao):

    lista_times = conexao.execute("""
        SELECT id, nome
        FROM times
    """).fetchall()

    for time in lista_times:

        nome = time["nome"]

        jogos = 0
        vitorias = 0
        empates = 0
        derrotas = 0
        gols_pro = 0
        gols_contra = 0

        partidas = conexao.execute("""
            SELECT
                time_casa,
                time_fora,
                gols_casa,
                gols_fora
            FROM partidas
            WHERE status = 'Finalizada'
            AND (
                LOWER(time_casa) = LOWER(?)
                OR LOWER(time_fora) = LOWER(?)
            )
        """, (
            nome,
            nome
        )).fetchall()

        for partida in partidas:

            gols_casa = partida["gols_casa"]
            gols_fora = partida["gols_fora"]

            if (
                gols_casa is None
                or gols_fora is None
            ):
                continue

            jogos += 1

            if (
                partida["time_casa"].lower()
                == nome.lower()
            ):

                gols_pro += gols_casa
                gols_contra += gols_fora

                if gols_casa > gols_fora:
                    vitorias += 1

                elif gols_casa == gols_fora:
                    empates += 1

                else:
                    derrotas += 1

            else:

                gols_pro += gols_fora
                gols_contra += gols_casa

                if gols_fora > gols_casa:
                    vitorias += 1

                elif gols_fora == gols_casa:
                    empates += 1

                else:
                    derrotas += 1

        pontos = (
            (vitorias * 3)
            + empates
        )

        conexao.execute("""
            UPDATE times
            SET
                jogos = ?,
                vitorias = ?,
                empates = ?,
                derrotas = ?,
                gols_pro = ?,
                gols_contra = ?,
                pontos = ?
            WHERE id = ?
        """, (
            jogos,
            vitorias,
            empates,
            derrotas,
            gols_pro,
            gols_contra,
            pontos,
            time["id"]
        ))


@app.route(
    "/api/classificacao",
    methods=["GET"]
)
def classificacao():

    conexao = conectar_banco()

    recalcular_estatisticas_times(
        conexao
    )

    conexao.commit()

    times = conexao.execute("""
        SELECT
            *,
            (gols_pro - gols_contra)
            AS saldo
        FROM times
        ORDER BY
            pontos DESC,
            saldo DESC,
            gols_pro DESC,
            vitorias DESC,
            nome ASC
    """).fetchall()

    conexao.close()

    return jsonify([
        dict(time)
        for time in times
    ])


# ============================================================
# DASHBOARD
# ============================================================

@app.route(
    "/api/dashboard",
    methods=["GET"]
)
def dashboard():

    conexao = conectar_banco()

    alunos = conexao.execute("""
        SELECT COUNT(*) AS total
        FROM alunos
        WHERE ativo = 1
    """).fetchone()["total"]

    times = conexao.execute("""
        SELECT COUNT(*) AS total
        FROM times
    """).fetchone()["total"]

    campeonatos = conexao.execute("""
        SELECT COUNT(*) AS total
        FROM campeonatos
    """).fetchone()["total"]

    partidas = conexao.execute("""
        SELECT COUNT(*) AS total
        FROM partidas
    """).fetchone()["total"]

    partidas_agendadas = conexao.execute("""
        SELECT COUNT(*) AS total
        FROM partidas
        WHERE status = 'Agendada'
    """).fetchone()["total"]

    partidas_finalizadas = conexao.execute("""
        SELECT COUNT(*) AS total
        FROM partidas
        WHERE status = 'Finalizada'
    """).fetchone()["total"]

    campeonatos_ativos = conexao.execute("""
        SELECT COUNT(*) AS total
        FROM campeonatos
        WHERE status = 'Em andamento'
    """).fetchone()["total"]

    conexao.close()

    return jsonify({
        "alunos": alunos,
        "times": times,
        "campeonatos": campeonatos,
        "partidas": partidas,
        "partidas_agendadas": partidas_agendadas,
        "partidas_finalizadas": partidas_finalizadas,
        "campeonatos_ativos": campeonatos_ativos
    })


# ============================================================
# EXECUTAR
# ============================================================

if __name__ == "__main__":

    criar_banco()

    print("")
    print("==========================================")
    print("ARENA ESCOLAR")
    print("==========================================")
    print("Banco conectado")
    print("Cadastro")
    print("Login")
    print("Logout")
    print("Alunos")
    print("Times")
    print("Campeonatos")
    print("Partidas")
    print("Resultados")
    print("Classificacao")
    print("Dashboard")
    print("==========================================")
    print("http://127.0.0.1:5000")
    print("==========================================")
    print("")

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )