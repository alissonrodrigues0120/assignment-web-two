import { useState, type FormEvent } from 'react';
import Badge from './Badge';
import { useData } from '../context/DataContext';
import { SITUACOES } from '../data/mockData';
import { fmtDataCurta } from '../utils/format';
import { isoLocal } from '../utils/escala';
import {
  ApiError,
  registrarAvaliacao,
  type EstadoPaciente,
  type PacienteDetalhe,
} from '../../lib/api';

// Situação do paciente (estável / atenção / em crise) definida pela equipe.
// Psicologia e psiquiatria registram; a recepção só consulta o histórico.

interface AvaliacaoEquipeProps {
  paciente: PacienteDetalhe;
  podeRegistrar: boolean;
  /** Avisa a página para atualizar o paciente (histórico e selo do cabeçalho). */
  onRegistrada?: (nova: Avaliacao) => void;
}

type Avaliacao = PacienteDetalhe['situacoes'][number];

const ESTADOS: EstadoPaciente[] = ['estavel', 'atencao', 'crise'];

// Mesmas cores dos selos (.badge--estavel/atencao/crise em global.css).
const COR_SELECIONADO: Record<EstadoPaciente, string> = {
  estavel: 'border-[#a9e6cd] bg-[#d9f7ea] text-[#137a58]',
  atencao: 'border-[#f2d9a0] bg-[#fff3d6] text-[#a8650a]',
  crise: 'border-[#f7c4c1] bg-[#fde8e8] text-[#c0352f]',
};

// Data só (AAAA-MM-DD) vem do banco como meia-noite UTC: mostra sem converter fuso.
const fmtDiaUtc = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

export default function AvaliacaoEquipe({ paciente, podeRegistrar, onRegistrada }: AvaliacaoEquipeProps) {
  const { hoje, recarregarPacientes } = useData();
  const avaliacoes = [...paciente.situacoes].sort((a, b) => b.dataAvaliacao.localeCompare(a.dataAvaliacao));
  const [estado, setEstado] = useState<EstadoPaciente | ''>('');
  const [justificativa, setJustificativa] = useState('');
  const [retorno, setRetorno] = useState('');
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErro('');
    setAviso('');
    if (!estado) return setErro('Escolha a situação do paciente.');
    // Regra só da tela, por enquanto: crise exige justificativa.
    if (estado === 'crise' && !justificativa.trim()) {
      return setErro('Descreva a justificativa: ela é obrigatória para "Em crise".');
    }

    setEnviando(true);
    try {
      const nova = await registrarAvaliacao(paciente.id, {
        estado,
        justificativa: justificativa.trim() || undefined,
        retornoSugeridoEm: retorno || undefined,
      });
      onRegistrada?.(nova);
      setEstado('');
      setJustificativa('');
      setRetorno('');
      setAviso(`Situação registrada: ${SITUACOES[nova.estado]}.`);
      // O selo da lista e os contadores dos painéis vêm de /pacientes/resumo.
      recarregarPacientes();
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : 'Não foi possível registrar a avaliação.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="card no-print">
      <h2 className="card__title">Avaliação da equipe</h2>
      <p className="card__hint">Situação definida por psicólogos e psiquiatras.</p>

      {podeRegistrar ? (
        <form className="evaluation-form" onSubmit={enviar} noValidate>
          <fieldset className="flex flex-col gap-2">
            <legend className="field__label mb-2">Situação atual</legend>
            {/* Três opções do mesmo tamanho; o rádio fica oculto (acessível pelo teclado)
                e a opção escolhida ganha a cor do selo correspondente. */}
            <div className="grid grid-cols-3 gap-2">
              {ESTADOS.map((s) => (
                <label
                  key={s}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border px-2 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#1f8f70] ${
                    estado === s ? `${COR_SELECIONADO[s]} font-semibold` : 'border-[#dcebe6] hover:bg-[#f3f8f6]'
                  }`}
                >
                  <input
                    type="radio"
                    name="estado"
                    value={s}
                    className="sr-only"
                    checked={estado === s}
                    onChange={() => setEstado(s)}
                  />
                  {SITUACOES[s]}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="field mt-3">
            <span className="field__label">
              Justificativa{estado === 'crise' ? ' (obrigatória)' : ' (opcional)'}
            </span>
            <textarea rows={3} value={justificativa} onChange={(e) => setJustificativa(e.target.value)} />
          </label>

          <label className="field mt-3">
            <span className="field__label">Retorno sugerido (opcional)</span>
            <input type="date" value={retorno} min={isoLocal(hoje)} onChange={(e) => setRetorno(e.target.value)} />
          </label>

          {erro && <p className="form__error" role="alert">{erro}</p>}
          {aviso && <p className="text-sm text-[#0f4a41]" role="status">{aviso}</p>}

          <button type="submit" className="btn btn--primary mt-3" disabled={enviando}>
            {enviando ? 'Registrando…' : 'Registrar avaliação'}
          </button>
        </form>
      ) : (
        <p className="notice">Apenas psicologia e psiquiatria registram avaliações. Você vê o histórico abaixo.</p>
      )}

      {avaliacoes.length === 0 ? (
        <p className="empty empty--tight">Nenhuma avaliação registrada.</p>
      ) : (
        <ul className="evaluations" aria-label="Últimas avaliações">
          {avaliacoes.map((s) => {
            const est = s.estado as EstadoPaciente;
            return (
              <li key={s.id ?? s.dataAvaliacao + s.estado}>
                <div className="evaluations__head">
                  <span className="mono muted">{fmtDataCurta(s.dataAvaliacao)}</span>
                  <Badge tone={est}>{SITUACOES[est] ?? s.estado}</Badge>
                </div>
                {s.justificativa && <p>{s.justificativa}</p>}
                {s.retornoSugeridoEm && (
                  <p className="muted text-sm">Retorno sugerido: {fmtDiaUtc(s.retornoSugeridoEm)}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
