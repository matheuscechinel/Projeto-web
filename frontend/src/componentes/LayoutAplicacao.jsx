import { useEffect, useState } from 'react';
import BarraLateral from './BarraLateral';
import Configuracoes from '../paginas/Configuracoes';
import Estatisticas from '../paginas/Estatisticas';
import GestaoAdministrador from '../paginas/GestaoAdministrador';
import MuralFornecedor from '../paginas/MuralFornecedor';

const CHAVE_PEDIDOS_ACEITOS = 'comprass-pedidos-aceitos';

function carregarPedidosAceitos() {
  try {
    const salvos = JSON.parse(window.localStorage.getItem(CHAVE_PEDIDOS_ACEITOS) || '[]');
    return Array.isArray(salvos) ? salvos : [];
  } catch {
    return [];
  }
}

export default function LayoutAplicacao({
  usuario,
  pedidos,
  criarPedido,
  enviarOferta,
  editarPedido,
  corFundoAdmin,
  aoAlterarCorFundo,
  aoRestaurarCorFundo,
  tipografia,
  aoAlterarTipografia,
}) {
  const eAdministrador = usuario.papel === 'admin';
  const [pagina, setPagina] = useState(eAdministrador ? 'gestao' : 'mural');
  const [estabelecimento, setEstabelecimento] = useState('Restaurante');
  const [pedidosAceitos, setPedidosAceitos] = useState(carregarPedidosAceitos);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAVE_PEDIDOS_ACEITOS, JSON.stringify(pedidosAceitos));
    } catch {
      return undefined;
    }
    return undefined;
  }, [pedidosAceitos]);

  const aceitarPedido = (pedido) => {
    setPedidosAceitos((atuais) => (
      atuais.some((item) => String(item.id) === String(pedido.id))
        ? atuais
        : [...atuais, { ...pedido, aceitoEm: new Date().toLocaleDateString('pt-BR') }]
    ));
  };

  const desfazerAceite = (id) => {
    setPedidosAceitos((atuais) => atuais.filter((item) => String(item.id) !== String(id)));
  };
  let conteudo;

  if (!eAdministrador || pagina === 'mural') {
    conteudo = (
      <MuralFornecedor pedidos={pedidos} aoEnviarOferta={enviarOferta} />
    );
  } else if (pagina === 'configuracoes') {
    conteudo = (
      <Configuracoes
        pedidos={pedidos}
        pedidosAceitos={pedidosAceitos}
        aoDesfazerAceite={desfazerAceite}
        aoCriarPedido={criarPedido}
        aoEditarPedido={editarPedido}
        tipografia={tipografia}
        aoAlterarTipografia={aoAlterarTipografia}
        corFundo={corFundoAdmin}
        aoAlterarCorFundo={aoAlterarCorFundo}
        aoRestaurarCorFundo={aoRestaurarCorFundo}
      />
    );
  } else if (pagina === 'estatisticas') {
    conteudo = <Estatisticas pedidos={pedidos} />;
  } else {
    conteudo = (
      <GestaoAdministrador
        estabelecimento={estabelecimento}
        pedidos={pedidos}
        pedidosAceitos={pedidosAceitos}
        aoAceitarPedido={aceitarPedido}
      />
    );
  }

  const modoAdministrador = eAdministrador;

  return (
    <main
      className={modoAdministrador ? 'aplicacao modo-admin' : 'aplicacao'}
      style={modoAdministrador ? { '--fundo-admin': corFundoAdmin } : undefined}
    >
      <BarraLateral
        papel={usuario.papel}
        pagina={pagina}
        estabelecimento={estabelecimento}
        aoTrocarEstabelecimento={(nome) => {
          setEstabelecimento(nome);
          setPagina('gestao');
        }}
        aoAbrirEstatisticas={() => setPagina('estatisticas')}
        aoAbrirConfiguracoes={() => setPagina('configuracoes')}
      />

      <div className="conteudo-principal">{conteudo}</div>
    </main>
  );
}
