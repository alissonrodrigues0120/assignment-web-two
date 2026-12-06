import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Clock, Plus, Search, X } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import Badge from '../../compartilhado/components/Badge';
import PageHeader from '../../compartilhado/components/PageHeader';
import { PROFISSIONAIS, STATUS_AGENDAMENTO, TIPOS } from '../../compartilhado/data/mockData';
import { fmtDataHoraCurta, normalizar, toneDoStatus, toneDoTipo } from '../../compartilhado/utils/format';
import {
  INTERVALO,
  agruparPorDia,
  foiCancelado,
  isoLocal,
  montarDia,
  paraData,
  resumir,
  rotuloHora,
  type HorarioDoDia,
} from '../../compartilhado/utils/escala';
import AgendarHorario, { type HorarioEscolhido } from '../components/AgendarHorario';
import type { Agendamento, NovoAgendamento, Paciente } from '../../compartilhado/types';

type Periodo = 'dia' | 'todos';

const PERIODOS: { id: Periodo; rotulo: string }[] = [
  { id: 'dia', rotulo: 'Dia selecionado' },
  { id: 'todos', rotulo: 'Todos' },
];
const POR_PAGINA = 10;
const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

interface AgendamentoComPaciente extends Agendamento {
  paciente?: Paciente;
}

interface CelulaMes {
  iso: string;
  numero: number;
  expediente: boolean;
  disponivel: boolean;
}

const primeiroDoMes = (iso: string) => `${iso.slice(0, 8)}01`;
const primeiraMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function Agenda() {
  const { agendamentos, pacientes, addAgendamento } = useData();
  const navigate = useNavigate();

  const hojeIso = isoLocal(new Date());

  const [dia, setDia] = useState(hojeIso);
  const [mes, setMes] = useState(() => primeiroDoMes(hojeIso));
  const [periodo, setPeriodo] = useState<Periodo>('dia');
  const [busca, setBusca] = useState('');
  const [profissional, setProfissional] = useState('');
  const [tipo, setTipo] = useState('');
  const [status, setStatus] = useState('');
  const [pagina, setPagina] = useState(1);
  const [horarioEscolhido, setHorarioEscolhido] = useState<HorarioEscolhido | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const calendarioRef = useRef<HTMLElement>(null);

  const comPaciente = useMemo<AgendamentoComPaciente[]>(
    () =>
      agendamentos.map((a): AgendamentoComPaciente => ({
        ...a,
        paciente: pacientes.find((p) => p.id === a.pacienteId),
      })),
    [agendamentos, pacientes]
  );

  const porDia = useMemo(() => agruparPorDia(comPaciente), [comPaciente]);

  // Dia selecionado: horários, profissional de cada horário e situação de cada vaga.
  const diaMontado = useMemo(
    () => montarDia(dia, porDia.get(dia) ?? [], new Date()),
    [dia, porDia]
  );

  // O filtro de profissional também vale para os horários do dia.
  const horarios = useMemo<HorarioDoDia<AgendamentoComPaciente>[]>(
    () =>
      diaMontado.horarios
        .map((h) => ({ ...h, vagas: h.vagas.filter((v) => !profissional || v.profissional === profissional) }))
        .filter((h) => h.vagas.length > 0),
    [diaMontado, profissional]
  );
  const resumo = useMemo(() => resumir(horarios), [horarios]);

  const celulasMes = useMemo<(CelulaMes | null)[]>(() => {
    const primeiro = paraData(mes);
    const ano = primeiro.getFullYear();
    const m = primeiro.getMonth();
    const total = new Date(ano, m + 1, 0).getDate();
    const agora = new Date();
    const lista: (CelulaMes | null)[] = [];
    for (let i = 0; i < primeiro.getDay(); i++) lista.push(null);
    for (let numero = 1; numero <= total; numero++) {
      const iso = isoLocal(new Date(ano, m, numero));
      const r = resumir(montarDia(iso, porDia.get(iso) ?? [], agora).horarios);
      lista.push({ iso, numero, expediente: r.total > 0, disponivel: r.livres > 0 });
    }
    return lista;
  }, [mes, porDia]);

  const filtrados = useMemo<AgendamentoComPaciente[]>(() => {
    const q = normalizar(busca.trim());
    const base = periodo === 'todos' ? comPaciente : porDia.get(dia) ?? [];

    return base
      .filter((a) => {
        if (profissional && a.profissional !== profissional) return false;
        if (tipo && a.tipo !== tipo) return false;
        if (status && a.status !== status) return false;
        if (q && !normalizar(`${a.paciente?.nome ?? ''} ${a.paciente?.codigo ?? ''}`).includes(q)) return false;
        return true;
      })
      .sort((a, b) =>
        periodo === 'todos' ? b.dataHora.localeCompare(a.dataHora) : a.dataHora.localeCompare(b.dataHora)
      );
  }, [comPaciente, porDia, dia, periodo, busca, profissional, tipo, status]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const visiveis = filtrados.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA);

  const tituloMes = primeiraMaiuscula(
    paraData(mes).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  );
  const tituloDia = primeiraMaiuscula(
    paraData(dia).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  );

  const comReset =
    (setter: (valor: string) => void) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setter(e.target.value);
      setPagina(1);
    };

  const mudarMes = (passo: number) => {
    const d = paraData(mes);
    setMes(isoLocal(new Date(d.getFullYear(), d.getMonth() + passo, 1)));
  };

  const selecionarDia = (iso: string) => {
    setDia(iso);
    setPagina(1);
  };

  // Última checagem antes de gravar: o horário não pode ter sido ocupado nesse meio tempo.
  const confirmarAgendamento = (dados: NovoAgendamento): string | null => {
    if (!horarioEscolhido) return 'Escolha um horário.';
    const { dia: diaEscolhido, minutos, profissional: prof } = horarioEscolhido;

    const nesteHorario = (porDia.get(diaEscolhido) ?? []).filter((a) => {
      if (foiCancelado(a.status)) return false;
      const d = new Date(a.dataHora);
      const min = d.getHours() * 60 + d.getMinutes();
      return min >= minutos && min < minutos + INTERVALO;
    });
    if (nesteHorario.some((a) => a.profissional === prof)) {
      return 'Esse horário acabou de ser preenchido. Escolha outro.';
    }
    if (nesteHorario.some((a) => a.pacienteId === dados.pacienteId)) {
      return 'Esse paciente já tem um atendimento neste horário.';
    }

    addAgendamento(dados);
    const nome = pacientes.find((p) => p.id === dados.pacienteId)?.nome ?? 'Paciente';
    setAviso(`${nome} agendado(a) para ${rotuloHora(minutos)} com ${prof}.`);
    setHorarioEscolhido(null);
    return null;
  };

  const irParaHoje = () => {
    setMes(primeiroDoMes(hojeIso));
    selecionarDia(hojeIso);
  };

  return (
    <>
      <PageHeader
        eyebrow="Gerenciamento"
        title="Agenda"
        subtitle={`${filtrados.length} agendamento${filtrados.length === 1 ? '' : 's'} encontrado${filtrados.length === 1 ? '' : 's'}`}
        actions={
          <>
            <span className="pager-chip">Página {paginaAtual} de {totalPaginas}</span>
            <button
              className="btn btn--primary"
              onClick={() => {
                setAviso('Escolha um dia no calendário e clique em um horário livre para agendar.');
                calendarioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              <Plus size={16} /> Novo agendamento
            </button>
          </>
        }
      />

      {aviso && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#bfe5d6] bg-[#e3f5ee] px-4 py-3 text-sm text-[#12332c]"
        >
          <span>{aviso}</span>
          <button type="button" onClick={() => setAviso(null)} aria-label="Fechar aviso" className="rounded p-1 hover:bg-[#d3efe4]">
            <X size={16} />
          </button>
        </div>
      )}

      <section ref={calendarioRef} className="card scroll-mt-4" aria-label="Calendário e horários">
        <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[21rem_1fr]">
          {/* 1. Escolha o dia */}
          <div>
            <div className="flex items-center justify-between">
              <button className="btn btn--small" aria-label="Mês anterior" onClick={() => mudarMes(-1)}>
                <ChevronLeft size={16} />
              </button>
              <h2 className="text-base font-semibold text-[#124d42]">{tituloMes}</h2>
              <button className="btn btn--small" aria-label="Próximo mês" onClick={() => mudarMes(1)}>
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-7 text-center text-xs font-medium text-[#3f6358]" aria-hidden="true">
              {SEMANA.map((s, i) => <span key={i}>{s}</span>)}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-y-1">
              {celulasMes.map((c, i) => {
                if (c === null) return <div key={`vazio-${i}`} />;
                const selecionado = c.iso === dia;
                const ehHoje = c.iso === hojeIso;
                const nomeDia = paraData(c.iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
                const situacao = !c.expediente
                  ? 'sem expediente'
                  : c.disponivel
                    ? 'há horários livres'
                    : 'sem horários livres';
                return (
                  <button
                    key={c.iso}
                    type="button"
                    onClick={() => selecionarDia(c.iso)}
                    aria-pressed={selecionado}
                    aria-current={ehHoje ? 'date' : undefined}
                    aria-label={`${nomeDia}, ${situacao}`}
                    className={`relative mx-auto flex h-10 w-10 items-center justify-center rounded-full text-sm transition ${
                      selecionado
                        ? 'bg-[#124d42] font-semibold text-white'
                        : c.expediente
                          ? 'text-[#12332c] hover:bg-[#e3f5ee]'
                          : 'text-[#9bb3aa] line-through hover:bg-[#f3f8f6]'
                    } ${ehHoje && !selecionado ? 'ring-1 ring-[#2bb08a]' : ''}`}
                  >
                    {c.numero}
                    {c.expediente && (
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-1 h-1 w-1 rounded-full ${
                          selecionado ? 'bg-white' : c.disponivel ? 'bg-[#2bb08a]' : 'bg-[#b6c4be]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#e3efe9] pt-3 text-xs text-[#3f6358]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#2bb08a]" /> Com horário livre
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#b6c4be]" /> Lotado ou encerrado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#9bb3aa] line-through">00</span> Sem expediente
              </span>
            </div>
            <button className="btn btn--small mt-3" onClick={irParaHoje}>Ir para hoje</button>
          </div>

          {/* 2. Escolha o horário (o profissional é o do horário) */}
          <div>
            <h2 className="text-base font-semibold text-[#124d42]">{tituloDia}</h2>
            {horarios.length > 0 ? (
              <p className="text-sm text-[#3f6358]">
                {resumo.ocupados} de {resumo.total} horários preenchidos · {resumo.livres} livres
                {resumo.faltas > 0 && ` · ${resumo.faltas} falta${resumo.faltas === 1 ? '' : 's'}`}
              </p>
            ) : (
              <p className="text-sm text-[#3f6358]">
                {profissional && diaMontado.horarios.length > 0
                  ? 'Esse profissional não atende neste dia.'
                  : 'Sem expediente neste dia.'}
              </p>
            )}

            {horarios.length > 0 && (
              <>
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {horarios.map((h) => {
                    const indisponivel = h.vagas.every((v) => v.situacao === 'passado');
                    const unica = h.vagas.length === 1 ? h.vagas[0] : null;
                    const tom =
                      unica?.situacao === 'ocupado'
                        ? 'border-[#bfe5d6] bg-[#e3f5ee]'
                        : unica?.situacao === 'falta'
                          ? 'border-red-200 bg-red-50'
                          : indisponivel
                            ? 'border-[#e3efe9] bg-[#f8faf9]'
                            : 'border-[#cfe0da] bg-white';
                    return (
                      <li key={h.minutos} className={`rounded-xl border px-4 py-3 ${tom}`}>
                        <div className="flex items-center gap-2">
                          <Clock size={15} className={indisponivel ? 'text-[#b6c4be]' : 'text-[#3f6358]'} aria-hidden="true" />
                          <span
                            className={`font-semibold ${
                              indisponivel ? 'text-[#9bb3aa] line-through' : 'text-[#12332c]'
                            }`}
                          >
                            {h.rotulo}
                          </span>
                        </div>
                        <div className="mt-1.5 space-y-1.5">
                          {h.vagas.map((v) => {
                            const a = v.agendamentos[0];
                            return (
                              <div key={v.profissional} className="text-xs">
                                <p className={v.situacao === 'passado' ? 'text-[#9bb3aa]' : 'text-[#3f6358]'}>
                                  {v.profissional}
                                </p>
                                {a ? (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/pacientes/${a.pacienteId}`)}
                                    className={`mt-0.5 block max-w-full truncate text-left text-sm font-medium hover:underline ${
                                      v.situacao === 'falta' ? 'text-red-800' : 'text-[#12332c]'
                                    }`}
                                    title={`${a.paciente?.nome ?? '—'} · ${a.tipo} · ${a.status}`}
                                  >
                                    {a.paciente?.nome ?? '—'}
                                    {v.situacao === 'falta' && ' · Faltou'}
                                    {v.agendamentos.length > 1 && ` (+${v.agendamentos.length - 1})`}
                                  </button>
                                ) : v.situacao === 'passado' ? (
                                  <p className="mt-0.5 text-[#9bb3aa]">Indisponível</p>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAviso(null);
                                      setHorarioEscolhido({ dia, minutos: h.minutos, profissional: v.profissional });
                                    }}
                                    aria-label={`Agendar ${h.rotulo} com ${v.profissional}`}
                                    className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-[#2b8a6c] hover:underline"
                                  >
                                    <Plus size={13} aria-hidden="true" /> Livre · agendar
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-xs text-[#3f6358]">
                  Cancelamentos liberam o horário; faltas não: o horário continua ocupado.
                  {diaMontado.foraDaEscala > 0 &&
                    ` ${diaMontado.foraDaEscala} agendamento${diaMontado.foraDaEscala === 1 ? '' : 's'} fora da escala (veja na lista abaixo).`}
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="card filters">
        <div className="segmented" role="tablist" aria-label="Lista de agendamentos">
          {PERIODOS.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={periodo === p.id}
              className={periodo === p.id ? 'is-active' : ''}
              onClick={() => { setPeriodo(p.id); setPagina(1); }}
            >
              {p.rotulo}
            </button>
          ))}
        </div>

        <label className="search search--grow">
          <Search size={16} />
          <input
            placeholder="Buscar paciente ou código"
            value={busca}
            onChange={comReset(setBusca)}
          />
        </label>

        <select aria-label="Profissional" value={profissional} onChange={comReset(setProfissional)}>
          <option value="">Todos os profissionais</option>
          {PROFISSIONAIS.map((p) => <option key={p.id}>{p.nome}</option>)}
        </select>
        <select aria-label="Tipo de atendimento" value={tipo} onChange={comReset(setTipo)}>
          <option value="">Todos os tipos</option>
          {TIPOS.map((t) => <option key={t.id}>{t.id}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={comReset(setStatus)}>
          <option value="">Todos os status</option>
          {STATUS_AGENDAMENTO.map((s) => <option key={s}>{s}</option>)}
        </select>
      </section>

      <section className="card table-card">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Data / Hora</th>
                <th>Profissional</th>
                <th>Sala</th>
                <th>Tipo</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty">Nenhum agendamento com esses filtros.</td>
                </tr>
              ) : (
                visiveis.map((a) => (
                  <tr key={a.id} onClick={() => navigate(`/pacientes/${a.pacienteId}`)} className="is-clickable">
                    <td>
                      <strong>{a.paciente?.nome ?? '—'}</strong>
                      <span className="table__sub">{a.paciente?.codigo}</span>
                    </td>
                    <td className="mono">{fmtDataHoraCurta(a.dataHora)}</td>
                    <td>{a.profissional}</td>
                    <td>{a.sala}</td>
                    <td><Badge tone={toneDoTipo(a.tipo)}>{a.tipo}</Badge></td>
                    <td><Badge tone={toneDoStatus(a.status)}>{a.status}</Badge></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPaginas > 1 && (
          <footer className="table-footer">
            <button className="btn btn--small" disabled={paginaAtual === 1} onClick={() => setPagina(paginaAtual - 1)}>
              Anterior
            </button>
            <button className="btn btn--small" disabled={paginaAtual === totalPaginas} onClick={() => setPagina(paginaAtual + 1)}>
              Próxima
            </button>
          </footer>
        )}
      </section>

      {horarioEscolhido && (
        <AgendarHorario
          horario={horarioEscolhido}
          onFechar={() => setHorarioEscolhido(null)}
          onSalvar={confirmarAgendamento}
        />
      )}
    </>
  );
}