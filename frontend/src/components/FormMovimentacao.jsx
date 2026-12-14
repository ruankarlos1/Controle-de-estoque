import { useState } from "react";
import { api } from "../api.js";

const UNIDADE_ROTULO = {
  unidade: "un.",
  caixa: "cx.",
};

export default function FormMovimentacao({ produtos, resumoProdutos, clientes, aoSalvar, aoFechar }) {
  const [produtoId, setProdutoId] = useState(produtos[0]?.id ?? "");
  const [tipo, setTipo] = useState("entrada");
  const [quantidade, setQuantidade] = useState("");
  const [valor, setValor] = useState("");
  const [pendente, setPendente] = useState(false);
  const [clienteId, setClienteId] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  const resumoSelecionado = resumoProdutos?.find((p) => p.produto_id === Number(produtoId));
  const estoqueCalculado = resumoSelecionado?.estoque_atual ?? null;
  const estoqueDisponivel =
    estoqueCalculado === null ? null : Math.max(0, estoqueCalculado);
  const unidadeRotulo = resumoSelecionado ? UNIDADE_ROTULO[resumoSelecionado.unidade] ?? "" : "";
  const quantidadeNumero = Number(quantidade) || 0;
  const excedeEstoque =
    tipo === "saida" &&
    estoqueDisponivel !== null &&
    quantidadeNumero > estoqueDisponivel;

   async function enviar(e) {
    e.preventDefault();
    setErro("");

    if (tipo === "saida" && !clienteId) {
      setErro("Escolha um cliente para registrar a venda ou encomenda.");
      return;
    }

    setCarregando(true);

    try {
      if (tipo === "saida" && excedeEstoque) {
        await api.criarEncomenda({
          produto_id: Number(produtoId),
          cliente_id: Number(clienteId),
          quantidade: quantidadeNumero,
          valor_unitario: Number(valor),
        });
      } else {
        await api.criarMovimentacao({
          produto_id: Number(produtoId),
          tipo,
          quantidade: quantidadeNumero,
          valor_unitario: Number(valor),
          pendente: tipo === "saida" ? pendente : false,
          cliente_id: tipo === "saida" ? Number(clienteId) : null,
        });
      }

      aoSalvar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="modal-fundo" onClick={aoFechar}>
      <div className="modal-cartao" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-titulo">Registrar movimento</h2>

        <div className="alternador">
          <button
            type="button"
            className={`alternador-opcao ${tipo === "entrada" ? "ativo" : ""}`}
            onClick={() => setTipo("entrada")}
          >
            Comprei (entrada)
          </button>
          <button
            type="button"
            className={`alternador-opcao ${tipo === "saida" ? "ativo" : ""}`}
            onClick={() => setTipo("saida")}
          >
            Vendi (saída)
          </button>
        </div>

        <form onSubmit={enviar} className="login-form">
          <label className="campo">
            <span>Produto</span>
            <select value={produtoId} onChange={(e) => setProdutoId(e.target.value)} required>
              {produtos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
            {tipo === "saida" && estoqueDisponivel !== null && (
              <span className="campo-dica">
                Tem {estoqueDisponivel} {unidadeRotulo} em estoque
              </span>
            )}
          </label>

          <label className="campo">
            <span>Quantidade</span>
            <input
              type="number"
              step="any"
              min="0"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              placeholder="Ex: 10"
              required
            />
            {excedeEstoque && (
              <span className="campo-dica campo-dica-alerta">
               A quantidade pedida excede o estoque. Será registrada como encomenda para o cliente, sem reduzir o estoque até a entrega.
              </span>
            )}
          </label>

          <label className="campo">
            <span>{tipo === "entrada" ? "Preço pago (por unidade)" : "Preço vendido (por unidade)"}</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="Ex: 4.50"
              required
            />
          </label>

                    {tipo === "saida" && (
            <>
              <label className="campo">
                <span>Cliente</span>
                {clientes.length === 0 ? (
                  <span className="campo-dica campo-dica-alerta">
                    Cadastre um cliente antes de registrar a venda ou encomenda.
                  </span>
                ) : (
                  <select
                    value={clienteId}
                    onChange={(e) => setClienteId(e.target.value)}
                    required
                  >
                    <option value="">Selecione o cliente</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                )}
              </label>

              {!excedeEstoque && (
                <label className="campo-checkbox">
                  <input
                    type="checkbox"
                    checked={pendente}
                    onChange={(e) => setPendente(e.target.checked)}
                  />
                  <span>É venda pendente (cliente vai pagar depois)</span>
                </label>
              )}
            </>
          )}
           
          

          {erro && <p className="mensagem-erro">{erro}</p>}

          <div className="modal-acoes">
            <button type="button" className="botao-secundario" onClick={aoFechar}>
              Cancelar
            </button>
            <button
              type="submit"
              className="botao-primario"
              disabled={carregando || (tipo === "saida" && clientes.length === 0)}
            >
              {carregando
                ? "Salvando..."
                : tipo === "saida" && excedeEstoque
                  ? "Registrar encomenda"
                  : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
