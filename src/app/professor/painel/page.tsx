
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import { destroyCookie } from "nookies";
import axios from "axios";
import { toast } from "react-toastify";
import Image from "next/image";

import { setupProfessorAPIClient } from "@/services/api";

interface Professor {
  id: string;
  nome_professor: string;
  telefone: string | null;
  Endereco: string | null;
  bairro: string | null;
  Numero: string | null;
  contato: string | null;
  especialidade: string | null;
  foto: string | null;
  ativado_em: string | null;
}

interface CursoProfessor {
  id: string;
  codigo: string;
  data_inicio: string;
  data_fim: string;
  hora_inicio: string;
  hora_fim: string;
  tema: string;
  is_status: string;
  especificacao: string | null;
  quantidade_aluno: number | null;
  publicar: boolean;
  draft: boolean;
  bloco_curso: {
    bloco_Curso: string;
  } | null;
  detentoras: {
    curso: {
      nome_curso: string;
    } | null;
  } | null;
  localAula: {
    polo: string;
  } | null;
  salaAula: {
    numero_sala: string;
  } | null;
  formatura: {
    data_formatura: string;
    local: string;
  } | null;
  _count: {
    planejamentoAulas: number;
  };
}

interface ProfessorMeResponse {
  professor: Professor;
  cursos: CursoProfessor[];
}

type FiltroCurso = "todos" | "andamento" | "proximos" | "concluidos";

const apiProfessor = setupProfessorAPIClient();

function obterUrlFoto(foto: string | null): string | null {
  if (!foto) return null;

  if (/^https?:\/\//i.test(foto)) {
    return foto;
  }

  if (foto.startsWith("/")) {
    return foto;
  }

  return `/files/professor/${foto}`;
}

function converterData(data: string | null | undefined): Date | null {
  if (!data) return null;

  const valor = data.trim();

  const brasileira = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (brasileira) {
    const dia = Number(brasileira[1]);
    const mes = Number(brasileira[2]) - 1;
    const ano = Number(brasileira[3]);

    const resultado = new Date(ano, mes, dia);

    return Number.isNaN(resultado.getTime()) ? null : resultado;
  }

  const iso = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (iso) {
    return new Date(
      Number(iso[1]),
      Number(iso[2]) - 1,
      Number(iso[3])
    );
  }

  const resultado = new Date(valor);

  return Number.isNaN(resultado.getTime()) ? null : resultado;
}

function formatarData(data: string | null | undefined): string {
  const resultado = converterData(data);

  if (!resultado) return data || "Não informado";

  return resultado.toLocaleDateString("pt-BR");
}

function inicioDoDia(data: Date): Date {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate());
}

function obterSituacaoCurso(curso: CursoProfessor): FiltroCurso | "outros" {
  const status = curso.is_status?.toUpperCase();

  if (status === "CANCELADO" || status === "SUSPENSO") {
    return "outros";
  }

  const inicio = converterData(curso.data_inicio);
  const fim = converterData(curso.data_fim);

  if (!inicio || !fim) return "outros";

  const hoje = inicioDoDia(new Date());

  if (hoje < inicioDoDia(inicio)) return "proximos";
  if (hoje > inicioDoDia(fim)) return "concluidos";

  return "andamento";
}

const filtroLabels: Record<FiltroCurso, string> = {
  todos: "Todos os cursos",
  andamento: "Em andamento",
  proximos: "Próximos",
  concluidos: "Concluídos",
};

export default function PainelProfessorPage() {
  const router = useRouter();
  const inputFotoRef = useRef<HTMLInputElement>(null);

  const [dados, setDados] = useState<ProfessorMeResponse | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<FiltroCurso>("todos");
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  const carregarDados = useCallback(async () => {
    try {
      const response =
        await apiProfessor.get<ProfessorMeResponse>("/professor/me");

      setDados(response.data);
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status !== 401) {
          toast.error(
            error.response?.data?.error ??
              error.response?.data?.message ??
              "Não foi possível carregar seus dados."
          );
        }
      } else {
        toast.error("Erro ao carregar o painel do professor.");
      }
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  async function alterarFoto(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0];

    if (!arquivo) return;

    const tiposPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!tiposPermitidos.includes(arquivo.type)) {
      toast.error("Formato inválido. Escolha uma imagem JPG, PNG ou WEBP.");
      event.target.value = "";
      return;
    }

    const limite = 5 * 1024 * 1024;

    if (arquivo.size > limite) {
      toast.error("A imagem deve ter no máximo 5 MB.");
      event.target.value = "";
      return;
    }

    const formulario = new FormData();
    formulario.append("foto", arquivo);

    try {
      setEnviandoFoto(true);

      await apiProfessor.post("/professor/me/foto", formulario);

      toast.success("Foto do perfil atualizada com sucesso.");

      await carregarDados();
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        toast.error(
          error.response?.data?.error ??
            error.response?.data?.message ??
            "Não foi possível atualizar sua foto."
        );
      } else {
        toast.error("Erro ao enviar a foto do perfil.");
      }
    } finally {
      setEnviandoFoto(false);
      event.target.value = "";
    }
  }

  function sair() {
    destroyCookie(undefined, "@gestaom.professor.token", {
      path: "/",
    });

    router.replace("/professor/acesso");
  }

  const cursosFiltrados = useMemo(() => {
    if (!dados) return [];

    if (filtro === "todos") return dados.cursos;

    return dados.cursos.filter(
      (curso) => obterSituacaoCurso(curso) === filtro
    );
  }, [dados, filtro]);

  const quantidadePorSituacao = useMemo(() => {
    const cursos = dados?.cursos ?? [];

    return {
      andamento: cursos.filter(
        (curso) => obterSituacaoCurso(curso) === "andamento"
      ).length,
      proximos: cursos.filter(
        (curso) => obterSituacaoCurso(curso) === "proximos"
      ).length,
      concluidos: cursos.filter(
        (curso) => obterSituacaoCurso(curso) === "concluidos"
      ).length,
    };
  }, [dados]);

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100 dark:bg-gray-950">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-300">
            Carregando sua área...
          </p>
        </div>
      </main>
    );
  }

  if (!dados) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 dark:bg-gray-950">
        <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow dark:border-gray-700 dark:bg-gray-900">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Não foi possível carregar seus dados
          </h1>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Faça o acesso novamente para continuar.
          </p>

          <button
            onClick={sair}
            className="mt-6 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Voltar ao acesso
          </button>
        </section>
      </main>
    );
  }

  const professor = dados.professor;
  const urlFoto = obterUrlFoto(professor.foto);

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-6 dark:bg-gray-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              GestãoM
            </p>

            <h1 className="mt-1 text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
              Área do Professor
            </h1>

            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              Consulte seus cursos e organize o planejamento das aulas.
            </p>
          </div>

          <button
            onClick={sair}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Sair
          </button>
        </header>

        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-blue-100 text-2xl font-bold text-blue-700 dark:border-gray-700 dark:bg-blue-950 dark:text-blue-300">
               {urlFoto ? (
                        <Image
                          src={urlFoto}
                          alt={`Foto de ${professor.nome_professor}`}
                          width={80}
                          height={80}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                    ) : (
                      professor.nome_professor?.charAt(0)?.toUpperCase() || "P"
                    )}
              </div>

              <input
                ref={inputFotoRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={alterarFoto}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => inputFotoRef.current?.click()}
                disabled={enviandoFoto}
                className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-900 dark:text-blue-300 dark:hover:bg-blue-950"
              >
                {enviandoFoto ? "Enviando..." : "Alterar foto"}
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Bem-vindo(a),
              </p>

              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {professor.nome_professor}
              </h2>

              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                {professor.especialidade || "Professor"}
              </p>

              <p className="mt-2 text-xs text-gray-500 dark:text-gray-500">
                Foto JPG, PNG ou WEBP. Tamanho máximo: 5 MB.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 border-t border-gray-200 pt-5 dark:border-gray-700 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">
                Telefone
              </p>
              <p className="mt-1 text-sm text-gray-900 dark:text-gray-200">
                {professor.telefone || "Não informado"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">
                Contato
              </p>
              <p className="mt-1 text-sm text-gray-900 dark:text-gray-200">
                {professor.contato || "Não informado"}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">
                Endereço
              </p>
              <p className="mt-1 text-sm text-gray-900 dark:text-gray-200">
                {[professor.Endereco, professor.Numero, professor.bairro]
                  .filter(Boolean)
                  .join(", ") || "Não informado"}
              </p>
            </div>
          </div>
        </section>

        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Total de cursos
            </p>
            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
              {dados.cursos.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Em andamento
            </p>
            <p className="mt-2 text-3xl font-bold text-green-600">
              {quantidadePorSituacao.andamento}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Próximos cursos
            </p>
            <p className="mt-2 text-3xl font-bold text-blue-600">
              {quantidadePorSituacao.proximos}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Concluídos
            </p>
            <p className="mt-2 text-3xl font-bold text-gray-600 dark:text-gray-300">
              {quantidadePorSituacao.concluidos}
            </p>
          </div>
        </section>

        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                Meus cursos
              </h2>

              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                Cursos vinculados ao seu cadastro.
              </p>
            </div>

            <select
              value={filtro}
              onChange={(event) =>
                setFiltro(event.target.value as FiltroCurso)
              }
              className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {Object.entries(filtroLabels).map(([valor, label]) => (
                <option key={valor} value={valor}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {cursosFiltrados.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center dark:border-gray-700 dark:bg-gray-900">
              <h3 className="font-semibold text-gray-800 dark:text-white">
                Nenhum curso encontrado
              </h3>

              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Não há cursos para o filtro selecionado.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {cursosFiltrados.map((curso) => {
                const situacao = obterSituacaoCurso(curso);

                const situacaoTexto =
                  curso.is_status?.toUpperCase() === "CANCELADO"
                    ? "Cancelado"
                    : curso.is_status?.toUpperCase() === "SUSPENSO"
                      ? "Suspenso"
                      : situacao === "andamento"
                        ? "Em andamento"
                        : situacao === "proximos"
                          ? "Próximo"
                          : situacao === "concluidos"
                            ? "Concluído"
                            : curso.is_status || "Não informado";

                const corSituacao =
                  situacao === "andamento"
                    ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                    : situacao === "proximos"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                      : situacao === "concluidos"
                        ? "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                        : "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300";

                return (
                  <article
                    key={curso.id}
                    className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          {curso.tema}
                        </h3>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${corSituacao}`}
                      >
                        {situacaoTexto}
                      </span>
                    </div>

                    <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Período
                        </p>
                        <p className="mt-1 text-gray-800 dark:text-gray-200">
                          {formatarData(curso.data_inicio)} até{" "}
                          {formatarData(curso.data_fim)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Horário
                        </p>
                        <p className="mt-1 text-gray-800 dark:text-gray-200">
                          {curso.hora_inicio} às {curso.hora_fim}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Local
                        </p>
                        <p className="mt-1 text-gray-800 dark:text-gray-200">
                          {curso.localAula?.polo || "Não informado"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Sala
                        </p>
                        <p className="mt-1 text-gray-800 dark:text-gray-200">
                          {curso.salaAula?.numero_sala || "Não informada"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Bloco
                        </p>
                        <p className="mt-1 text-gray-800 dark:text-gray-200">
                          {curso.bloco_curso?.bloco_Curso || "Não informado"}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Planejamentos cadastrados
                        </p>
                        <p className="mt-1 text-gray-800 dark:text-gray-200">
                          {curso._count?.planejamentoAulas ?? 0}
                        </p>
                      </div>
                    </div>

                    {curso.formatura && (
                      <div className="mt-4 rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                          Formatura
                        </p>
                        <p className="mt-1 text-sm text-gray-800 dark:text-gray-200">
                          {formatarData(curso.formatura.data_formatura)}
                          {curso.formatura.local
                            ? ` - ${curso.formatura.local}`
                            : ""}
                        </p>
                      </div>
                    )}

                    <div className="mt-auto grid grid-cols-1 gap-3 border-t border-gray-200 pt-4 dark:border-gray-700 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/planejamento?id=${encodeURIComponent(
                              curso.id
                            )}&perfil=professor`
                          )
                        }
                        className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                      >
                        Acessar planejamento das aulas
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/materiais-solicitacao/${encodeURIComponent(curso.id)}`
                          )
                        }
                        className="w-full rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700"
                      >
                        Solicitar materiais
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mt-10 border-t border-gray-200 py-5 text-center text-xs text-gray-500 dark:border-gray-800 dark:text-gray-500">
          GestãoM — Cursos da Secretaria da Mulher e da Família
        </footer>
      </div>
    </main>
  );
}
