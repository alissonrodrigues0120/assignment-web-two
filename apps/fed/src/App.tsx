import { useCallback } from 'react';
import {
  BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate,
} from 'react-router-dom';
import { sessao } from './lib/api';
import FichaAdmissao from './pages/FichaAdmissao';
import Login from './pages/Login';
import Pacientes from './pages/Pacientes';

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3.5 py-2 text-sm font-medium transition ${
    isActive ? 'bg-[#124d42] text-white' : 'text-[#3f6358] hover:bg-[#e6f4ef]'
  }`;

function Layout() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const sair = useCallback(() => {
    sessao.limpar();
    localStorage.removeItem('caps_profissional');
    nav('/login', { replace: true });
  }, [nav]);

  const logado = !!sessao.token();
  // /cadastro abre sem login; o login é pedido só na hora de salvar.
  if (!logado && pathname !== '/cadastro') return <Navigate to="/login" replace />;

  const prof = JSON.parse(localStorage.getItem('caps_profissional') ?? 'null') as
    | { nome: string; funcao: string; perfil?: string }
    | null;

  return (
    <>
      <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#d5e6e0] bg-white/95 px-5 py-3 backdrop-blur">
        <div className="flex items-center gap-6">
          <span className="font-serif text-lg font-semibold text-[#124d42]">CAPS Quixadá</span>
          {logado && (
            <nav className="flex gap-1">
              <NavLink to="/" end className={link}>Início</NavLink>
              <NavLink to="/pacientes" className={link}>Pacientes</NavLink>
              <NavLink to="/cadastro" className={link}>Cadastro</NavLink>
            </nav>
          )}
        </div>
        {logado ? (
          <div className="flex items-center gap-4 text-sm text-[#3f6358]">
            {prof && <span>{prof.nome} · {prof.funcao}</span>}
            <button onClick={sair} className="rounded-lg border border-[#cfe0da] px-3 py-1.5 hover:bg-[#f3f8f6]">
              Sair
            </button>
          </div>
        ) : (
          <Link to="/login" className="rounded-lg border border-[#cfe0da] px-3 py-1.5 text-sm text-[#3f6358] hover:bg-[#f3f8f6]">
            Voltar ao login
          </Link>
        )}
      </header>
      <Outlet />
    </>
  );
}

function Inicio() {
  const prof = JSON.parse(localStorage.getItem('caps_profissional') ?? 'null') as { nome: string } | null;
  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <h1 className="font-serif text-3xl font-semibold text-[#124d42]">
        Olá{prof ? `, ${prof.nome.split(' ')[0]}` : ''}
      </h1>
      <p className="mt-1 text-[#3f6358]">O que você quer fazer agora?</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          to="/pacientes"
          className="block rounded-2xl border border-[#d5e6e0] bg-[#f6fbf9] p-6 transition hover:border-[#2bb08a]"
        >
          <span className="font-serif text-xl font-semibold text-[#124d42]">Pacientes</span>
          <span className="mt-1 block text-sm text-[#3f6358]">
            Consultar pacientes cadastrados e acompanhar o acolhimento.
          </span>
        </Link>

        <Link
          to="/cadastro"
          className="block rounded-2xl border border-[#d5e6e0] bg-[#f6fbf9] p-6 transition hover:border-[#2bb08a]"
        >
          <span className="font-serif text-xl font-semibold text-[#124d42]">Cadastro</span>
          <span className="mt-1 block text-sm text-[#3f6358]">
            Preencher a ficha de admissão de um novo paciente.
          </span>
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="pacientes" element={<Pacientes />} />
          <Route path="cadastro" element={<FichaAdmissao />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}