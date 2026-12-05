import type { ReactNode } from 'react';
import Sidebar from './Sidebar';
import NovoAgendamentoModal from './NovoAgendamentoModal';
import { useData } from '../context/DataContext';

export default function Layout({ children }: { children: ReactNode }) {
  const { modal, fecharModal } = useData();

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-main">
        {children}
      </main>

      {modal?.tipo === 'agendamento' && (
        <NovoAgendamentoModal
          pacienteIdInicial={modal.pacienteId}
          remarcaDeId={modal.remarcaDeId}
          onClose={fecharModal}
        />
      )}
    </div>
  );
}
