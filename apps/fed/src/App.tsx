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

function AppPrincipal({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logado = !!sessao.token();
  if (!logado && pathname !== '/login') return <Navigate to="/login" replace />;

  useEffect(() => {
    const redirecionar = () => navigate('/login', { replace: true });
    window.addEventListener('caps:sessao-expirada', redirecionar);
    return () => window.removeEventListener('caps:sessao-expirada', redirecionar);
  }, [navigate]);

  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <DataProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/ficha-admissao"
            element={<AppPrincipal><FichaAdmissao /></AppPrincipal>}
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
