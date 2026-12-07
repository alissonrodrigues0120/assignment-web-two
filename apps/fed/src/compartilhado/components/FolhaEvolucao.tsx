import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Printer } from 'lucide-react';
import { useData } from '../context/DataContext';
import { INSTITUICAO } from '../data/mockData';
import { fmtDataHoraCompleta, fmtHora, mesmoDia, paraInputDateTime } from '../utils/format';
import {
  ApiError,
  listarEvolucoes,
  registrarEvolucao,
  type EvolucaoClinica,
  type PacienteDetalhe,
} from '../../lib/api';

// Folha de evolução usada por psicologia e psiquiatria.
// Evoluções salvas são permanentes: não há edição nem exclusão (prontuário).

interface FolhaEvolucaoProps {
  paciente: PacienteDetalhe;
}

const SEM_VINCULO = '';

export default function FolhaEvolucao({ paciente }: FolhaEvolucaoProps) {
  const { usuario, agendamentos, tiposAtendimento, profissionaisAgenda, recarregarAgenda } = useData();

  const [agora, setAgora] = useState<Date>(() => new Date());
  const [texto, setTexto] = useState('');
  const [agendamentoId, setAgendamentoId] = useState(SEM_VINCULO);
  const [tipoId, setTipoId] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const [historico, setHistorico] = useState<EvolucaoClinica[]>([]);
  const [total, setTotal] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erroHistorico, setErroHistorico] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  const carregarHistorico = useCallback(() => {
    setCarregando(true);
    setErroHistorico(null);
    listarEvolucoes(paciente.id)
      .then((r) => {
        setHistorico(r.evolucoes);
        setTotal(r.total);
      })
      .catch((err: unknown) =>
        setErroHistorico(err instanceof ApiError ? err.message : 'Não foi possível carregar o histórico.')
      )
      .finally(() => setCarregando(false));
  }, [paciente.id]);

  useEffect(() => { carregarHistorico(); }, [carregarHistorico]);

  // Agendamentos de hoje deste paciente com o profissional logado, ainda não atendidos.
  const deHoje = useMemo(
    () =>
      agendamentos
        .filter(
          (a) =>
            a.pacienteId === paciente.id &&
            a.profissionalId === usuario.profissionalId &&
            (a.status === 'agendado' || a.status === 'confirmado') &&
            mesmoDia(new Date(a.dataHora), agora)
        )
        .sort((a, b) => a.dataHora.localeCompare(b.dataHora)),
    [agendamentos, paciente.id, usuario.profissionalId, agora]
  );

  // Sugere o primeiro atendimento de hoje (uma vez, quando a lista chega).
  const primeiroDeHoje = deHoje[0];
  useEffect(() => {
    if (primeiroDeHoje) {
      setAgendamentoId((atual) => atual || primeiroDeHoje.id);
      setTipoId((atual) => atual || String(primeiroDeHoje.tipoId));
    }
  }, [primeiroDeHoje]);

  // Só os tipos que a função do profissional realiza (ou de qualquer função).
  const funcaoId = profissionaisAgenda.find((p) => p.id === usuario.profissionalId)?.funcao.id;
  const tipos = tiposAtendimento.filter((t) => t.funcaoId === null || t.funcaoId === funcaoId);

  const escolherVinculo = (id: string) => {
    setAgendamentoId(id);
    const ag = deHoje.find((a) => a.id === id);
    if (ag) setTipoId(String(ag.tipoId));
  };

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErro('');
    if (!tipoId) return setErro('Escolha o tipo de atendimento.');
    if (!texto.trim()) return setErro('Escreva a evolução.');

    setEnviando(true);
    try {
      await registrarEvolucao(paciente.id, {
        tipoId: Number(tipoId),
        evolucao: texto.trim(),
        agendamentoId: agendamentoId || undefined,
      });
      setTexto('');
      setAgendamentoId(SEM_VINCULO);
      carregarHistorico();
      // O agendamento vinculado passou a "realizado": atualiza painéis e agenda.
      if (agendamentoId) recarregarAgenda();
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : 'Não foi possível registrar a evolução.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="card folha-card">
      <div className="card__head no-print">
        <h2 className="card__title">Folha de evolução</h2>
        <button className="btn btn--small" onClick={() => window.print()}>
          <Printer size={14} /> Imprimir folha
        </button>
      </div>

      <div className="folha">
        <header className="folha__cabecalho">
          {INSTITUICAO.map((linha) => (
            <p key={linha}>{linha}</p>
          ))}
          <h3>Folha de evolução</h3>
        </header>
        <p className="folha__paciente">
          <strong>Paciente:</strong> {paciente.nome} · <span className="mono">{paciente.numeroProntuario}</span>
        </p>

        <form className="folha__novo no-print" onSubmit={enviar} noValidate>
          <fieldset className="mb-4 flex flex-col gap-2 rounded-xl border border-dashed border-[#9fd3c2] bg-[#f7fbfa] p-4">
            <legend className="px-1 text-sm font-semibold">Atendimento</legend>
            {deHoje.map((a) => (
              <label key={a.id} className="flex cursor-pointer items-start gap-2 text-sm">
                <input
                  type="radio"
                  name="vinculo"
                  className="mt-1"
                  checked={agendamentoId === a.id}
                  onChange={() => escolherVinculo(a.id)}
                />
                <span>
                  <strong>Atendimento de hoje às {fmtHora(a.dataHora)}</strong> · {a.tipo}
                  <span className="block text-xs text-[#3f5f58]">Ao registrar, o agendamento passa para Realizado.</span>
                </span>
              </label>
            ))}
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="radio"
                name="vinculo"
                className="mt-1"
                checked={agendamentoId === SEM_VINCULO}
                onChange={() => escolherVinculo(SEM_VINCULO)}
              />
              <span>
                Sem vínculo com agendamento
                <span className="block text-xs text-[#3f5f58]">Evolução avulsa (ex.: intercorrência, contato telefônico).</span>
              </span>
            </label>

            <label className="field mt-2">
              <span className="field__label">Tipo de atendimento</span>
              <select value={tipoId} onChange={(e) => setTipoId(e.target.value)} disabled={!!agendamentoId}>
                <option value="">Selecione…</option>
                {tipos.map((t) => (
                  <option key={t.id} value={t.id}>{t.nome} ({t.duracaoMin} min)</option>
                ))}
              </select>
            </label>
          </fieldset>

          <label htmlFor="evolucao-texto" className="folha__rotulo">Evolução:</label>
          <textarea
            id="evolucao-texto"
            className="ruled"
            rows={6}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-describedby="evolucao-carimbo"
          />
          {erro && <p className="form__error" role="alert">{erro}</p>}
          <div className="folha__acoes">
            <p id="evolucao-carimbo" className="folha__carimbo">
              Será registrado em <strong>{fmtDataHoraCompleta(paraInputDateTime(agora))}</strong>
              {' '}por {usuario.nome}
            </p>
            <button type="submit" className="btn btn--primary" disabled={enviando}>
              {enviando ? 'Registrando…' : 'Registrar evolução'}
            </button>
          </div>
        </form>

        {carregando ? (
          <p className="notice no-print">Carregando histórico…</p>
        ) : erroHistorico ? (
          <p className="form__error no-print" role="alert">{erroHistorico}</p>
        ) : historico.length === 0 ? (
          <p className="notice no-print">Nenhuma evolução registrada para este paciente.</p>
        ) : (
          <ol className="folha__registros" aria-label={`Histórico de evoluções (${total})`}>
            {historico.map((ev) => (
              <li key={ev.id} className="folha-registro">
                <header>
                  <span>
                    <span className="mono">{fmtDataHoraCompleta(ev.dataHora)}</span> · {ev.profissional.nome}
                  </span>
                  <span>
                    {ev.tipo.nome}
                    {ev.agendamento ? ` · agendado ${fmtHora(ev.agendamento.dataHora)}` : ' · sem agendamento'}
                  </span>
                </header>
                <p className="ruled whitespace-pre-wrap">{ev.evolucao}</p>
              </li>
            ))}
          </ol>
        )}
        {total > historico.length && (
          <p className="folha__aviso">Mostrando as {historico.length} evoluções mais recentes de {total}.</p>
        )}

        <p className="folha__aviso no-print">
          Registros não podem ser editados depois de salvos. Para corrigir, registre uma nova evolução.
        </p>
      </div>
    </section>
  );
}
