import { useEffect, useMemo, useState } from 'react';

// Formata um número como valor em reais
const moeda = (valor) => `R$ ${valor.toFixed(2).replace('.', ',')}`;

export default function MuralFornecedor({ pedidos, aoEnviarOferta }) {
  // Guarda os filtros, o pedido aberto para oferta, o preço e a data usada na validade
  const [categoria, setCategoria] = useState('todos');
  const [busca, setBusca] = useState('');
  const [pedidoSelecionado, setPedidoSelecionado] = useState(null);
  const [preco, setPreco] = useState('');
  const [dataAtual, setDataAtual] = useState(() => new Date());

  // Atualiza a data a cada minuto para retirar pedidos que acabaram de vencer
  useEffect(() => {
    const intervalo = setInterval(() => setDataAtual(new Date()), 60_000);
    return () => clearInterval(intervalo);
  }, []);

  // Mantém no mural somente pedidos cuja validade ainda não passou
  const pedidosAtivos = useMemo(() => {
    const hoje = new Date(dataAtual.getFullYear(), dataAtual.getMonth(), dataAtual.getDate());

    return pedidos.filter((pedido) => {
      // A validade chega no formato dia/mês/ano;
      const partes = String(pedido.validade ?? '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!partes) return true;

      const [, dia, mes, ano] = partes;
      const validade = new Date(Number(ano), Number(mes) - 1, Number(dia));
      return validade >= hoje;
    });
  }, [pedidos, dataAtual]);

  // Cria as opçoes de categoria sem repetir nomes
  const categorias = useMemo(
    () => [...new Set(pedidosAtivos.map((pedido) => pedido.categoria))],
    [pedidosAtivos],
  );

  // Aplica juntos o filtro de categoria e o texto digitado na busca
  const pedidosVisiveis = pedidosAtivos.filter((pedido) => {
    const correspondeCategoria = categoria === 'todos' || pedido.categoria === categoria;
    return correspondeCategoria && pedido.nome.toLowerCase().includes(busca.toLowerCase());
  });

  // Envia o preço para o componente e limpa o formulário da oferta.
  const enviarOferta = (evento) => {
    evento.preventDefault();
    aoEnviarOferta(pedidoSelecionado.id, Number(preco));
    setPedidoSelecionado(null);
    setPreco('');
  };

  return (
    <section className="pagina mural-fornecedor">
      <header className="cabecalho-pagina">
        <div>
          <p className="sobretitulo">
            FORNECEDOR
          </p>
          <h1>Mural de Pedidos</h1>
          <p>Selecione um pedido e envie uma oferta ao estabelecimento.</p>
        </div>
      </header>

      {/* Controles que filtram a lista de pedidos abaixo. */}
      <div className="controles-lista">
        <label>
          Categoria
          <select
            value={categoria}
            onChange={(evento) => setCategoria(evento.target.value)}
          >
            <option value="todos">Todos os produtos</option>
            {categorias.map((item) => (
              <option key={item} value={item}>
                {item[0].toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <label className="campo-busca">
          Buscar
          <input
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            placeholder="Buscar produto"
          />
        </label>
      </div>

      <div className="lista-pedidos-fornecedor">
        {pedidosVisiveis.map((pedido) => (
          <article className="linha-pedido-fornecedor" key={pedido.id}>
            <div className="informacoes-produto">
              <h2>{pedido.nome}</h2>
              <small className="validade-pedido">
                Válido até {pedido.validade}
              </small>
            </div>

            <div className="quantidade-pedida">
              <span>Quantidade solicitada</span>
              <b>
                {pedido.quantidade} {pedido.unidade}
              </b>
            </div>

            {pedido.ofertaFornecedor !== null && (
              // Se já existir uma oferta, mostra o valor salvo para este pedido
              <span className="oferta-salva">
                Sua oferta: {moeda(pedido.ofertaFornecedor)}
              </span>
            )}

            <button
              className="botao-ofertar"
              onClick={() => {
                setPedidoSelecionado(pedido);
                setPreco(pedido.ofertaFornecedor ?? '');
              }}
            >
              {pedido.ofertaFornecedor !== null ? 'Editar oferta' : 'Ofertar'}
            </button>
          </article>
        ))}
        {pedidosVisiveis.length === 0 && (
          // Informa quando não há pedidos para mostrar
          <p className="estado-vazio">Nenhum pedido ativo encontrado.</p>
        )}
      </div>

      {/* O formulário aparece depois que o fornecedor escolhe ofertar ou editar */}
      {pedidoSelecionado && (
        <div className="fundo-modal">
          <form className="modal-oferta" onSubmit={enviarOferta}>
            <button
              type="button"
              className="fechar-modal"
              onClick={() => setPedidoSelecionado(null)}
            >
              ×
            </button>

            <p className="sobretitulo">NOVA OFERTA</p>
            <h2>{pedidoSelecionado.nome}</h2>
            <p>
              O administrador solicitou{' '}
              <b>
                {pedidoSelecionado.quantidade} {pedidoSelecionado.unidade}
              </b>
              .
            </p>

            <label>
              Preço total da oferta (R$)
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={preco}
                onChange={(evento) => setPreco(evento.target.value)}
                required
              />
            </label>

            <button className="acao-principal">Enviar oferta</button>
          </form>
        </div>
      )}
    </section>
  );
}
