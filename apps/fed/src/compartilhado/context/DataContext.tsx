import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  AGENDAMENTOS_INICIAIS,
  HOJE,
  PACIENTES_INICIAIS,
  USUARIOS,
} from '../data/mockData';
import { paraInputDateTime } from '../utils/format';
import type {
  Agendamento,
  Evolucao,
  ModalState,
  NovaAvaliacao,
  NovoAgendamento,
  NovoPaciente,
  OpcoesAgendamento,
  Paciente,
  PerfilId,
  Usuario,
  Avaliacao,
} from '../types';

interface DataContextValue {
  hoje: Date;
  usuario: Usuario;
  perfis: Usuario[];
  perfilId: PerfilId;
  setPerfilId: (id: PerfilId) => void;
  registrarAvaliacao: (pacienteId: string, dados: NovaAvaliacao) => void;
  registrarEvolucao: (pacienteId: string, texto: string) => void;
  pacientes: Paciente[];
  agendamentos: Agendamento[];
  modal: ModalState;
  abrirAgendamento: (opcoes?: OpcoesAgendamento) => void;
  abrirCadastro: () => void;
  fecharModal: () => void;
  addAgendamento: (dados: NovoAgendamento) => Agendamento;
  addPaciente: (dados: NovoPaciente) => Paciente;
  restaurarExemplo: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [pacientes, setPacientes] = useState<Paciente[]>(PACIENTES_INICIAIS);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>(AGENDAMENTOS_INICIAIS);
  // { tipo: 'agendamento', pacienteId?, remarcaDeId? } | { tipo: 'paciente' } | null
  const [modal, setModal] = useState<ModalState>(null);
  // Perfil de demonstração: troque por usuário vindo da autenticação
  const [perfilId, setPerfilId] = useState<PerfilId>('psicologia');
  const usuario = USUARIOS[perfilId];

  const abrirAgendamento = useCallback(
    (opcoes: OpcoesAgendamento = {}) => setModal({ tipo: 'agendamento', ...opcoes }),
    []
  );
  const abrirCadastro = useCallback(() => setModal({ tipo: 'paciente' }), []);
  const fecharModal = useCallback(() => setModal(null), []);

  const addAgendamento = useCallback((dados: NovoAgendamento): Agendamento => {
    const { remarcaDeId, ...resto } = dados;
    const novo: Agendamento = { id: `a${Date.now()}`, status: 'Agendado', ...resto };
    setAgendamentos((lista) => [
      ...lista.map((a) => (a.id === remarcaDeId ? { ...a, remarcada: true } : a)),
      novo,
    ]);
    return novo;
  }, []);

  const addPaciente = useCallback(
    (dados: NovoPaciente): Paciente => {
      const maior = Math.max(...pacientes.map((p) => Number(p.codigo.split('-')[1])));
      const criado: Paciente = {
        id: `p${maior + 1}`,
        codigo: `CAPS-${maior + 1}`,
        pts: 'Acolhimento inicial e definição do plano terapêutico.',
        medicacoes: [],
        avaliacoes: [],
        ...dados,
      };
      setPacientes((lista) => [...lista, criado]);
      return criado;
    },
    [pacientes]
  );

  // Situação atual + observação. Data e hora são gravadas automaticamente.
  const registrarAvaliacao = useCallback(
    (pacienteId: string, { situacao, texto }: NovaAvaliacao): void => {
      const nova: Avaliacao = {
        id: `av${Date.now()}`,
        dataHora: paraInputDateTime(new Date()),
        profissional: usuario.nome,
        situacao,
        texto,
      };
      setPacientes((lista) =>
        lista.map((p) =>
          p.id === pacienteId ? { ...p, situacao, avaliacoes: [nova, ...p.avaliacoes] } : p
        )
      );
    },
    [usuario.nome]
  );

  // Folha de evolução: registro com dia e hora automáticos, sem edição posterior.
  const registrarEvolucao = useCallback(
    (pacienteId: string, texto: string): void => {
      const nova: Evolucao = {
        id: `ev${Date.now()}`,
        dataHora: paraInputDateTime(new Date()),
        profissional: usuario.nome,
        texto,
      };
      setPacientes((lista) =>
        lista.map((p) =>
          p.id === pacienteId ? { ...p, evolucoes: [nova, ...(p.evolucoes ?? [])] } : p
        )
      );
    },
    [usuario.nome]
  );

  const restaurarExemplo = useCallback((): void => {
    setPacientes(PACIENTES_INICIAIS);
    setAgendamentos(AGENDAMENTOS_INICIAIS);
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      hoje: HOJE,
      usuario,
      perfis: Object.values(USUARIOS),
      perfilId,
      setPerfilId,
      registrarAvaliacao,
      registrarEvolucao,
      pacientes,
      agendamentos,
      modal,
      abrirAgendamento,
      abrirCadastro,
      fecharModal,
      addAgendamento,
      addPaciente,
      restaurarExemplo,
    }),
    [usuario, perfilId, registrarAvaliacao, registrarEvolucao, pacientes, agendamentos, modal, abrirAgendamento, abrirCadastro, fecharModal, addAgendamento, addPaciente, restaurarExemplo]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = (): DataContextValue => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve ser usado dentro de <DataProvider>');
  return ctx;
};
