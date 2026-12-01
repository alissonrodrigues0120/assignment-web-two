import Badge from '../../compartilhado/components/Badge';
import { SITUACOES } from '../../compartilhado/data/mockData';
import { fmtDataCurta } from '../../compartilhado/utils/format';
import type { Paciente } from '../../compartilhado/types';

interface AvaliacaoEquipeProps {
  paciente: Paciente;
}

// Recepção só consulta o histórico: quem registra avaliação é psicologia/psiquiatria.
export default function AvaliacaoEquipe({ paciente }: AvaliacaoEquipeProps) {
  const avaliacoes = [...paciente.avaliacoes].sort((a, b) => b.dataHora.localeCompare(a.dataHora));

  return (
    <section className="card">
      <h2 className="card__title">Avaliação da equipe</h2>
      <p className="card__hint">Situação definida por psicólogos e psiquiatras.</p>
      <p className="notice">Apenas psicologia e psiquiatria registram avaliações. Você vê o histórico abaixo.</p>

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
              <p>{av.texto}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
