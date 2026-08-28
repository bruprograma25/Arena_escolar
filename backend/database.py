import sqlite3

DATABASE = "arena_escolar.db"


def conectar():
    conexao = sqlite3.connect(DATABASE)
    conexao.row_factory = sqlite3.Row
    return conexao


def criar_banco():
    conexao = conectar()
    cursor = conexao.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS torneios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            modalidade TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'Ativo'
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS equipes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            modalidade TEXT NOT NULL,
            jogos INTEGER DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'Ativa'
        )
    """)

    conexao.commit()
    conexao.close()


criar_banco()