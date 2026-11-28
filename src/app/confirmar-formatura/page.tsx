
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

interface DadosConfirmacao {
  nome: string;
  dataFormatura: string;
  status: string;
}

interface RespostaAPI {
  sucesso?: boolean;
  resposta?: "CONFIRMADO" | "RECUSADO";
  mensagem?: string;
  error?: string;
}

function formatarData(data: string): string {
  if (!data) return "";

  const partes = data.substring(0, 10).split("-");

  if (partes.length !== 3) return data;

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function PaginaConfirmacao() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [dados, setDados] = useState<DadosConfirmacao | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const consultarConfirmacao = useCallback(async () => {
    if (!token) {
      setErro("O link de confirmação está incompleto ou é inválido.");
      setCarregando(false);
      return;
    }

    try {
      setCarregando(true);
      setErro("");

      const response = await fetch(
        `/api/formatura-confirmacao/publico/${encodeURIComponent(token)}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const resultado = await response.json();

      if (!response.ok) {
        throw new Error(
          resultado.error || "Não foi possível consultar sua confirmação."
        );
      }

      setDados(resultado);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao consultar a confirmação."
      );
    } finally {
      setCarregando(false);
    }
  }, [token]);

  useEffect(() => {
    void consultarConfirmacao();
  }, [consultarConfirmacao]);

  async function responder(
    resposta: "CONFIRMADO" | "RECUSADO"
  ) {
    if (!token || enviando || !dados || dados.status !== "PENDENTE") {
      return;
    }

    try {
      setEnviando(true);
      setErro("");
      setMensagem("");

      const response = await fetch(
        `/api/formatura-confirmacao/publico/${encodeURIComponent(token)}/responder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ resposta }),
        }
      );

      const resultado: RespostaAPI = await response.json();

      if (!response.ok) {
        throw new Error(
          resultado.error || "Não foi possível registrar sua resposta."
        );
      }

      setDados((anterior) =>
        anterior
          ? {
              ...anterior,
              status: resposta,
            }
          : anterior
      );

      setMensagem(
        resultado.mensagem ||
          (resposta === "CONFIRMADO"
            ? "Presença confirmada com sucesso!"
            : "Sua resposta foi registrada. Obrigado!")
      );
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao registrar sua resposta."
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto flex min-h-[80vh] max-w-xl items-center justify-center">
        <section className="w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900">
          <div className="bg-pink-700 px-6 py-8 text-center text-white">
            <div className="mb-3 text-4xl">🎓</div>

            <h1 className="text-2xl font-bold">
              Confirmação de Formatura
            </h1>

            <p className="mt-2 text-sm text-pink-100">
              Secretaria da Mulher e da Família
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {carregando && (
              <div className="py-12 text-center">
                <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-pink-200 border-t-pink-700" />

                <p className="mt-4 text-sm text-gray-600 dark:text-gray-300">
                  Consultando sua confirmação...
                </p>
              </div>
            )}

            {!carregando && erro && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center dark:border-red-900 dark:bg-red-950/40">
                <div className="text-3xl">⚠️</div>

                <h2 className="mt-3 font-bold text-red-700 dark:text-red-300">
                  Não foi possível acessar a confirmação
                </h2>

                <p className="mt-2 text-sm text-red-600 dark:text-red-300">
                  {erro}
                </p>

                <button
                  type="button"
                  onClick={() => void consultarConfirmacao()}
                  className="mt-5 rounded-lg bg-red-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800"
                >
                  Tentar novamente
                </button>
              </div>
            )}

            {!carregando && !erro && dados && (
              <>
                <div className="text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Olá,
                  </p>

                  <h2 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                    {dados.nome}
                  </h2>

                  <p className="mt-5 text-sm text-gray-500 dark:text-gray-400">
                    Estamos organizando nossa formatura e gostaríamos de
                    confirmar sua presença.
                  </p>
                </div>

                <div className="mt-7 rounded-xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800">
                  <p className="text-center text-sm text-gray-500 dark:text-gray-400">
                    Data da formatura
                  </p>

                  <p className="mt-2 text-center text-2xl font-bold text-pink-700 dark:text-pink-400">
                    {formatarData(dados.dataFormatura)}
                  </p>
                </div>

                {dados.status === "PENDENTE" && (
                  <>
                    <p className="mt-7 text-center font-semibold">
                      Você estará presente na formatura?
                    </p>

                    <div className="mt-5 grid gap-3">
                      <button
                        type="button"
                        disabled={enviando}
                        onClick={() => void responder("CONFIRMADO")}
                        className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-4 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {enviando ? "Registrando..." : "✓ Confirmar presença"}
                      </button>

                      <button
                        type="button"
                        disabled={enviando}
                        onClick={() => void responder("RECUSADO")}
                        className="flex min-h-14 items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-4 font-semibold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                      >
                        Não poderei comparecer
                      </button>
                    </div>
                  </>
                )}

                {dados.status === "CONFIRMADO" && (
                  <div className="mt-7 rounded-xl border border-green-200 bg-green-50 p-5 text-center dark:border-green-900 dark:bg-green-950/40">
                    <div className="text-3xl">✓</div>

                    <h3 className="mt-2 font-bold text-green-700 dark:text-green-300">
                      Presença confirmada!
                    </h3>

                    <p className="mt-2 text-sm text-green-700 dark:text-green-300">
                      Sua presença já foi registrada. Estamos esperando
                      você!
                    </p>
                  </div>
                )}

                {dados.status === "RECUSADO" && (
                  <div className="mt-7 rounded-xl border border-gray-200 bg-gray-50 p-5 text-center dark:border-gray-700 dark:bg-gray-800">
                    <div className="text-3xl">ℹ️</div>

                    <h3 className="mt-2 font-bold">
                      Resposta já registrada
                    </h3>

                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                      Você informou que não poderá comparecer à formatura.
                      Obrigado por nos avisar.
                    </p>
                  </div>
                )}

                {mensagem && (
                  <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4 text-center text-sm font-medium text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
                    {mensagem}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="border-t border-gray-200 px-6 py-5 text-center dark:border-gray-800">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              GestãoM — Cursos da Secretaria da Mulher e da Família
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export default function ConfirmarFormaturaPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-100 dark:bg-gray-950">
          <p className="text-gray-600 dark:text-gray-300">
            Carregando...
          </p>
        </main>
      }
    >
      <PaginaConfirmacao />
    </Suspense>
  );
}
