import Badge from '../../compartilhado/components/Badge';
import { SITUACOES } from '../../compartilhado/data/mockData';
import { fmtDataCurta } from '../../compartilhado/utils/format';
import type { PacienteDetalhe } from '../../lib/api';
import type { Situacao } from '../../compartilhado/types';

interface AvaliacaoEquipeProps {
  paciente: PacienteDetalhe;
}

// Recepção só consulta o histórico: quem registra avaliação é psicologia/psiquiatria.
export default function AvaliacaoEquipe({ paciente }: AvaliacaoEquipeProps) {
  const situacoes = [...paciente.situacoes].sort((a, b) =>
    b.dataAvaliacao.localeCompare(a.dataAvaliacao)
  );

  return (
    <section className="card">
      <h2 className="card__title">Avaliação da equipe</h2>
      <p className="card__hint">Situação definida por psicólogos e psiquiatras.</p>
      <p className="notice">Apenas psicologia e psiquiatria registram avaliações. Você vê o histórico abaixo.</p>

      {situacoes.length === 0 ? (
        <p className="empty empty--tight">Nenhuma avaliação registrada.</p>
      ) : (
        <ul className="evaluations">
          {situacoes.map((s) => {
            const estado = s.estado as Situacao;
            return (
              <li key={s.dataAvaliacao + s.estado}>
                <div className="evaluations__head">
                  <span className="mono muted">{fmtDataCurta(s.dataAvaliacao)}</span>
                  <Badge tone={estado}>{SITUACOES[estado]}</Badge>
                </div>
                {s.justificativa && <p>{s.justificativa}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
