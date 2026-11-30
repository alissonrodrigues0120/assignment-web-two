import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import Modal from './Modal';
import { useData } from '../context/DataContext';
import { PROFISSIONAIS, SALAS, TIPOS } from '../data/mockData';
import { paraInputDateTime, somarDias } from '../utils/format';
import type { TipoAtendimento } from '../types';

interface NovoAgendamentoModalProps {
  pacienteIdInicial?: string;
  remarcaDeId?: string;
  onClose: () => void;
}

interface FormAgendamento {
  pacienteId: string;
  tipo: TipoAtendimento;
  profissional: string;
  sala: string;
  dataHora: string;
  obs: string;
}

type CampoTexto = Exclude<keyof FormAgendamento, 'tipo'>;

export default function NovoAgendamentoModal({
  pacienteIdInicial = '',
  remarcaDeId,
  onClose,
}: NovoAgendamentoModalProps) {
  const { pacientes, agendamentos, hoje, addAgendamento } = useData();

  const amanha9h = useMemo(() => {
    const d = somarDias(hoje, 1);
    d.setHours(9, 0, 0, 0);
    return paraInputDateTime(d);
  }, [hoje]);

  const [form, setForm] = useState<FormAgendamento>({
    pacienteId: pacienteIdInicial,
    tipo: TIPOS[0].id,
    profissional: TIPOS[0].profissional,
    sala: SALAS[0],
    dataHora: amanha9h,
    obs: '',
  });
  const [erro, setErro] = useState('');

  const atualizar =
    (campo: CampoTexto) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [campo]: e.target.value }));

  // Ao trocar o tipo, sugere o profissional responsável
  const trocarTipo = (e: ChangeEvent<HTMLSelectElement>) => {
    const tipo = e.target.value as TipoAtendimento;
    const sugerido = TIPOS.find((t) => t.id === tipo)?.profissional;
    setForm((f) => ({ ...f, tipo, profissional: sugerido ?? f.profissional }));
  };

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.pacienteId) return setErro('Selecione o paciente.');
    if (!form.dataHora) return setErro('Informe a data e a hora.');

    const conflito = agendamentos.find(
      (a) =>
        a.dataHora === form.dataHora &&
        a.status !== 'Cancelado' &&
        (a.profissional === form.profissional || a.sala === form.sala)
    );
    if (conflito) {
      return setErro(
        conflito.profissional === form.profissional
          ? `${form.profissional} já tem atendimento nesse horário.`
          : `${form.sala} já está ocupada nesse horário.`
      );
    }

    addAgendamento({
      pacienteId: form.pacienteId,
      tipo: form.tipo,
      profissional: form.profissional,
      sala: form.sala,
      dataHora: form.dataHora,
      obs: form.obs.trim(),
      remarcaDeId,
    });
    onClose();
  };

  return (
    <Modal
      titulo="Novo agendamento"
      descricao="Agenda única do CAPS — todos os profissionais."
      onClose={onClose}
    >
      <form className="form" onSubmit={enviar}>
        <label className="field">
          <span className="field__label">Paciente</span>
          <select value={form.pacienteId} onChange={atualizar('pacienteId')} autoFocus>
            <option value="">Selecione…</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} · {p.codigo}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Tipo de atendimento</span>
          <select value={form.tipo} onChange={trocarTipo}>
            {TIPOS.map((t) => (
              <option key={t.id}>{t.id}</option>
            ))}
          </select>
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field__label">Profissional</span>
            <select value={form.profissional} onChange={atualizar('profissional')}>
              {PROFISSIONAIS.map((p) => (
                <option key={p.id}>{p.nome}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Sala</span>
            <select value={form.sala} onChange={atualizar('sala')}>
              {SALAS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span className="field__label">Data e hora</span>
          <input type="datetime-local" value={form.dataHora} onChange={atualizar('dataHora')} />
        </label>

        <label className="field">
          <span className="field__label">Observação</span>
          <textarea rows={2} placeholder="Opcional" value={form.obs} onChange={atualizar('obs')} />
        </label>

        {erro && <p className="form__error" role="alert">{erro}</p>}

        <button type="submit" className="btn btn--primary btn--block">Agendar</button>
      </form>
    </Modal>
  );
}
