# Controle de Estoque

Sistema web para controlar compras, vendas e lucro de um pequeno negócio de compra e revenda de mercadorias. Calcula estoque atual, custo médio e lucro por produto, e acompanha quem ainda deve (vendas pendentes) e encomendas de clientes.

Feito para ser usado no celular por quem não tem familiaridade com tecnologia: poucas telas, botões grandes, mensagens de erro em português simples.

<!-- ADICIONAR: 2 ou 3 prints da interface (resumo financeiro, registro de venda, pendências). Sem imagem, o README perde metade do efeito. -->
<!-- ADICIONAR: link da versão no ar, quando o deploy existir. -->

## O que faz

- Login por usuário (email e senha; a senha é guardada com hash bcrypt, nunca em texto puro)
- Cadastro de produtos e clientes
- Registro de **entradas** (compras) e **saídas** (vendas)
- Vendas **à vista** ou **pendentes**, com controle de quem deve, resumo por cliente e baixa do pagamento
- **Encomendas** de clientes, que podem ser atendidas depois
- Cálculo automático de estoque atual, custo médio de compra, total investido, total vendido e lucro/prejuízo (por produto e geral), com filtro de mês atual

## Stack

| Camada | Tecnologias |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy, SQLite, JWT (python-jose), bcrypt |
| Frontend | React 18, Vite |
| Testes | pytest, httpx |

## Como rodar localmente

Pré-requisitos: Python 3.10+ e Node.js 18+.

**Backend** (em `backend/`):

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # e gere sua própria SECRET_KEY (instruções no arquivo)
uvicorn app.main:app --reload
```

A API sobe em `http://localhost:8000`, com documentação interativa em `/docs`. Rode sempre de dentro de `backend/`: o banco SQLite (`estoque.db`) é criado na pasta de onde o comando é executado.

**Frontend** (em `frontend/`, com o backend já rodando):

```bash
cd frontend
npm install
npm run dev
```

Abre em `http://localhost:5173`.

## Testes

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

Hoje os testes cobrem o gerenciamento de clientes (incluindo as regras de exclusão). A lógica de relatórios (custo médio e lucro) ainda não tem testes.

## Decisões técnicas

- **Custo médio, não FIFO:** com compras a preços diferentes, o lucro das vendas usa a média ponderada dos preços de compra.
- **Estoque nunca é guardado como número solto:** estoque atual e lucro são sempre calculados a partir do histórico de movimentações.
- **Pendência com pagamento único:** não há pagamento parcelado; a venda pendente é quitada de uma vez.
- **Cliente opcional na venda:** permite vendas avulsas. Só é exigido quando a venda é pendente (a interface garante; o backend aceita, mas a venda não entra no "quem deve").
- **SQLite para começar:** sem servidor de banco para configurar. A troca para PostgreSQL é pontual, na string de conexão em `backend/app/database.py`.

## Status e próximos passos

- [x] API com autenticação e relatórios
- [x] Interface React com clientes, pendências, encomendas e navegação por abas
- [x] Filtro de relatório por período
- [ ] Deploy (API e frontend)
- [ ] Testes para o cálculo de custo médio e lucro
- [ ] Alerta de estoque baixo
- [ ] Restringir CORS ao domínio do frontend em produção (hoje liberado para qualquer origem, adequado só para desenvolvimento)
