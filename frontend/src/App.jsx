import { useEffect, useState } from 'react';
import './estilos/base.css';
import './estilos/componentes.css';
import './estilos/login.css';
import './estilos/administrador.css';
import './estilos/estatisticas.css';
import './estilos/fornecedor.css';
import './estilos/configuracoes.css';
import { usePedidos } from './configuracao_pedido_tema/config_pedido';
import { useTemaAdmin } from './configuracao_pedido_tema/TemaAdmin';
import FluxoAutenticacao from './funcionamento_da_verificacao/FluxoAutenticacao';
import LayoutAplicacao from './componentes/LayoutAplicacao';
import { definirAoSessaoExpirar, definirToken } from './dados/api.js';

export default function App() {
  // iniciar como ainda nao entrou.
  const [usuario, setUsuario] = useState(null);

  // Reune os pedidos e as ações para criar, ofertar e editar.
  const { pedidos, criarPedido, enviarOferta, editarPedido } = usePedidos(usuario);

  // Reúne as preferências visuais da área administrativa.
  const {
    corFundoAdmin,
    alterarCorFundoAdmin,
    restaurarCorFundoAdmin,
    tipografia,
    alterarTipografia,
  } = useTemaAdmin();

  // Aplica no documento a fonte escolhida nas configurações.
  useEffect(() => {
    const fontes = {
      'DM Sans': '"DM Sans Variable", sans-serif',
      'Instrument Serif': '"Instrument Serif", serif',
      Arial: 'Arial, sans-serif',
    };
    const fonteAplicada = fontes[tipografia] || fontes['DM Sans'];
    document.documentElement.style.setProperty('--fonte-principal', fonteAplicada);
    document.body.style.fontFamily = fonteAplicada;
  }, [tipografia]);

  // Se a sessão acabar, limpa o usuario e volta ao fluxo de login
  useEffect(() => {
    definirAoSessaoExpirar(() => setUsuario(null));
  }, []);

  // Salva o token da sessão e os dados recebidos após a autenticação
  const entrar = (dados) => {
    definirToken(dados.token);
    setUsuario(dados);
  };

  // Sem usuário autenticado, mostra primeiro as etapas de login e verificação
  if (!usuario) {
    return <FluxoAutenticacao aoAutenticar={entrar} />;
  }

  return (
    <LayoutAplicacao
      usuario={usuario}
      pedidos={pedidos}
      criarPedido={criarPedido}
      enviarOferta={enviarOferta}
      editarPedido={editarPedido}
      corFundoAdmin={corFundoAdmin}
      aoAlterarCorFundo={alterarCorFundoAdmin}
      aoRestaurarCorFundo={restaurarCorFundoAdmin}
      tipografia={tipografia}
      aoAlterarTipografia={alterarTipografia}
    />
  );
}
