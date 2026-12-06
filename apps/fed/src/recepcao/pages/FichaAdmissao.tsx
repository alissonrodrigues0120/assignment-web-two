import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer, Save } from 'lucide-react';
import { useData } from '../../compartilhado/context/DataContext';
import PageHeader from '../../compartilhado/components/PageHeader';
import {
  ApiError,
  atualizarPaciente,
  buscarPaciente,
  listarOrigens,
  registrarAcolhimento,
  type Origem as OrigemEncaminhamento,
  type PacienteCriado,
  type PacienteDetalhe,
} from '../../lib/api';

interface CriseForm {
  id?: string;
  dataCrise: string;
  descricao: string;
  houveInternacao: boolean;
}

interface FamiliarForm {
  id?: string;
  parentesco: string;
  descricao: string;
}

interface MedicamentoForm {
  id?: string;
  nome: string;
  concentracao: string;
  forma: string;
  posologia: string;
  dataInicio: string;
  dataFim: string;
  ativo: boolean;
}

interface Form {
  numeroProntuario: string;
  dataAdmissao: string;
  cns: string;
  cpf: string;
  nome: string;
  nomeSocial: string;
  dataNascimento: string;
  genero: string;
  generoOutro: string;
  trans: boolean;
  etniaCor: string;
  nomeMae: string;
  nomePai: string;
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
  crises: CriseForm[];
  familia: FamiliarForm[];
  medicamentos: MedicamentoForm[];
}

type Chave = { [K in keyof Form]: Form[K] extends string ? K : never }[keyof Form];
type Erros = Partial<Record<keyof Form, string>>;

const criarInicial = (): Form => ({
  numeroProntuario: '',
  dataAdmissao: dataLocalIso(),
  cns: '',
  cpf: '',
  nome: '',
  nomeSocial: '',
  dataNascimento: '',
  genero: '',
  generoOutro: '',
  trans: false,
  etniaCor: '',
  nomeMae: '',
  nomePai: '',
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
  crises: [],
  familia: [],
  medicamentos: [],
});

/* ------------------------------------------------------------------ */
/* Utilitários de conversão                                            */
/* ------------------------------------------------------------------ */

const t = (v: string) => (v.trim() === '' ? undefined : v.trim());
const somenteDigitos = (v: string) => v.replace(/\D/g, '');
const digitos = (v: string) => t(somenteDigitos(v));
const inteiro = (v: string) => (v === '' ? undefined : parseInt(v, 10));
// "1.234,56" -> 1234.56
const moeda = (v: string) => (v === '' ? undefined : Number(v.replace(/\./g, '').replace(',', '.')));

// Data de hoje (fuso local) no formato AAAA-MM-DD, lida do relógio do computador.
function dataLocalIso() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

/* ------------------------------------------------------------------ */
/* Máscaras (aplicadas enquanto a pessoa digita)                       */
/* ------------------------------------------------------------------ */

function mascaraCpf(v: string) {
  const d = somenteDigitos(v).slice(0, 11);
  const [a, b, c, e] = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9), d.slice(9, 11)];
  if (e) return `${a}.${b}.${c}-${e}`;
  if (c) return `${a}.${b}.${c}`;
  if (b) return `${a}.${b}`;
  return a;
}

function mascaraCns(v: string) {
  const d = somenteDigitos(v).slice(0, 15);
  return [d.slice(0, 3), d.slice(3, 7), d.slice(7, 11), d.slice(11, 15)].filter(Boolean).join(' ');
}

function mascaraTelefone(v: string) {
  const d = somenteDigitos(v).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function mascaraMoeda(v: string) {
  const d = somenteDigitos(v).slice(0, 9);
  if (d === '') return '';
  return (Number(d) / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Aceita só letras (com acentos), espaço, apóstrofo, hífen e ponto.
const limparNome = (v: string) =>
  v
    .replace(/[^\p{L}\s'’.\-]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^\s+/, '');

// Até 2 dígitos, sem zeros à esquerda.
const mascaraInteiro = (v: string) => somenteDigitos(v).replace(/^0+(?=\d)/, '').slice(0, 2);

const mascaraProntuario = (v: string) => v.replace(/[^\w.\/-]/g, '');

const mascaras: Partial<Record<Chave, (v: string) => string>> = {
  numeroProntuario: mascaraProntuario,
  cpf: mascaraCpf,
  cns: mascaraCns,
  nome: limparNome,
  nomeSocial: limparNome,
  generoOutro: limparNome,
  nomeMae: limparNome,
  nomePai: limparNome,
  cidade: limparNome,
  uf: (v) => v.replace(/[^a-zA-Z]/g, '').toUpperCase(),
  telefone: mascaraTelefone,
  conjuge: limparNome,
  qtdFilhos: mascaraInteiro,
  gestacoes: mascaraInteiro,
  partos: mascaraInteiro,
  abortos: mascaraInteiro,
  respNome: limparNome,
  respTelefone: mascaraTelefone,
  profissao: limparNome,
  rendaFamiliar: mascaraMoeda,
};

const limites: Partial<Record<Chave, number>> = {
  numeroProntuario: 20,
  cpf: 14,
  cns: 18,
  nome: 120,
  nomeSocial: 120,
  generoOutro: 80,
  nomeMae: 120,
  nomePai: 120,
  endereco: 150,
  bairro: 80,
  cidade: 80,
  uf: 2,
  telefone: 15,
  conjuge: 120,
  qtdFilhos: 2,
  gestacoes: 2,
  partos: 2,
  abortos: 2,
  respNome: 120,
  respTelefone: 15,
  profissao: 80,
  situacaoOcupacional: 80,
  rendaFamiliar: 12,
  rendaOutros: 80,
  resideCom: 120,
  queixaPrincipal: 2000,
  encaminhamentoDoc: 60,
  diagnostico: 200,
  comorbidades: 200,
};

/* ------------------------------------------------------------------ */
/* Validações                                                          */
/* ------------------------------------------------------------------ */

function cpfValido(c: string) {
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = (base: string, pesoInicial: number) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (pesoInicial - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(c.slice(0, 9), 10) === Number(c[9]) && dv(c.slice(0, 10), 11) === Number(c[10]);
}

function cnsValido(c: string) {
  if (!/^\d{15}$/.test(c)) return false;
  if (/^[12]/.test(c)) {
    const pis = c.slice(0, 11);
    let soma = 0;
    for (let i = 0; i < 11; i++) soma += Number(pis[i]) * (15 - i);
    let dv = 11 - (soma % 11);
    if (dv === 11) dv = 0;
    const esperado = dv === 10 ? `${pis}001${11 - ((soma + 2) % 11)}` : `${pis}000${dv}`;
    return c === esperado;
  }
  if (/^[789]/.test(c)) {
    let soma = 0;
    for (let i = 0; i < 15; i++) soma += Number(c[i]) * (15 - i);
    return soma % 11 === 0;
  }
  return false;
}

function telefoneValido(v: string) {
  const d = somenteDigitos(v);
  if (d.length !== 10 && d.length !== 11) return false;
  if (Number(d.slice(0, 2)) < 11) return false;
  return d.length === 10 || d[2] === '9';
}

function dataValida(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [a, m, d] = iso.split('-').map(Number);
  const dt = new Date(a, m - 1, d);
  return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function calcularIdade(nasc: string, hojeIso: string) {
  if (!dataValida(nasc) || nasc > hojeIso) return '';
  const [an, mn, dn] = nasc.split('-').map(Number);
  const [ah, mh, dh] = hojeIso.split('-').map(Number);
  let a = ah - an;
  if (mh < mn || (mh === mn && dh < dn)) a--;
  return `${a} ${a === 1 ? 'ano' : 'anos'}`;
}

/* ------------------------------------------------------------------ */
/* Conversão da API para o formulário (modo edição)                    */
/* ------------------------------------------------------------------ */

function formatarMoeda(valor?: string | number | null): string {
  if (valor === null || valor === undefined || valor === '') return '';
  const numero = typeof valor === 'number' ? valor : Number(valor);
  if (!Number.isFinite(numero)) return '';
  return numero.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function separarFiliacao(filiacao?: string | null) {
  if (!filiacao) return { nomeMae: '', nomePai: '' };
  const mae = filiacao.match(/(?:^|;\s*)M[ãa]e:\s*([^;]*)/i)?.[1]?.trim() ?? '';
  const pai = filiacao.match(/(?:^|;\s*)Pai:\s*([^;]*)/i)?.[1]?.trim() ?? '';
  // Registros antigos podem ter a filiação como texto livre.
  if (!mae && !pai) return { nomeMae: filiacao.trim(), nomePai: '' };
  return { nomeMae: mae, nomePai: pai };
}

function generoDeIdentidade(valor?: string | null) {
  if (!valor) return { genero: '', trans: false, generoOutro: '' };
  if (valor === 'outro') return { genero: 'outro', trans: false, generoOutro: '' };
  const [genero, variante] = valor.split('_');
  return { genero, trans: variante === 'trans', generoOutro: '' };
}

function formDePaciente(paciente: PacienteDetalhe): Form {
  const inicial = criarInicial();
  const admissao = paciente.admissoes?.[0];
  const filiacao = separarFiliacao(paciente.filiacao);
  const genero = generoDeIdentidade(paciente.identidadeGenero);
  const responsavel =
    paciente.responsaveis?.find((item) => item.principal) ??
    paciente.responsaveis?.[0];
  const outrasRendas = paciente.outrasRendas ?? [];

  return {
    ...inicial,
    numeroProntuario: paciente.numeroProntuario ?? '',
    dataAdmissao: admissao?.dataAdmissao
      ? admissao.dataAdmissao.slice(0, 10)
      : inicial.dataAdmissao,
    cns: somenteDigitos(paciente.cns ?? ''),
    cpf: somenteDigitos(paciente.cpf ?? ''),
    nome: paciente.nome ?? '',
    nomeSocial: paciente.nomeSocial ?? '',
    dataNascimento: paciente.dataNascimento?.slice(0, 10) ?? '',
    ...genero,
    etniaCor: paciente.etniaCor ?? '',
    nomeMae: filiacao.nomeMae,
    nomePai: filiacao.nomePai,
    endereco: paciente.endereco ?? '',
    bairro: paciente.bairro ?? '',
    cidade: paciente.cidade ?? inicial.cidade,
    uf: paciente.uf ?? inicial.uf,
    telefone: paciente.telefone ? mascaraTelefone(paciente.telefone) : '',
    escolaridadeNivel: paciente.escolaridadeNivel ?? '',
    escolaridadeSituacao: paciente.escolaridadeSituacao ?? '',
    estadoCivil: paciente.estadoCivil ?? '',
    conjuge: paciente.conjuge ?? '',
    temFilhos:
      paciente.temFilhos === null || paciente.temFilhos === undefined
        ? ''
        : paciente.temFilhos
          ? 'sim'
          : 'nao',
    qtdFilhos: paciente.qtdFilhos != null ? String(paciente.qtdFilhos) : '',
    gestacoes: paciente.gestacoes != null ? String(paciente.gestacoes) : '',
    partos: paciente.partos != null ? String(paciente.partos) : '',
    abortos: paciente.abortos != null ? String(paciente.abortos) : '',
    respNome: responsavel?.nome ?? '',
    respTelefone: responsavel?.telefone
      ? mascaraTelefone(responsavel.telefone)
      : '',
    profissao: paciente.profissao ?? '',
    situacaoOcupacional: paciente.situacaoOcupacional ?? '',
    rendaFamiliar: formatarMoeda(paciente.rendaFamiliar),
    rendas: outrasRendas.map((item) => item.tipo),
    rendaOutros:
      outrasRendas.find((item) => item.tipo === 'OUTROS')?.descricao ?? '',
    resideCom: paciente.resideCom ?? '',
    queixaPrincipal: admissao?.queixaPrincipal ?? '',
    origemId: admissao?.origemId != null ? String(admissao.origemId) : '',
    encaminhamentoDoc: admissao?.encaminhamentoDoc ?? '',
    temDiagnostico: admissao?.diagnostico ? 'sim' : 'nao',
    diagnostico: admissao?.diagnostico ?? '',
    comorbidades: admissao?.comorbidades ?? '',
    crises: (paciente.historicoCrises ?? []).map((crise) => ({
      id: crise.id,
      dataCrise: crise.dataCrise?.slice(0, 10) ?? '',
      descricao: crise.descricao,
      houveInternacao: Boolean(crise.houveInternacao),
    })),
    familia: (paciente.historicoFamiliar ?? []).map((item) => ({
      id: item.id,
      parentesco: item.parentesco ?? '',
      descricao: item.descricao,
    })),
    medicamentos: (paciente.medicamentos ?? []).map((item) => ({
      id: item.id,
      nome: item.medicamento.nome,
      concentracao: item.medicamento.concentracao ?? '',
      forma: item.medicamento.forma ?? '',
      posologia: item.posologia ?? '',
      dataInicio: item.dataInicio?.slice(0, 10) ?? '',
      dataFim: item.dataFim?.slice(0, 10) ?? '',
      ativo: item.ativo ?? true,
    })),
  };
}

// A ordem em que os erros são inseridos segue a ordem dos campos na tela
// (o primeiro erro é o campo que recebe o foco ao tentar salvar).
function validar(
  f: Form,
  origem: OrigemEncaminhamento | undefined,
  hojeIso: string,
  editando = false
): Erros {
  const e: Erros = {};
  const cpf = somenteDigitos(f.cpf);
  if (!cpf) {
    // Em edição, pacientes antigos podem não ter CPF/CNS cadastrados.
    if (!editando) e.cpf = 'Informe o CPF.';
  } else {
    if (cpf.length !== 11) e.cpf = 'O CPF deve ter 11 dígitos.';
    else if (!cpfValido(cpf)) e.cpf = 'CPF inválido. Confira os números.';
  }

  const cns = somenteDigitos(f.cns);
  if (!cns) {
    if (!editando) e.cns = 'Informe o CNS (Cartão Nacional de Saúde).';
  } else {
    if (cns.length !== 15) e.cns = 'O CNS deve ter 15 dígitos.';
    else if (!cnsValido(cns)) e.cns = 'CNS inválido. Confira os números.';
  }

  if (f.dataNascimento) {
    if (!dataValida(f.dataNascimento)) e.dataNascimento = 'Data de nascimento inválida.';
    else if (f.dataNascimento > hojeIso) e.dataNascimento = 'O nascimento não pode ser futuro.';
    else if (f.dataNascimento < '1900-01-01') e.dataNascimento = 'Informe um ano a partir de 1900.';
  }

  if (f.nome.trim().length < 3) e.nome = 'Informe o nome completo do paciente.';

  if (!editando && f.genero === 'outro' && !f.generoOutro.trim()) {
    e.generoOutro = 'Especifique o gênero.';
  }

  if (f.uf && !UFS.includes(f.uf)) e.uf = 'UF inválida.';

  if (f.telefone && !telefoneValido(f.telefone)) {
    e.telefone = 'Telefone inválido. Use DDD + número, ex.: (88) 99999-9999.';
  }

  if (f.temFilhos === 'sim') {
    const q = inteiro(f.qtdFilhos);
    if (q === undefined || q < 1) e.qtdFilhos = 'Informe quantos filhos (mínimo 1).';
  }

  if (f.genero !== 'homem') {
    const g = inteiro(f.gestacoes);
    const p = inteiro(f.partos) ?? 0;
    const a = inteiro(f.abortos) ?? 0;
    if (g !== undefined && p + a > g) {
      e.gestacoes = 'Partos + abortos não podem passar do número de gestações.';
    } else if (g === undefined && p + a > 0) {
      e.gestacoes = 'Informe o número de gestações.';
    }
  }

  if (!f.respNome.trim() && f.respTelefone) {
    e.respNome = 'Informe o nome do responsável.';
  }
  if (f.respTelefone && !telefoneValido(f.respTelefone)) {
    e.respTelefone = 'Telefone inválido. Use DDD + número.';
  }

  if (f.rendas.includes('OUTROS') && !f.rendaOutros.trim()) {
    e.rendaOutros = 'Descreva a outra renda.';
  }

  if (!origem) e.origemId = 'Selecione como o paciente chegou ao CAPS.';
  if (origem?.exigeDocumento && !f.encaminhamentoDoc.trim()) {
    e.encaminhamentoDoc = `Encaminhamento via ${origem.nome} exige o documento de encaminhamento.`;
  }

  if (f.temDiagnostico === 'sim' && !f.diagnostico.trim()) {
    e.diagnostico = "Informe o diagnóstico ou marque 'Não'.";
  }

  if (f.crises.some((crise) => !crise.descricao.trim())) {
    e.crises = 'Descreva todas as crises ou remova as linhas vazias.';
  }
  if (f.familia.some((item) => !item.descricao.trim())) {
    e.familia = 'Descreva todos os históricos familiares ou remova as linhas vazias.';
  }
  if (f.medicamentos.some((item) => !item.nome.trim())) {
    e.medicamentos = 'Informe o medicamento em todas as linhas ou remova as linhas vazias.';
  }

  return e;
}

/* ------------------------------------------------------------------ */
/* Componentes visuais                                                 */
/* ------------------------------------------------------------------ */

const baseEntrada =
  'rounded-lg border border-[#cfe0da] px-3 py-2 text-sm outline-none transition placeholder:text-[#8aa59c] focus:border-[#2bb08a] focus:ring-2 focus:ring-[#2bb08a]/25 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-200';
const entrada = `w-full bg-white text-[#12332c] ${baseEntrada}`;
const entradaCurta = `w-28 bg-white text-[#12332c] ${baseEntrada}`;
const entradaLeitura = `w-full bg-[#f3f8f6] text-[#3f6358] ${baseEntrada}`;

function Campo({
  chave,
  label,
  obrigatorio = false,
  grupo = false,
  span = 'md:col-span-6',
  erro,
  children,
}: {
  chave: string;
  label: string;
  obrigatorio?: boolean;
  grupo?: boolean;
  span?: string;
  erro?: string;
  children: ReactNode;
}) {
  const rotuloId = `f-${chave}-rotulo`;
  const erroId = `f-${chave}-erro`;
  const classeRotulo = 'text-sm font-medium text-[#3f6358]';
  const conteudo = (
    <>
      {label}
      {obrigatorio && (
        <span aria-hidden="true" className="ml-1 text-base font-bold leading-none text-red-600">
          *
        </span>
      )}
    </>
  );

  return (
    <div
      className={`col-span-1 flex min-w-0 flex-col gap-1.5 ${span}`}
      role={grupo ? 'group' : undefined}
      aria-labelledby={grupo ? rotuloId : undefined}
      aria-describedby={grupo && erro ? erroId : undefined}
    >
      {grupo ? (
        <span id={rotuloId} className={classeRotulo}>
          {conteudo}
        </span>
      ) : (
        <label id={rotuloId} htmlFor={`f-${chave}`} className={classeRotulo}>
          {conteudo}
        </label>
      )}
      {children}
      {erro && (
        <p id={erroId} className="text-xs font-medium text-red-700">
          {erro}
        </p>
      )}
    </div>
  );
}

function Pilula({
  ativo,
  onClick,
  children,
}: {
  ativo: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2bb08a] ${
        ativo
          ? 'border-[#124d42] bg-[#124d42] text-white'
          : 'border-[#cfe0da] bg-white text-[#2f4f46] hover:border-[#2bb08a]'
      }`}
    >
      {children}
    </button>
  );
}

function Opcoes({
  id,
  valor,
  onChange,
  opcoes,
}: {
  id: string;
  valor: string;
  onChange: (v: string) => void;
  opcoes: [string, string][];
}) {
  return (
    <div id={id} className="flex flex-wrap gap-2">
      {opcoes.map(([v, rotulo]) => (
        <Pilula key={v} ativo={valor === v} onClick={() => onChange(valor === v ? '' : v)}>
          {rotulo}
        </Pilula>
      ))}
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#d5e6e0] bg-white p-5 sm:p-7 print:break-inside-avoid">
      <h2 className="mb-5 font-serif text-xl font-semibold text-[#124d42]">{titulo}</h2>
      <div className="grid grid-cols-1 gap-x-5 gap-y-5 md:grid-cols-6">{children}</div>
    </section>
  );
}

function focarCampo(chave: string) {
  const el = document.getElementById(`f-${chave}`);
  if (!el) return;
  const alvo = el.matches('input,select,textarea,button')
    ? el
    : el.querySelector<HTMLElement>('button,input,select,textarea');
  alvo?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  alvo?.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */

export default function FichaAdmissao() {
  const { pacientes, agendamentos, recarregarPacientes } = useData();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { id: pacienteEdicaoId } = useParams<{ id: string }>();
  const editando = Boolean(pacienteEdicaoId);

  const dataBase = dataLocalIso();
  const pacienteId = searchParams.get('pacienteId');
  const agendamentoId = searchParams.get('agendamentoId');

  const [f, setF] = useState<Form>(() => criarInicial());
  const [origens, setOrigens] = useState<OrigemEncaminhamento[]>([]);
  const [carregandoOrigens, setCarregandoOrigens] = useState(true);
  const [erroOrigens, setErroOrigens] = useState<string | null>(null);
  const [tentativaOrigens, setTentativaOrigens] = useState(0);
  const [tocados, setTocados] = useState<Partial<Record<keyof Form, boolean>>>({});
  const [tentou, setTentou] = useState(false);
  const [erroApi, setErroApi] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [salvo, setSalvo] = useState<PacienteCriado | null>(null);
  const [carregandoEdicao, setCarregandoEdicao] = useState(editando);
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);

  // Evita que o pré-preenchimento sobrescreva o que a pessoa já digitou.
  const pacienteAplicado = useRef<string | null>(null);
  const agendamentoAplicado = useRef<string | null>(null);

  // No modo edição, busca a ficha completa (a listagem só tem os dados do card).
  useEffect(() => {
    if (!pacienteEdicaoId) return;
    let ativo = true;
    setCarregandoEdicao(true);
    setErroEdicao(null);

    buscarPaciente(pacienteEdicaoId)
      .then((paciente) => {
        if (ativo) setF(formDePaciente(paciente));
      })
      .catch((err: unknown) => {
        if (!ativo) return;
        setErroEdicao(
          err instanceof ApiError ? err.message : 'Não foi possível carregar a ficha do paciente.'
        );
      })
      .finally(() => {
        if (ativo) setCarregandoEdicao(false);
      });

    return () => {
      ativo = false;
    };
  }, [pacienteEdicaoId]);

  useEffect(() => {
    let ativo = true;
    setCarregandoOrigens(true);
    setErroOrigens(null);

    listarOrigens()
      .then((resultado) => {
        if (ativo) setOrigens(resultado);
      })
      .catch((err: unknown) => {
        if (!ativo) return;
        setErroOrigens(
          err instanceof ApiError
            ? err.message
            : 'Não foi possível carregar as origens de encaminhamento.'
        );
      })
      .finally(() => {
        if (ativo) setCarregandoOrigens(false);
      });

    return () => {
      ativo = false;
    };
  }, [tentativaOrigens]);

  // Dados do paciente e do agendamento: aplicados uma única vez cada.
  useEffect(() => {
    if (editando) return;

    const pac =
      pacienteId && pacienteAplicado.current !== pacienteId
        ? pacientes.find((p) => p.id === pacienteId)
        : undefined;
    const ag =
      agendamentoId && agendamentoAplicado.current !== agendamentoId
        ? agendamentos.find((a) => a.id === agendamentoId)
        : undefined;

    if (pac) {
      pacienteAplicado.current = pacienteId;
      setF((prev) => ({
        ...prev,
        numeroProntuario: pac.numeroProntuario
          ? mascaraProntuario(pac.numeroProntuario)
          : prev.numeroProntuario,
        nome: pac.nome ?? prev.nome,
        dataNascimento: pac.dataNascimento?.slice(0, 10) || prev.dataNascimento,
      }));
    }
    if (ag) {
      agendamentoAplicado.current = agendamentoId;
      setF((prev) => ({ ...prev, queixaPrincipal: ag.obs ?? prev.queixaPrincipal }));
    }
  }, [pacienteId, agendamentoId, pacientes, agendamentos, editando]);

  const up = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const origemSelecionada = origens.find((origem) => String(origem.id) === f.origemId);
  const exigeDoc = origemSelecionada?.exigeDocumento ?? false;
  const mostraObstetrico = f.genero !== 'homem';
  const temConjuge = f.estadoCivil === 'casado' || f.estadoCivil === 'uniao_consensual';

  const erros = validar(f, origemSelecionada, dataBase, editando);
  const listaErros = Object.entries(erros) as [keyof Form, string][];
  const erroDe = (k: keyof Form) => (erros[k] && (tentou || tocados[k]) ? erros[k] : undefined);

  const bind = (k: Chave) => ({
    id: `f-${k}`,
    name: k,
    value: f[k],
    maxLength: limites[k],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const mascara = mascaras[k];
      up(k, mascara ? mascara(e.target.value) : e.target.value);
    },
    onBlur: () => setTocados((p) => (p[k] ? p : { ...p, [k]: true })),
    'aria-invalid': erroDe(k) ? (true as const) : undefined,
    'aria-describedby': erroDe(k) ? `f-${k}-erro` : undefined,
  });

  const atualizarCrise = (indice: number, dados: Partial<CriseForm>) =>
    setF((p) => ({
      ...p,
      crises: p.crises.map((item, i) => (i === indice ? { ...item, ...dados } : item)),
    }));
  const removerCrise = (indice: number) =>
    setF((p) => ({ ...p, crises: p.crises.filter((_, i) => i !== indice) }));
  const adicionarCrise = () =>
    setF((p) => ({
      ...p,
      crises: [...p.crises, { dataCrise: '', descricao: '', houveInternacao: false }],
    }));

  const atualizarFamiliar = (indice: number, dados: Partial<FamiliarForm>) =>
    setF((p) => ({
      ...p,
      familia: p.familia.map((item, i) => (i === indice ? { ...item, ...dados } : item)),
    }));
  const removerFamiliar = (indice: number) =>
    setF((p) => ({ ...p, familia: p.familia.filter((_, i) => i !== indice) }));
  const adicionarFamiliar = () =>
    setF((p) => ({ ...p, familia: [...p.familia, { parentesco: '', descricao: '' }] }));

  const atualizarMedicamento = (indice: number, dados: Partial<MedicamentoForm>) =>
    setF((p) => ({
      ...p,
      medicamentos: p.medicamentos.map((item, i) =>
        i === indice ? { ...item, ...dados } : item
      ),
    }));
  const removerMedicamento = (indice: number) =>
    setF((p) => ({ ...p, medicamentos: p.medicamentos.filter((_, i) => i !== indice) }));
  const adicionarMedicamento = () =>
    setF((p) => ({
      ...p,
      medicamentos: [
        ...p.medicamentos,
        {
          nome: '',
          concentracao: '',
          forma: '',
          posologia: '',
          dataInicio: '',
          dataFim: '',
          ativo: true,
        },
      ],
    }));

  function reiniciar() {
    setF(criarInicial());
    setTocados({});
    setTentou(false);
    setErroApi(null);
  }

  function limpar() {
    const alterado = JSON.stringify(f) !== JSON.stringify(criarInicial());
    if (alterado && !window.confirm('Limpar todos os campos da ficha?')) return;
    reiniciar();
  }

  // Enter dentro de um campo não deve salvar a ficha sem querer.
  function bloquearEnter(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;

    setTentou(true);
    setErroApi(null);

    if (listaErros.length > 0 || !origemSelecionada) {
      focarCampo(listaErros[0]?.[0] ?? 'origemId');
      return;
    }

    setEnviando(true);
    try {
      // Na edição: null limpa o campo e undefined mantém o valor atual.
      // Na criação: undefined simplesmente não envia o campo.
      const opcional = <T,>(valor: T | null | undefined): T | null | undefined =>
        editando ? (valor ?? null) : valor;

      const identidadeGenero = !f.genero
        ? undefined
        : f.genero === 'outro'
          ? 'outro'
          : `${f.genero}_${f.trans ? 'trans' : 'cis'}`;

      const payload = {
        numeroProntuario: t(f.numeroProntuario),
        dataAdmissao: t(f.dataAdmissao),
        cns: opcional(digitos(f.cns) || undefined),
        cpf: opcional(digitos(f.cpf) || undefined),
        nome: f.nome.trim(),
        nomeSocial: opcional(t(f.nomeSocial)),
        dataNascimento: opcional(t(f.dataNascimento)),
        // O backend recebe um único texto de filiação, ex.: "Mãe: Maria; Pai: João"
        filiacao: opcional(
          [
            t(f.nomeMae) && `Mãe: ${f.nomeMae.trim()}`,
            t(f.nomePai) && `Pai: ${f.nomePai.trim()}`,
          ]
            .filter(Boolean)
            .join('; ') || undefined
        ),
        identidadeGenero: opcional(identidadeGenero),
        etniaCor: opcional(t(f.etniaCor)),
        endereco: opcional(t(f.endereco)),
        bairro: opcional(t(f.bairro)),
        cidade: opcional(t(f.cidade)),
        uf: opcional(t(f.uf.toUpperCase())),
        telefone: opcional(t(f.telefone)),
        escolaridadeNivel:
          f.escolaridadeNivel === 'NE'
            ? opcional(undefined)
            : opcional(t(f.escolaridadeNivel)),
        escolaridadeSituacao:
          f.escolaridadeNivel === 'NE'
            ? opcional(undefined)
            : opcional(t(f.escolaridadeSituacao)),
        estadoCivil: opcional(t(f.estadoCivil)),
        conjuge: temConjuge ? opcional(t(f.conjuge)) : opcional(undefined),
        temFilhos: f.temFilhos ? opcional(f.temFilhos === 'sim') : opcional(undefined),
        qtdFilhos:
          f.temFilhos === 'sim'
            ? opcional(inteiro(f.qtdFilhos))
            : opcional(undefined),
        gestacoes: mostraObstetrico
          ? opcional(inteiro(f.gestacoes))
          : opcional(undefined),
        partos: mostraObstetrico ? opcional(inteiro(f.partos)) : opcional(undefined),
        abortos: mostraObstetrico ? opcional(inteiro(f.abortos)) : opcional(undefined),
        responsaveis: f.respNome.trim()
          ? [{ nome: f.respNome.trim(), telefone: t(f.respTelefone), principal: true }]
          : [],
        profissao: opcional(t(f.profissao)),
        situacaoOcupacional: opcional(t(f.situacaoOcupacional)),
        rendaFamiliar: opcional(moeda(f.rendaFamiliar)),
        outrasRendas: f.rendas.map((tipo) => ({
          tipo,
          descricao: tipo === 'OUTROS' ? opcional(t(f.rendaOutros)) : undefined,
        })),
        resideCom: opcional(t(f.resideCom)),
        queixaPrincipal: opcional(t(f.queixaPrincipal)),
        origemId: Number(f.origemId),
        encaminhamentoDoc: exigeDoc ? opcional(t(f.encaminhamentoDoc)) : undefined,
        diagnostico:
          f.temDiagnostico === 'sim'
            ? opcional(t(f.diagnostico))
            : opcional(undefined),
        comorbidades: opcional(t(f.comorbidades)),
        crises: f.crises.map((crise) => ({
          id: crise.id,
          dataCrise: opcional(t(crise.dataCrise)),
          descricao: crise.descricao.trim(),
          houveInternacao: crise.houveInternacao,
        })),
        familia: f.familia.map((item) => ({
          id: item.id,
          parentesco: opcional(t(item.parentesco)),
          descricao: item.descricao.trim(),
        })),
        medicamentos: f.medicamentos.map((item) => ({
          id: item.id,
          nome: item.nome.trim(),
          concentracao: opcional(t(item.concentracao)),
          forma: opcional(t(item.forma)),
          posologia: opcional(t(item.posologia)),
          dataInicio: opcional(t(item.dataInicio)),
          dataFim: opcional(t(item.dataFim)),
          ativo: item.ativo,
        })),
      };

      if (editando && pacienteEdicaoId) {
        setSalvo(await atualizarPaciente(pacienteEdicaoId, payload));
        recarregarPacientes();
      } else {
        setSalvo(await registrarAcolhimento(payload));
      }
      window.scrollTo({ top: 0 });
    } catch (err) {
      setErroApi(err instanceof ApiError ? err.message : 'Erro ao salvar. Tente novamente.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setEnviando(false);
    }
  }

  if (editando && carregandoEdicao) {
    return (
      <main className="px-4 py-20 text-center text-[#3f6358]">Carregando ficha…</main>
    );
  }

  if (editando && erroEdicao) {
    return (
      <main role="alert" className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#124d42]">
          Não foi possível carregar a ficha
        </h1>
        <p className="mt-3 text-[#3f6358]">{erroEdicao}</p>
        <button
          type="button"
          onClick={() => navigate(`/pacientes/${pacienteEdicaoId}`)}
          className="mt-8 rounded-lg border border-[#cfe0da] px-5 py-2.5 text-sm text-[#2f4f46] hover:bg-[#f3f8f6]"
        >
          Voltar ao prontuário
        </button>
      </main>
    );
  }

  if (salvo) {
    return (
      <main role="status" className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#124d42]">
          {editando ? 'Ficha atualizada' : 'Ficha registrada'}
        </h1>
        <p className="mt-3 text-[#3f6358]">
          {editando ? (
            <>
              Os dados de <strong className="text-[#124d42]">{salvo.nome}</strong> foram
              atualizados. Prontuário{' '}
              <strong className="text-[#124d42]">{salvo.numeroProntuario}</strong>.
            </>
          ) : (
            <>
              <strong className="text-[#124d42]">{salvo.nome}</strong> foi admitido(a) com o
              prontuário{' '}
              <strong className="text-[#124d42]">{salvo.numeroProntuario}</strong>.
            </>
          )}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          {editando ? (
            <button
              type="button"
              onClick={() => navigate(`/pacientes/${pacienteEdicaoId}`)}
              className="rounded-lg bg-[#124d42] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34]"
            >
              Voltar ao prontuário
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="rounded-lg border border-[#cfe0da] px-5 py-2.5 text-sm text-[#2f4f46] hover:bg-[#f3f8f6]"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={() => {
                  setSalvo(null);
                  reiniciar();
                }}
                className="rounded-lg bg-[#124d42] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34]"
              >
                Nova ficha
              </button>
            </>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#ecfaf5] to-white px-4 py-8 print:bg-none print:p-0">
      <form
        onSubmit={enviar}
        onKeyDown={bloquearEnter}
        className="mx-auto flex max-w-4xl flex-col gap-6"
        autoComplete="off"
        noValidate
      >
        <PageHeader
          eyebrow="Prefeitura Municipal de Quixadá · Secretaria Municipal de Saúde · CAPS"
          title={editando ? 'Editar ficha' : 'Ficha de admissão'}
          subtitle={
            editando ? 'Atualização do cadastro e do acolhimento' : 'Cadastro e acolhimento inicial'
          }
          actions={
            <>
              <button
                type="button"
                className="btn print:hidden"
                onClick={() =>
                  editando && pacienteEdicaoId ? navigate(`/pacientes/${pacienteEdicaoId}`) : navigate(-1)
                }
              >
                <ArrowLeft size={16} /> Voltar
              </button>
              <button type="button" className="btn print:hidden" onClick={() => window.print()}>
                <Printer size={16} /> Imprimir
              </button>
            </>
          }
        />

        <p className="-mt-2 text-sm text-[#3f6358] print:hidden">
          Campos marcados com <span className="font-medium text-red-600">*</span> são obrigatórios.
        </p>

        {erroApi && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p className="font-medium">Não foi possível salvar</p>
            <p className="mt-1">{erroApi}</p>
          </div>
        )}

        {tentou && listaErros.length > 0 && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <p className="font-medium">Corrija os campos abaixo antes de salvar:</p>
            <ul className="mt-1 list-disc pl-5">
              {listaErros.map(([chave, msg]) => (
                <li key={chave}>
                  <button
                    type="button"
                    onClick={() => focarCampo(chave)}
                    className="text-left underline decoration-red-300 underline-offset-2 hover:decoration-red-700"
                  >
                    {msg}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Secao titulo="Dados de identificação">
          <Campo chave="numeroProntuario" label="Nº do prontuário" span="md:col-span-2" erro={erroDe('numeroProntuario')}>
            <input className={entrada} placeholder="Gerado automaticamente" {...bind('numeroProntuario')} />
          </Campo>
          <Campo chave="dataAdmissao" label="Data de admissão" span="md:col-span-2">
            {editando ? (
              <input type="date" min="1900-01-01" max={dataBase} className={entrada} {...bind('dataAdmissao')} />
            ) : (
              <input
                id="f-dataAdmissao"
                readOnly
                tabIndex={-1}
                className={entradaLeitura}
                value={dataBase.split('-').reverse().join('/')}
              />
            )}
          </Campo>
          <Campo chave="cpf" label="CPF" obrigatorio={!editando} span="md:col-span-2" erro={erroDe('cpf')}>
            <input
              inputMode="numeric"
              placeholder="000.000.000-00"
              aria-required={!editando ? 'true' : undefined}
              className={entrada}
              {...bind('cpf')}
            />
          </Campo>
          <Campo chave="cns" label="CNS (Cartão Nacional de Saúde)" obrigatorio={!editando} span="md:col-span-3" erro={erroDe('cns')}>
            <input
              inputMode="numeric"
              placeholder="000 0000 0000 0000"
              aria-required={!editando ? 'true' : undefined}
              className={entrada}
              {...bind('cns')}
            />
          </Campo>
          <Campo chave="dataNascimento" label="Data de nascimento" span="md:col-span-2" erro={erroDe('dataNascimento')}>
            <input
              type="date"
              min="1900-01-01"
              max={dataBase}
              className={entrada}
              {...bind('dataNascimento')}
            />
          </Campo>
          <Campo chave="idade" label="Idade" span="md:col-span-1">
            <input
              id="f-idade"
              readOnly
              tabIndex={-1}
              placeholder="—"
              className={entradaLeitura}
              value={calcularIdade(f.dataNascimento, dataBase)}
            />
          </Campo>
          <Campo chave="nome" label="Nome completo" obrigatorio span="md:col-span-3" erro={erroDe('nome')}>
            <input className={entrada} aria-required="true" {...bind('nome')} />
          </Campo>
          <Campo chave="nomeSocial" label="Nome social" span="md:col-span-3">
            <input className={entrada} {...bind('nomeSocial')} />
          </Campo>
          <Campo chave="generoOutro" label="Gênero" grupo span="md:col-span-4" erro={erroDe('generoOutro')}>
            <Opcoes
              id="f-genero"
              valor={f.genero}
              onChange={(v) => up('genero', v)}
              opcoes={[
                ['mulher', 'Mulher'],
                ['homem', 'Homem'],
                ['outro', 'Outro'],
              ]}
            />
            {f.genero === 'outro' && (
              <input
                aria-label="Especifique o gênero"
                placeholder="Especifique o gênero"
                className={`${entrada} mt-1`}
                {...bind('generoOutro')}
              />
            )}
            {(f.genero === 'mulher' || f.genero === 'homem') && (
              <label className="mt-1 flex w-fit cursor-pointer items-center gap-2 text-sm text-[#2f4f46]">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#124d42]"
                  checked={f.trans}
                  onChange={(e) => up('trans', e.target.checked)}
                />
                Pessoa trans
              </label>
            )}
          </Campo>
          <Campo chave="etniaCor" label="Etnia/Cor" span="md:col-span-2">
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
          <Campo chave="nomeMae" label="Nome da mãe" span="md:col-span-3">
            <input className={entrada} {...bind('nomeMae')} />
          </Campo>
          <Campo chave="nomePai" label="Nome do pai" span="md:col-span-3">
            <input className={entrada} {...bind('nomePai')} />
          </Campo>
          <Campo chave="endereco" label="Endereço" span="md:col-span-4">
            <input className={entrada} {...bind('endereco')} />
          </Campo>
          <Campo chave="bairro" label="Bairro" span="md:col-span-2">
            <input className={entrada} {...bind('bairro')} />
          </Campo>
          <Campo chave="cidade" label="Cidade" span="md:col-span-3">
            <input className={entrada} {...bind('cidade')} />
          </Campo>
          <Campo chave="uf" label="UF" span="md:col-span-1" erro={erroDe('uf')}>
            <input autoCapitalize="characters" className={entrada} {...bind('uf')} />
          </Campo>
          <Campo chave="telefone" label="Contato" span="md:col-span-2" erro={erroDe('telefone')}>
            <input
              type="tel"
              inputMode="tel"
              placeholder="(88) 99999-9999"
              className={entrada}
              {...bind('telefone')}
            />
          </Campo>
          <Campo chave="escolaridadeNivel" label="Escolaridade" grupo>
            <Opcoes
              id="f-escolaridadeNivel"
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
                  id="f-escolaridadeSituacao"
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
          <Campo chave="estadoCivil" label="Estado civil" grupo>
            <Opcoes
              id="f-estadoCivil"
              valor={f.estadoCivil}
              onChange={(v) =>
                setF((p) => ({
                  ...p,
                  estadoCivil: v,
                  // ao trocar para um estado sem cônjuge, limpa o nome digitado
                  conjuge: v === 'casado' || v === 'uniao_consensual' ? p.conjuge : '',
                }))
              }
              opcoes={[
                ['casado', 'Casado(a)'],
                ['solteiro', 'Solteiro(a)'],
                ['uniao_consensual', 'União consensual'],
                ['viuvo', 'Viúvo(a)'],
                ['separado_divorciado', 'Separado(a)/Divorciado(a)'],
              ]}
            />
          </Campo>
          <Campo chave="conjuge" label="Cônjuge" span="md:col-span-3">
            <input
              disabled={!temConjuge}
              placeholder={temConjuge ? undefined : 'Só para casado(a) ou união consensual'}
              className={`${entrada} disabled:cursor-not-allowed disabled:bg-[#f3f8f6] disabled:text-[#8aa59c]`}
              {...bind('conjuge')}
            />
          </Campo>
          <Campo chave="qtdFilhos" label="Filhos" grupo span="md:col-span-3" erro={erroDe('qtdFilhos')}>
            <div className="flex flex-wrap items-center gap-3">
              <Opcoes
                id="f-temFilhos"
                valor={f.temFilhos}
                onChange={(v) => up('temFilhos', v)}
                opcoes={[
                  ['sim', 'Sim'],
                  ['nao', 'Não'],
                ]}
              />
              {f.temFilhos === 'sim' && (
                <input
                  inputMode="numeric"
                  aria-label="Quantidade de filhos"
                  placeholder="Quantos?"
                  className={entradaCurta}
                  {...bind('qtdFilhos')}
                />
              )}
            </div>
          </Campo>
          {mostraObstetrico && (
            <>
              <Campo chave="gestacoes" label="Gestações" span="md:col-span-2" erro={erroDe('gestacoes')}>
                <input inputMode="numeric" className={entrada} {...bind('gestacoes')} />
              </Campo>
              <Campo chave="partos" label="Partos" span="md:col-span-2">
                <input inputMode="numeric" className={entrada} {...bind('partos')} />
              </Campo>
              <Campo chave="abortos" label="Abortos" span="md:col-span-2">
                <input inputMode="numeric" className={entrada} {...bind('abortos')} />
              </Campo>
            </>
          )}
          <Campo chave="respNome" label="Responsável" span="md:col-span-4" erro={erroDe('respNome')}>
            <input className={entrada} {...bind('respNome')} />
          </Campo>
          <Campo chave="respTelefone" label="Contato do responsável" span="md:col-span-2" erro={erroDe('respTelefone')}>
            <input
              type="tel"
              inputMode="tel"
              placeholder="(88) 99999-9999"
              className={entrada}
              {...bind('respTelefone')}
            />
          </Campo>
        </Secao>

        <Secao titulo="Dados socioeconômicos">
          <Campo chave="profissao" label="Profissão" span="md:col-span-3">
            <input className={entrada} {...bind('profissao')} />
          </Campo>
          <Campo chave="situacaoOcupacional" label="Situação atual" span="md:col-span-3">
            <input
              className={entrada}
              placeholder="Ex.: desempregado, aposentado"
              {...bind('situacaoOcupacional')}
            />
          </Campo>
          <Campo chave="rendaFamiliar" label="Renda familiar (R$)" span="md:col-span-2">
            <input inputMode="numeric" placeholder="0,00" className={entrada} {...bind('rendaFamiliar')} />
          </Campo>
          <Campo chave="rendaOutros" label="Outras rendas" grupo span="md:col-span-4" erro={erroDe('rendaOutros')}>
            <div id="f-rendas" className="flex flex-wrap gap-2">
              {[
                ['LOAS', 'LOAS'],
                ['BOLSA_FAMILIA', 'Bolsa Família'],
                ['PENSAO', 'Pensão'],
                ['OUTROS', 'Outros'],
              ].map(([v, r]) => {
                const ativo = f.rendas.includes(v);
                return (
                  <Pilula
                    key={v}
                    ativo={ativo}
                    onClick={() =>
                      up('rendas', ativo ? f.rendas.filter((x) => x !== v) : [...f.rendas, v])
                    }
                  >
                    {r}
                  </Pilula>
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
          <Campo chave="resideCom" label="Reside com">
            <input className={entrada} {...bind('resideCom')} />
          </Campo>
        </Secao>

        <Secao titulo="Dados clínicos">
          <Campo chave="queixaPrincipal" label="Queixa principal">
            <textarea rows={3} className={`${entrada} resize-y`} {...bind('queixaPrincipal')} />
          </Campo>
          <Campo chave="origemId" label="Encaminhamento" obrigatorio grupo erro={erroDe('origemId')}>
            {carregandoOrigens ? (
              <p className="text-sm text-[#3f6358]">Carregando opções…</p>
            ) : erroOrigens ? (
              <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-800">
                <span>{erroOrigens}</span>
                <button
                  type="button"
                  onClick={() => setTentativaOrigens((n) => n + 1)}
                  className="rounded-lg border border-red-300 px-3 py-1 hover:bg-red-50"
                >
                  Tentar novamente
                </button>
              </div>
            ) : (
              <Opcoes
                id="f-origemId"
                valor={f.origemId}
                onChange={(v) => up('origemId', v)}
                opcoes={origens.map((origem): [string, string] => [String(origem.id), origem.nome])}
              />
            )}
          </Campo>
          {exigeDoc && (
            <Campo
              chave="encaminhamentoDoc"
              label={`Documento de encaminhamento (${origemSelecionada?.nome})`}
              obrigatorio
              erro={erroDe('encaminhamentoDoc')}
            >
              <input
                className={entrada}
                placeholder="Nº ou identificação do documento"
                {...bind('encaminhamentoDoc')}
              />
            </Campo>
          )}
          <Campo chave="diagnostico" label="Diagnósticos" grupo erro={erroDe('diagnostico')}>
            <Opcoes
              id="f-temDiagnostico"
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
          <Campo chave="comorbidades" label="Comorbidades">
            <input className={entrada} {...bind('comorbidades')} />
          </Campo>
        </Secao>

        <Secao titulo="Histórico de crises">
          <div id="f-crises" className="col-span-1 flex flex-col gap-3 md:col-span-6">
            {f.crises.length === 0 ? (
              <p className="text-sm text-[#3f6358]">Nenhuma crise registrada.</p>
            ) : (
              f.crises.map((crise, indice) => (
                <div
                  key={crise.id ?? `crise-${indice}`}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-[#d5e6e0] bg-[#f8fcfb] p-3 md:grid-cols-12"
                >
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-3">
                    Data
                    <input
                      type="date"
                      max={dataBase}
                      className={entrada}
                      value={crise.dataCrise}
                      onChange={(e) => atualizarCrise(indice, { dataCrise: e.target.value })}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-6">
                    Descrição
                    <input
                      className={entrada}
                      value={crise.descricao}
                      placeholder="O que aconteceu?"
                      onChange={(e) => atualizarCrise(indice, { descricao: e.target.value })}
                    />
                  </label>
                  <div className="flex items-end pb-2 md:col-span-2">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-[#2f4f46]">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#124d42]"
                        checked={crise.houveInternacao}
                        onChange={(e) =>
                          atualizarCrise(indice, { houveInternacao: e.target.checked })
                        }
                      />
                      Internação
                    </label>
                  </div>
                  <div className="flex items-end md:col-span-1">
                    <button
                      type="button"
                      onClick={() => removerCrise(indice)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={adicionarCrise}
                className="rounded-lg border border-[#cfe0da] px-4 py-2 text-sm text-[#2f4f46] hover:bg-[#f3f8f6]"
              >
                + Adicionar crise
              </button>
              {tentou && erros.crises && (
                <p className="text-xs font-medium text-red-700">{erros.crises}</p>
              )}
            </div>
          </div>
        </Secao>

        <Secao titulo="Histórico familiar">
          <div id="f-familia" className="col-span-1 flex flex-col gap-3 md:col-span-6">
            {f.familia.length === 0 ? (
              <p className="text-sm text-[#3f6358]">Nenhum histórico familiar registrado.</p>
            ) : (
              f.familia.map((item, indice) => (
                <div
                  key={item.id ?? `familiar-${indice}`}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-[#d5e6e0] bg-[#f8fcfb] p-3 md:grid-cols-12"
                >
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-3">
                    Parentesco
                    <input
                      className={entrada}
                      placeholder="Ex.: mãe, irmão"
                      value={item.parentesco}
                      onChange={(e) => atualizarFamiliar(indice, { parentesco: e.target.value })}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-8">
                    Descrição
                    <input
                      className={entrada}
                      placeholder="Histórico familiar relevante"
                      value={item.descricao}
                      onChange={(e) => atualizarFamiliar(indice, { descricao: e.target.value })}
                    />
                  </label>
                  <div className="flex items-end md:col-span-1">
                    <button
                      type="button"
                      onClick={() => removerFamiliar(indice)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={adicionarFamiliar}
                className="rounded-lg border border-[#cfe0da] px-4 py-2 text-sm text-[#2f4f46] hover:bg-[#f3f8f6]"
              >
                + Adicionar histórico familiar
              </button>
              {tentou && erros.familia && (
                <p className="text-xs font-medium text-red-700">{erros.familia}</p>
              )}
            </div>
          </div>
        </Secao>

        <Secao titulo="Medicamentos em uso">
          <div id="f-medicamentos" className="col-span-1 flex flex-col gap-3 md:col-span-6">
            {f.medicamentos.length === 0 ? (
              <p className="text-sm text-[#3f6358]">Nenhum medicamento registrado.</p>
            ) : (
              f.medicamentos.map((item, indice) => (
                <div
                  key={item.id ?? `medicamento-${indice}`}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-[#d5e6e0] bg-[#f8fcfb] p-3 md:grid-cols-12"
                >
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-4">
                    Medicamento
                    <input
                      className={entrada}
                      placeholder="Nome do medicamento"
                      value={item.nome}
                      onChange={(e) => atualizarMedicamento(indice, { nome: e.target.value })}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-2">
                    Concentração
                    <input
                      className={entrada}
                      placeholder="Ex.: 50mg"
                      value={item.concentracao}
                      onChange={(e) =>
                        atualizarMedicamento(indice, { concentracao: e.target.value })
                      }
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-2">
                    Forma
                    <input
                      className={entrada}
                      placeholder="Ex.: comprimido"
                      value={item.forma}
                      onChange={(e) => atualizarMedicamento(indice, { forma: e.target.value })}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-2">
                    Início
                    <input
                      type="date"
                      max={dataBase}
                      className={entrada}
                      value={item.dataInicio}
                      onChange={(e) =>
                        atualizarMedicamento(indice, { dataInicio: e.target.value })
                      }
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-2">
                    Fim
                    <input
                      type="date"
                      max={dataBase}
                      className={entrada}
                      value={item.dataFim}
                      onChange={(e) => atualizarMedicamento(indice, { dataFim: e.target.value })}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-[#3f6358] md:col-span-8">
                    Posologia
                    <input
                      className={entrada}
                      placeholder="Ex.: 1 comprimido pela manhã"
                      value={item.posologia}
                      onChange={(e) =>
                        atualizarMedicamento(indice, { posologia: e.target.value })
                      }
                    />
                  </label>
                  <div className="flex items-end pb-2 md:col-span-2">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-[#2f4f46]">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#124d42]"
                        checked={item.ativo}
                        onChange={(e) =>
                          atualizarMedicamento(indice, { ativo: e.target.checked })
                        }
                      />
                      Em uso
                    </label>
                  </div>
                  <div className="flex items-end md:col-span-2">
                    <button
                      type="button"
                      onClick={() => removerMedicamento(indice)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={adicionarMedicamento}
                className="rounded-lg border border-[#cfe0da] px-4 py-2 text-sm text-[#2f4f46] hover:bg-[#f3f8f6]"
              >
                + Adicionar medicamento
              </button>
              {tentou && erros.medicamentos && (
                <p className="text-xs font-medium text-red-700">{erros.medicamentos}</p>
              )}
            </div>
          </div>
        </Secao>

        <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-3 border-t border-[#d5e6e0] bg-white/90 px-4 py-4 backdrop-blur print:hidden">
          {!editando && (
            <button
              type="button"
              onClick={limpar}
              className="rounded-lg border border-[#cfe0da] px-5 py-2.5 text-sm text-[#2f4f46] hover:bg-[#f3f8f6]"
            >
              Limpar
            </button>
          )}
          <button
            type="submit"
            disabled={enviando}
            className="inline-flex items-center gap-2 rounded-lg bg-[#124d42] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0e3d34] disabled:opacity-60"
          >
            <Save size={16} />
            {enviando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Salvar admissão'}
          </button>
        </div>
      </form>
    </main>
  );
}