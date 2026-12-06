import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Modal from './Modal';
import { useData } from '../context/DataContext';
import { ApiError, buscarHorarios, type HorarioDisponivel } from '../../lib/api';
import { somarDias } from '../utils/format';
import { isoLocal } from '../utils/escala';

interface NovoAgendamentoModalProps {
  pacienteIdInicial?: string;
  remarcaDeId?: string;
  onClose: () => void;
}

// Fluxo: tipo + dia -> a API devolve os horários e, em cada um, os profissionais
// da função certa que estão na escala e livres pela duração do tipo.
export default function NovoAgendamentoModal({
  pacienteIdInicial = '',
  remarcaDeId,
  onClose,
}: NovoAgendamentoModalProps) {
  const { pacientes, agendamentos, tiposAtendimento, hoje, addAgendamento } = useData();

  const [pacienteId, setPacienteId] = useState(pacienteIdInicial);
  const [tipoId, setTipoId] = useState('');
  const [dia, setDia] = useState(() => isoLocal(somarDias(hoje, 1)));
  const [hora, setHora] = useState('');
  const [profissionalId, setProfissionalId] = useState('');
  const [sala, setSala] = useState('');
  const [obs, setObs] = useState('');
  const [horarios, setHorarios] = useState<HorarioDisponivel[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const tipo = tiposAtendimento.find((t) => String(t.id) === tipoId);

  useEffect(() => {
    setHora('');
    setProfissionalId('');
    if (!tipo || !dia) {
      setHorarios([]);
      return;
    }
    let ativo = true;
    setCarregando(true);
    buscarHorarios({ data: dia, tipoId: tipo.id })
      .then((grade) => {
        if (!ativo) return;
        // Só horários com pelo menos um profissional livre.
        setHorarios(
          grade.horarios
            .map((h) => ({ ...h, profissionais: h.profissionais.filter((p) => p.disponivel) }))
            .filter((h) => h.profissionais.length > 0)
        );
      })
      .catch((err: unknown) => {
        if (!ativo) return;
        setHorarios([]);
        setErro(err instanceof ApiError ? err.message : 'Não foi possível buscar os horários.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [tipo, dia]);

  const horario = horarios.find((h) => h.hora === hora);
  const salas = useMemo(
    () => Array.from(new Set(agendamentos.map((a) => a.sala).filter(Boolean))),
    [agendamentos]
  );

  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (enviando) return;
    setErro('');
    if (!pacienteId) return setErro('Selecione o paciente.');
    if (!tipo) return setErro('Selecione o tipo de atendimento.');
    if (!horario) return setErro('Escolha um horário livre.');
    if (!profissionalId) return setErro('Escolha o profissional.');

    setEnviando(true);
    try {
      await addAgendamento({
        pacienteId,
        profissionalId,
        tipoId: tipo.id,
        dataHora: horario.dataHora,
        sala: sala.trim(),
        obs: obs.trim(),
        remarcaDeId,
      });
      onClose();
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : 'Não foi possível agendar. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal
      titulo={remarcaDeId ? 'Remarcar atendimento' : 'Novo agendamento'}
      descricao="Agenda única do CAPS: só aparecem profissionais livres para o tipo escolhido."
      onClose={onClose}
    >
      <form className="form" onSubmit={enviar}>
        <label className="field">
          <span className="field__label">Paciente</span>
          <select value={pacienteId} onChange={(e) => setPacienteId(e.target.value)} autoFocus>
            <option value="">Selecione…</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} · {p.numeroProntuario}
              </option>
            ))}
          </select>
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field__label">Tipo de atendimento</span>
            <select value={tipoId} onChange={(e) => setTipoId(e.target.value)}>
              <option value="">Selecione…</option>
              {tiposAtendimento.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t.duracaoMin} min)
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Dia</span>
            <input
              type="date"
              value={dia}
              min={isoLocal(hoje)}
              onChange={(e) => setDia(e.target.value)}
            />
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field__label">Horário</span>
            <select
              value={hora}
              onChange={(e) => {
                setHora(e.target.value);
                setProfissionalId('');
              }}
              disabled={!tipo || carregando || horarios.length === 0}
            >
              <option value="">
                {!tipo
                  ? 'Escolha o tipo'
                  : carregando
                    ? 'Carregando…'
                    : horarios.length === 0
                      ? 'Sem horários livres'
                      : 'Selecione…'}
              </option>
              {horarios.map((h) => (
                <option key={h.hora} value={h.hora}>
                  {h.hora} ({h.profissionais.length} livre{h.profissionais.length === 1 ? '' : 's'})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Profissional</span>
            <select
              value={profissionalId}
              onChange={(e) => setProfissionalId(e.target.value)}
              disabled={!horario}
            >
              <option value="">{horario ? 'Selecione…' : 'Escolha o horário'}</option>
              {horario?.profissionais.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} · {p.funcao}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span className="field__label">Sala</span>
          <input list="modal-salas" value={sala} maxLength={30} onChange={(e) => setSala(e.target.value)} placeholder="Opcional" />
          <datalist id="modal-salas">
            {salas.map((s) => <option key={s} value={s} />)}
          </datalist>
        </label>

        <label className="field">
          <span className="field__label">Observação</span>
          <textarea rows={2} placeholder="Opcional" maxLength={500} value={obs} onChange={(e) => setObs(e.target.value)} />
        </label>

        {erro && <p className="form__error" role="alert">{erro}</p>}

        <button type="submit" className="btn btn--primary btn--block" disabled={enviando}>
          {enviando ? 'Agendando…' : remarcaDeId ? 'Remarcar' : 'Agendar'}
        </button>
      </form>
    </Modal>
  );
}
