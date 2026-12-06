import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import { buscarHorarios, ApiError } from '../../lib/api';
import { normalizar } from '../../compartilhado/utils/format';
import { instanteDe, paraData, rotuloHora } from '../../compartilhado/utils/escala';
import type { NovoAgendamento } from '../../compartilhado/types';

export interface HorarioEscolhido {
  /** Dia no formato AAAA-MM-DD. */
  dia: string;
  /** Minutos desde a meia-noite (ex.: 9h = 540). */
  minutos: number;
  profissionalId: string;
  /** Nome, para exibição. */
  profissional: string;
}

interface Props {
  horario: HorarioEscolhido;
  onFechar: () => void;
  /** Devolve uma mensagem de erro, ou null quando o agendamento foi salvo. */
  onSalvar: (dados: NovoAgendamento) => Promise<string | null>;
}

// Resultado da checagem na API: o tipo escolhido cabe neste horário?
type Encaixe =
  | { estado: 'ocioso' }
  | { estado: 'verificando' }
  | { estado: 'ok' }
  | { estado: 'nao_cabe'; mensagem: string };

const entrada =
  'w-full rounded-lg border border-[#cfe0da] bg-white px-3 py-2 text-sm text-[#12332c] outline-none transition placeholder:text-[#8aa59c] focus:border-[#2bb08a] focus:ring-2 focus:ring-[#2bb08a]/25 aria-[invalid=true]:border-red-400';

const primeiraMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function AgendarHorario({ horario, onFechar, onSalvar }: Props) {
  const { pacientes, agendamentos, profissionaisAgenda, tiposAtendimento } = useData();

  const profissional = profissionaisAgenda.find((p) => p.id === horario.profissionalId);

  // Só os tipos que a função deste profissional realiza (sem função = qualquer um).
  const tipos = useMemo(
    () =>
      tiposAtendimento.filter(
        (t) => t.funcaoId === null || t.funcaoId === profissional?.funcao.id
      ),
    [tiposAtendimento, profissional]
  );

  // Sugere a sala que esse profissional usou por último.
  const salaSugerida = useMemo(() => {
    const dele = agendamentos
      .filter((a) => a.profissionalId === horario.profissionalId && a.sala)
      .sort((a, b) => b.dataHora.localeCompare(a.dataHora));
    return dele[0]?.sala ?? '';
  }, [agendamentos, horario.profissionalId]);

  const [busca, setBusca] = useState('');
  const [pacienteId, setPacienteId] = useState('');
  const [tipoId, setTipoId] = useState('');
  const [sala, setSala] = useState(salaSugerida);
  const [doc, setDoc] = useState('');
  const [obs, setObs] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [encaixe, setEncaixe] = useState<Encaixe>({ estado: 'ocioso' });
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [onFechar]);

  const tipo = tipos.find((t) => String(t.id) === tipoId);

  // Ao escolher o tipo, pergunta à API se o atendimento inteiro (com a duração
  // do tipo) cabe neste horário, na escala e sem conflito.
  useEffect(() => {
    if (!tipo) {
      setEncaixe({ estado: 'ocioso' });
      return;
    }
    let ativo = true;
    setEncaixe({ estado: 'verificando' });
    buscarHorarios({ data: horario.dia, tipoId: tipo.id, profissionalId: horario.profissionalId })
      .then((grade) => {
        if (!ativo) return;
        const vaga = grade.horarios
          .find((h) => h.hora === rotuloHora(horario.minutos))
          ?.profissionais.find((p) => p.id === horario.profissionalId);
        if (vaga?.disponivel) setEncaixe({ estado: 'ok' });
        else
          setEncaixe({
            estado: 'nao_cabe',
            mensagem: vaga
              ? `${tipo.nome} (${tipo.duracaoMin} min) conflita com outro atendimento de ${horario.profissional}.`
              : `${tipo.nome} dura ${tipo.duracaoMin} min e não cabe na escala de ${horario.profissional} a partir das ${rotuloHora(horario.minutos)}.`,
          });
      })
      .catch(() => {
        // Sem a checagem prévia, a API ainda valida ao salvar.
        if (ativo) setEncaixe({ estado: 'ok' });
      });
    return () => {
      ativo = false;
    };
  }, [tipo, horario.dia, horario.minutos, horario.profissionalId, horario.profissional]);

  const salas = useMemo(
    () => Array.from(new Set(agendamentos.map((a) => a.sala).filter(Boolean))),
    [agendamentos]
  );

  const selecionado = pacientes.find((p) => p.id === pacienteId);
  const resultados = useMemo(() => {
    const q = normalizar(busca.trim());
    return pacientes
      .filter((p) => !q || normalizar(`${p.nome} ${p.numeroProntuario ?? ''}`).includes(q))
      .slice(0, 8);
  }, [pacientes, busca]);

  // Consulta psiquiátrica só com encaminhamento.
  const exigeEncaminhamento = normalizar(tipo?.nome ?? '').includes('psiquiatr');

  const titulo = primeiraMaiuscula(
    paraData(horario.dia).toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  );

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    const novos: Record<string, string> = {};
    if (!pacienteId) novos.paciente = 'Escolha o paciente.';
    if (!tipo) novos.tipo = 'Escolha o tipo de atendimento.';
    if (!sala.trim()) novos.sala = 'Informe a sala.';
    if (exigeEncaminhamento && doc.trim().length < 3) {
      novos.doc = 'Consulta psiquiátrica exige o número do encaminhamento.';
    }
    setErros(novos);
    setErroGeral(null);
    if (Object.keys(novos).length > 0 || !tipo) return;
    if (encaixe.estado === 'nao_cabe') {
      setErroGeral(encaixe.mensagem);
      return;
    }

    // O banco não tem campo próprio para o nº do encaminhamento: vai na observação.
    const observacao = [exigeEncaminhamento && `Encaminhamento nº ${doc.trim()}`, obs.trim()]
      .filter(Boolean)
      .join(' · ');

    setEnviando(true);
    try {
      const erro = await onSalvar({
        pacienteId,
        profissionalId: horario.profissionalId,
        tipoId: tipo.id,
        dataHora: instanteDe(horario.dia, horario.minutos).toISOString(),
        sala: sala.trim(),
        obs: observacao,
      });
      if (erro) setErroGeral(erro);
    } catch (err) {
      setErroGeral(err instanceof ApiError ? err.message : 'Não foi possível agendar. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      <form
        onSubmit={enviar}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="ag-titulo"
        className="w-full max-w-lg rounded-2xl border border-[#d5e6e0] bg-white p-5 shadow-xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="ag-titulo" className="font-serif text-xl font-semibold text-[#124d42]">
              Novo agendamento
            </h2>
            <p className="mt-1 text-sm text-[#3f6358]">{titulo}</p>
          </div>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="rounded-lg p-1 text-[#3f6358] hover:bg-[#f3f8f6]">
            <X size={18} />
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f3f8f6] px-4 py-3 text-sm">
          <div>
            <dt className="text-xs text-[#3f6358]">Horário</dt>
            <dd className="font-semibold text-[#12332c]">{rotuloHora(horario.minutos)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#3f6358]">Profissional</dt>
            <dd className="font-semibold text-[#12332c]">{horario.profissional}</dd>
            {profissional && <dd className="text-xs text-[#3f6358]">{profissional.funcao.nome}</dd>}
          </div>
        </dl>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="ag-busca" className="text-sm font-medium text-[#3f6358]">
              Paciente <span aria-hidden="true" className="text-base font-bold leading-none text-red-600">*</span>
            </label>
            {selecionado ? (
              <div className="mt-1.5 flex items-center justify-between rounded-lg border border-[#bfe5d6] bg-[#e3f5ee] px-3 py-2 text-sm">
                <span>
                  <strong className="text-[#12332c]">{selecionado.nome}</strong>
                  {selecionado.numeroProntuario ? (
                    <span className="ml-2 text-xs text-[#3f6358]">{selecionado.numeroProntuario}</span>
                  ) : null}
                </span>
                <button type="button" onClick={() => setPacienteId('')} className="text-xs underline">
                  Trocar
                </button>
              </div>
            ) : (
              <>
                <input
                  id="ag-busca"
                  autoFocus
                  autoComplete="off"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por nome ou prontuário"
                  aria-invalid={erros.paciente ? true : undefined}
                  className={`${entrada} mt-1.5`}
                />
                <ul className="mt-1 max-h-44 overflow-y-auto rounded-lg border border-[#d5e6e0]">
                  {resultados.length === 0 ? (
                    <li className="px-3 py-2 text-sm text-[#3f6358]">Nenhum paciente encontrado.</li>
                  ) : (
                    resultados.map((p) => (
                      <li key={p.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setPacienteId(p.id);
                            setBusca('');
                          }}
                          className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-[#e3f5ee]"
                        >
                          <span className="font-medium text-[#12332c]">{p.nome}</span>
                          {p.numeroProntuario ? (
                            <span className="text-xs text-[#3f6358]">{p.numeroProntuario}</span>
                          ) : null}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </>
            )}
            {erros.paciente && <p className="mt-1 text-xs font-medium text-red-700">{erros.paciente}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ag-tipo" className="text-sm font-medium text-[#3f6358]">
                Tipo de atendimento <span aria-hidden="true" className="text-base font-bold leading-none text-red-600">*</span>
              </label>
              <select
                id="ag-tipo"
                value={tipoId}
                onChange={(e) => setTipoId(e.target.value)}
                aria-invalid={erros.tipo || encaixe.estado === 'nao_cabe' ? true : undefined}
                className={`${entrada} mt-1.5`}
              >
                <option value="">Selecione</option>
                {tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.duracaoMin} min)
                  </option>
                ))}
              </select>
              {erros.tipo && <p className="mt-1 text-xs font-medium text-red-700">{erros.tipo}</p>}
              {encaixe.estado === 'verificando' && (
                <p className="mt-1 text-xs text-[#3f6358]">Verificando o horário…</p>
              )}
              {encaixe.estado === 'nao_cabe' && (
                <p className="mt-1 text-xs font-medium text-red-700">{encaixe.mensagem}</p>
              )}
            </div>
            <div>
              <label htmlFor="ag-sala" className="text-sm font-medium text-[#3f6358]">
                Sala <span aria-hidden="true" className="text-base font-bold leading-none text-red-600">*</span>
              </label>
              <input
                id="ag-sala"
                list="ag-salas"
                value={sala}
                onChange={(e) => setSala(e.target.value)}
                maxLength={30}
                aria-invalid={erros.sala ? true : undefined}
                className={`${entrada} mt-1.5`}
              />
              <datalist id="ag-salas">
                {salas.map((s) => <option key={s} value={s} />)}
              </datalist>
              {erros.sala && <p className="mt-1 text-xs font-medium text-red-700">{erros.sala}</p>}
            </div>
          </div>

          {exigeEncaminhamento && (
            <div>
              <label htmlFor="ag-doc" className="text-sm font-medium text-[#3f6358]">
                Nº do documento de encaminhamento{' '}
                <span aria-hidden="true" className="text-base font-bold leading-none text-red-600">*</span>
              </label>
              <input
                id="ag-doc"
                value={doc}
                onChange={(e) => setDoc(e.target.value.replace(/[^\w./-]/g, '').slice(0, 30))}
                placeholder="Ex.: 123456"
                aria-invalid={erros.doc ? true : undefined}
                className={`${entrada} mt-1.5`}
              />
              <p className="mt-1 text-xs text-[#3f6358]">
                Obrigatório para consulta psiquiátrica: informe o número do encaminhamento do paciente.
              </p>
              {erros.doc && <p className="mt-1 text-xs font-medium text-red-700">{erros.doc}</p>}
            </div>
          )}

          <div>
            <label htmlFor="ag-obs" className="text-sm font-medium text-[#3f6358]">Observação</label>
            <textarea
              id="ag-obs"
              rows={2}
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              maxLength={450}
              placeholder="Opcional"
              className={`${entrada} mt-1.5 resize-y`}
            />
          </div>
        </div>

        {erroGeral && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {erroGeral}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onFechar}
            className="rounded-lg border border-[#cfe0da] px-5 py-2.5 text-sm text-[#2f4f46] hover:bg-[#f3f8f6]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={enviando || encaixe.estado === 'verificando' || encaixe.estado === 'nao_cabe'}
            className="rounded-lg bg-[#124d42] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34] disabled:opacity-60"
          >
            {enviando ? 'Agendando…' : 'Agendar'}
          </button>
        </div>
      </form>
    </div>
  );
}
