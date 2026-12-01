import { Navigate, Route, Routes } from 'react-router-dom';
import Painel from './pages/Painel';
import Pacientes from './pages/Pacientes';
import PacienteDetalhe from './pages/PacienteDetalhe';

export default function RotasPsiquiatria() {
  return (
    <Routes>
      <Route path="/" element={<Painel />} />
      <Route path="/pacientes" element={<Pacientes />} />
      <Route path="/pacientes/:id" element={<PacienteDetalhe />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
