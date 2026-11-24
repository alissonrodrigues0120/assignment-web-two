import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, carregarPacientes, type PacienteCard } from '../lib/api';

// Mapeamento de status para cores e rótulos (baseado no seu protótipo)
const SITUACAO: Record<string, [string, string]> = {
  crise: ['Em crise', 'border-red-200 bg-red-50 text-red-700'],
  atencao: ['Atenção', 'border-amber-200 bg-amber-50 text-amber-800'],
  estavel: ['Estável', 'border-[#bfe8d9] bg-[#e3f6ef] text-[#1f7a5f]'],
  alta: ['Alta', 'border-gray-200 bg-gray-50 text-gray-700'],
};

// Mapeamento de status do CAF
const CAF_STATUS: Record<string, [string, string]> = {
  retirado: ['Retirado', 'border-[#bfe8d9] bg-[#e3f6ef] text-[#1f7a5f]'],
  nao_retirado: ['Não retirado', 'border-amber-200 bg-amber-50 text-amber-800'],
  em_falta: ['Em falta no CAF', 'border-red-200 bg-red-50 text-red-700'],
  sem_medicacao: ['Sem medicação', 'text-[#5d8076]'],
};

function idade(nasc?: string | null) {
  if (!nasc) return null;
  const d = new Date(nasc);
  const h = new Date();
  let a = h.getFullYear() - d.getUTCFullYear();
  if (h < new Date(h.getFullYear(), d.getUTCMonth(), d.getUTCDate())) a--;
  return a >= 0 ? a : null;
}

export default function Pacientes() {
  const nav = useNavigate();
  const [lista, setLista] = useState<PacienteCard[] | null>(null);
  const [filtro, setFiltro] = useState('todos');
  const [busca, setBusca] = useState('');

  useEffect(() => {
    carregarPacientes()
      .then(setLista)
      .catch((e) => (e instanceof ApiError && e.status === 401 ? nav('/login') : setLista([])));
  }, [nav]);

  const todos = lista ?? [];
  const semEstado = (s?: string | null) => !s;
  const conta = (s: string) =>
    s === 'sem_estado'
      ? todos.filter((p) => semEstado(p.situacao)).length
      : todos.filter((p) => p.situacao === s).length;
  const termo = busca.trim().toLowerCase();

  const visiveis = todos.filter((p) => {
    const bateFiltro =
      filtro === 'todos' ||
      (filtro === 'sem_estado' ? semEstado(p.situacao) : p.situacao === filtro);
    const bateBusca =
      !termo ||
      p.nome.toLowerCase().includes(termo) ||
      p.numeroProntuario.toLowerCase().includes(termo);
    return bateFiltro && bateBusca;
  });

  const chips: [string, string, number][] = [
    ['todos', 'Todos', todos.length],
    ['sem_estado', 'Sem estado', conta('sem_estado')],
    ['crise', 'Em crise', conta('crise')],
    ['atencao', 'Atenção', conta('atencao')],
    ['estavel', 'Estável', conta('estavel')],
    ['alta', 'Alta', conta('alta')],
  ];

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#2bb08a]">Acompanhamento</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold text-[#124d42]">Pacientes</h1>
          <p className="mt-1 text-[#3f6358]">{todos.length} pacientes cadastrados</p>
        </div>
        <Link
          to="/cadastro"
          className="flex items-center gap-2 rounded-lg bg-[#124d42] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34]"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Cadastrar paciente
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {chips.map(([v, rotulo, n]) => (
            <button
              key={v}
              onClick={() => setFiltro(v)}
              aria-pressed={filtro === v}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${
                filtro === v
                  ? 'border-[#124d42] bg-[#124d42] text-white'
                  : 'border-[#d5e6e0] bg-white text-[#2f4f46] hover:border-[#2bb08a]'
              }`}
            >
              {rotulo} <span className="ml-1 opacity-70">· {n}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <svg
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, prontuário ou CNS"
            className="w-full rounded-lg border border-[#d5e6e0] bg-white py-2 pl-9 pr-3.5 text-sm outline-none focus:border-[#2bb08a]"
          />
        </div>
      </div>

      {lista === null ? (
        <p className="mt-10 text-center text-[#5d8076]">Carregando pacientes…</p>
      ) : visiveis.length === 0 ? (
        <p className="mt-10 text-center text-[#5d8076]">Nenhum paciente encontrado.</p>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visiveis.map((p) => {
            const sit = p.situacao ? SITUACAO[p.situacao] : undefined;
            const anos = idade(p.dataNascimento);
            const caf = p.cafStatus ? CAF_STATUS[p.cafStatus] : undefined;

            return (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-[#d5e6e0] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-serif text-xl font-semibold text-[#124d42]">{p.nome}</h2>
                    {sit && (
                      <span className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium ${sit[1]}`}>
                        {sit[0]}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs text-[#5d8076]">
                    {p.numeroProntuario}
                    {anos !== null && ` · ${anos} anos`}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#e3eeea] pt-3 text-sm">
                  <div>
                    <p className="mb-0.5 text-[10px] uppercase tracking-wider text-[#5d8076]">
                      Próximo atendimento
                    </p>
                    <p className="font-medium text-[#12332c]">
                      {p.proximoAtendimento
                        ? new Date(p.proximoAtendimento).toLocaleString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '–'}
                    </p>
                  </div>
                  <div>
                    <p className="mb-0.5 text-[10px] uppercase tracking-wider text-[#5d8076]">CAF</p>
                    {caf ? (
                      caf[1].includes('text-[#5d8076]') ? (
                        <p className="text-[#5d8076]">{caf[0]}</p>
                      ) : (
                        <span className={`inline-block rounded-md border px-2 py-0.5 text-xs ${caf[1]}`}>
                          {caf[0]}
                        </span>
                      )
                    ) : (
                      <p className="text-[#5d8076]">–</p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}