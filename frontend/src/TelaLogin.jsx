import { useState } from 'react';
import { solicitarCodigo } from './dados/api.js';

export default function TelaLogin({ aoSolicitarCodigo }) {
  // Guarda os valores digitados nos campos do formulário
  const [formulario, setFormulario] = useState({ nome: '', email: '' });
  const [erro, setErro] = useState('');
  const atualizarCampo = ({ target: { name, value } }) => setFormulario((dados) => ({ ...dados, [name]: value }));

  // Valida o envio e pede ao backend um código para o e-mail informado.
  const entrar = async (evento) => {
    evento.preventDefault();
    const email = formulario.email.trim().toLowerCase();
    try {
      await solicitarCodigo(email);
      setErro('');

      // Avisa o componente que a solicitação deu certo e envia os dados adiante.
      aoSolicitarCodigo({ ...formulario, email });
    } catch (falha) {
      // Mostra erro caso nao de.
      setErro(falha.status === 404
        ? 'E-mail não correspondem a uma conta cadastrada.'
        : falha.message);
    }
  };

  return (
    <main className="tela-login">
      
      <section className="cartao-login">
        <header><h1>Login</h1></header>
        <form onSubmit={entrar}>

          <label>USUÁRIO<span className="campo-login"><i>♙</i><input name="nome" value={formulario.nome} onChange={atualizarCampo} placeholder="Seu nome" required /></span>
          </label>

          <label>E-MAIL<span className="campo-login"><i>✉</i><input name="email" type="email" value={formulario.email} onChange={atualizarCampo} placeholder="gmail@algo.com" required /></span>
          </label>

          {/* A mensagem só aparece quando existe um erro. */}
          {erro && <p className="erro-login">{erro}</p>}
          <button className="acao-principal">Confirmar</button>
        </form>
      </section>
    </main>
  );
}
