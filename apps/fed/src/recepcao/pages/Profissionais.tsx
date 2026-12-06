import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarClock, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import PageHeader from '../../compartilhado/components/PageHeader';
import Modal from '../../compartilhado/components/Modal';
import Badge from '../../compartilhado/components/Badge';
import { useData } from '../../compartilhado/context/DataContext';
import {
  ApiError,
  atualizarProfissional,
  cadastrarProfissional,
  definirEscala,
  listarFuncoes,
  listarProfissionais,
  type FuncaoProfissional,
  type PerfilAcesso,
  type ProfissionalCadastro,
  type TurnoEscala,
} from '../../lib/api';

// Tela do admin: cadastro de profissionais e escala semanal de atendimento.
// A escala define em quais horários cada profissional aparece na agenda.

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const PERFIS: { valor: PerfilAcesso; rotulo: string }[] = [
  { valor: 'recepcao', rotulo: 'Recepção' },
  { valor: 'tecnico', rotulo: 'Técnico (atendimento)' },
  { valor: 'coordenacao', rotulo: 'Coordenação' },
  { valor: 'admin', rotulo: 'Administrador' },
];
const rotuloPerfil = (p: string) => PERFIS.find((x) => x.valor === p)?.rotulo ?? p;

const mensagemErro = (err: unknown, padrao: string) =>
  err instanceof ApiError ? err.message : padrao;

function resumoEscala(turnos: TurnoEscala[]) {
  if (turnos.length === 0) return 'Sem escala';
  return [...turnos]
    .sort((a, b) => a.diaSemana - b.diaSemana || a.inicio.localeCompare(b.inicio))
    .map((t) => `${DIAS_CURTOS[t.diaSemana]} ${t.inicio}–${t.fim}`)
    .join(' · ');
}

export default function Profissionais() {
  const { usuario, recarregarAgenda } = useData();
  const [profissionais, setProfissionais] = useState<ProfissionalCadastro[]>([]);
  const [funcoes, setFuncoes] = useState<FuncaoProfissional[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [editando, setEditando] = useState<ProfissionalCadastro | 'novo' | null>(null);
  const [escalaDe, setEscalaDe] = useState<ProfissionalCadastro | null>(null);

  const carregar = useCallback(() => {
    setCarregando(true);
    setErro(null);
    Promise.all([listarProfissionais({ inativos: true }), listarFuncoes()])
      .then(([lista, fs]) => {
        setProfissionais(lista);
        setFuncoes(fs);
      })
      .catch((err: unknown) => setErro(mensagemErro(err, 'Não foi possível carregar os profissionais.')))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // Depois de qualquer mudança, a agenda também precisa refletir a escala nova.
  const aposSalvar = (mensagem: string) => {
    setAviso(mensagem);
    carregar();
    recarregarAgenda();
  };

  async function alternarAtivo(p: ProfissionalCadastro) {
    setErro(null);
    try {
      await atualizarProfissional(p.id, { ativo: !p.ativo });
      aposSalvar(`${p.nome} foi ${p.ativo ? 'desativado(a)' : 'reativado(a)'}.`);
    } catch (err) {
      setErro(mensagemErro(err, 'Não foi possível alterar o profissional.'));
    }
  }

  if (usuario.perfilAcesso !== 'admin') {
    return (
      <>
        <PageHeader eyebrow="Administração" title="Profissionais" />
        <p className="empty">Apenas administradores acessam esta tela.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Administração"
        title="Profissionais"
        subtitle="Cadastro e escala semanal: quem atende e em quais horários aparece na agenda."
        actions={
          <button className="btn btn--primary" onClick={() => { setAviso(null); setEditando('novo'); }}>
            <Plus size={16} /> Novo profissional
          </button>
        }
      />

      {erro && <p className="form__error" role="alert">{erro}</p>}
      {aviso && (
        <div role="status" className="rounded-xl border border-[#bfe5d6] bg-[#e3f5ee] px-4 py-3 text-sm text-[#12332c]">
          {aviso}
        </div>
      )}

      <section className="card table-card">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Função</th>
                <th>Perfil</th>
                <th>Escala</th>
                <th>Situação</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {carregando ? (
                <tr><td colSpan={6} className="empty">Carregando…</td></tr>
              ) : profissionais.length === 0 ? (
                <tr><td colSpan={6} className="empty">Nenhum profissional cadastrado.</td></tr>
              ) : (
                profissionais.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.nome}</strong>
                      <span className="table__sub">{p.email ?? '—'}</span>
                    </td>
                    <td>{p.funcao.nome}</td>
                    <td>{rotuloPerfil(p.perfilAcesso)}</td>
                    <td className="text-xs">
                      {p.funcao.atende ? resumoEscala(p.turnos) : <span className="muted">Não atende</span>}
                    </td>
                    <td>
                      <Badge tone={p.ativo ? 'estavel' : 'neutro'}>{p.ativo ? 'Ativo' : 'Inativo'}</Badge>
                    </td>
                    <td>
                      <div className="flex flex-wrap justify-end gap-2">
                        <button className="btn btn--small" onClick={() => { setAviso(null); setEditando(p); }}>
                          <Pencil size={14} /> Editar
                        </button>
                        {p.funcao.atende && (
                          <button className="btn btn--small" onClick={() => { setAviso(null); setEscalaDe(p); }}>
                            <CalendarClock size={14} /> Escala
                          </button>
                        )}
                        {p.id !== usuario.profissionalId && (
                          <button className="btn btn--small" onClick={() => alternarAtivo(p)}>
                            <Power size={14} /> {p.ativo ? 'Desativar' : 'Reativar'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editando && (
        <FormProfissional
          profissional={editando === 'novo' ? null : editando}
          funcoes={funcoes}
          ehVoceMesmo={editando !== 'novo' && editando.id === usuario.profissionalId}
          onClose={() => setEditando(null)}
          onSalvo={(mensagem) => {
            setEditando(null);
            aposSalvar(mensagem);
          }}
        />
      )}

      {escalaDe && (
        <EditorEscala
          profissional={escalaDe}
          onClose={() => setEscalaDe(null)}
          onSalvo={(mensagem) => {
            setEscalaDe(null);
            aposSalvar(mensagem);
          }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Cadastro / edição                                                   */
/* ------------------------------------------------------------------ */

function FormProfissional({
  profissional,
  funcoes,
  ehVoceMesmo,
  onClose,
  onSalvo,
}: {
  profissional: ProfissionalCadastro | null;
  funcoes: FuncaoProfissional[];
  ehVoceMesmo: boolean;
  onClose: () => void;
  onSalvo: (mensagem: string) => void;
}) {
  const novo = profissional === null;
  const [nome, setNome] = useState(profissional?.nome ?? '');
  const [email, setEmail] = useState(profissional?.email ?? '');
  const [senha, setSenha] = useState('');
  const [funcaoId, setFuncaoId] = useState(profissional ? String(profissional.funcao.id) : '');
  const [perfil, setPerfil] = useState<PerfilAcesso>(profissional?.perfilAcesso ?? 'tecnico');
  const [registro, setRegistro] = useState(profissional?.registroConselho ?? '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErro('');
    if (nome.trim().length < 3) return setErro('Informe o nome completo.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro('Informe um e-mail válido.');
    if (novo && senha.length < 6) return setErro('A senha deve ter no mínimo 6 caracteres.');
    if (!novo && senha && senha.length < 6) return setErro('A nova senha deve ter no mínimo 6 caracteres.');
    if (!funcaoId) return setErro('Escolha a função.');

    const dados = {
      nome: nome.trim(),
      email: email.trim(),
      funcaoId: Number(funcaoId),
      perfilAcesso: perfil,
      ...(senha ? { senha } : {}),
    };

    setEnviando(true);
    try {
      if (novo) {
        await cadastrarProfissional({ ...dados, registroConselho: registro.trim() || undefined });
        const atende = funcoes.find((f) => f.id === Number(funcaoId))?.atende;
        onSalvo(
          `${dados.nome} foi cadastrado(a).${atende ? ' Defina a escala para ele(a) aparecer na agenda.' : ''}`
        );
      } else {
        await atualizarProfissional(profissional.id, {
          ...dados,
          registroConselho: registro.trim() || null,
        });
        onSalvo(`Dados de ${dados.nome} atualizados.`);
      }
    } catch (err) {
      setErro(mensagemErro(err, 'Não foi possível salvar.'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo={novo ? 'Novo profissional' : 'Editar profissional'} onClose={onClose}>
      <form className="form" onSubmit={enviar} noValidate>
        <label className="field">
          <span className="field__label">Nome completo</span>
          <input value={nome} maxLength={150} onChange={(e) => setNome(e.target.value)} autoFocus />
        </label>
        <div className="field-row">
          <label className="field">
            <span className="field__label">E-mail (login)</span>
            <input type="email" value={email} maxLength={150} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span className="field__label">{novo ? 'Senha' : 'Nova senha (opcional)'}</span>
            <input
              type="password"
              value={senha}
              autoComplete="new-password"
              onChange={(e) => setSenha(e.target.value)}
              placeholder={novo ? 'Mínimo 6 caracteres' : 'Deixe em branco para manter'}
            />
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field__label">Função</span>
            <select value={funcaoId} onChange={(e) => setFuncaoId(e.target.value)}>
              <option value="">Selecione…</option>
              {funcoes.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}{f.atende ? '' : ' (não atende)'}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field__label">Perfil de acesso</span>
            <select
              value={perfil}
              onChange={(e) => setPerfil(e.target.value as PerfilAcesso)}
              disabled={ehVoceMesmo}
              title={ehVoceMesmo ? 'Você não pode alterar o próprio perfil' : undefined}
            >
              {PERFIS.map((p) => (
                <option key={p.valor} value={p.valor}>{p.rotulo}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span className="field__label">Registro no conselho (CRP, CRM, Coren…)</span>
          <input value={registro} maxLength={30} onChange={(e) => setRegistro(e.target.value)} placeholder="Opcional" />
        </label>

        {erro && <p className="form__error" role="alert">{erro}</p>}

        <button type="submit" className="btn btn--primary btn--block" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Escala semanal                                                      */
/* ------------------------------------------------------------------ */

function EditorEscala({
  profissional,
  onClose,
  onSalvo,
}: {
  profissional: ProfissionalCadastro;
  onClose: () => void;
  onSalvo: (mensagem: string) => void;
}) {
  const [turnos, setTurnos] = useState<TurnoEscala[]>(() =>
    [...profissional.turnos].sort((a, b) => a.diaSemana - b.diaSemana || a.inicio.localeCompare(b.inicio))
  );
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const alterar = (i: number, campo: keyof TurnoEscala, valor: string) =>
    setTurnos((lista) =>
      lista.map((t, j) => (j === i ? { ...t, [campo]: campo === 'diaSemana' ? Number(valor) : valor } : t))
    );

  // Mesma regra da API, para avisar antes de enviar.
  function validar(): string | null {
    for (const t of turnos) {
      if (!t.inicio || !t.fim) return 'Preencha o início e o fim de todos os turnos.';
      if (t.inicio >= t.fim) return `${DIAS[t.diaSemana]}: o fim do turno deve ser depois do início.`;
    }
    for (let i = 0; i < turnos.length; i++) {
      for (let j = i + 1; j < turnos.length; j++) {
        const a = turnos[i];
        const b = turnos[j];
        if (a.diaSemana === b.diaSemana && a.inicio < b.fim && b.inicio < a.fim) {
          return `${DIAS[a.diaSemana]}: há turnos sobrepostos.`;
        }
      }
    }
    return null;
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    const problema = validar();
    setErro(problema ?? '');
    if (problema) return;
    setEnviando(true);
    try {
      await definirEscala(profissional.id, turnos);
      onSalvo(`Escala de ${profissional.nome} salva.`);
    } catch (err) {
      setErro(mensagemErro(err, 'Não foi possível salvar a escala.'));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal
      titulo={`Escala de ${profissional.nome}`}
      descricao="Dias e horários em que atende. A agenda só oferece horários dentro destes turnos."
      onClose={onClose}
    >
      <form className="form" onSubmit={salvar} noValidate>
        {turnos.length === 0 && <p className="empty">Sem turnos: o profissional não aparece na agenda.</p>}
        {turnos.map((t, i) => (
          <div key={i} className="grid grid-cols-[1fr_auto_auto_auto] items-end gap-2">
            <label className="field">
              <span className="field__label">Dia</span>
              <select value={t.diaSemana} onChange={(e) => alterar(i, 'diaSemana', e.target.value)}>
                {DIAS.map((d, n) => <option key={d} value={n}>{d}</option>)}
              </select>
            </label>
            <label className="field">
              <span className="field__label">Início</span>
              <input type="time" step={1800} value={t.inicio} onChange={(e) => alterar(i, 'inicio', e.target.value)} />
            </label>
            <label className="field">
              <span className="field__label">Fim</span>
              <input type="time" step={1800} value={t.fim} onChange={(e) => alterar(i, 'fim', e.target.value)} />
            </label>
            <button
              type="button"
              className="btn btn--small"
              aria-label={`Remover turno de ${DIAS[t.diaSemana]}`}
              onClick={() => setTurnos((lista) => lista.filter((_, j) => j !== i))}
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}

        <button
          type="button"
          className="btn btn--small"
          onClick={() => setTurnos((lista) => [...lista, { diaSemana: 1, inicio: '08:00', fim: '12:00' }])}
        >
          <Plus size={14} /> Adicionar turno
        </button>

        {erro && <p className="form__error" role="alert">{erro}</p>}

        <button type="submit" className="btn btn--primary btn--block" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar escala'}
        </button>
      </form>
    </Modal>
  );
}
