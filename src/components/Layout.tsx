import { useCallback } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { sessao } from '../lib/api';

const navLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? 'bg-[#e3f6ef] text-[#124d42]'
      : 'text-[#5d8076] hover:bg-[#f3f8f6] hover:text-[#124d42]'
  }`;

interface ProfissionalSessao {
  nome: string;
  funcao: string;
  perfil?: string;
}

export function Layout() {
  const nav = useNavigate();
  const { pathname } = useLocation();

  const sair = useCallback(() => {
    sessao.limpar();
    localStorage.removeItem('caps_profissional');
    nav('/login', { replace: true });
  }, [nav]);

  const logado = !!sessao.token();
  if (!logado && pathname !== '/cadastro') return <Navigate to="/login" replace />;

  const prof = JSON.parse(localStorage.getItem('caps_profissional') ?? 'null') as ProfissionalSessao | null;
  const ehRecepcao = prof?.perfil === 'recepcao';

  // Se não estiver logado e for a tela de cadastro, renderiza sem menu lateral
  if (!logado) {
    return <Outlet />;
  }

  return (
    <div className="flex min-h-screen bg-[#f0fdf9]">
      {/* MENU LATERAL */}
      <aside className="fixed bottom-0 left-0 top-0 flex w-64 flex-col justify-between border-r border-[#d5e6e0] bg-[#f8fcfa]">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-2 p-6">
            <div className="rounded-full bg-[#2bb08a] p-1.5 text-white">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div>
              <h1 className="font-serif text-lg font-bold leading-none text-[#124d42]">CAPS Agenda</h1>
              <p className="mt-0.5 text-[10px] uppercase tracking-wider text-[#5d8076]">saúde mental · v0.1</p>
            </div>
          </div>

          {/* Perfil do Usuário */}
          <div className="mx-4 mb-6 flex items-center gap-3 rounded-xl border border-[#d5e6e0] bg-white p-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e3f6ef] font-bold text-[#124d42]">
              {prof?.nome?.charAt(0) ?? 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-sm font-semibold text-[#124d42]">{prof?.nome ?? 'Usuário'}</p>
              <p className="truncate text-xs text-[#5d8076]">{prof?.funcao ?? ''}</p>
            </div>
          </div>

          {/* Navegação */}
          <nav className="flex flex-col gap-1 px-3">
            <p className="mb-2 mt-2 px-3 text-xs font-medium uppercase tracking-wider text-[#8daaa0]">
              Navegação
            </p>
            <NavLink to="/" className={navLink} end>
              <span className="text-lg">⊞</span> Painel
            </NavLink>
            <NavLink to="/agenda" className={navLink}>
              <span className="text-lg">📅</span> Agenda
            </NavLink>
            <NavLink to="/pacientes" className={navLink}>
              <span className="text-lg">👥</span> Pacientes
            </NavLink>
            {ehRecepcao && (
              <NavLink to="/acolhimento" className={navLink}>
                <span className="text-lg">＋</span> Nova admissão
              </NavLink>
            )}
          </nav>
        </div>

        {/* Rodapé */}
        <div className="border-t border-[#d5e6e0] p-4">
          <button
            type="button"
            className="mb-1 flex w-full items-center gap-3 px-3 py-2 text-left text-sm text-[#5d8076] transition hover:text-[#124d42]"
          >
            <span className="text-lg">⟲</span> Restaurar dados de exemplo
          </button>
          <button
            type="button"
            onClick={sair}
            className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm text-[#5d8076] transition hover:text-[#124d42]"
          >
            <span className="text-lg">↪</span> Sair da conta
          </button>
        </div>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <div className="ml-64 flex-1">
        <Outlet />
      </div>
    </div>
  );
}