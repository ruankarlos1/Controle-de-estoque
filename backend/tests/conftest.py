import os

# Precisa vir antes de importar o app, senão o security.py gera uma chave aleatória.
os.environ.setdefault("SECRET_KEY", "chave-so-para-testes")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client():
    """Cliente HTTP de teste com um banco SQLite em memória, novo a cada teste.

    Assim os testes nunca encostam no estoque.db de verdade.
    """
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    Sessao = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    def _get_db_teste():
        db = Sessao()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _get_db_teste
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _criar_conta_e_logar(client, email):
    client.post("/auth/registrar", json={"nome": "Teste", "email": email, "senha": "123456"})
    resp = client.post("/auth/login", json={"email": email, "senha": "123456"})
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


@pytest.fixture()
def auth(client):
    """Cabeçalho de autenticação de um usuário logado."""
    return _criar_conta_e_logar(client, "dono@teste.com")


@pytest.fixture()
def auth_outro_usuario(client):
    """Um segundo usuário, pra testar que as contas não se enxergam."""
    return _criar_conta_e_logar(client, "outro@teste.com")