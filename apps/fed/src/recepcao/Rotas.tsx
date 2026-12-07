import { Navigate, Route, Routes } from 'react-router-dom';
import Painel from './pages/Painel';
import Agenda from './pages/Agenda';
import Pacientes from './pages/Pacientes';
import PacienteDetalhe from './pages/PacienteDetalhe';
import Profissionais from './pages/Profissionais';
import { useData } from '../compartilhado/context/DataContext';

export default function RotasRecepcao() {
  const { usuario } = useData();
  // Admin não tem Painel: a página inicial dele é Profissionais.
  const ehAdmin = usuario.perfilAcesso === 'admin';
  const inicio = ehAdmin ? '/profissionais' : '/';

  return (
    <Routes>
      <Route index element={ehAdmin ? <Navigate to="/profissionais" replace /> : <Painel />} />
      <Route path="agenda" element={<Agenda />} />
      <Route path="pacientes" element={<Pacientes />} />
      <Route path="pacientes/:id" element={<PacienteDetalhe />} />
      {/* A própria tela recusa quem não é admin (a API também). */}
      <Route path="profissionais" element={<Profissionais />} />
      <Route path="*" element={<Navigate to={inicio} replace />} />
    </Routes>
  );
}
