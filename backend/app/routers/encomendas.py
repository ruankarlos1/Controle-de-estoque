from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..database import get_db
from .auth import obter_usuario_atual

router = APIRouter(prefix="/encomendas", tags=["encomendas"])


@router.post("/", response_model=schemas.Encomenda)
def criar_encomenda(
    encomenda: schemas.EncomendaCreate,
    db: Session = Depends(get_db),
    usuario: schemas.Usuario = Depends(obter_usuario_atual),
):
    produto = crud.obter_produto(db, encomenda.produto_id, usuario.id)
    if not produto:
        raise HTTPException(status_code=404, detail="Produto não encontrado")

    cliente = crud.obter_cliente(db, encomenda.cliente_id, usuario.id)
    if not cliente:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")

    return crud.criar_encomenda(db, encomenda)


@router.get("/", response_model=list[schemas.Encomenda])
def listar_encomendas(
    db: Session = Depends(get_db),
    usuario: schemas.Usuario = Depends(obter_usuario_atual),
):
    return crud.listar_encomendas(db, usuario.id)


@router.post("/{encomenda_id}/atender", response_model=schemas.Encomenda)
def atender_encomenda(
    encomenda_id: int,
    dados: schemas.EncomendaAtendimento,
    db: Session = Depends(get_db),
    usuario: schemas.Usuario = Depends(obter_usuario_atual),
):
    try:
        encomenda = crud.atender_encomenda(
            db,
            encomenda_id,
            usuario.id,
            dados.pagamento_pendente,
        )
    except crud.EstoqueInsuficiente:
        raise HTTPException(
            status_code=409,
            detail="Ainda não há estoque suficiente para entregar essa encomenda.",
        )

    if not encomenda:
        raise HTTPException(
            status_code=404,
            detail="Encomenda não encontrada ou já atendida.",
        )

    return encomenda