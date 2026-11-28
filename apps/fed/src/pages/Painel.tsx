import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, carregarPacientes, type PacienteCard } from '../lib/api';

function Cartao({ titulo, valor, sub }: { titulo: string; valor: string | number; sub: string }) {
  return (
    <div className="rounded-2xl border border-[#d5e6e0] bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-[#5d8076]">{titulo}</p>
      <p className="mt-3 font-serif text-4xl font-semibold text-[#124d42]">{valor}</p>
      <p className="mt-1 text-sm text-[#5d8076]">{sub}</p>
    </div>
  );
}

function Vazio({ children }: { children: string }) {
  return <p className="py-4 text-center text-sm text-[#5d8076]">{children}</p>;
}

export default function Painel() {
  const nav = useNavigate();
  const prof = JSON.parse(localStorage.getItem('caps_profissional') ?? 'null') as { nome: string } | null;
  const [lista, setLista] = useState<PacienteCard[] | null>(null);

  useEffect(() => {
    carregarPacientes()
      .then(setLista)
      .catch((e) => (e instanceof ApiError && e.status === 401 ? nav('/login') : setLista([])));
  }, [nav]);

  const emCrise = lista ? lista.filter((p) => p.situacao === 'crise').length : '–';
  const hoje = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const acao = 'block rounded-xl border border-[#d5e6e0] p-3 transition hover:border-[#2bb08a]';

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#2bb08a]">Painel de controle</p>
      <h1 className="mt-1 font-serif text-4xl font-semibold text-[#124d42]">
        Olá, <span className="text-[#2bb08a]">{prof?.nome.split(' ')[0] ?? ''}</span>
      </h1>
      <p className="mt-1 capitalize text-[#3f6358]">{hoje}</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Cartao titulo="Atendimentos hoje" valor="–" sub="agenda ainda não conectada" />
        <Cartao titulo="Faltas (7 dias)" valor="–" sub="agenda ainda não conectada" />
        <Cartao titulo="Pacientes em crise" valor={emCrise} sub={lista ? `de ${lista.length} em acompanhamento` : 'carregando…'} />
        <Cartao titulo="Alertas do CAF" valor="–" sub="CAF ainda não conectado" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section className="rounded-2xl border border-[#d5e6e0] bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#124d42]">Agenda de hoje</h2>
              <Link to="/agenda" className="text-sm font-medium text-[#2bb08a] hover:underline">Ver agenda →</Link>
            </div>
            <Vazio>Os atendimentos do dia aparecem aqui quando a agenda estiver ligada à API.</Vazio>
          </section>

          <section className="rounded-2xl border border-[#d5e6e0] bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-[#124d42]">Faltas para remarcar</h2>
            <p className="mt-1 text-sm text-[#5d8076]">Remarque na hora, sem pedir que o paciente volte outro dia.</p>
            <Vazio>Nenhuma falta pendente.</Vazio>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-[#d5e6e0] bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-[#124d42]">Ações rápidas</h2>
            <div className="mt-4 flex flex-col gap-3">
              <Link to="/agenda" className={acao}>
                <span className="block font-medium text-[#124d42]">Novo agendamento</span>
                <span className="text-sm text-[#3f6358]">Agenda única do CAPS</span>
              </Link>
              <Link to="/cadastro" className={acao}>
                <span className="block font-medium text-[#124d42]">Cadastrar paciente</span>
                <span className="text-sm text-[#3f6358]">Acolhimento de novo paciente</span>
              </Link>
              <Link to="/pacientes" className={acao}>
                <span className="block font-medium text-[#124d42]">Ver pacientes</span>
                <span className="text-sm text-[#3f6358]">Situação e PTS</span>
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-[#d5e6e0] bg-white p-6">
            <h2 className="font-serif text-xl font-semibold text-[#124d42]">Alertas do CAF</h2>
            <Vazio>Nenhum alerta no momento.</Vazio>
          </section>
        </div>
      </div>
    </main>
  );
}