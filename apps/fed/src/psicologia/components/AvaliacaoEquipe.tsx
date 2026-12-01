import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useData } from '../../compartilhado/context/DataContext';
import Badge from '../../compartilhado/components/Badge';
import { SITUACOES } from '../../compartilhado/data/mockData';
import { fmtDataCurta } from '../../compartilhado/utils/format';
import type { Paciente, Situacao } from '../../compartilhado/types';

interface AvaliacaoEquipeProps {
  paciente: Paciente;
}

export default function AvaliacaoEquipe({ paciente }: AvaliacaoEquipeProps) {
  const { registrarAvaliacao } = useData();
  const [situacao, setSituacao] = useState<Situacao>(paciente.situacao);

  // Mantém o select alinhado com a situação atual do paciente
  useEffect(() => setSituacao(paciente.situacao), [paciente.id, paciente.situacao]);

  const avaliacoes = [...paciente.avaliacoes].sort((a, b) => b.dataHora.localeCompare(a.dataHora));

  const trocarSituacao = (e: ChangeEvent<HTMLSelectElement>) =>
    setSituacao(e.target.value as Situacao);

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    registrarAvaliacao(paciente.id, { situacao, texto: '' });
  };

  return (
    <section className="card no-print">
      <h2 className="card__title">Avaliação da equipe</h2>
      <p className="card__hint">Situação definida por psicólogos e psiquiatras.</p>

      <form className="form evaluation-form" onSubmit={enviar}>
        <label className="field">
          <span className="field__label">Situação atual</span>
          <select value={situacao} onChange={trocarSituacao}>
            {Object.entries(SITUACOES).map(([id, rotulo]) => (
              <option key={id} value={id}>{rotulo}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn--primary btn--block">Registrar avaliação</button>
      </form>

      {avaliacoes.length === 0 ? (
        <p className="empty empty--tight">Nenhuma avaliação registrada.</p>
      ) : (
        <ul className="evaluations">
          {avaliacoes.map((av) => (
            <li key={av.id ?? av.dataHora + av.profissional}>
              <div className="evaluations__head">
                <span className="mono muted">
                  {fmtDataCurta(av.dataHora)} · {av.profissional}
                </span>
                <Badge tone={av.situacao}>{SITUACOES[av.situacao]}</Badge>
              </div>
              {av.texto && <p>{av.texto}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
