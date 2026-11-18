// codigo git


import { useEffect, useMemo, useState } from 'react';
import { listarFornecedores, listarOfertas } from '../dados/api.js';
import {
  alternarPeriodoGrafico,
  comporDataISO,
  formatarDiaMes,
  formatarDataBrasileira,
  obterDiasDaSemana,
} from '../dados/formatar_data.js';

// Opções de estabelecimentos disponíveis nos filtros da comparação.
const estabelecimentos = ['Restaurante', 'Sushi 1', 'Sushi 2'];

// Formata preços como moeda do brasil
const moeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

// Retorna a data atual no formato ISO: ano-mês-dia.
function obterDataDeHoje() {
  const hoje = new Date();
  return [
    hoje.getFullYear(),
    String(hoje.getMonth() + 1).padStart(2, '0'),
    String(hoje.getDate()).padStart(2, '0'),
  ].join('-');
}

// Cria os rótulos semanais usados no eixo horizontal do gráfico mensal.
function obterRotulosDoMes(dataISO) {
  const [ano, mes] = dataISO.split('-').map(Number);
  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();

  return Array.from({ length: Math.ceil(diasNoMes / 7) }, (_, indice) => {
    const inicio = indice * 7 + 1;
    const fim = Math.min(inicio + 6, diasNoMes);
    const meio = Math.round((inicio + fim) / 2);

    return {
      dataISO: comporDataISO(meio, mes, ano),
      rotulo: `${String(inicio).padStart(2, '0')}–${String(fim).padStart(2, '0')}`,
    };
  });
}

// Converte uma data ISO em timestamp para posicioná-la no eixo do gráfico.
function dataParaTimestamp(dataISO) {
  if (!dataISO) return 0;
  const [ano, mes, dia] = dataISO.split('-').map(Number);
  return Date.UTC(ano, mes - 1, dia);
}

const nomesMeses = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

// Seletor opcional de dia, mês e ano usado como referência no gráfico.
function SeletorDataGrafico({ valor, aoAlterar }) {
  const [aberto, setAberto] = useState(false);
  const dataInicial = valor || obterDataDeHoje();
  const [ano, mes, dia] = dataInicial.split('-').map(Number);
  const diasNoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const anoAtual = new Date().getFullYear();
  const primeiroAno = Math.min(anoAtual, ano) - 20;
  const ultimoAno = Math.max(anoAtual, ano) + 10;
  const anos = Array.from(
    { length: ultimoAno - primeiroAno + 1 },
    (_, indice) => primeiroAno + indice,
  );

  const atualizarData = (novoDia, novoMes, novoAno) => {
    aoAlterar(comporDataISO(novoDia, novoMes, novoAno));
  };

  return (
    <div className="controle-data-grafico">
      <span>Data de referência (opcional)</span>
      <button
        className="botao-data-grafico"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
      >
        {valor ? formatarDataBrasileira(valor) : 'Sem data'} <span aria-hidden="true">▾</span>
      </button>
      {/* O calendário abre somente enquanto o usuário está escolhendo uma data. */}
      {aberto && (
        <div
          className="popover-seletor-data"
          role="dialog"
          aria-label="Escolha o dia, o mês e o ano"
          onKeyDown={(evento) => {
            // A tecla Esc fecha o calendário sem alterar a data escolhida.
            if (evento.key === 'Escape') setAberto(false);
          }}
        >
          <div className="campos-seletor-data">
            <label>Dia
              <select
                aria-label="Dia"
                value={dia}
                onChange={(evento) => atualizarData(Number(evento.target.value), mes, ano)}
              >
                {Array.from({ length: diasNoMes }, (_, indice) => indice + 1).map((numero) => (
                  <option key={numero} value={numero}>{String(numero).padStart(2, '0')}</option>
                ))}
              </select>
            </label>
            <label>Mês
              <select
                aria-label="Mês"
                value={mes}
                onChange={(evento) => atualizarData(dia, Number(evento.target.value), ano)}
              >
                {nomesMeses.map((nome, indice) => (
                  <option key={nome} value={indice + 1}>{nome}</option>
                ))}
              </select>
            </label>
            <label>Ano
              <select
                aria-label="Ano"
                value={ano}
                onChange={(evento) => atualizarData(dia, mes, Number(evento.target.value))}
              >
                {anos.map((numero) => <option key={numero} value={numero}>{numero}</option>)}
              </select>
            </label>
          </div>
          {valor && (
            <button
              className="limpar-data-grafico"
              type="button"
              aria-label="Limpar data de referência"
              onClick={() => {
                aoAlterar('');
                setAberto(false);
              }}
            >
              Limpar data
            </button>
          )}
          <button className="confirmar-data-grafico" type="button" onClick={() => setAberto(false)}>
            Concluir
          </button>
        </div>
      )}
    </div>
  );
}

// Desenha a série histórica de preços usando SVG.
function GraficoPrecos({ dados, inicioISO, fimISO, ticks, descricaoPeriodo }) {
  const largura = 900;
  const altura = 320;
  const margem = 58;
  const precos = dados.map((item) => item.preco);
  const precoMinimo = Math.min(...precos);
  const precoMaximo = Math.max(...precos);
  const folga = Math.max((precoMaximo - precoMinimo) * 0.15, 0.3);
  const minimo = precoMinimo - folga;
  const maximo = precoMaximo + folga;
  // Converte datas e preços em coordenadas dentro do SVG.
  const inicio = dataParaTimestamp(inicioISO || dados[0]?.dataISO);
  const fim = dataParaTimestamp(fimISO || dados.at(-1)?.dataISO);
  const x = (dataISO) => (fim <= inicio
    ? largura / 2
    : margem + ((dataParaTimestamp(dataISO) - inicio) / (fim - inicio)) * (largura - 2 * margem));
  const y = (valor) => margem + ((maximo - valor) / (maximo - minimo)) * (altura - 2 * margem);
  const caminho = dados.map((item, indice) => `${indice ? 'L' : 'M'} ${x(item.dataISO)} ${y(item.preco)}`).join(' ');
  const referencias = [maximo, (maximo + minimo) / 2, minimo];

  return (
    <svg className="grafico-precos" viewBox={`0 0 ${largura} ${altura}`} role="img" aria-label={`Histórico de preços na ${descricaoPeriodo}`}>
      {/* Eixos, linhas, pontos e rótulos da série histórica selecionada. */}
      {referencias.map((valor) => (
        <g key={valor}>
          <line className="grade-grafico" x1={margem} x2={largura - margem} y1={y(valor)} y2={y(valor)} />
          <text className="rotulo-eixo" x="8" y={y(valor) + 4}>{moeda.format(valor)}</text>
        </g>
      ))}
      {dados.length > 1 && (
        <>
          <path d={`${caminho} L ${x(dados.at(-1).dataISO)} ${altura - margem} L ${x(dados[0].dataISO)} ${altura - margem} Z`} className="area-grafico" />
          <path d={caminho} className="linha-grafico" />
        </>
      )}
      {dados.map((item, indice) => (
        <g key={item.id ?? `${item.dataISO}-${indice}`}>
          <circle className="ponto-grafico" cx={x(item.dataISO)} cy={y(item.preco)} r="4">
            <title>{`${formatarDataBrasileira(item.dataISO)}: ${moeda.format(item.preco)}`}</title>
          </circle>
        </g>
      ))}
      {ticks.map((tick) => (
        <g key={`${tick.dataISO}-${tick.rotulo}`}>
          <text className="rotulo-eixo" textAnchor="middle" x={x(tick.dataISO)} y={altura - (tick.dataRotulo ? 39 : 22)}>{tick.rotulo}</text>
          {tick.dataRotulo && (
            <text className="rotulo-data-grafico" textAnchor="middle" x={x(tick.dataISO)} y={altura - 18}>
              {tick.dataRotulo}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function Estatisticas({ pedidos = [] }) {
  // Guarda os filtros da comparação, os dados carregados e o estado da requisição.
  const [dataReferencia, setDataReferencia] = useState('');
  const [estabelecimentoHistorico, setEstabelecimentoHistorico] = useState('Restaurante');
  const [produtoSelecionado, setProdutoSelecionado] = useState('salsicha');
  const [periodoHistorico, setPeriodoHistorico] = useState(null);
  const [selecaoFornecedor, setSelecaoFornecedor] = useState({ contexto: '', id: '' });
  const [ofertas, setOfertas] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [carregandoOfertas, setCarregandoOfertas] = useState(true);
  const [erroOfertas, setErroOfertas] = useState(false);

  // Carrega ofertas e fornecedores e atualiza os dados enquanto a tela está aberta.
  useEffect(() => {
    let ativo = true;
    const carregarOfertas = () => {
      Promise.all([listarOfertas(), listarFornecedores()])
        .then(([listaOfertas, listaFornecedores]) => {
          // Evita atualizar o estado caso a tela já tenha sido desmontada.
          if (!ativo) return;
          setOfertas(listaOfertas);
          setFornecedores(listaFornecedores);
          setErroOfertas(false);
        })
        .catch(() => { if (ativo) setErroOfertas(true); })
        .finally(() => { if (ativo) setCarregandoOfertas(false); });
    };

    carregarOfertas();
    const atualizarAoRetornar = () => {
      if (document.visibilityState === 'visible') carregarOfertas();
    };
    const intervalo = setInterval(carregarOfertas, 5_000);
    window.addEventListener('focus', carregarOfertas);
    document.addEventListener('visibilitychange', atualizarAoRetornar);

    return () => {
      // Para as atualizações periódicas e remove os eventos ao sair da tela.
      ativo = false;
      clearInterval(intervalo);
      window.removeEventListener('focus', carregarOfertas);
      document.removeEventListener('visibilitychange', atualizarAoRetornar);
    };
  }, []);

  // Lista os produtos do estabelecimento escolhido sem repetir nomes equivalentes.
  const produtosDisponiveis = useMemo(() => {
    const produtos = new Map();
    pedidos
      .filter((pedido) => pedido.estabelecimento === estabelecimentoHistorico)
      .forEach((pedido) => {
        const valor = String(pedido.categoria || pedido.nome || '').trim();
        if (!valor) return;
        // Normaliza acentos e maiúsculas para reconhecer nomes equivalentes.
        const chave = valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
        if (!produtos.has(chave)) produtos.set(chave, { valor, nome: pedido.nome || valor });
      });
    return Array.from(produtos.values());
  }, [pedidos, estabelecimentoHistorico]);
  // Se o produto selecionado não estiver disponível, usa o primeiro da lista.
  const produtoHistorico = produtosDisponiveis.some((produto) => produto.valor === produtoSelecionado)
    ? produtoSelecionado
    : produtosDisponiveis[0]?.valor ?? '';
  const nomeProdutoHistorico = produtosDisponiveis.find((produto) => produto.valor === produtoHistorico)?.nome
    ?? produtoHistorico;
  const contextoFornecedor = `${estabelecimentoHistorico}|${produtoHistorico}`;
  const fornecedoresAtivos = fornecedores.filter((fornecedor) => fornecedor.ativo !== false);

  // Agrupa as ofertas pelo fornecedor, considerando produto e estabelecimento atuais.
  const fornecedoresDisponiveis = useMemo(() => {
    if (!produtoHistorico) return [];

    const normalizar = (valor) => String(valor ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('pt-BR');
    const produtoNormalizado = normalizar(produtoHistorico);
    const pedidosPorId = new Map(pedidos.map((pedido) => [String(pedido.id), pedido]));
    const historicos = new Map();

    ofertas.forEach((oferta) => {
      // Consulta o pedido relacionado à oferta para confirmar seus filtros.
      const pedido = pedidosPorId.get(String(oferta.pedido_id));
      if (!pedido || pedido.estabelecimento !== estabelecimentoHistorico) return;
      if (normalizar(pedido.categoria) !== produtoNormalizado && normalizar(pedido.nome) !== produtoNormalizado) return;

      const preco = Number(oferta.preco);
      if (!Number.isFinite(preco) || preco <= 0) return;

      const id = String(oferta.fornecedor_id);
      const historico = historicos.get(id) ?? [];
      const criadaEm = String(oferta.criada_em ?? '');
      historico.push({
        id: oferta.id,
        preco,
        timestamp: Date.parse(criadaEm) || 0,
        dataISO: criadaEm.slice(0, 10),
      });
      historicos.set(id, historico);
    });

    // Ordena o histórico de cada fornecedor e classifica pelo preço mais recente.
    return fornecedoresAtivos.flatMap((fornecedor) => {
      const id = String(fornecedor.id);
      const historico = historicos.get(id) ?? [];
      if (historico.length === 0) return [];
      historico.sort((a, b) => a.timestamp - b.timestamp || Number(a.id) - Number(b.id));
      return [{
        id,
        nome: fornecedor.nome || `Fornecedor ${id}`,
        historico,
        ofertaAtual: historico.at(-1) ?? null,
      }];
    }).sort((a, b) => {
      if (!a.ofertaAtual) return b.ofertaAtual ? 1 : a.nome.localeCompare(b.nome, 'pt-BR');
      if (!b.ofertaAtual) return -1;
      return a.ofertaAtual.preco - b.ofertaAtual.preco || a.nome.localeCompare(b.nome, 'pt-BR');
    });
  }, [ofertas, fornecedores, pedidos, produtoHistorico, estabelecimentoHistorico]);

  // Mantém a seleção válida para o contexto atual ou escolhe o primeiro fornecedor.
  const fornecedorHistorico = fornecedoresDisponiveis.find((fornecedor) => (
    selecaoFornecedor.contexto === contextoFornecedor && fornecedor.id === selecaoFornecedor.id
  )) ?? fornecedoresDisponiveis[0] ?? null;
  const historicoCompleto = fornecedorHistorico?.historico ?? [];
  const dataGrafico = dataReferencia || historicoCompleto.at(-1)?.dataISO || obterDataDeHoje();
  const periodoGrafico = periodoHistorico;
  const diasDaSemana = useMemo(() => obterDiasDaSemana(dataGrafico), [dataGrafico]);
  const rotulosDoMes = useMemo(() => obterRotulosDoMes(dataGrafico), [dataGrafico]);
  const [anoSelecionado, mesSelecionadoNumero] = dataGrafico.split('-').map(Number);
  const primeiroDiaDoMes = `${String(anoSelecionado).padStart(4, '0')}-${String(mesSelecionadoNumero).padStart(2, '0')}-01`;
  const ultimoDiaDoMes = comporDataISO(
    new Date(Date.UTC(anoSelecionado, mesSelecionadoNumero, 0)).getUTCDate(),
    mesSelecionadoNumero,
    anoSelecionado,
  );
  // Define o intervalo exibido conforme semana, mês ou histórico completo.
  const inicioGrafico = periodoGrafico === 'semana'
    ? diasDaSemana[0]?.dataISO
    : periodoGrafico === 'mes'
      ? primeiroDiaDoMes
      : historicoCompleto[0]?.dataISO || dataGrafico;
  const fimGrafico = periodoGrafico === 'semana'
    ? diasDaSemana.at(-1)?.dataISO
    : periodoGrafico === 'mes'
      ? ultimoDiaDoMes
      : dataReferencia || historicoCompleto.at(-1)?.dataISO || dataGrafico;

  // Restringe os pontos do gráfico ao intervalo selecionado.
  const valoresHistoricos = useMemo(() => historicoCompleto.filter((oferta) => {
    if (inicioGrafico && oferta.dataISO < inicioGrafico) return false;
    if (fimGrafico && oferta.dataISO > fimGrafico) return false;
    return Boolean(oferta.dataISO);
  }), [historicoCompleto, inicioGrafico, fimGrafico]);
  const valoresGrafico = valoresHistoricos;
  const inicioGraficoExibido = inicioGrafico;
  const fimGraficoExibido = fimGrafico;

  // Formata o mês de referência para o modo mensal.
  const mesSelecionado = useMemo(() => {
    const data = new Date(`${dataGrafico}T00:00:00Z`);
    return new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(data);
  }, [dataGrafico]);

  // Compara a última oferta do período com a oferta anterior do mesmo fornecedor.
  const comparacaoPreco = useMemo(() => {
    const ofertaAtual = valoresHistoricos.at(-1);
    if (!ofertaAtual || !fornecedorHistorico) {
      return { status: 'sem-preco', texto: 'Sem oferta registrada para este fornecedor no período' };
    }

    const indiceAtual = historicoCompleto.findIndex((oferta) => oferta.id === ofertaAtual.id);
    const ofertaAnterior = historicoCompleto.slice(0, indiceAtual).at(-1);
    const atualFormatado = moeda.format(ofertaAtual.preco);
    if (!ofertaAnterior || ofertaAnterior.preco <= 0) {
      return {
        status: 'sem-comparacao',
        texto: `Atual: ${atualFormatado} · Sem oferta anterior para comparar`,
      };
    }

    // Calcula a diferença percentual e escolhe o estado visual do comparativo.
    const variacao = ((ofertaAtual.preco - ofertaAnterior.preco) / ofertaAnterior.preco) * 100;
    const status = Math.abs(variacao) < 0.05 ? 'mesmo-preco' : variacao > 0 ? 'mais-caro' : 'mais-barato';
    const percentual = Math.abs(variacao).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const textoVariacao = status === 'mesmo-preco'
      ? 'Sem alteração de preço'
      : status === 'mais-caro'
        ? `Aumento de ${percentual}%`
        : `Mais barato ${percentual}%`;

    return {
      status,
      texto: `Atual: ${atualFormatado} · Anterior: ${moeda.format(ofertaAnterior.preco)} · ${textoVariacao}`,
    };
  }, [valoresHistoricos, historicoCompleto, fornecedorHistorico]);

  // Escolhe as datas que aparecem como marcações no eixo horizontal.
  const ticksGrafico = useMemo(() => {
    if (periodoGrafico === 'semana') {
      return diasDaSemana.map((dia) => ({
        dataISO: dia.dataISO,
        rotulo: dia.rotulo,
        dataRotulo: formatarDiaMes(dia.dataISO),
      }));
    }
    if (periodoGrafico === 'mes') return rotulosDoMes;
    const intervalo = Math.max(1, Math.ceil(valoresGrafico.length / 6));
    return valoresGrafico
      .filter((_, indice) => indice % intervalo === 0 || indice === valoresGrafico.length - 1)
      .map((item) => ({ dataISO: item.dataISO, rotulo: formatarDiaMes(item.dataISO) }));
  }, [periodoGrafico, diasDaSemana, rotulosDoMes, valoresGrafico]);

  // Descreve o intervalo selecionado, inclusive para leitores de tela.
  const descricaoPeriodo = periodoGrafico === 'semana'
    ? `semana de ${formatarDataBrasileira(diasDaSemana[0]?.dataISO)} a ${formatarDataBrasileira(diasDaSemana.at(-1)?.dataISO)}`
    : periodoGrafico === 'mes'
      ? mesSelecionado
      : dataReferencia
        ? `histórico até ${formatarDataBrasileira(dataReferencia)}`
        : 'todo o histórico disponível';

  return (
    <section className="pagina estatisticas">
      {/* Título da área de análise de compras. */}
      <header className="cabecalho-pagina">
        <div>
          <p className="sobretitulo">ESTATÍSTICAS</p>
          <h1>Análise de Compras</h1>
          <p>Acompanhe pedidos e distribuição por estabelecimento.</p>
        </div>
      </header>

      <div className="grade-graficos">
        <section className="painel-grafico painel-precos">
          <header>
            <div>
              <h2>Comparação de preços — {nomeProdutoHistorico} · {estabelecimentoHistorico}{fornecedorHistorico ? ` · ${fornecedorHistorico.nome}` : ''}</h2>
            </div>
          </header>
          {/* Filtros que definem estabelecimento, produto, fornecedor e período. */}
          <div className="controles-linha-grafico">
            <label>Estabelecimento
              <select value={estabelecimentoHistorico} onChange={(evento) => setEstabelecimentoHistorico(evento.target.value)}>
                {estabelecimentos.map((nome) => <option key={nome}>{nome}</option>)}
              </select>
            </label>
            <label>Produto
              <select value={produtoHistorico} onChange={(evento) => setProdutoSelecionado(evento.target.value)} disabled={produtosDisponiveis.length === 0}>
                {produtosDisponiveis.map((produto) => <option key={produto.valor} value={produto.valor}>{produto.nome}</option>)}
              </select>
            </label>
            <label>Fornecedor
              <select
                value={fornecedorHistorico?.id ?? ''}
                onChange={(evento) => setSelecaoFornecedor({ contexto: contextoFornecedor, id: evento.target.value })}
                disabled={carregandoOfertas || erroOfertas || fornecedoresDisponiveis.length === 0}
              >
                {fornecedoresDisponiveis.length === 0
                  ? <option value="">{carregandoOfertas ? 'Carregando...' : erroOfertas ? 'Falha ao carregar' : fornecedoresAtivos.length === 0 ? 'Nenhum fornecedor ativo' : 'Sem ofertas cadastradas'}</option>
                  : fornecedoresDisponiveis.map((fornecedor) => (
                    <option key={fornecedor.id} value={fornecedor.id}>
                      {fornecedor.nome} · {moeda.format(fornecedor.ofertaAtual.preco)}
                    </option>
                  ))}
              </select>
            </label>
            <SeletorDataGrafico valor={dataReferencia} aoAlterar={setDataReferencia} />
            <div className="botoes-periodo-grafico" aria-label="Período do gráfico">
              <button
                type="button"
                className={periodoHistorico === 'semana' ? 'ativo' : ''}
                aria-pressed={periodoHistorico === 'semana'}
                onClick={() => setPeriodoHistorico((atual) => alternarPeriodoGrafico(atual, 'semana'))}
              >
                Semana
              </button>
              <button
                type="button"
                className={periodoHistorico === 'mes' ? 'ativo' : ''}
                aria-pressed={periodoHistorico === 'mes'}
                onClick={() => setPeriodoHistorico((atual) => alternarPeriodoGrafico(atual, 'mes'))}
              >
                Mês
              </button>
            </div>
          </div>
          <p className="periodo-grafico-atual" aria-live="polite">
            {descricaoPeriodo}
          </p>
          <p className={`variacao-preco ${comparacaoPreco.status}`} aria-live="polite">
            {comparacaoPreco.texto}
          </p>
          {/* Exibe o gráfico ou uma explicação quando não há pontos no intervalo. */}
          {valoresGrafico.length > 0 ? (
            <GraficoPrecos
              dados={valoresGrafico}
              inicioISO={inicioGraficoExibido}
              fimISO={fimGraficoExibido}
              ticks={ticksGrafico}
              descricaoPeriodo={descricaoPeriodo}
            />
          ) : (
            <p className="sem-historico-precos" role="status">
              {produtosDisponiveis.length === 0
                ? 'Nenhum produto cadastrado neste estabelecimento.'
                : fornecedoresDisponiveis.length === 0
                  ? erroOfertas
                    ? 'Não foi possível carregar as ofertas dos fornecedores.'
                    : fornecedoresAtivos.length === 0
                      ? 'Nenhum fornecedor ativo para exibir neste momento.'
                      : 'Nenhuma oferta cadastrada para este produto e estabelecimento.'
                  : 'Nenhum preço registrado para este fornecedor no período selecionado.'}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
