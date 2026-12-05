import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ApiError,
  listarAgendamentos,
  criarAgendamento,
  atualizarStatusAgendamento,
  listarPacientes,
  listarProfissionais,
  type Agendamento,
  type PacienteCard,
  type ProfissionalLista,
  type StatusAgendamento,
} from '../lib/api';

const STATUS: StatusAgendamento[] = [
  'agendado',
  'confirmado',
  'realizado',
  'faltou',
  'remarcado',
  'cancelado',
];

export default function Agendamentos() {
  const nav = useNavigate();
  const [lista, setLista] = useState<Agendamento[]>([]);
  const [total, setTotal] = useState(0);
  const [filtroStatus, setFiltroStatus] = useState<StatusAgendamento | ''>('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [pacienteId, setPacienteId] = useState('');
  const [profissionalId, setProfissionalId] = useState('');
  const [tipoId, setTipoId] = useState('');
  const [dataHora, setDataHora] = useState('');
  const [pacientes, setPacientes] = useState<PacienteCard[]>([]);
  const [profissionais, setProfissionais] = useState<ProfissionalLista[]>([]);

  // Centraliza o tratamento de erro: 401 volta para o login.
  const tratarErro = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        nav('/login', { replace: true });
        return;
      }
      setErro(err instanceof ApiError ? err.message : 'Não consegui conectar à API.');
    },
    [nav]
  );

  const carregar = useCallback(async () => {
    setErro('');
    setCarregando(true);
    try {
      const r = await listarAgendamentos({
        status: filtroStatus || undefined,
        take: 50,
      });
      setLista(r.agendamentos);
      setTotal(r.total);
    } catch (err) {
      tratarErro(err);
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus, tratarErro]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Opções dos selects: pacientes e só os profissionais que atendem.
  useEffect(() => {
    let ativo = true;
    Promise.all([listarPacientes(), listarProfissionais()])
      .then(([ps, prof]) => {
        if (!ativo) return;
        setPacientes(ps);
        setProfissionais(prof.filter((p) => p.funcao.atende));
      })
      .catch((err) => {
        if (ativo) tratarErro(err);
      });
    return () => {
      ativo = false;
    };
  }, [tratarErro]);

  async function criar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setSalvando(true);
    try {
      await criarAgendamento({
        pacienteId: pacienteId.trim(),
        profissionalId: profissionalId.trim(),
        tipoId: Number(tipoId),
        dataHora: new Date(dataHora).toISOString(), // datetime-local -> ISO
      });
      setPacienteId('');
      setProfissionalId('');
      setTipoId('');
      setDataHora('');
      await carregar();
    } catch (err) {
      // O 409 de conflito de horário cai aqui com a mensagem do back.
      tratarErro(err);
    } finally {
      setSalvando(false);
    }
  }

  async function mudarStatus(a: Agendamento, status: StatusAgendamento) {
    setErro('');
    try {
      const motivoFalta =
        status === 'faltou'
          ? window.prompt('Motivo da falta (opcional):')?.trim() || undefined
          : undefined;
      await atualizarStatusAgendamento(a.id, { status, motivoFalta });
      await carregar();
    } catch (err) {
      tratarErro(err);
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <h1 className="font-serif text-3xl font-semibold text-[#124d42]">Agendamentos</h1>

      {erro && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {erro}
        </div>
      )}

      <form onSubmit={criar} className="grid gap-3 sm:grid-cols-2">
        <select
          required
          aria-label="Paciente"
          value={pacienteId}
          onChange={(e) => setPacienteId(e.target.value)}
          className="rounded-lg border px-3 py-2"
        >
          <option value="" disabled>
            Paciente
          </option>
          {pacientes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome} ({p.numeroProntuario})
            </option>
          ))}
        </select>
        <select
          required
          aria-label="Profissional"
          value={profissionalId}
          onChange={(e) => setProfissionalId(e.target.value)}
          className="rounded-lg border px-3 py-2"
        >
          <option value="" disabled>
            Profissional
          </option>
          {profissionais.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome} · {p.funcao.nome}
            </option>
          ))}
        </select>
        <input
          required
          type="number"
          min={1}
          placeholder="ID do tipo de atendimento"
          value={tipoId}
          onChange={(e) => setTipoId(e.target.value)}
          className="rounded-lg border px-3 py-2"
        />
        <input
          required
          type="datetime-local"
          value={dataHora}
          onChange={(e) => setDataHora(e.target.value)}
          className="rounded-lg border px-3 py-2"
        />
        <button
          disabled={salvando}
          className="rounded-lg bg-[#124d42] py-2.5 text-sm font-medium text-white disabled:opacity-60 sm:col-span-2"
        >
          {salvando ? 'Agendando…' : 'Agendar'}
        </button>
      </form>

      <select
        value={filtroStatus}
        onChange={(e) => setFiltroStatus(e.target.value as StatusAgendamento | '')}
        className="rounded-lg border px-3 py-2"
      >
        <option value="">Todos os status</option>
        {STATUS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      {carregando ? (
        <p>Carregando…</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">{total} agendamento(s)</p>
          {lista.length === 0 && (
            <p className="text-sm text-gray-600">Nenhum agendamento encontrado.</p>
          )}
          <ul className="space-y-2">
            {lista.map((a) => (
              <li key={a.id} className="rounded-lg border p-3 text-sm">
                <div className="font-medium">
                  {a.paciente.nome} · {a.tipo.nome} ({a.tipo.duracaoMin} min)
                </div>
                <div>
                  {new Date(a.dataHora).toLocaleString('pt-BR')} · {a.profissional.nome} ·{' '}
                  <strong>{a.status}</strong>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(['confirmado', 'realizado', 'faltou', 'cancelado'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => mudarStatus(a, s)}
                      disabled={a.status === s}
                      className="rounded border px-2 py-1 disabled:opacity-40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}