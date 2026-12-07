import { NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  LayoutGrid,
  LogOut,
  Plus,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useData } from '../context/DataContext';

interface ItemMenu {
  to: string;
  rotulo: string;
  icone: LucideIcon;
  end?: boolean;
}

const ITENS: ItemMenu[] = [
  { to: '/', rotulo: 'Painel', icone: LayoutGrid, end: true },
  { to: '/agenda', rotulo: 'Agenda', icone: CalendarDays },
  { to: '/pacientes', rotulo: 'Pacientes', icone: Users },
];

// Só para o perfil admin (cadastro de profissionais e escalas).
const ITEM_ADMIN: ItemMenu = { to: '/profissionais', rotulo: 'Profissionais', icone: UserCog };

const PERFIS_SEM_AGENDA = new Set<string>([
  'psicologia',
  'psicologo',
  'psiquiatria',
  'psiquiatra',
]);

export default function Sidebar() {
  const { usuario, perfilId, encerrarSessao } = useData();
  const navigate = useNavigate();

  const esconderAgenda = PERFIS_SEM_AGENDA.has(perfilId);
  const ehAdmin = usuario.perfilAcesso === 'admin';
  const itensVisiveis = [
    ...ITENS.filter((item) => {
      if (esconderAgenda && item.to === '/agenda') return false;
      if (ehAdmin && item.to === '/') return false; // admin não tem Painel
      return true;
    }),
    ...(ehAdmin ? [ITEM_ADMIN] : []),
  ];

  const sair = () => {
    // Apaga o token e limpa da memória os dados deste usuário.
    encerrarSessao();
    navigate('/login', { replace: true });
  };

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__logo"><Plus size={22} strokeWidth={2.6} /></span>
        <div>
          <strong className="sidebar__name">CAPS Agenda</strong>
          <span className="sidebar__version">saúde mental · v0.1</span>
        </div>
      </div>

      <div className="sidebar__user">
        <span className="avatar">{usuario.inicial}</span>
        <div>
          <strong>{usuario.nome}</strong>
          <span className="role-chip">{usuario.papel}</span>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="Navegação principal">
        <p className="sidebar__section">Navegação</p>
        {itensVisiveis.map(({ to, rotulo, icone: Icone, end }) => (
          <NavLink key={to} to={to} end={end} className="nav-link">
            <Icone size={17} />
            {rotulo}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__footer">
        <button className="ghost-btn" onClick={sair}>
          <LogOut size={16} />
          <span>Sair da conta</span>
        </button>
      </div>
    </aside>
  );
}
