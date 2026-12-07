import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { DataProvider } from './compartilhado/context/DataContext';
import { useData } from './compartilhado/context/DataContext';
import Layout from './compartilhado/components/Layout';
import RotasRecepcao from './recepcao/Rotas';
import RotasPsicologia from './psicologia/Rotas';
import RotasPsiquiatria from './psiquiatria/Rotas';
import FichaAdmissao from './recepcao/pages/FichaAdmissao';
import Login from './pages/Login';
import { sessao } from './lib/api';

function ModuloAtivo() {
  const { perfilId } = useData();
  if (perfilId === 'recepcao') return <RotasRecepcao />;
  if (perfilId === 'psicologia') return <RotasPsicologia />;
  return <RotasPsiquiatria />;
}

// Cadastro de paciente é só da recepção (admin e coordenação usam o módulo da recepção).
function SoRecepcao({ children }: { children: ReactNode }) {
  const { perfilId } = useData();
  if (perfilId !== 'recepcao') return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AppPrincipal({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logado = !!sessao.token();

  // Hooks antes de qualquer return condicional (regra dos hooks do React).
  useEffect(() => {
    const redirecionar = () => navigate('/login', { replace: true });
    window.addEventListener('caps:sessao-expirada', redirecionar);
    return () => window.removeEventListener('caps:sessao-expirada', redirecionar);
  }, [navigate]);

  if (!logado && pathname !== '/login') return <Navigate to="/login" replace />;

  return <Layout>{children}</Layout>;
}

// BASE_URL é "/" no dev e "/<repo>/" no GitHub Pages. O React Router espera
// o basename sem a barra final.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

export default function App() {
  return (
    <DataProvider>
      <BrowserRouter basename={basename}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/ficha-admissao"
            element={<AppPrincipal><SoRecepcao><FichaAdmissao /></SoRecepcao></AppPrincipal>}
          />
          <Route
            path="/pacientes/:id/editar"
            element={<AppPrincipal><FichaAdmissao /></AppPrincipal>}
          />
          <Route
            path="/*"
            element={<AppPrincipal><ModuloAtivo /></AppPrincipal>}
          />
        </Routes>
      </BrowserRouter>
    </DataProvider>
  );
}
