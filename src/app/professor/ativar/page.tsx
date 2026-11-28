
"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import { toast } from "react-toastify";

import { setupProfessorAPIClient } from "@/services/api";

const inputClassName =
  "w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white";

export default function AtivarProfessorPage() {
  const router = useRouter();

  const [cpf, setCpf] = useState("");
  const [codigo, setCodigo] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function ativar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cpfLimpo = cpf.replace(/\D/g, "");
    const codigoLimpo = codigo.replace(/\D/g, "");

    if (cpfLimpo.length !== 11) {
      toast.error("Informe um CPF válido.");
      return;
    }

    if (codigoLimpo.length !== 6) {
      toast.error("O código de ativação deve conter 6 dígitos.");
      return;
    }

    if (senha.length < 8) {
      toast.error("A senha deve ter pelo menos 8 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      toast.error("As senhas informadas não são iguais.");
      return;
    }

    setCarregando(true);

    try {
      const apiProfessor = setupProfessorAPIClient();

      const response = await apiProfessor.post(
        "/professor/ativar",
        {
          cpf: cpfLimpo,
          codigo: codigoLimpo,
          senha,
        }
      );

      toast.success(
        response.data?.message ??
          "Acesso ativado com sucesso! Agora você pode entrar."
      );

      router.push("/professor/acesso");
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.error ??
          error.response?.data?.message ??
          "Não foi possível ativar seu acesso."
        );
      } else {
        toast.error("Erro ao ativar o acesso.");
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
            Primeiro acesso
          </h1>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Informe seus dados e crie sua senha para acessar a Área do Professor.
          </p>
        </div>

        <form onSubmit={ativar} className="space-y-5">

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
              inputMode="numeric"
              autoComplete="username"
              className={inputClassName}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Código de ativação
            </label>

            <input
              type="text"
              value={codigo}
              onChange={(event) =>
                setCodigo(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Código de 6 dígitos"
              maxLength={6}
              inputMode="numeric"
              autoComplete="one-time-code"
              className={inputClassName}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Criar senha
            </label>

            <input
              type="password"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              placeholder="Mínimo de 8 caracteres"
              minLength={8}
              autoComplete="new-password"
              className={inputClassName}
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Confirmar senha
            </label>

            <input
              type="password"
              value={confirmarSenha}
              onChange={(event) => setConfirmarSenha(event.target.value)}
              placeholder="Digite a senha novamente"
              minLength={8}
              autoComplete="new-password"
              className={inputClassName}
              required
            />
          </div>

          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {carregando ? "Ativando..." : "Ativar meu acesso"}
          </button>

        </form>

        <div className="mt-6 border-t border-gray-200 pt-5 text-center dark:border-gray-700">
          <Link
            href="/professor/acesso"
            className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Voltar para o login
          </Link>
        </div>

      </section>
    </main>
  );
}
