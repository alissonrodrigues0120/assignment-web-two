import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import { INSTITUICAO } from '../../compartilhado/data/mockData';
import { fmtDataHoraCompleta, paraInputDateTime } from '../../compartilhado/utils/format';
import type { PacienteDetalhe } from '../../lib/api';

interface FolhaEvolucaoProps {
  paciente: PacienteDetalhe;
}

export default function FolhaEvolucao({ paciente }: FolhaEvolucaoProps) {
  const { usuario } = useData();
  const [texto, setTexto] = useState('');
  const [agora, setAgora] = useState<Date>(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="card folha-card">
      <div className="card__head no-print">
        <h2 className="card__title">Folha de evolução</h2>
        <button className="btn btn--small" onClick={() => window.print()}>
          <Printer size={14} /> Imprimir folha
        </button>
      </div>

      <div className="folha">
        <header className="folha__cabecalho">
          {INSTITUICAO.map((linha) => (
            <p key={linha}>{linha}</p>
          ))}
          <h3>Folha de evolução</h3>
        </header>
        <p className="folha__paciente">
          <strong>Paciente:</strong> {paciente.nome} · <span className="mono">{paciente.numeroProntuario}</span>
        </p>

        <form className="folha__novo no-print" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="evolucao-texto" className="folha__rotulo">Evolução:</label>
          <textarea
            id="evolucao-texto"
            className="ruled"
            rows={6}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-describedby="evolucao-carimbo"
          />
          <div className="folha__acoes">
            <p id="evolucao-carimbo" className="folha__carimbo">
              Será registrado em <strong>{fmtDataHoraCompleta(paraInputDateTime(agora))}</strong>
              {' '}por {usuario.nome}
            </p>
            <button type="submit" className="btn btn--primary" disabled>
              Registro via API em breve
            </button>
          </div>
        </form>

        <p className="notice no-print">Histórico de evoluções via API em breve.</p>
        <p className="folha__aviso no-print">Registros não podem ser editados depois de salvos.</p>
      </div>
    </section>
  );
}
