def _criar_cliente(client, auth, nome="João"):
    resp = client.post(
        "/clientes/",
        json={"nome": nome, "telefone": "85999990000", "endereco": "Rua A, 1"},
        headers=auth,
    )
    assert resp.status_code == 200
    return resp.json()


def _criar_produto_com_estoque(client, auth, quantidade=10, custo=5.0):
    produto = client.post("/produtos/", json={"nome": "Arroz"}, headers=auth).json()
    resp = client.post(
        "/movimentacoes/",
        json={
            "produto_id": produto["id"],
            "tipo": "entrada",
            "quantidade": quantidade,
            "valor_unitario": custo,
        },
        headers=auth,
    )
    assert resp.status_code == 200
    return produto


def _vender(client, auth, produto_id, cliente_id, quantidade, valor, pendente):
    resp = client.post(
        "/movimentacoes/",
        json={
            "produto_id": produto_id,
            "tipo": "saida",
            "quantidade": quantidade,
            "valor_unitario": valor,
            "cliente_id": cliente_id,
            "pendente": pendente,
        },
        headers=auth,
    )
    assert resp.status_code == 200
    return resp.json()


def _total_a_receber(client, auth):
    return client.get("/relatorios/geral", headers=auth).json()["total_a_receber"]


def test_exclui_cliente_sem_historico(client, auth):
    cliente = _criar_cliente(client, auth)

    resp = client.delete(f"/clientes/{cliente['id']}", headers=auth)

    assert resp.status_code == 200
    assert client.get("/clientes/", headers=auth).json() == []


def test_nao_exclui_cliente_com_divida_aberta(client, auth):
    cliente = _criar_cliente(client, auth)
    produto = _criar_produto_com_estoque(client, auth)
    _vender(client, auth, produto["id"], cliente["id"], 2, 8.0, pendente=True)
    assert _total_a_receber(client, auth) == 16.0

    resp = client.delete(f"/clientes/{cliente['id']}", headers=auth)

    assert resp.status_code == 400
    assert "a pagar" in resp.json()["detail"]
    # o cliente continua lá e a dívida não sumiu do relatório
    assert len(client.get("/clientes/", headers=auth).json()) == 1
    assert _total_a_receber(client, auth) == 16.0
    assert len(client.get("/pendentes/", headers=auth).json()) == 1


def test_nao_exclui_cliente_com_compra_ja_paga(client, auth):
    cliente = _criar_cliente(client, auth)
    produto = _criar_produto_com_estoque(client, auth)
    _vender(client, auth, produto["id"], cliente["id"], 2, 8.0, pendente=False)

    resp = client.delete(f"/clientes/{cliente['id']}", headers=auth)

    assert resp.status_code == 400
    assert "compras registradas" in resp.json()["detail"]
    # o histórico de compras continua ligado ao cliente
    compras = client.get(f"/clientes/{cliente['id']}/compras", headers=auth).json()
    assert len(compras) == 1


def test_nao_exclui_cliente_cuja_divida_ja_foi_quitada(client, auth):
    cliente = _criar_cliente(client, auth)
    produto = _criar_produto_com_estoque(client, auth)
    venda = _vender(client, auth, produto["id"], cliente["id"], 2, 8.0, pendente=True)
    client.post(f"/pendentes/{venda['id']}/pagar", headers=auth)

    resp = client.delete(f"/clientes/{cliente['id']}", headers=auth)

    assert resp.status_code == 400
    assert _total_a_receber(client, auth) == 0.0


def test_nao_exclui_cliente_de_outro_usuario(client, auth, auth_outro_usuario):
    cliente = _criar_cliente(client, auth)

    resp = client.delete(f"/clientes/{cliente['id']}", headers=auth_outro_usuario)

    assert resp.status_code == 404
    assert len(client.get("/clientes/", headers=auth).json()) == 1