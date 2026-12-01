import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  LayoutGrid,
  LogOut,
  Plus,
  RotateCcw,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import type { PerfilId } from '../types';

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

const PERFIS_SEM_AGENDA = new Set<string>([
  'psicologia',
  'psicologo',
  'psiquiatria',
  'psiquiatra',
]);

export default function Sidebar() {
  const { usuario, perfis, perfilId, setPerfilId, restaurarExemplo } = useData();

  const esconderAgenda = PERFIS_SEM_AGENDA.has(perfilId);
  const itensVisiveis = ITENS.filter((item) => !(esconderAgenda && item.to === '/agenda'));

  const sair = () => {
    // Conecte aqui a sua autenticação
    window.alert('Conecte o logout à sua autenticação.');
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

      <label className="profile-switch">
        <span>Entrar como (demo)</span>
        <select value={perfilId} onChange={(e) => setPerfilId(e.target.value as PerfilId)}>
          {perfis.map((p) => (
            <option key={p.id} value={p.id}>{p.papel}</option>
          ))}
        </select>
      </label>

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
        <button className="ghost-btn" onClick={restaurarExemplo}>
          <RotateCcw size={16} />
          <span>Restaurar dados de exemplo</span>
        </button>
        <button className="ghost-btn" onClick={sair}>
          <LogOut size={16} />
          <span>Sair da conta</span>
        </button>
      </div>
    </aside>
  );
}
