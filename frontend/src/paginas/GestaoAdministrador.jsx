import { useMemo, useState } from 'react';

// Formata o preço para o padrão usado na interface
const moeda = (valor) => `R$ ${valor.toFixed(2).replace('.', ',')}`;

// Recebe o estabelecimento atual, seus pedidos e a ação para aceitar uma oferta.
export default function GestaoAdministrador({
  estabelecimento,
  pedidos,
  pedidosAceitos,
  aoAceitarPedido,
}) {
  // Guarda o tipo de filtro e o texto digitado na busca.
  const [filtro, setFiltro] = useState('geral');
  const [busca, setBusca] = useState('');

  // Usa um conjunto de IDs para identificar os pedidos já aceitos.
  const idsAceitos = useMemo(
    () => new Set(pedidosAceitos.map((pedido) => String(pedido.id))),
    [pedidosAceitos],
  );

  // Prepara a lista aplicando estabelecimento, pedidos aceitos e busca.
  const pedidosVisiveis = useMemo(() => {
    const pedidosDoEstabelecimento = pedidos
      .filter((pedido) => pedido.estabelecimento === estabelecimento)
      .filter((pedido) => !idsAceitos.has(String(pedido.id)))
      .filter((pedido) => pedido.nome.toLowerCase().includes(busca.toLowerCase()));

    // No filtro de melhores preços, mantem o menor preço de cada categoria.
    if (filtro === 'melhores') {
      return Object.values(
        pedidosDoEstabelecimento.reduce((melhores, pedido) => {
          const atual = melhores[pedido.categoria];

          if (!atual || pedido.melhorPreco < atual.melhorPreco) {
            melhores[pedido.categoria] = pedido;
          }

          return melhores;
        }, {}),
      ).sort((a, b) => a.nome.localeCompare(b.nome));
    }

    // No filtro geral, mostra todos os resultados em ordem alfabética.
    return [...pedidosDoEstabelecimento].sort((a, b) => a.nome.localeCompare(b.nome));
  }, [busca, estabelecimento, filtro, idsAceitos, pedidos]);

  return (
    <section className="pagina gestao-administrador">
      <header className="cabecalho-gestao">
        <div>
          <h1>Gestão {estabelecimento}</h1>
          <p>Painel operacional</p>
        </div>
        <span>•</span>
      </header>

      {/* Permite escolher o tipo de lista e pesquisar pelo nome do produto. */}
      <div className="controles-lista controles-gestao">
        <label>
          Filtro
          <select
            value={filtro}
            onChange={(evento) => setFiltro(evento.target.value)}
          >
            <option value="geral">Produtos (Geral)</option>
            <option value="melhores">Melhores preços</option>
          </select>
        </label>

        <label className="campo-busca">
          Buscar produto
          <input
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            placeholder="Buscar produto"
          />
        </label>
      </div>

      {/* Apresenta os pedidos encontrados e a ação para aceitar cada oferta. */}
      <section className="lista-pedidos-admin">
        {pedidosVisiveis.map((pedido) => (
          <article className="linha-pedido-admin" key={pedido.id}>
            <div className="informacoes-produto">
              <div>
                <h2>{pedido.nome}</h2>
                <span>{pedido.fornecedor || 'Fornecedor pendente'}</span>
              </div>
            </div>

            <small>Oferta em {pedido.dataOferta}</small>
            {/* Envia ao componente a oferta escolhida para aceitar. */}
            <button
              className="botao-ofertar"
              type="button"
              aria-label={`Aceitar oferta de ${pedido.nome}`}
              onClick={() => aoAceitarPedido(pedido)}
            >
              Ofertar
            </button>
            <b>{moeda(pedido.melhorPreco)}</b>
            <em className="quantidade-valor">
              {pedido.quantidade} {pedido.unidade}
            </em>
          </article>
        ))}

        {/* Mostra uma mensagem quando nenhum pedido existe. */}
        {pedidosVisiveis.length === 0 && (
          <p className="estado-vazio">Nenhum produto encontrado.</p>
        )}
      </section>
    </section>
  );
}
