import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, login } from '../lib/api';
import { useData } from '../compartilhado/context/DataContext';

const entrada =
  'w-full rounded-lg border border-[#cfe0da] bg-[#eef3fd] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#2bb08a] focus:ring-2 focus:ring-[#2bb08a]/25';

export default function Login() {
  const nav = useNavigate();
  const { iniciarSessao } = useData();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      await login(email.trim(), senha);
      // Carrega perfil e pacientes do usuário que acabou de entrar (sem precisar de F5).
      iniciarSessao();
      nav('/', { replace: true });
    } catch (err) {
      if (!(err instanceof ApiError)) {
        setErro('Não consegui conectar à API. Confira se o servidor está rodando em ' + (import.meta.env.VITE_API_URL ?? 'http://localhost:3000') + '.');
      } else if (err.status === 401) {
        setErro('E-mail ou senha incorretos.');
      } else if (err.status === 400) {
        setErro('Informe um e-mail válido e a senha.');
      } else {
        setErro(err.message);
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-gradient-to-br from-[#d9f7ec] via-[#ecfaf5] to-white p-10 lg:flex">
        <span className="font-serif text-xl font-semibold text-[#124d42]">CAPS Quixadá</span>
        <div>
          <h1 className="font-serif text-5xl font-semibold leading-tight text-[#124d42]">
            Cuidado em rede,
            <br />
            sem ficha de papel.
          </h1>
          <p className="mt-5 max-w-md text-[#3f6358]">
            Registre a admissão de cada paciente em um só lugar, com o prontuário gerado automaticamente.
          </p>
        </div>
        <p className="text-sm text-[#5d8076]">Secretaria Municipal de Saúde · Prefeitura de Quixadá</p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <form onSubmit={entrar} className="w-full max-w-sm">
          <h2 className="font-serif text-3xl font-semibold text-[#124d42]">Bem-vindo de volta</h2>
          <p className="mt-1 text-sm text-[#3f6358]">Entre com suas credenciais para acessar o sistema.</p>

          {erro && (
            <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {erro}
            </div>
          )}

          <label className="mt-6 block text-sm font-medium text-[#3f6358]">
            E-mail
            <input type="email" autoComplete="username" required value={email}
              onChange={(e) => setEmail(e.target.value)} className={`${entrada} mt-1.5`} />
          </label>

          <label className="mt-4 block text-sm font-medium text-[#3f6358]">
            Senha
            <div className="relative mt-1.5">
              <input type={ver ? 'text' : 'password'} autoComplete="current-password" required value={senha}
                onChange={(e) => setSenha(e.target.value)} className={`${entrada} pr-16`} />
              <button type="button" onClick={() => setVer(!ver)}
                className="absolute inset-y-0 right-3 text-xs font-medium text-[#124d42]">
                {ver ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </label>

          <button type="submit" disabled={carregando}
            className="mt-6 w-full rounded-lg bg-[#124d42] py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34] disabled:opacity-60">
            {carregando ? 'Entrando…' : 'Entrar no sistema'}
          </button>

          <p className="mt-5 text-center text-sm text-[#3f6358]">
            Primeira vez aqui?{' '}
            <Link to="/cadastro" className="font-medium text-[#124d42] underline underline-offset-2">
              Cadastre-se
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}