
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { setCookie } from "nookies";
import axios from "axios";
import { toast } from "react-toastify";

import { setupProfessorAPIClient } from "@/services/api";

interface LoginProfessorResponse {
  id: string;
  nome_professor: string;
  token: string;
}

const inputClassName =
  "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white";

export default function AcessoProfessorPage() {
  const router = useRouter();

  const [cpf, setCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cpfLimpo = cpf.replace(/\D/g, "");

    if (cpfLimpo.length !== 11) {
      toast.error("Informe um CPF válido.");
      return;
    }

    if (!senha.trim()) {
      toast.error("Informe sua senha.");
      return;
    }

    setCarregando(true);

    try {
      const apiProfessor = setupProfessorAPIClient();

      const response =
        await apiProfessor.post<LoginProfessorResponse>(
          "/professor/login",
          {
            cpf: cpfLimpo,
            senha,
          }
        );

      const { token, nome_professor } = response.data;

      if (!token) {
        toast.error("Não foi possível realizar o acesso.");
        return;
      }

      setCookie(
        undefined,
        "@gestaom.professor.token",
        token,
        {
          maxAge: 30 * 24 * 60 * 60,
          path: "/",
          sameSite: "lax",
        }
      );

      toast.success(`Bem-vindo(a), ${nome_professor}!`);

      router.push("/professor/painel");
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.error ??
          error.response?.data?.message ??
          "CPF ou senha inválidos."
        );
      } else {
        toast.error("Erro ao realizar o acesso.");
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-10 dark:bg-gray-950">
      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-lg dark:border-gray-700 dark:bg-gray-900 sm:p-8">

        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Área do Professor
          </h1>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Acesse sua área para consultar seus cursos e realizar o planejamento das aulas.
          </p>
        </div>

        <form onSubmit={entrar} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              CPF
            </label>

            <input
              type="text"
              value={cpf}
              onChange={(event) => setCpf(event.target.value)}
              placeholder="Digite seu CPF"
              maxLength={14}
              autoComplete="username"
              inputMode="numeric"
              className={inputClassName}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Senha
            </label>

            <input
              type="password"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              placeholder="Digite sua senha"
              autoComplete="current-password"
              className={inputClassName}
              required
            />
          </div>

          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {carregando ? "Entrando..." : "Entrar"}
          </button>

        </form>

        <div className="mt-6 border-t border-gray-200 pt-5 text-center dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Primeiro acesso?
          </p>

          <Link
            href="/professor/ativar"
            className="mt-2 inline-block font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Ativar meu acesso
          </Link>
        </div>

      </section>
    </main>
  );
}
