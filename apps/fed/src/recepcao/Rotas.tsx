import { Navigate, Route, Routes } from 'react-router-dom';
import Painel from './pages/Painel';
import Agenda from './pages/Agenda';
import Pacientes from './pages/Pacientes';
import PacienteDetalhe from './pages/PacienteDetalhe';
import Profissionais from './pages/Profissionais';

export default function RotasRecepcao() {
  return (
    <Routes>
      <Route index element={<Painel />} />
      <Route path="agenda" element={<Agenda />} />
      <Route path="pacientes" element={<Pacientes />} />
      <Route path="pacientes/:id" element={<PacienteDetalhe />} />
      {/* A própria tela recusa quem não é admin (a API também). */}
      <Route path="profissionais" element={<Profissionais />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
