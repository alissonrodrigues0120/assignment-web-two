import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AGENDAMENTOS_INICIAIS } from '../data/mockData';
import { carregarPacientes, sessao, type PacienteCard, type Profissional } from '../../lib/api';
import type {
  Agendamento,
  ModalState,
  NovaAvaliacao,
  NovoAgendamento,
  OpcoesAgendamento,
  PerfilId,
  Usuario,
} from '../types';

interface DataContextValue {
  hoje: Date;
  usuario: Usuario;
  perfilId: PerfilId;
  registrarAvaliacao: (pacienteId: string, dados: NovaAvaliacao) => void;
  registrarEvolucao: (pacienteId: string, texto: string) => void;
  pacientes: PacienteCard[];
  carregandoPacientes: boolean;
  agendamentos: Agendamento[];
  modal: ModalState;
  abrirAgendamento: (opcoes?: OpcoesAgendamento) => void;
  abrirCadastro: () => void;
  fecharModal: () => void;
  addAgendamento: (dados: NovoAgendamento) => Agendamento;
  recarregarPacientes: () => void;
  restaurarExemplo: () => void;
}

function perfilParaModulo(perfil: string): PerfilId {
  if (perfil === 'recepcao' || perfil === 'admin') return 'recepcao';
  return 'psicologia'; // tecnico e coordenacao
}

function profissionalParaUsuario(prof: Profissional): Usuario {
  const primeiroNome = prof.nome.split(' ')[0];
  return {
    id: perfilParaModulo(prof.perfil),
    nome: prof.nome,
    primeiroNome,
    papel: prof.funcao,
    inicial: primeiroNome[0]?.toUpperCase() ?? '?',
  };
}

const USUARIO_VAZIO: Usuario = {
  id: 'recepcao',
  nome: '',
  primeiroNome: '',
  papel: '',
  inicial: '?',
};

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [pacientes, setPacientes] = useState<PacienteCard[]>([]);
  const [carregandoPacientes, setCarregandoPacientes] = useState(true);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>(AGENDAMENTOS_INICIAIS);
  const [modal, setModal] = useState<ModalState>(null);

  const recarregarPacientes = useCallback(() => {
    setCarregandoPacientes(true);
    carregarPacientes()
      .then(setPacientes)
      .finally(() => setCarregandoPacientes(false));
  }, []);

  useEffect(() => { recarregarPacientes(); }, [recarregarPacientes]);
  const [prof] = useState(() => sessao.profissional());
  const perfilId: PerfilId = prof ? perfilParaModulo(prof.perfil) : 'recepcao';
  const usuario = useMemo(
    () => (prof ? profissionalParaUsuario(prof) : USUARIO_VAZIO),
    [prof]
  );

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

  // Substituídas por chamadas à API no Passo 4 (PacienteDetalhe com dados reais).
  const registrarAvaliacao = useCallback(
    (_pacienteId: string, _dados: NovaAvaliacao): void => {},
    []
  );

  const registrarEvolucao = useCallback(
    (_pacienteId: string, _texto: string): void => {},
    []
  );

  const restaurarExemplo = useCallback((): void => {
    setAgendamentos(AGENDAMENTOS_INICIAIS);
  }, []);

  const value = useMemo<DataContextValue>(
    () => ({
      hoje: new Date(),
      usuario,
      perfilId,
      registrarAvaliacao,
      registrarEvolucao,
      pacientes,
      carregandoPacientes,
      agendamentos,
      modal,
      abrirAgendamento,
      abrirCadastro,
      fecharModal,
      addAgendamento,
      recarregarPacientes,
      restaurarExemplo,
    }),
    [usuario, perfilId, registrarAvaliacao, registrarEvolucao, pacientes, carregandoPacientes, agendamentos, modal, abrirAgendamento, abrirCadastro, fecharModal, addAgendamento, recarregarPacientes, restaurarExemplo]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = (): DataContextValue => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve ser usado dentro de <DataProvider>');
  return ctx;
};
