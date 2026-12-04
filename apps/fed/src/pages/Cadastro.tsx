import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, cadastrar } from '../lib/api';

export default function Cadastro() {
  const nav = useNavigate();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      await cadastrar(nome.trim(), email.trim(), senha);
      nav('/login', { replace: true });
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : 'Não consegui conectar à API.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <form onSubmit={enviar} className="w-full max-w-sm space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#124d42]">Criar conta</h1>
        {erro && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{erro}</div>}
        <input required placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} className="w-full rounded-lg border px-3 py-2" />
        <input required type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border px-3 py-2" />
        <input required type="password" minLength={6} placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} className="w-full rounded-lg border px-3 py-2" />
        <button disabled={carregando} className="w-full rounded-lg bg-[#124d42] py-2.5 text-sm font-medium text-white disabled:opacity-60">
          {carregando ? 'Cadastrando…' : 'Cadastrar'}
        </button>
        <p className="text-center text-sm">
          Já tem conta? <Link to="/login" className="underline">Entrar</Link>
        </p>
      </form>
    </main>
  );
}