import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ApiError,
  buscarMe,
  criarProfissional,
  listarFuncoes,
  type Funcao,
  type PerfilAcesso,
} from '../lib/api';

const PERFIS_ACESSO: { valor: PerfilAcesso; titulo: string }[] = [
  { valor: 'recepcao', titulo: 'Recepção' },
  { valor: 'tecnico', titulo: 'Técnico (psicologia, psiquiatria)' },
  { valor: 'coordenacao', titulo: 'Coordenação' },
  { valor: 'admin', titulo: 'Administrador' },
];

const semAcento = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Sugestão de perfil a partir do nome da função. Só sugere quando reconhece;
// o admin sempre pode trocar.
function perfilSugerido(nomeFuncao: string): PerfilAcesso | '' {
  const n = semAcento(nomeFuncao);
  if (n.includes('recep')) return 'recepcao';
  if (n.includes('psic') || n.includes('psiq')) return 'tecnico';
  if (n.includes('coorden')) return 'coordenacao';
  return '';
}

const campo =
  'w-full rounded-lg border border-[#124d42]/20 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#124d42] focus:ring-2 focus:ring-[#124d42]/25';
const rotulo = 'text-sm font-medium text-[#124d42]';

type Acesso = 'carregando' | 'ok' | 'negado' | 'erro';

export default function CadastroProfissional() {
  const nav = useNavigate();
  const [acesso, setAcesso] = useState<Acesso>('carregando');
  const [funcoes, setFuncoes] = useState<Funcao[]>([]);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [funcaoId, setFuncaoId] = useState('');
  const [perfil, setPerfil] = useState<PerfilAcesso | ''>('');
  const [perfilManual, setPerfilManual] = useState(false);
  const [registro, setRegistro] = useState('');
  const [cns, setCns] = useState('');

  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let ativo = true;
    Promise.all([buscarMe(), listarFuncoes()])
      .then(([me, fs]) => {
        if (!ativo) return;
        setFuncoes(fs);
        setAcesso(me.perfilAcesso === 'admin' ? 'ok' : 'negado');
      })
      .catch((err) => {
        if (!ativo) return;
        if (err instanceof ApiError && err.status === 401) {
          nav('/login', { replace: true });
          return;
        }
        setErro(err instanceof ApiError ? err.message : 'Não consegui conectar à API.');
        setAcesso('erro');
      });
    return () => {
      ativo = false;
    };
  }, [nav]);

  function escolherFuncao(id: string) {
    setFuncaoId(id);
    const f = funcoes.find((x) => String(x.id) === id);
    if (f && !perfilManual) setPerfil(perfilSugerido(f.nome));
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!perfil) {
      setErro('Escolha o perfil de acesso.');
      return;
    }
    setErro('');
    setOk('');
    setEnviando(true);
    try {
      const criado = await criarProfissional({
        nome: nome.trim(),
        email: email.trim(),
        senha,
        funcaoId: Number(funcaoId),
        perfilAcesso: perfil,
        registroConselho: perfil === 'tecnico' && registro.trim() ? registro.trim() : undefined,
        cns: cns || undefined,
      });
      setOk(`${criado.nome} foi cadastrado(a) como ${criado.funcao.nome}.`);
      setNome('');
      setEmail('');
      setSenha('');
      setFuncaoId('');
      setPerfil('');
      setPerfilManual(false);
      setRegistro('');
      setCns('');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        nav('/login', { replace: true });
        return;
      }
      setErro(err instanceof ApiError ? err.message : 'Não consegui conectar à API.');
    } finally {
      setEnviando(false);
    }
  }

  if (acesso === 'carregando') {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <p className="text-sm text-[#124d42]">Carregando…</p>
      </main>
    );
  }

  if (acesso === 'negado' || acesso === 'erro') {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="w-full max-w-md space-y-3">
          <h1 className="font-serif text-3xl font-semibold text-[#124d42]">
            Cadastrar profissional
          </h1>
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {acesso === 'negado'
              ? 'Só administradores podem cadastrar profissionais.'
              : erro || 'Não foi possível verificar o seu acesso.'}
          </div>
          <button
            type="button"
            onClick={() => nav(-1)}
            className="text-sm text-[#124d42] underline"
          >
            Voltar
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <form onSubmit={enviar} className="w-full max-w-md space-y-5">
        <header className="space-y-1">
          <h1 className="font-serif text-3xl font-semibold text-[#124d42]">
            Cadastrar profissional
          </h1>
          <p className="text-sm text-[#124d42]/80">
            Crie o acesso de quem vai usar o sistema. A senha informada é a senha inicial.
          </p>
        </header>

        {erro && (
          <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
            {erro}
          </div>
        )}
        {ok && (
          <div role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
            {ok}
          </div>
        )}

        <div className="space-y-1">
          <label htmlFor="nome" className={rotulo}>
            Nome completo
          </label>
          <input
            id="nome"
            required
            maxLength={150}
            autoComplete="off"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className={campo}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="email" className={rotulo}>
            E-mail
          </label>
          <input
            id="email"
            required
            type="email"
            autoComplete="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={campo}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="funcao" className={rotulo}>
              Função
            </label>
            <select
              id="funcao"
              required
              value={funcaoId}
              onChange={(e) => escolherFuncao(e.target.value)}
              className={campo}
            >
              <option value="" disabled>
                Selecione
              </option>
              {funcoes.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="perfil" className={rotulo}>
              Perfil de acesso
            </label>
            <select
              id="perfil"
              required
              value={perfil}
              onChange={(e) => {
                setPerfil(e.target.value as PerfilAcesso);
                setPerfilManual(true);
              }}
              className={campo}
            >
              <option value="" disabled>
                Selecione
              </option>
              {PERFIS_ACESSO.map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.titulo}
                </option>
              ))}
            </select>
          </div>
        </div>

        {perfil === 'tecnico' && (
          <div className="space-y-1">
            <label htmlFor="registro" className={rotulo}>
              Registro no conselho (CRP ou CRM)
            </label>
            <input
              id="registro"
              maxLength={30}
              value={registro}
              onChange={(e) => setRegistro(e.target.value)}
              className={campo}
            />
          </div>
        )}

        <div className="space-y-1">
          <label htmlFor="cns" className={rotulo}>
            CNS (opcional)
          </label>
          <input
            id="cns"
            inputMode="numeric"
            pattern="\d{15}"
            maxLength={15}
            title="O CNS tem 15 dígitos"
            value={cns}
            onChange={(e) => setCns(e.target.value.replace(/\D/g, ''))}
            className={campo}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="senha" className={rotulo}>
            Senha inicial
          </label>
          <div className="relative">
            <input
              id="senha"
              required
              minLength={6}
              type={verSenha ? 'text' : 'password'}
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              aria-describedby="dica-senha"
              className={`${campo} pr-20`}
            />
            <button
              type="button"
              onClick={() => setVerSenha((v) => !v)}
              aria-pressed={verSenha}
              className="absolute inset-y-0 right-2 my-auto h-8 rounded px-2 text-xs font-medium text-[#124d42] hover:bg-[#124d42]/10"
            >
              {verSenha ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          <p id="dica-senha" className="text-xs text-[#124d42]/70">
            Mínimo de 6 caracteres.
          </p>
        </div>

        <button
          disabled={enviando}
          className="w-full rounded-lg bg-[#124d42] py-2.5 text-sm font-medium text-white transition hover:bg-[#0e3d34] disabled:opacity-60"
        >
          {enviando ? 'Cadastrando…' : 'Cadastrar profissional'}
        </button>
      </form>
    </main>
  );
}