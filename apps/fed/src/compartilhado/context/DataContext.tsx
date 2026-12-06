import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiError,
  atualizarStatusAgendamento,
  carregarPacientes,
  criarAgendamento,
  listarAgendamentos,
  listarProfissionais,
  listarTiposAtendimento,
  sessao,
  type PacienteCard,
  type Profissional,
  type ProfissionalCadastro,
  type TipoAtendimentoApi,
} from '../../lib/api';
import { normalizar, somarDias } from '../utils/format';
import type {
  Agendamento,
  ModalState,
  NovaAvaliacao,
  NovoAgendamento,
  OpcoesAgendamento,
  PerfilId,
  Usuario,
} from '../types';

// Janela de agendamentos carregada para a agenda e os painéis.
const DIAS_ANTES = 60;
const DIAS_DEPOIS = 180;

interface DataContextValue {
  hoje: Date;
  usuario: Usuario;
  perfilId: PerfilId;
  registrarAvaliacao: (pacienteId: string, dados: NovaAvaliacao) => void;
  registrarEvolucao: (pacienteId: string, texto: string) => void;
  pacientes: PacienteCard[];
  carregandoPacientes: boolean;
  /** Agendamentos de DIAS_ANTES dias atrás até DIAS_DEPOIS dias à frente. */
  agendamentos: Agendamento[];
  /** Profissionais que atendem, com a escala semanal. */
  profissionaisAgenda: ProfissionalCadastro[];
  tiposAtendimento: TipoAtendimentoApi[];
  carregandoAgenda: boolean;
  erroAgenda: string | null;
  modal: ModalState;
  abrirAgendamento: (opcoes?: OpcoesAgendamento) => void;
  fecharModal: () => void;
  /** Grava na API; lança ApiError (ex.: 409 conflito) para a tela mostrar. */
  addAgendamento: (dados: NovoAgendamento) => Promise<Agendamento>;
  recarregarPacientes: () => void;
  recarregarAgenda: () => void;
  /** Chamar logo após o login: lê o profissional salvo e carrega os dados. */
  iniciarSessao: () => void;
  /** Logout: apaga o token e limpa da memória os dados do usuário anterior. */
  encerrarSessao: () => void;
}

function perfilParaModulo(prof: Profissional): PerfilId {
  if (prof.perfil === 'recepcao' || prof.perfil === 'admin') return 'recepcao';
  // Técnico/coordenação: o módulo segue a função (psiquiatra -> psiquiatria).
  return normalizar(prof.funcao ?? '').includes('psiquiatr') ? 'psiquiatria' : 'psicologia';
}

function profissionalParaUsuario(prof: Profissional): Usuario {
  const primeiroNome = prof.nome.split(' ')[0];
  return {
    id: perfilParaModulo(prof),
    profissionalId: String(prof.id),
    perfilAcesso: prof.perfil,
    nome: prof.nome,
    primeiroNome,
    papel: prof.funcao,
    inicial: primeiroNome[0]?.toUpperCase() ?? '?',
  };
}

const USUARIO_VAZIO: Usuario = {
  id: 'recepcao',
  profissionalId: '',
  perfilAcesso: '',
  nome: '',
  primeiroNome: '',
  papel: '',
  inicial: '?',
};

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [pacientes, setPacientes] = useState<PacienteCard[]>([]);
  const [carregandoPacientes, setCarregandoPacientes] = useState(true);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [profissionaisAgenda, setProfissionaisAgenda] = useState<ProfissionalCadastro[]>([]);
  const [tiposAtendimento, setTiposAtendimento] = useState<TipoAtendimentoApi[]>([]);
  const [carregandoAgenda, setCarregandoAgenda] = useState(true);
  const [erroAgenda, setErroAgenda] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);

  // O provider é montado uma única vez (inclusive na tela de login), então o
  // profissional precisa ser estado: muda no login e no logout sem F5.
  const [prof, setProf] = useState<Profissional | null>(() => sessao.profissional());

  // Cada carga guarda o número da sessão e da própria requisição; respostas
  // atrasadas (de antes do logout, ou de uma recarga mais antiga) são descartadas.
  const sessaoAtual = useRef(0);
  const ultimaCarga = useRef({ pacientes: 0, agenda: 0 });

  const recarregarPacientes = useCallback(() => {
    const s = sessaoAtual.current;
    const n = ++ultimaCarga.current.pacientes;
    const valida = () => s === sessaoAtual.current && n === ultimaCarga.current.pacientes;
    if (!sessao.token()) {
      setPacientes([]);
      setCarregandoPacientes(false);
      return;
    }
    setCarregandoPacientes(true);
    carregarPacientes()
      .then((lista) => {
        if (valida()) setPacientes(lista);
      })
      .catch((err: unknown) => {
        if (!valida()) return;
        console.error('[DataContext] Falha ao carregar pacientes', err);
        setPacientes([]);
      })
      .finally(() => {
        if (valida()) setCarregandoPacientes(false);
      });
  }, []);

  const recarregarAgenda = useCallback(() => {
    const s = sessaoAtual.current;
    const n = ++ultimaCarga.current.agenda;
    const valida = () => s === sessaoAtual.current && n === ultimaCarga.current.agenda;
    if (!sessao.token()) {
      setCarregandoAgenda(false);
      return;
    }
    const hoje = new Date();
    setCarregandoAgenda(true);
    setErroAgenda(null);
    Promise.all([
      listarAgendamentos({
        dataInicio: somarDias(hoje, -DIAS_ANTES).toISOString(),
        dataFim: somarDias(hoje, DIAS_DEPOIS).toISOString(),
      }),
      listarProfissionais({ atende: true }),
      listarTiposAtendimento(),
    ])
      .then(([lista, profissionais, tipos]) => {
        if (!valida()) return;
        setAgendamentos(lista);
        setProfissionaisAgenda(profissionais);
        setTiposAtendimento(tipos);
      })
      .catch((err: unknown) => {
        if (!valida()) return;
        console.error('[DataContext] Falha ao carregar a agenda', err);
        setErroAgenda(err instanceof ApiError ? err.message : 'Não foi possível carregar a agenda.');
      })
      .finally(() => {
        if (valida()) setCarregandoAgenda(false);
      });
  }, []);

  // Na abertura do site só carrega se já houver sessão salva.
  useEffect(() => {
    recarregarPacientes();
    recarregarAgenda();
  }, [recarregarPacientes, recarregarAgenda]);

  const iniciarSessao = useCallback(() => {
    setProf(sessao.profissional());
    recarregarPacientes();
    recarregarAgenda();
  }, [recarregarPacientes, recarregarAgenda]);

  const limparDados = useCallback(() => {
    sessaoAtual.current++;
    setProf(null);
    setPacientes([]);
    setCarregandoPacientes(false);
    setAgendamentos([]);
    setProfissionaisAgenda([]);
    setTiposAtendimento([]);
    setCarregandoAgenda(false);
    setErroAgenda(null);
    setModal(null);
  }, []);

  const encerrarSessao = useCallback(() => {
    sessao.limpar();
    limparDados();
  }, [limparDados]);

  // Token expirado/inválido (401 em qualquer chamada): o api.ts já apagou o
  // token; aqui limpamos o que ficou em memória.
  useEffect(() => {
    window.addEventListener('caps:sessao-expirada', limparDados);
    return () => window.removeEventListener('caps:sessao-expirada', limparDados);
  }, [limparDados]);

  const perfilId: PerfilId = prof ? perfilParaModulo(prof) : 'recepcao';
  const usuario = useMemo(
    () => (prof ? profissionalParaUsuario(prof) : USUARIO_VAZIO),
    [prof]
  );

  const abrirAgendamento = useCallback(
    (opcoes: OpcoesAgendamento = {}) => setModal({ tipo: 'agendamento', ...opcoes }),
    []
  );
  const fecharModal = useCallback(() => setModal(null), []);

  const addAgendamento = useCallback(async (dados: NovoAgendamento): Promise<Agendamento> => {
    const { remarcaDeId, ...resto } = dados;
    const novo = await criarAgendamento(resto);
    // Remarcação de falta: a falta original passa a "remarcado" e sai da lista de pendências.
    const antigo = remarcaDeId
      ? await atualizarStatusAgendamento(remarcaDeId, 'remarcado').catch((err: unknown) => {
          console.error('[DataContext] Agendado, mas não foi possível marcar a falta como remarcada', err);
          return null;
        })
      : null;
    setAgendamentos((lista) => [
      ...lista.map((a) => (antigo && a.id === antigo.id ? antigo : a)),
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
      profissionaisAgenda,
      tiposAtendimento,
      carregandoAgenda,
      erroAgenda,
      modal,
      abrirAgendamento,
      fecharModal,
      addAgendamento,
      recarregarPacientes,
      recarregarAgenda,
      iniciarSessao,
      encerrarSessao,
    }),
    [usuario, perfilId, registrarAvaliacao, registrarEvolucao, pacientes, carregandoPacientes, agendamentos, profissionaisAgenda, tiposAtendimento, carregandoAgenda, erroAgenda, modal, abrirAgendamento, fecharModal, addAgendamento, recarregarPacientes, recarregarAgenda, iniciarSessao, encerrarSessao]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = (): DataContextValue => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData deve ser usado dentro de <DataProvider>');
  return ctx;
};
