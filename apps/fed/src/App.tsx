import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { DataProvider } from './compartilhado/context/DataContext';
import { useData } from './compartilhado/context/DataContext';
import Layout from './compartilhado/components/Layout';
import RotasRecepcao from './recepcao/Rotas';
import RotasPsicologia from './psicologia/Rotas';
import RotasPsiquiatria from './psiquiatria/Rotas';
import Login from './pages/Login';
import CadastroProfissional from './pages/CadastroProfissional';
import Agendamentos from './pages/Agendamentos';
import { sessao } from './lib/api';

function ModuloAtivo() {
  const { perfilId } = useData();
  if (perfilId === 'recepcao') return <RotasRecepcao />;
  if (perfilId === 'psicologia') return <RotasPsicologia />;
  return <RotasPsiquiatria />;
}

function AppPrincipal() {
  const { pathname } = useLocation();
  const logado = !!sessao.token();
  if (!logado && pathname !== '/login') return <Navigate to="/login" replace />;

  return (
    <Layout>
      <ModuloAtivo />
    </Layout>
  );
}

export default function App() {
  return (
    <DataProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/profissionais/novo" element={<CadastroProfissional />} />
          <Route path="/agendamentos" element={<Agendamentos />} />
          <Route path="/*" element={<AppPrincipal />} />
        </Routes>
      </BrowserRouter>
    </DataProvider>
  );
}
