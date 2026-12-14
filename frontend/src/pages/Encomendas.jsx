import { useEffect, useState } from "react";
import { api } from "../api.js";

function moeda(valor) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function Encomendas() {
  const [encomendas, setEncomendas] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [resumoProdutos, setResumoProdutos] = useState([]);
  const [pagamentoPendente, setPagamentoPendente] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [processandoId, setProcessandoId] = useState(null);
  const [erro, setErro] = useState("");

  async function carregar() {
    setErro("");
    try {
      const [lista, listaProdutos, listaClientes, resumo] = await Promise.all([
        api.listarEncomendas(),
        api.listarProdutos(),
        api.listarClientes(),
        api.resumoGeral(),
      ]);

      setEncomendas(lista);
      setProdutos(listaProdutos);
      setClientes(listaClientes);
      setResumoProdutos(resumo.produtos);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function entregar(encomenda) {
    setProcessandoId(encomenda.id);
    setErro("");

    try {
      await api.atenderEncomenda(
        encomenda.id,
        Boolean(pagamentoPendente[encomenda.id])
      );
      await carregar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setProcessandoId(null);
    }
  }

  return (
    <div className="conteudo">
      <h2 className="secao-titulo">Encomendas</h2>
      <p className="secao-descricao">
        Pedidos aguardando mercadoria ou entrega.
      </p>

      {carregando && <p className="texto-carregando">Carregando...</p>}
      {erro && <p className="mensagem-erro mensagem-erro-central">{erro}</p>}

      {!carregando && !erro && encomendas.length === 0 && (
        <p className="texto-vazio">Nenhuma encomenda registrada.</p>
      )}

      {!carregando && encomendas.length > 0 && (
        <ul className="lista-cartoes">
          {encomendas.map((encomenda) => {
            const produto = produtos.find((p) => p.id === encomenda.produto_id);
            const cliente = clientes.find((c) => c.id === encomenda.cliente_id);
            const resumo = resumoProdutos.find(
              (p) => p.produto_id === encomenda.produto_id
            );
            const estoque = Math.max(0, resumo?.estoque_atual ?? 0);
            const aberta = encomenda.status === "aberta";
            const pronta = estoque >= encomenda.quantidade;

            return (
              <li
                key={encomenda.id}
                className="cartao-item cartao-item-coluna"
              >
                <div className="cartao-item-linha">
                  <span className="cartao-item-nome">
                    {produto?.nome ?? "Produto"}
                  </span>
                  <span className="etiqueta">
                    {aberta ? "Aguardando" : "Atendida"}
                  </span>
                </div>

                <span className="cartao-item-detalhe">
                  Cliente: {cliente?.nome ?? "Cliente"} • Quantidade:{" "}
                  {encomenda.quantidade}
                </span>

                <span className="cartao-item-detalhe">
                  Valor combinado:{" "}
                  {moeda(encomenda.quantidade * encomenda.valor_unitario)}
                </span>

                {aberta && (
                  <>
                    <span
                      className={
                        pronta
                          ? "campo-dica"
                          : "campo-dica campo-dica-alerta"
                      }
                    >
                      {pronta
                        ? `Há ${estoque} em estoque; já pode entregar.`
                        : `Há ${estoque} em estoque; faltam ${
                            encomenda.quantidade - estoque
                          } para completar o pedido.`}
                    </span>

                    <label className="campo-checkbox">
                      <input
                        type="checkbox"
                        checked={Boolean(pagamentoPendente[encomenda.id])}
                        onChange={(e) =>
                          setPagamentoPendente((atual) => ({
                            ...atual,
                            [encomenda.id]: e.target.checked,
                          }))
                        }
                      />
                      <span>O cliente pagará depois da entrega</span>
                    </label>

                    <button
                      className="botao-primario botao-largura-total"
                      onClick={() => entregar(encomenda)}
                      disabled={!pronta || processandoId === encomenda.id}
                    >
                      {processandoId === encomenda.id
                        ? "Salvando..."
                        : "Marcar como entregue"}
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}