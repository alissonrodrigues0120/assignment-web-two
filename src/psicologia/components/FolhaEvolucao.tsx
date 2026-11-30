import { useEffect, useState, type FormEvent } from 'react';
import { Printer } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import { INSTITUICAO } from '../../compartilhado/data/mockData';
import { fmtDataHoraCompleta, paraInputDateTime } from '../../compartilhado/utils/format';
import type { Paciente } from '../../compartilhado/types';

interface FolhaEvolucaoProps {
  paciente: Paciente;
}

// Folha de evolução do paciente. Cada registro guarda automaticamente
// o dia e a hora em que foi feito e não pode ser editado depois.
export default function FolhaEvolucao({ paciente }: FolhaEvolucaoProps) {
  const { usuario, registrarEvolucao } = useData();
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [agora, setAgora] = useState<Date>(() => new Date());

  // Atualiza o carimbo de data/hora exibido enquanto a pessoa escreve
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  const evolucoes = [...(paciente.evolucoes ?? [])].sort((a, b) =>
    b.dataHora.localeCompare(a.dataHora)
  );

  const registrar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!texto.trim()) return setErro('Escreva a evolução antes de registrar.');
    registrarEvolucao(paciente.id, texto.trim());
    setTexto('');
    setErro('');
  };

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
          <strong>Paciente:</strong> {paciente.nome} · <span className="mono">{paciente.codigo}</span>
        </p>

        <form className="folha__novo no-print" onSubmit={registrar}>
          <label htmlFor="evolucao-texto" className="folha__rotulo">Evolução:</label>
          <textarea
            id="evolucao-texto"
            className="ruled"
            rows={6}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-describedby="evolucao-carimbo"
          />
          {erro && <p className="form__error" role="alert">{erro}</p>}
          <div className="folha__acoes">
            <p id="evolucao-carimbo" className="folha__carimbo">
              Será registrado em <strong>{fmtDataHoraCompleta(paraInputDateTime(agora))}</strong>
              {' '}por {usuario.nome}
            </p>
            <button type="submit" className="btn btn--primary">Registrar evolução</button>
          </div>
        </form>

        {evolucoes.length === 0 ? (
          <p className="empty empty--tight">Nenhuma evolução registrada para este paciente.</p>
        ) : (
          <ol className="folha__registros">
            {evolucoes.map((ev) => (
              <li key={ev.id} className="folha-registro">
                <header>
                  <time className="mono" dateTime={ev.dataHora}>{fmtDataHoraCompleta(ev.dataHora)}</time>
                  <span>{ev.profissional}</span>
                </header>
                <p className="ruled">{ev.texto}</p>
              </li>
            ))}
          </ol>
        )}
        <p className="folha__aviso no-print">Registros não podem ser editados depois de salvos.</p>
      </div>
    </section>
  );
}
