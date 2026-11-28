
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { parseCookies } from "nookies";
import {
  api,
  setupProfessorAPIClient,
} from "@/services/api";
import { toast } from "react-toastify";
import axios from "axios";

// ==============================
// TIPOS
// ==============================

type MaterialType = {
  id: string;
  nome_material: string;
  qtde: number | null;
  propriedade: "PERMANENTE" | "NAO_PERMANENTE";
};

type SelecionadoType = {
  id_material: string;
  nome_material: string;
  quantidade: number;
};

type CronogramaType = {
  id: string;
  tema: string;
  data_inicio: string;
  data_fim: string;
  detentoras?: {
    curso?: {
      nome_curso: string;
    } | null;
    ata?: {
      empresa?: {
        nome_empresa: string;
      } | null;
    } | null;
  } | null;
};

type CursoProfessorType = {
  id: string;
  tema: string;
  data_inicio: string;
  data_fim: string;
  detentoras: {
    curso: {
      nome_curso: string;
    } | null;
  } | null;
};

type ProfessorMeResponse = {
  professor: {
    id: string;
    nome_professor: string;
  };
  cursos: CursoProfessorType[];
};

// ==============================
// FUNÇÕES AUXILIARES
// ==============================

function getMensagemErro(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const dados: unknown = error.response?.data;

    if (
      typeof dados === "object" &&
      dados !== null &&
      "error" in dados &&
      typeof dados.error === "string"
    ) {
      return dados.error;
    }

    return "Erro na comunicação com o servidor.";
  }

  return error instanceof Error
    ? error.message
    : "Erro inesperado.";
}

function isMaterialType(valor: unknown): valor is MaterialType {
  if (typeof valor !== "object" || valor === null) {
    return false;
  }

  if (
    !("id" in valor) ||
    !("nome_material" in valor) ||
    !("propriedade" in valor)
  ) {
    return false;
  }

  return (
    typeof valor.id === "string" &&
    typeof valor.nome_material === "string" &&
    (valor.propriedade === "PERMANENTE" ||
      valor.propriedade === "NAO_PERMANENTE")
  );
}

function obterMateriais(dados: unknown): MaterialType[] {
  if (Array.isArray(dados)) {
    return dados.filter(isMaterialType);
  }

  if (
    typeof dados === "object" &&
    dados !== null &&
    "materiais" in dados &&
    Array.isArray(dados.materiais)
  ) {
    return dados.materiais.filter(isMaterialType);
  }

  return [];
}

// ==============================
// COMPONENTE
// ==============================

export default function SolicitacaoMaterialPage() {
  const params = useParams();
  const idCronograma = params.id_cronograma as string;

  // Identifica qual perfil está autenticado.
  const isProfessor = useMemo(() => {
    const cookies = parseCookies();

    return Boolean(cookies["@gestaom.professor.token"]);
  }, []);

  // Seleciona o cliente HTTP correspondente ao perfil.
  const apiClient = useMemo(() => {
    return isProfessor
      ? setupProfessorAPIClient()
      : api;
  }, [isProfessor]);

  const [materiais, setMateriais] = useState<MaterialType[]>([]);
  const [cronograma, setCronograma] =
    useState<CronogramaType | null>(null);

  const [selecionados, setSelecionados] =
    useState<SelecionadoType[]>([]);

  const [observacao, setObservacao] = useState("");

  const [loading, setLoading] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erroAcesso, setErroAcesso] = useState("");

  // ==============================
  // CARREGAR DADOS E VALIDAR ACESSO
  // ==============================

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      if (!idCronograma) {
        setErroAcesso("Cronograma não informado.");
        setCarregando(false);
        return;
      }

      try {
        let cronogramaEncontrado: CronogramaType | null = null;

        if (isProfessor) {
          // O professor só pode utilizar cronogramas
          // que estejam vinculados ao seu cadastro.

          const response = await apiClient.get<ProfessorMeResponse>(
            "/professor/me"
          );

          const curso = response.data.cursos.find(
            (item) => item.id === idCronograma
          );

          if (!curso) {
            throw new Error(
              "Você não tem acesso a este cronograma."
            );
          }

          cronogramaEncontrado = {
            id: curso.id,
            tema: curso.tema,
            data_inicio: curso.data_inicio,
            data_fim: curso.data_fim,
            detentoras: curso.detentoras,
          };
        } else {
          // Mantém o funcionamento do administrador.

          const response = await apiClient.get<CronogramaType>(
            `/cronograma/${idCronograma}`
          );

          if (!response.data || !response.data.id) {
            throw new Error("Cronograma não encontrado.");
          }

          cronogramaEncontrado = response.data;
        }

        if (!ativo) return;

        setCronograma(cronogramaEncontrado);

        // Só carrega os materiais depois de validar o cronograma.

        const materiaisResponse = await apiClient.get(
          "/solicitacao-material/materiais",
          {
            params: {
              id: idCronograma,
            },
          }
        );

        if (!ativo) return;

        setMateriais(
          obterMateriais(materiaisResponse.data)
        );
      } catch (error: unknown) {
        if (!ativo) return;

        const mensagem = getMensagemErro(error);

        console.error("Erro ao carregar solicitação:", mensagem);

        setErroAcesso(mensagem);
        setCronograma(null);
        setMateriais([]);
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, [idCronograma, isProfessor, apiClient]);

  // ==============================
  // SELECIONAR MATERIAL
  // ==============================

  function selecionarMaterial(material: MaterialType) {
    const existe = selecionados.some(
      (item) => item.id_material === material.id
    );

    if (existe) {
      setSelecionados((anterior) =>
        anterior.filter(
          (item) => item.id_material !== material.id
        )
      );

      return;
    }

    setSelecionados((anterior) => [
      ...anterior,
      {
        id_material: material.id,
        nome_material: material.nome_material,
        quantidade: 1,
      },
    ]);
  }

  // ==============================
  // ENVIAR SOLICITAÇÃO
  // ==============================

  async function salvarSolicitacao() {
    if (!cronograma) {
      toast.error("Cronograma não encontrado.");
      return;
    }

    if (selecionados.length === 0) {
      toast.warning("Selecione pelo menos um material.");
      return;
    }

    try {
      setLoading(true);

      await apiClient.post("/solicitacao-material", {
        id_cronograma: idCronograma,
        observacao,
        itens: selecionados.map((item) => ({
          id_material: item.id_material,
          quantidade: item.quantidade,
        })),
      });

      toast.success("Solicitação enviada com sucesso!");

      setSelecionados([]);
      setObservacao("");
    } catch (error: unknown) {
      console.error(getMensagemErro(error));

      toast.error(getMensagemErro(error));
    } finally {
      setLoading(false);
    }
  }

  // ==============================
  // CARREGAMENTO
  // ==============================

  if (carregando) {
    return (
      <div className="flex min-h-300px items-center justify-center p-6">
        <p className="text-gray-600 dark:text-gray-300">
          Carregando solicitação de materiais...
        </p>
      </div>
    );
  }

  // ==============================
  // ERRO DE ACESSO
  // ==============================

  if (erroAcesso || !cronograma) {
    return (
      <div className="space-y-4 p-4 sm:p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/30">
          <h1 className="text-lg font-bold text-red-700 dark:text-red-400">
            Não foi possível acessar este cronograma
          </h1>

          <p className="mt-2 text-sm text-red-600 dark:text-red-300">
            {erroAcesso || "Cronograma não encontrado."}
          </p>
        </div>
      </div>
    );
  }

  // ==============================
  // TELA
  // ==============================

  const nomeCurso =
    cronograma.detentoras?.curso?.nome_curso ||
    cronograma.detentoras?.ata?.empresa?.nome_empresa ||
    cronograma.tema;

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Solicitação de Materiais
        </h1>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Selecione os materiais necessários para o cronograma.
        </p>
      </div>

      {/* DADOS DO CRONOGRAMA */}

      <div className="rounded-xl border border-gray-200 bg-gray-100 p-4 dark:border-gray-700 dark:bg-gray-800">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Curso
        </p>

        <p className="font-semibold text-gray-900 dark:text-white">
          {nomeCurso}
        </p>

        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          Tema
        </p>

        <p className="font-medium text-gray-900 dark:text-white">
          {cronograma.tema}
        </p>

        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          Período
        </p>

        <p className="font-medium text-gray-900 dark:text-white">
          {cronograma.data_inicio} até {cronograma.data_fim}
        </p>
      </div>

      {/* LISTA DE MATERIAIS */}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Materiais disponíveis
          </h2>

          <span className="text-sm text-gray-500 dark:text-gray-400">
            {selecionados.length} selecionado(s)
          </span>
        </div>

        {materiais.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-5 text-center dark:border-gray-700 dark:bg-gray-800">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Nenhum material disponível para este curso.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {materiais.map((material) => {
              const selecionado = selecionados.some(
                (item) => item.id_material === material.id
              );

              return (
                <div
                  key={material.id}
                  className={`flex min-w-0 flex-col justify-between gap-4 rounded-xl border p-4 transition ${
                    selecionado
                      ? "border-blue-500 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/30"
                      : "border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800"
                  }`}
                >
                  <div>
                    <p className=".break-words {overflow-wrap: break-word;} font-semibold text-gray-900 dark:text-white">
                      {material.nome_material}
                    </p>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {material.propriedade === "PERMANENTE"
                        ? "Permanente"
                        : "Não Permanente"}
                    </p>

                    {material.qtde !== null && (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Quantidade cadastrada: {material.qtde}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => selecionarMaterial(material)}
                    className={`w-full rounded-lg px-3 py-2 text-sm font-semibold text-white transition ${
                      selecionado
                        ? "bg-gray-600 hover:bg-gray-700 dark:bg-gray-600 dark:hover:bg-gray-500"
                        : "bg-blue-600 hover:bg-blue-700"
                    }`}
                  >
                    {selecionado ? "Remover seleção" : "Adicionar"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* OBSERVAÇÃO */}

      <section className="space-y-2">
        <label
          htmlFor="observacao"
          className="block text-sm font-semibold text-gray-900 dark:text-white"
        >
          Observação
        </label>

        <textarea
          id="observacao"
          value={observacao}
          onChange={(event) => setObservacao(event.target.value)}
          placeholder="Digite uma observação, se necessário..."
          rows={4}
          className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500"
        />
      </section>

      {/* ENVIAR */}

      <div className="border-t border-gray-200 pt-4 dark:border-gray-700">
        <button
          type="button"
          disabled={loading || selecionados.length === 0}
          onClick={salvarSolicitacao}
          className="w-full rounded-lg bg-green-600 px-4 py-3 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? "Enviando solicitação..."
            : `Enviar solicitação (${selecionados.length})`}
        </button>
      </div>
    </div>
  );
}
