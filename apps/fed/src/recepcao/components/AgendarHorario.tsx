// Colocar em: src/.../recepcao/components/AgendarHorario.tsx
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import { TIPOS } from '../../compartilhado/data/mockData';
import { normalizar } from '../../compartilhado/utils/format';
import { paraData, rotuloHora } from '../../compartilhado/utils/escala';
import type { NovoAgendamento } from '../../compartilhado/types';

export interface HorarioEscolhido {
  /** Dia no formato AAAA-MM-DD. */
  dia: string;
  /** Minutos desde a meia-noite (ex.: 9h = 540). */
  minutos: number;
  profissional: string;
}

interface Props {
  horario: HorarioEscolhido;
  onFechar: () => void;
  /** Devolve uma mensagem de erro, ou null quando o agendamento foi salvo. */
  onSalvar: (dados: NovoAgendamento) => string | null;
}

const entrada =
  'w-full rounded-lg border border-[#cfe0da] bg-white px-3 py-2 text-sm text-[#12332c] outline-none transition placeholder:text-[#8aa59c] focus:border-[#2bb08a] focus:ring-2 focus:ring-[#2bb08a]/25 aria-[invalid=true]:border-red-400';

const primeiraMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function AgendarHorario({ horario, onFechar, onSalvar }: Props) {
  const { pacientes, agendamentos } = useData();

  // Sugere a sala que esse profissional usou por último.
  const salaSugerida = useMemo(() => {
    const dele = agendamentos
      .filter((a) => a.profissional === horario.profissional)
      .sort((a, b) => b.dataHora.localeCompare(a.dataHora));
    return dele[0]?.sala ?? '';
  }, [agendamentos, horario.profissional]);

  const [busca, setBusca] = useState('');
  const [pacienteId, setPacienteId] = useState('');
  const [tipo, setTipo] = useState('');
  const [sala, setSala] = useState(salaSugerida);
  const [doc, setDoc] = useState('');
  const [obs, setObs] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [onFechar]);

  const salas = useMemo(
    () => Array.from(new Set(agendamentos.map((a) => String(a.sala)).filter(Boolean))),
    [agendamentos]
  );

  const selecionado = pacientes.find((p) => p.id === pacienteId);
  const resultados = useMemo(() => {
    const q = normalizar(busca.trim());
    return pacientes
      .filter((p) => !q || normalizar(`${p.nome} ${p.codigo ?? ''}`).includes(q))
      .slice(0, 8);
  }, [pacientes, busca]);

  // Consulta psiquiátrica só com encaminhamento.
  const exigeEncaminhamento = normalizar(tipo).includes('psiquiatr');

  const titulo = primeiraMaiuscula(
    paraData(horario.dia).toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  );

  function enviar(e: FormEvent) {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!pacienteId) novos.paciente = 'Escolha o paciente.';
    if (!tipo) novos.tipo = 'Escolha o tipo de atendimento.';
    if (!sala.trim()) novos.sala = 'Informe a sala.';
    if (exigeEncaminhamento && doc.trim().length < 3) {
      novos.doc = 'Consulta psiquiátrica exige o número do encaminhamento.';
    }
    setErros(novos);
    setErroGeral(null);
    if (Object.keys(novos).length > 0) return;
    
    const dados = {
      pacienteId,
      dataHora: `${horario.dia}T${rotuloHora(horario.minutos)}:00`,
      profissional: horario.profissional,
      sala: sala.trim(),
      tipo,
      obs: obs.trim(),
      encaminhamentoDoc: exigeEncaminhamento ? doc.trim() : undefined,
    } as NovoAgendamento;

    const erro = onSalvar(dados);
    if (erro) setErroGeral(erro);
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
                  {selecionado.codigo ? (
                    <span className="ml-2 text-xs text-[#3f6358]">{selecionado.codigo}</span>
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
                  placeholder="Buscar por nome ou código"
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
                          {p.codigo ? <span className="text-xs text-[#3f6358]">{p.codigo}</span> : null}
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
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                aria-invalid={erros.tipo ? true : undefined}
                className={`${entrada} mt-1.5`}
              >
                <option value="">Selecione</option>
                {TIPOS.map((t) => <option key={t.id}>{t.id}</option>)}
              </select>
              {erros.tipo && <p className="mt-1 text-xs font-medium text-red-700">{erros.tipo}</p>}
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
              maxLength={500}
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
            className="rounded-lg bg-[#124d42] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34]"
          >
            Agendar
          </button>
        </div>
      </form>
    </div>
  );
}