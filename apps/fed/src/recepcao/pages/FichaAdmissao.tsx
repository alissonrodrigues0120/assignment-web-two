import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer, Save } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import PageHeader from '../../compartilhado/components/PageHeader';
import {
  ApiError,
  listarOrigens,
  registrarAcolhimento,
  type Origem as OrigemEncaminhamento,
  type PacienteCriado,
} from '../../lib/api';

interface Form {
  numeroProntuario: string;
  dataAdmissao: string;
  cns: string;
  cpf: string;
  nome: string;
  nomeSocial: string;
  dataNascimento: string;
  genero: string;
  trans: boolean;
  etniaCor: string;
  filiacao: string;
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
  telefone: string;
  escolaridadeNivel: string;
  escolaridadeSituacao: string;
  estadoCivil: string;
  conjuge: string;
  temFilhos: string;
  qtdFilhos: string;
  gestacoes: string;
  partos: string;
  abortos: string;
  respNome: string;
  respTelefone: string;
  profissao: string;
  situacaoOcupacional: string;
  rendaFamiliar: string;
  rendas: string[];
  rendaOutros: string;
  resideCom: string;
  queixaPrincipal: string;
  origemId: string;
  encaminhamentoDoc: string;
  temDiagnostico: string;
  diagnostico: string;
  comorbidades: string;
}

type Chave = { [K in keyof Form]: Form[K] extends string ? K : never }[keyof Form];

const criarInicial = (dataBase: string): Form => ({
  numeroProntuario: '',
  dataAdmissao: dataBase,
  cns: '',
  cpf: '',
  nome: '',
  nomeSocial: '',
  dataNascimento: '',
  genero: '',
  trans: false,
  etniaCor: '',
  filiacao: '',
  endereco: '',
  bairro: '',
  cidade: 'Quixadá',
  uf: 'CE',
  telefone: '',
  escolaridadeNivel: '',
  escolaridadeSituacao: '',
  estadoCivil: '',
  conjuge: '',
  temFilhos: '',
  qtdFilhos: '',
  gestacoes: '',
  partos: '',
  abortos: '',
  respNome: '',
  respTelefone: '',
  profissao: '',
  situacaoOcupacional: '',
  rendaFamiliar: '',
  rendas: [],
  rendaOutros: '',
  resideCom: '',
  queixaPrincipal: '',
  origemId: '',
  encaminhamentoDoc: '',
  temDiagnostico: '',
  diagnostico: '',
  comorbidades: '',
});

const t = (v: string) => (v.trim() === '' ? undefined : v.trim());
const n = (v: string) => (v.trim() === '' ? undefined : Number(v.replace(',', '.')));
const digitos = (v: string) => t(v.replace(/\D/g, ''));

function paraInputDate(ddMmAaaa?: string): string {
  if (!ddMmAaaa) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(ddMmAaaa)) return ddMmAaaa;
  const partes = ddMmAaaa.split('/');
  if (partes.length === 3) {
    const [dia, mes, ano] = partes;
    return `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
  }
  return '';
}

function idade(nasc: string) {
  if (!nasc) return '';
  const d = new Date(`${nasc}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  const hoje = new Date();
  let a = hoje.getFullYear() - d.getFullYear();
  if (hoje < new Date(hoje.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a >= 0 ? String(a) : '';
}

const entrada =
  'w-full rounded-lg border border-[#cfe0da] bg-white px-3 py-2 text-sm text-[#12332c] outline-none transition focus:border-[#2bb08a] focus:ring-2 focus:ring-[#2bb08a]/25';

function Campo({
  label,
  span = 'md:col-span-6',
  children,
}: {
  label: string;
  span?: string;
  children: ReactNode;
}) {
  return (
    <label className={`col-span-1 flex flex-col gap-1.5 ${span}`}>
      <span className="text-sm font-medium text-[#3f6358]">{label}</span>
      {children}
    </label>
  );
}

function Opcoes({
  valor,
  onChange,
  opcoes,
}: {
  valor: string;
  onChange: (v: string) => void;
  opcoes: [string, string][];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map(([v, rotulo]) => (
        <button
          key={v}
          type="button"
          aria-pressed={valor === v}
          onClick={() => onChange(valor === v ? '' : v)}
          className={`rounded-full border px-3.5 py-1.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2bb08a] ${
            valor === v
              ? 'border-[#124d42] bg-[#124d42] text-white'
              : 'border-[#cfe0da] bg-white text-[#2f4f46] hover:border-[#2bb08a]'
          }`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#d5e6e0] bg-white p-5 sm:p-7">
      <h2 className="mb-5 font-serif text-xl font-semibold text-[#124d42]">{titulo}</h2>
      <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-6">{children}</div>
    </section>
  );
}

export default function FichaAdmissao() {
  const { hoje, pacientes, agendamentos } = useData();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const dataBase = hoje.toLocaleDateString('en-CA');

  const [f, setF] = useState<Form>(() => criarInicial(dataBase));
  const [origens, setOrigens] = useState<OrigemEncaminhamento[]>([]);
  const [erros, setErros] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [salvo, setSalvo] = useState<PacienteCriado | null>(null);

  useEffect(() => {
    let ativo = true;

    listarOrigens()
      .then((resultado) => {
        if (ativo) setOrigens(resultado);
      })
      .catch((err: unknown) => {
        if (ativo) {
          setErros([
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar as origens de encaminhamento.',
          ]);
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    const pacienteId = searchParams.get('pacienteId');
    const agendamentoId = searchParams.get('agendamentoId');
    const pac = pacienteId ? pacientes.find((p) => p.id === pacienteId) : undefined;
    const ag = agendamentoId ? agendamentos.find((a) => a.id === agendamentoId) : undefined;
    const origemId = origens.find((origem) => origem.nome === pac?.comoChegou)?.id;

    if (pac || ag) {
      setF((prev) => ({
        ...prev,
        numeroProntuario: pac?.codigo ?? prev.numeroProntuario,
        cns: pac?.sus ?? prev.cns,
        nome: pac?.nome ?? prev.nome,
        dataNascimento: paraInputDate(pac?.nascimento) || prev.dataNascimento,
        telefone: pac?.telefone ?? prev.telefone,
        origemId: origemId ? String(origemId) : prev.origemId,
        queixaPrincipal: ag?.obs ?? prev.queixaPrincipal,
      }));
    }
  }, [searchParams, pacientes, agendamentos, origens]);

  const up = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const bind = (k: Chave) => ({
    value: f[k],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      up(k, e.target.value),
  });

  const origemSelecionada = origens.find((origem) => String(origem.id) === f.origemId);
  const exigeDoc = origemSelecionada?.exigeDocumento ?? false;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const faltas: string[] = [];
    if (!f.nome.trim()) faltas.push('Informe o nome do paciente.');
    if (f.cns && digitos(f.cns)?.length !== 15) faltas.push('O CNS deve ter 15 dígitos.');
    if (f.cpf && digitos(f.cpf)?.length !== 11) faltas.push('O CPF deve ter 11 dígitos.');
    if (!origemSelecionada) faltas.push('Selecione como o paciente chegou ao CAPS (encaminhamento).');
    if (origemSelecionada?.exigeDocumento && !f.encaminhamentoDoc.trim()) {
      faltas.push(
        `Encaminhamento via ${origemSelecionada.nome} exige o documento de encaminhamento.`
      );
    }

    if (faltas.length || !origemSelecionada) {
      setErros(
        faltas.length > 0
          ? faltas
          : ['Selecione como o paciente chegou ao CAPS (encaminhamento).']
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setEnviando(true);
    setErros([]);
    try {
      const payload = {
        numeroProntuario: t(f.numeroProntuario),
        dataAdmissao: t(f.dataAdmissao),
        cns: digitos(f.cns),
        cpf: digitos(f.cpf),
        nome: f.nome.trim(),
        nomeSocial: t(f.nomeSocial),
        dataNascimento: t(f.dataNascimento),
        filiacao: t(f.filiacao),
        identidadeGenero: !f.genero
          ? undefined
          : f.genero === 'outro'
            ? 'outro'
            : `${f.genero}_${f.trans ? 'trans' : 'cis'}`,
        etniaCor: t(f.etniaCor),
        endereco: t(f.endereco),
        bairro: t(f.bairro),
        cidade: t(f.cidade),
        uf: t(f.uf.toUpperCase()),
        telefone: t(f.telefone),
        escolaridadeNivel: f.escolaridadeNivel === 'NE' ? undefined : t(f.escolaridadeNivel),
        escolaridadeSituacao:
          f.escolaridadeNivel === 'NE' ? undefined : t(f.escolaridadeSituacao),
        estadoCivil: t(f.estadoCivil),
        conjuge: t(f.conjuge),
        temFilhos: f.temFilhos ? f.temFilhos === 'sim' : undefined,
        qtdFilhos: f.temFilhos === 'sim' ? n(f.qtdFilhos) : undefined,
        gestacoes: n(f.gestacoes),
        partos: n(f.partos),
        abortos: n(f.abortos),
        responsaveis: f.respNome.trim()
          ? [{ nome: f.respNome.trim(), telefone: t(f.respTelefone), principal: true }]
          : [],
        profissao: t(f.profissao),
        situacaoOcupacional: t(f.situacaoOcupacional),
        rendaFamiliar: n(f.rendaFamiliar),
        outrasRendas: f.rendas.map((tipo) => ({
          tipo,
          descricao: tipo === 'OUTROS' ? t(f.rendaOutros) : undefined,
        })),
        resideCom: t(f.resideCom),
        queixaPrincipal: t(f.queixaPrincipal),
        origemId: origemSelecionada.id,
        encaminhamentoDoc: t(f.encaminhamentoDoc),
        diagnostico: f.temDiagnostico === 'sim' ? t(f.diagnostico) : undefined,
        comorbidades: t(f.comorbidades),
      };

      setSalvo(await registrarAcolhimento(payload));
      window.scrollTo({ top: 0 });
    } catch (err) {
      setErros([
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a ficha de admissão.',
      ]);
      if (err instanceof ApiError && err.status === 401) {
        navigate('/login', { replace: true });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setEnviando(false);
    }
  }

  if (salvo) {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#124d42]">Ficha registrada</h1>
        <p className="mt-3 text-[#3f6358]">
          A ficha de admissão de <strong className="text-[#124d42]">{salvo.nome}</strong> foi registrada
          com o prontuário <strong className="text-[#124d42]">{salvo.numeroProntuario}</strong>.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-lg border border-[#cfe0da] px-5 py-2.5 text-sm text-[#2f4f46]"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={() => {
              setSalvo(null);
              setErros([]);
              setF(criarInicial(dataBase));
            }}
            className="rounded-lg bg-[#124d42] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34]"
          >
            Nova ficha
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#ecfaf5] to-white px-4 py-8">
      <form onSubmit={enviar} className="mx-auto flex max-w-4xl flex-col gap-6" noValidate>
        <PageHeader
          eyebrow="Prefeitura Municipal de Quixadá · Secretaria Municipal de Saúde · CAPS"
          title="Ficha de admissão"
          subtitle="Cadastro e acolhimento inicial"
          actions={
            <>
              <button type="button" className="btn" onClick={() => navigate(-1)}>
                <ArrowLeft size={16} /> Voltar
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
                <Printer size={16} /> Imprimir
              </button>
            </>
          }
        />

        {erros.length > 0 && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p className="font-medium">Corrija antes de salvar:</p>
            <ul className="mt-1 list-disc pl-5">
              {erros.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        <Secao titulo="Dados de identificação">
          <Campo label="Nº do prontuário" span="md:col-span-2">
            <input className={entrada} placeholder="Gerado automaticamente" {...bind('numeroProntuario')} />
          </Campo>
          <Campo label="Data de admissão" span="md:col-span-2">
            <input type="date" className={entrada} {...bind('dataAdmissao')} />
          </Campo>
          <Campo label="CPF" span="md:col-span-2">
            <input inputMode="numeric" className={entrada} {...bind('cpf')} />
          </Campo>
          <Campo label="CNS (Cartão Nacional de Saúde)" span="md:col-span-3">
            <input inputMode="numeric" className={entrada} {...bind('cns')} />
          </Campo>
          <Campo label="Data de nascimento" span="md:col-span-2">
            <input type="date" className={entrada} {...bind('dataNascimento')} />
          </Campo>
          <Campo label="Idade" span="md:col-span-1">
            <input readOnly className={`${entrada} bg-[#f3f8f6]`} value={idade(f.dataNascimento)} />
          </Campo>
          <Campo label="Nome completo *" span="md:col-span-3">
            <input className={entrada} {...bind('nome')} />
          </Campo>
          <Campo label="Nome social" span="md:col-span-3">
            <input className={entrada} {...bind('nomeSocial')} />
          </Campo>
          <Campo label="Gênero" span="md:col-span-4">
            <Opcoes
              valor={f.genero}
              onChange={(v) => up('genero', v)}
              opcoes={[
                ['mulher', 'Mulher'],
                ['homem', 'Homem'],
                ['outro', 'Outro'],
              ]}
            />
            {(f.genero === 'mulher' || f.genero === 'homem') && (
              <span className="mt-1 flex items-center gap-2 text-sm text-[#2f4f46]">
                <input
                  type="checkbox"
                  checked={f.trans}
                  onChange={(e) => up('trans', e.target.checked)}
                />
                Pessoa trans
              </span>
            )}
          </Campo>
          <Campo label="Etnia/Cor" span="md:col-span-2">
            <select className={entrada} {...bind('etniaCor')}>
              <option value="">Selecione</option>
              <option value="branca">Branca</option>
              <option value="preta">Preta</option>
              <option value="parda">Parda</option>
              <option value="amarela">Amarela</option>
              <option value="indigena">Indígena</option>
              <option value="nao_informada">Não informada</option>
            </select>
          </Campo>
          <Campo label="Filiação">
            <input className={entrada} {...bind('filiacao')} />
          </Campo>
          <Campo label="Endereço" span="md:col-span-4">
            <input className={entrada} {...bind('endereco')} />
          </Campo>
          <Campo label="Bairro" span="md:col-span-2">
            <input className={entrada} {...bind('bairro')} />
          </Campo>
          <Campo label="Cidade" span="md:col-span-3">
            <input className={entrada} {...bind('cidade')} />
          </Campo>
          <Campo label="UF" span="md:col-span-1">
            <input maxLength={2} className={entrada} {...bind('uf')} />
          </Campo>
          <Campo label="Contato" span="md:col-span-2">
            <input type="tel" className={entrada} {...bind('telefone')} />
          </Campo>
          <Campo label="Escolaridade">
            <Opcoes
              valor={f.escolaridadeNivel}
              onChange={(v) => up('escolaridadeNivel', v)}
              opcoes={[
                ['IEF1', 'Fundamental 1'],
                ['IEF2', 'Fundamental 2'],
                ['IEM', 'Médio'],
                ['IES', 'Superior'],
                ['NE', 'Não estudou'],
              ]}
            />
            {f.escolaridadeNivel && f.escolaridadeNivel !== 'NE' && (
              <div className="mt-1">
                <Opcoes
                  valor={f.escolaridadeSituacao}
                  onChange={(v) => up('escolaridadeSituacao', v)}
                  opcoes={[
                    ['completo', 'Completo'],
                    ['incompleto', 'Incompleto'],
                    ['cursando', 'Cursando'],
                  ]}
                />
              </div>
            )}
          </Campo>
          <Campo label="Estado civil">
            <Opcoes
              valor={f.estadoCivil}
              onChange={(v) => up('estadoCivil', v)}
              opcoes={[
                ['casado', 'Casado(a)'],
                ['solteiro', 'Solteiro(a)'],
                ['uniao_consensual', 'União consensual'],
                ['viuvo', 'Viúvo(a)'],
                ['separado_divorciado', 'Separado(a)/Divorciado(a)'],
              ]}
            />
          </Campo>
          <Campo label="Cônjuge" span="md:col-span-3">
            <input className={entrada} {...bind('conjuge')} />
          </Campo>
          <Campo label="Filhos" span="md:col-span-3">
            <div className="flex items-center gap-3">
              <Opcoes
                valor={f.temFilhos}
                onChange={(v) => up('temFilhos', v)}
                opcoes={[
                  ['sim', 'Sim'],
                  ['nao', 'Não'],
                ]}
              />
              {f.temFilhos === 'sim' && (
                <input
                  type="number"
                  min={0}
                  aria-label="Quantidade de filhos"
                  placeholder="Quantos?"
                  className={`${entrada} w-28`}
                  {...bind('qtdFilhos')}
                />
              )}
            </div>
          </Campo>
          {f.genero !== 'homem' && (
            <>
              <Campo label="Gestações" span="md:col-span-2">
                <input type="number" min={0} className={entrada} {...bind('gestacoes')} />
              </Campo>
              <Campo label="Partos" span="md:col-span-2">
                <input type="number" min={0} className={entrada} {...bind('partos')} />
              </Campo>
              <Campo label="Abortos" span="md:col-span-2">
                <input type="number" min={0} className={entrada} {...bind('abortos')} />
              </Campo>
            </>
          )}
          <Campo label="Responsável" span="md:col-span-4">
            <input className={entrada} {...bind('respNome')} />
          </Campo>
          <Campo label="Contato do responsável" span="md:col-span-2">
            <input type="tel" className={entrada} {...bind('respTelefone')} />
          </Campo>
        </Secao>

        <Secao titulo="Dados socioeconômicos">
          <Campo label="Profissão" span="md:col-span-3">
            <input className={entrada} {...bind('profissao')} />
          </Campo>
          <Campo label="Situação atual" span="md:col-span-3">
            <input
              className={entrada}
              placeholder="Ex.: desempregado, aposentado"
              {...bind('situacaoOcupacional')}
            />
          </Campo>
          <Campo label="Renda familiar (R$)" span="md:col-span-2">
            <input inputMode="decimal" className={entrada} {...bind('rendaFamiliar')} />
          </Campo>
          <Campo label="Outras rendas" span="md:col-span-4">
            <div className="flex flex-wrap gap-2">
              {[
                ['LOAS', 'LOAS'],
                ['BOLSA_FAMILIA', 'Bolsa Família'],
                ['PENSAO', 'Pensão'],
                ['OUTROS', 'Outros'],
              ].map(([v, r]) => {
                const ativo = f.rendas.includes(v);
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={ativo}
                    onClick={() =>
                      up('rendas', ativo ? f.rendas.filter((x) => x !== v) : [...f.rendas, v])
                    }
                    className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                      ativo
                        ? 'border-[#124d42] bg-[#124d42] text-white'
                        : 'border-[#cfe0da] bg-white text-[#2f4f46] hover:border-[#2bb08a]'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
            {f.rendas.includes('OUTROS') && (
              <input
                aria-label="Qual outra renda"
                placeholder="Qual?"
                className={`${entrada} mt-1`}
                {...bind('rendaOutros')}
              />
            )}
          </Campo>
          <Campo label="Reside com">
            <input className={entrada} {...bind('resideCom')} />
          </Campo>
        </Secao>

        <Secao titulo="Dados clínicos">
          <Campo label="Queixa principal">
            <textarea rows={3} className={entrada} {...bind('queixaPrincipal')} />
          </Campo>
          <Campo label="Encaminhamento *">
            <Opcoes
              valor={f.origemId}
              onChange={(v) => up('origemId', v)}
              opcoes={origens.map((origem): [string, string] => [
                String(origem.id),
                origem.nome,
              ])}
            />
          </Campo>
          {exigeDoc && (
            <Campo label={`Documento de encaminhamento (${origemSelecionada?.nome}) *`}>
              <input
                className={entrada}
                placeholder="Nº ou identificação do documento"
                {...bind('encaminhamentoDoc')}
              />
            </Campo>
          )}
          <Campo label="Diagnósticos">
            <Opcoes
              valor={f.temDiagnostico}
              onChange={(v) => up('temDiagnostico', v)}
              opcoes={[
                ['nao', 'Não'],
                ['sim', 'Sim'],
              ]}
            />
            {f.temDiagnostico === 'sim' && (
              <input
                aria-label="Qual diagnóstico"
                placeholder="Qual?"
                className={`${entrada} mt-1`}
                {...bind('diagnostico')}
              />
            )}
          </Campo>
          <Campo label="Comorbidades">
            <input className={entrada} {...bind('comorbidades')} />
          </Campo>
        </Secao>

        <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-[#d5e6e0] bg-white/90 px-4 py-4 backdrop-blur">
          <button
            type="button"
            onClick={() => setF(criarInicial(dataBase))}
            className="rounded-lg border border-[#cfe0da] px-5 py-2.5 text-sm text-[#2f4f46] hover:bg-[#f3f8f6]"
          >
            Limpar
          </button>
          <button
            type="submit"
            disabled={enviando}
            className="inline-flex items-center gap-2 rounded-lg bg-[#124d42] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34] disabled:opacity-60"
          >
            <Save size={16} />
            {enviando ? 'Salvando…' : 'Salvar admissão'}
          </button>
        </div>
      </form>
    </main>
  );
}