import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from './Modal';
import { useData } from '../context/DataContext';
import { ORIGENS } from '../data/mockData';
import type { Origem } from '../types';

const calcularIdade = (isoDate: string, hoje: Date): number => {
  const n = new Date(isoDate);
  let idade = hoje.getFullYear() - n.getFullYear();
  const fezAniversario =
    hoje.getMonth() > n.getMonth() ||
    (hoje.getMonth() === n.getMonth() && hoje.getDate() >= n.getDate());
  if (!fezAniversario) idade -= 1;
  return idade;
};

const isoParaBR = (iso: string): string => iso.split('-').reverse().join('/');

interface FormPaciente {
  nome: string;
  nascimento: string;
  sus: string;
  telefone: string;
  comoChegou: Origem;
}

type CampoTexto = Exclude<keyof FormPaciente, 'comoChegou'>;

interface CadastrarPacienteModalProps {
  onClose: () => void;
}

export default function CadastrarPacienteModal({ onClose }: CadastrarPacienteModalProps) {
  const { addPaciente, hoje } = useData();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormPaciente>({
    nome: '',
    nascimento: '',
    sus: '',
    telefone: '',
    comoChegou: ORIGENS[0],
  });
  const [erro, setErro] = useState('');

  const atualizar = (campo: CampoTexto) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));

  const trocarOrigem = (e: ChangeEvent<HTMLSelectElement>) =>
    setForm((f) => ({ ...f, comoChegou: e.target.value as Origem }));

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.nome.trim()) return setErro('Informe o nome do paciente.');
    if (!form.nascimento) return setErro('Informe a data de nascimento.');

    const criado = addPaciente({
      nome: form.nome.trim(),
      nascimento: isoParaBR(form.nascimento),
      idade: calcularIdade(form.nascimento, hoje),
      sus: form.sus.trim() || '—',
      telefone: form.telefone.trim() || '—',
      comoChegou: form.comoChegou,
      situacao: 'atencao',
    });
    onClose();
    navigate(`/pacientes/${criado.id}`);
  };

  return (
    <Modal titulo="Cadastrar paciente" descricao="Acolhimento de novo paciente." onClose={onClose}>
      <form className="form" onSubmit={enviar}>
        <label className="field">
          <span className="field__label">Nome completo</span>
          <input value={form.nome} onChange={atualizar('nome')} autoFocus />
        </label>
        <div className="field-row">
          <label className="field">
            <span className="field__label">Nascimento</span>
            <input type="date" value={form.nascimento} onChange={atualizar('nascimento')} />
          </label>
          <label className="field">
            <span className="field__label">Telefone / WhatsApp</span>
            <input value={form.telefone} onChange={atualizar('telefone')} placeholder="(85) 90000-0000" />
          </label>
        </div>
        <label className="field">
          <span className="field__label">Cartão SUS</span>
          <input value={form.sus} onChange={atualizar('sus')} />
        </label>
        <label className="field">
          <span className="field__label">Como chegou</span>
          <select value={form.comoChegou} onChange={trocarOrigem}>
            {ORIGENS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>

        {erro && <p className="form__error" role="alert">{erro}</p>}

        <button type="submit" className="btn btn--primary btn--block">Cadastrar</button>
      </form>
    </Modal>
  );
}
