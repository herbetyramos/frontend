
"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/services/api";
import EditarCronogramaModal from "@/components/EditarCronogramaModal";
import Image from "next/image";
import React from "react";
import { visualizarRelatorioProfessorSala } from "@/reports/relatorioProfessorSala";
import { relatorioFormatura } from "@/reports/relatorioFormatura";
import { visualizarRelatorioProfessores } from "@/reports/relatorioProfessores";
import { visualizarRelatorioSegmento } from "@/reports/relatorioSegmento";
import { relatorioGrade } from "@/reports/relatorioGrade";
import { gerarRelatorioDetentora } from "@/reports/relatorioDetentora";
import { gerarRelatorioSolicitacao } from "@/reports/gerarRelatorioSolicitacao";
import {
  gerarCertificados,
  gerarCertificadosPorSegmento,
  gerarRelatorioEquipePorSegmento,
} from "@/utils/gerarCertificadoPDF";
import { relatorioFormaturaEmpresa } from "@/reports/relatorioFormaturaEmpresa";

import Link from "next/link";

import { Send } from "lucide-react";
import { toast } from "react-toastify";

import {
  Pencil,
  Trash2,
  Search,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react";

type CronogramaType = {
  id: string;
  codigo: number;
  tema: string;
  descricao?: string;
  data_inicio: string;
  data_fim: string;
  hora_inicio: string;
  hora_fim: string;
  especificacao: string;
  is_status?: string;

  bloco_curso: {
    bloco_Curso: string;
  } | null;

  localAula: {
    polo: string;
    Telefone: string;
  } | null;

  salaAula: {
    numero_sala: string;
    tipo_uso: string;
  } | null;

  quantidadeAlunos: number;

  formatura?: {
    id: string;
    data_formatura: string;
    local: string;
  } | null;

  professor: {
    nome_professor: string;
    telefone?: string;
    especialidade?: string;
    foto?: string | null;
  } | null;

  detentoras?: {
    ata_id: string;
    cursos_id: string;

    curso: {
      id: string;
      nome_curso: string;

      segmento?: {
        id: string;
        name: string;
      } | null;
    } | null;

    ata: {
      id: string;
      numero_ata: string;

      empresa: {
        nome_empresa: string;
      } | null;
    } | null;
  };

  saldoDetentora?: {
    contratado: number;
    utilizadas: number;
    saldo: number;
  };
};

type DestinatarioFormatura = {
  id: string;
  nome: string;
  telefone: string;
  telefoneValido: boolean;
  status: string;
  statusEnvio: string;
};

type PreviewFormatura = {
  dataFormatura: string;
  totalAlunos: number;
  comTelefone: number;
  semTelefone: number;
  destinatarios: DestinatarioFormatura[];
};

type ResultadoIndividualFormatura = {
  aluno: string;
  telefone: string;
  status: "ENVIADO" | "JA_ENVIADO" | "SEM_TELEFONE" | "ERRO";
  mensagem?: string;
};

type ResultadoEnvioFormatura = {
  dataFormatura: string;
  totalAlunos: number;
  enviados: number;
  jaEnviados: number;
  semTelefone: number;
  erros: number;
  resultados: ResultadoIndividualFormatura[];
};

type AgrupamentoType = {
  [polo: string]: {
    [sala: string]: CronogramaType[];
  };
};

export default function ListCronograma() {
  const [agrupado, setAgrupado] = useState<AgrupamentoType>({});

  const [cronogramaFull, setCronogramaFull] = useState<CronogramaType[]>([]);

  const [cronogramaFiltrado, setCronogramaFiltrado] = useState<
    CronogramaType[]
  >([]);

  const [blocos, setBlocos] = useState<string[]>([]);
  const [filtroBloco, setFiltroBloco] = useState<string>("");

  const [busca, setBusca] = useState<string>("");

  const [datasFormatura, setDatasFormatura] = useState<string[]>([]);
  const [filtroDataFormatura, setFiltroDataFormatura] = useState("");

  const [modalEditar, setModalEditar] = useState(false);

  const [cursoExpandido, setCursoExpandido] = useState<string | null>(null);

  const [cronogramaEditando, setCronogramaEditando] =
    useState<CronogramaType | null>(null);

  const [polos, setPolos] = useState<string[]>([]);
  const [filtroPolo, setFiltroPolo] = useState("");

  const [empresas, setEmpresas] = useState<string[]>([]);
  const [filtroEmpresa, setFiltroEmpresa] = useState("");

  const [segmentos, setSegmentos] = useState<
    { id: string; name: string }[]
  >([]);
  const [filtroSegmento, setFiltroSegmento] = useState("");

  // Confirmação de presença na formatura
  const [modalConfirmacaoFormatura, setModalConfirmacaoFormatura] =
    useState(false);

  const [previewFormatura, setPreviewFormatura] =
    useState<PreviewFormatura | null>(null);

  const [resultadoEnvioFormatura, setResultadoEnvioFormatura] =
    useState<ResultadoEnvioFormatura | null>(null);

  const [carregandoPreview, setCarregandoPreview] = useState(false);
  const [enviandoConfirmacoes, setEnviandoConfirmacoes] = useState(false);

  // Controla os menus de relatórios por toque no celular e clique no computador.
  const [menuRelatorioAberto, setMenuRelatorioAberto] =
    useState<"cronograma" | "formatura" | null>(null);

  const toggleExpandir = (id: string) => {
    setCursoExpandido((atual) => (atual === id ? null : id));
  };

  const loadCronograma = useCallback(async () => {
    try {
      const res = await api.get<CronogramaType[]>("/listcronograma");

      setCronogramaFull(res.data);

      const blocosUnicos = Array.from(
        new Set(
          res.data
            .map((c) => c.bloco_curso?.bloco_Curso)
            .filter((bloco): bloco is string => !!bloco)
        )
      );

      setBlocos(blocosUnicos);

      const datasUnicas = Array.from(
        new Set(
          res.data
            .map((c) => c.formatura?.data_formatura)
            .filter((data): data is string => !!data)
        )
      ).sort();

      setDatasFormatura(datasUnicas);

      const polosUnicos = Array.from(
        new Set(
          res.data
            .map((c) => c.localAula?.polo)
            .filter((polo): polo is string => !!polo)
        )
      ).sort();

      setPolos(polosUnicos);

      const empresasUnicas = Array.from(
        new Set(
          res.data
            .map((c) => c.detentoras?.ata?.empresa?.nome_empresa)
            .filter((empresa): empresa is string => !!empresa)
        )
      ).sort();

      setEmpresas(empresasUnicas);

      const segmentosUnicos = Array.from(
        new Map(
          res.data
            .map((item) => item.detentoras?.curso?.segmento)
            .filter(
              (segmento): segmento is { id: string; name: string } =>
                Boolean(segmento?.id && segmento?.name)
            )
            .map((segmento) => [segmento.id, segmento] as const)
        ).values()
      ).sort((a, b) =>
        a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" })
      );

      setSegmentos(segmentosUnicos);

      agrupar(res.data);
    } catch (err) {
      console.error("Erro ao carregar cronograma:", err);
    }
  }, []);

  useEffect(() => {
    loadCronograma();
  }, [loadCronograma]);

  const aplicarFiltro = useCallback(() => {
    let filtrado = [...cronogramaFull];

    // FILTRO POR DATA DE FORMATURA
    if (filtroDataFormatura) {
      filtrado = filtrado.filter(
        (item) =>
          item.formatura?.data_formatura?.trim() ===
          filtroDataFormatura.trim()
      );
    }

    // FILTRO POR EMPRESA
    if (filtroEmpresa) {
      filtrado = filtrado.filter(
        (item) =>
          item.detentoras?.ata?.empresa?.nome_empresa === filtroEmpresa
      );
    }

    // FILTRO POR BLOCO
    if (filtroBloco) {
      filtrado = filtrado.filter(
        (item) => item.bloco_curso?.bloco_Curso === filtroBloco
      );
    }

    // FILTRO POR SEGMENTO
    if (filtroSegmento) {
      filtrado = filtrado.filter(
        (item) => item.detentoras?.curso?.segmento?.id === filtroSegmento
      );
    }

    // FILTRO POR TEMA / EMPRESA
    if (busca.trim()) {
      const texto = busca.toLowerCase();

      filtrado = filtrado.filter((item) => {
        const tema = item.tema?.toLowerCase() ?? "";

        const empresa =
          item.detentoras?.ata?.empresa?.nome_empresa?.toLowerCase() ?? "";

        return tema.includes(texto) || empresa.includes(texto);
      });
    }

    // FILTRO POR POLO
    if (filtroPolo) {
      filtrado = filtrado.filter(
        (item) => item.localAula?.polo === filtroPolo
      );
    }

    setCronogramaFiltrado(filtrado);

    agrupar(filtrado);
  }, [
    cronogramaFull,
    filtroPolo,
    filtroBloco,
    filtroDataFormatura,
    filtroEmpresa,
    filtroSegmento,
    busca,
  ]);

  useEffect(() => {
    aplicarFiltro();
  }, [aplicarFiltro]);

  // Busca a prévia dos alunos que receberão a mensagem.
  const abrirConfirmacaoFormatura = async () => {
    if (!filtroDataFormatura) {
      toast.warning("Selecione uma data de formatura primeiro.");
      return;
    }

    setModalConfirmacaoFormatura(true);
    setPreviewFormatura(null);
    setResultadoEnvioFormatura(null);
    setCarregandoPreview(true);

    try {
      const response = await api.post<PreviewFormatura>(
        "/formatura-confirmacao/preview",
        {
          dataFormatura: filtroDataFormatura,
        }
      );

      setPreviewFormatura(response.data);

      if (response.data.totalAlunos === 0) {
        toast.info(
          "Não existem alunos com matrícula aprovada para essa data."
        );
      }
    } catch (error) {
      console.error("Erro ao consultar prévia da formatura:", error);
      toast.error("Não foi possível consultar os alunos da formatura.");
      setModalConfirmacaoFormatura(false);
    } finally {
      setCarregandoPreview(false);
    }
  };

  // Envia as mensagens somente depois da confirmação do operador.
  const enviarConfirmacoesFormatura = async () => {
    if (!filtroDataFormatura || !previewFormatura) {
      toast.warning("Consulte a prévia antes de enviar.");
      return;
    }

    const quantidade = previewFormatura.comTelefone;

    if (quantidade === 0) {
      toast.warning("Não existem alunos com telefone válido para envio.");
      return;
    }

    const confirmou = window.confirm(
      `Confirma o envio de mensagens individuais pelo WhatsApp para até ${quantidade} alunos da formatura de ${filtroDataFormatura}?\n\n` +
        `Alunos sem telefone válido serão ignorados. Alunos que já receberam a mensagem ou responderam não receberão um novo envio.`
    );

    if (!confirmou) {
      return;
    }

    setEnviandoConfirmacoes(true);
    setResultadoEnvioFormatura(null);

    try {
      const response = await api.post<ResultadoEnvioFormatura>(
        "/formatura-confirmacao/enviar",
        {
          dataFormatura: filtroDataFormatura,
        }
      );

      setResultadoEnvioFormatura(response.data);

      toast.success(
        `Processo concluído. ${response.data.enviados} mensagem(ns) enviada(s).`
      );

      // Atualiza a prévia para mostrar o novo status dos destinatários.
      const previewAtualizado = await api.post<PreviewFormatura>(
        "/formatura-confirmacao/preview",
        {
          dataFormatura: filtroDataFormatura,
        }
      );

      setPreviewFormatura(previewAtualizado.data);
    } catch (error) {
      console.error("Erro ao enviar confirmações:", error);
      toast.error("Ocorreu um erro ao enviar as confirmações pelo WhatsApp.");
    } finally {
      setEnviandoConfirmacoes(false);
    }
  };

  const editar = (id: string) => {
    const cronograma = cronogramaFull.find((c) => c.id === id);

    if (!cronograma) return;

    setCronogramaEditando(cronograma);
    setModalEditar(true);
  };

  const excluir = async (id: string) => {
    if (!confirm("Deseja realmente excluir este cronograma?")) return;

    try {
      await api.delete(`/listcronograma/${id}`);
      await loadCronograma();
    } catch (error) {
      console.error(error);
      alert("Erro ao excluir o cronograma.");
    }
  };

  const enviarPlanejamento = (id: string) => {
    try {
      const cronograma = cronogramaFull.find((item) => item.id === id);

      if (!cronograma) {
        toast.error("Cronograma não encontrado.");
        return;
      }

      const telefone = cronograma.professor?.telefone;

      if (!telefone) {
        toast.error("Professor não possui telefone cadastrado.");
        return;
      }

      // Remove caracteres não numéricos
      let numero = telefone.replace(/\D/g, "");

      // Acrescenta o código do Brasil, se necessário
      if (!numero.startsWith("55")) {
        numero = `55${numero}`;
      }

      const link = `${window.location.origin}/planejamento?id=${id}`;

      const mensagem = `
Olá, ${cronograma.professor?.nome_professor}!

Solicitamos o preenchimento do planejamento de aulas do curso:

*${cronograma.tema}*

Acesse o link abaixo para preencher o planejamento:

${link}

Atenciosamente,
Secretaria da Mulher e da Família.
      `.trim();

      const whatsappUrl = `https://wa.me/${numero}?text=${encodeURIComponent(
        mensagem
      )}`;

      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.error("Erro ao enviar planejamento:", error);
      toast.error("Não foi possível abrir o WhatsApp.");
    }
  };

  const visualizarSolicitacao = async (id: string) => {
    try {
      const response = await api.get("/solicitacao-material", {
        params: {
          id,
        },
      });

      gerarRelatorioSolicitacao(response.data);
    } catch (error) {
      console.error(error);

      toast.error("Nenhuma solicitação de materiais encontrada.");
    }
  };

  function agrupar(lista: CronogramaType[]) {
    const porPolo: AgrupamentoType = {};

    lista.forEach((item) => {
      const polo = item.localAula?.polo || "Sem Polo";

      const sala = item.salaAula
        ? `${item.salaAula.numero_sala} (${item.salaAula.tipo_uso})`
        : "Sem Sala";

      if (!porPolo[polo]) {
        porPolo[polo] = {};
      }

      if (!porPolo[polo][sala]) {
        porPolo[polo][sala] = [];
      }

      porPolo[polo][sala].push(item);
    });

    setAgrupado(porPolo);
  }

  const corSala = (sala: string) => {
    const texto = sala.toUpperCase();

    if (
      texto.includes("BELEZA") ||
      texto.includes("BELEZA COM LAVATÓRIO") ||
      texto.includes("BELEZA COM MACA")
    ) {
      return "#A855F7";
    }

    if (
      texto.includes("INFORMÁTICA") ||
      texto.includes("INFORMATICA")
    ) {
      return "oklch(39.6% 0.141 25.723)";
    }

    if (
      texto.includes("GASTRONOMIA") ||
      texto.includes("COZINHA")
    ) {
      return "#2563EB";
    }

    if (texto.includes("ADMINISTRATIVO")) {
      return "oklch(44.4% 0.177 26.899)";
    }

    if (texto.includes("SERVIÇOS")) {
      return "#16A34A";
    }

    if (texto.includes("COSTURA")) {
      return "#FACC15";
    }

    if (texto.includes("SABER")) {
      return "oklch(44.4% 0.177 26.899)";
    }

    if (texto.includes("MULTIUSO")) {
      return "oklch(44.4% 0.177 26.899)";
    }

    if (texto.includes("MODA")) {
      return "#FACC15";
    }

    if (texto.includes("CASA ROSA")) {
      return "oklch(71.2% 0.194 13.428)";
    }

    return "#000000";
  };

  const obterPeriodo = (hora: string) => {
    const horaInicio = parseInt(hora.split(":")[0], 10);

    if (horaInicio < 12) return "Manhã";
    if (horaInicio < 18) return "Tarde";

    return "Noite";
  };

  const formatarData = (data: string) => {
    if (!data) return "";

    const partes = data.substring(0, 10).split("-");

    if (partes.length !== 3) return data;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  };

  const obterStatusEnvio = (status: string) => {
    switch (status) {
      case "ENVIADO":
        return {
          texto: "Enviado",
          classe: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
        };

      case "FALHOU":
        return {
          texto: "Falha no envio",
          classe: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
        };

      case "PENDENTE":
        return {
          texto: "Pendente",
          classe: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300",
        };

      default:
        return {
          texto: "Não enviado",
          classe: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
        };
    }
  };

  const obterStatusResposta = (status: string) => {
    switch (status) {
      case "CONFIRMADO":
        return {
          texto: "Confirmado",
          classe: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
        };

      case "RECUSADO":
        return {
          texto: "Recusado",
          classe: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
        };

      case "PENDENTE":
        return {
          texto: "Aguardando resposta",
          classe: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300",
        };

      default:
        return {
          texto: "Sem resposta",
          classe: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
        };
    }
  };

  const totalGeralCursos = Object.values(agrupado).reduce(
    (totalPolos, salas) =>
      totalPolos +
      Object.values(salas).reduce(
        (totalSalas, lista) => totalSalas + lista.length,
        0
      ),
    0
  );

  return (
    <div className="w-full max-w-full px-2 pt-0 pb-1 overflow-x-hidden bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      {/* CABEÇALHO */}
      <div className="w-full py-2">
        <div className="w-full flex items-center justify-between mb-1">
          <h1 className="text-lg font-semibold">
            <span className="text-2xl font-bold text-red-800">
              {totalGeralCursos} Cursos
            </span>
          </h1>
        </div>

        {/* FILTROS */}
        <div className="w-full py-2">
          <div className="flex flex-wrap items-center gap-2 w-full">
            {/* LOCAL */}
            <select
              value={filtroPolo}
              onChange={(e) => setFiltroPolo(e.target.value)}
              className="border border-gray-300 dark:border-gray-700 px-2 py-1 text-sm rounded-md w-30 max-w-full h-8.5 bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">Local</option>

              {polos.map((polo) => (
                <option key={polo} value={polo}>
                  {polo}
                </option>
              ))}
            </select>

            {/* GRADE */}
            <select
              value={filtroBloco}
              onChange={(e) => setFiltroBloco(e.target.value)}
              className="border border-gray-300 dark:border-gray-700 px-2 py-1 text-sm rounded-md w-30 max-w-full h-8.5 bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">Grade</option>

              {blocos.map((bloco) => (
                <option key={bloco} value={bloco}>
                  {bloco}
                </option>
              ))}
            </select>

            {/* SEGMENTO */}
            <select
              value={filtroSegmento}
              onChange={(e) => setFiltroSegmento(e.target.value)}
              className="border border-gray-300 dark:border-gray-700 px-2 py-1 text-sm rounded-md w-37.5 max-w-full h-8.5 bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">Segmento</option>

              {segmentos.map((segmento) => (
                <option key={segmento.id} value={segmento.id}>
                  {segmento.name}
                </option>
              ))}
            </select>

            {/* EMPRESA */}
            <select
              value={filtroEmpresa}
              onChange={(e) => setFiltroEmpresa(e.target.value)}
              className="border border-gray-300 dark:border-gray-700 px-2 py-1 text-sm rounded-md w-37.5 max-w-full h-8.5 bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">Empresa</option>

              {empresas.map((empresa) => (
                <option key={empresa} value={empresa}>
                  {empresa}
                </option>
              ))}
            </select>

            {/* FORMATURA */}
            <select
              value={filtroDataFormatura}
              onChange={(e) => {
                setFiltroDataFormatura(e.target.value);
                setPreviewFormatura(null);
                setResultadoEnvioFormatura(null);
              }}
              className="border border-gray-300 dark:border-gray-700 px-2 py-1 text-sm rounded-md w-30 max-w-full h-8.5 bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">Formatura</option>

              {datasFormatura.map((data) => (
                <option key={data} value={data}>
                  {formatarData(data)}
                </option>
              ))}
            </select>

            {/* BOTÃO DE CONFIRMAÇÃO DE PRESENÇA */}
            <button
              type="button"
              onClick={abrirConfirmacaoFormatura}
              disabled={!filtroDataFormatura}
              title="Enviar confirmação de presença aos alunos aprovados"
              className="flex items-center justify-center gap-2 px-3 py-1 h-8.5 text-sm whitespace-nowrap bg-green-700 text-white rounded-md hover:bg-green-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              <Send size={15} />
              Confirmar presença
            </button>

            {/* BUSCA */}
            <div className="flex items-center border border-gray-300 dark:border-gray-700 px-2 py-1 rounded-md shadow-sm h-8.5 w-45 max-w-full min-w-0 bg-white dark:bg-gray-800">
              <Search
                size={17}
                className="text-gray-600 dark:text-gray-300 mr-1 shrink-0"
              />

              <input
                type="text"
                placeholder="Digite o tema..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="outline-none w-full min-w-0 text-sm bg-transparent text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400"
              />
            </div>

            {/* MENUS DE RELATÓRIO */}
            <div className="flex flex-wrap items-center gap-2">
              {/* MENU CRONOGRAMA */}
              <div className="relative group">
                <button
                  type="button"
                  onClick={() =>
                    setMenuRelatorioAberto((atual) =>
                      atual === "cronograma" ? null : "cronograma"
                    )
                  }
                  aria-expanded={menuRelatorioAberto === "cronograma"}
                  className="flex items-center justify-center gap-1 px-3 py-1 h-8.5 text-sm whitespace-nowrap bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  <FileText size={15} />
                  Cronograma
                  <ChevronDown size={15} />
                </button>

                <div
                  className={`absolute left-0 top-full ${
                    menuRelatorioAberto === "cronograma" ? "block" : "hidden"
                  } bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 rounded-b-md shadow-lg w-52 max-w-[90vw] z-50`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      relatorioGrade(cronogramaFull, filtroBloco);
                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Grade
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      gerarRelatorioDetentora(
                        cronogramaFull,
                        filtroBloco,
                        filtroPolo,
                        filtroDataFormatura,
                        filtroEmpresa
                      );
                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Empresa
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      visualizarRelatorioProfessorSala(
                        cronogramaFull,
                        filtroBloco,
                        filtroDataFormatura,
                        cronogramaFiltrado
                      );
                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Professores
                  </button>

                  <Link
                    href={
                      filtroEmpresa
                        ? `/detentora/saldo-relatorio?empresa=${encodeURIComponent(
                            filtroEmpresa
                          )}`
                        : "/detentora/saldo-relatorio"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuRelatorioAberto(null)}
                    className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <FileText size={15} />
                    Saldo
                  </Link>
                </div>
              </div>

              {/* MENU FORMATURA */}
              <div className="relative group">
                <button
                  type="button"
                  onClick={() =>
                    setMenuRelatorioAberto((atual) =>
                      atual === "formatura" ? null : "formatura"
                    )
                  }
                  aria-expanded={menuRelatorioAberto === "formatura"}
                  className="flex items-center justify-center gap-1 px-3 py-1 h-8.5 text-sm whitespace-nowrap bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  <FileText size={15} />
                  Formatura
                  <ChevronDown size={15} />
                </button>

                <div
                  className={`absolute left-0 top-full ${
                    menuRelatorioAberto === "formatura" ? "block" : "hidden"
                  } bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-gray-100 rounded-b-md shadow-lg w-52 max-w-[90vw] z-50`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      relatorioFormatura(
                        cronogramaFull,
                        filtroDataFormatura,
                        filtroBloco
                      );
                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Formatura
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      visualizarRelatorioSegmento(
                        cronogramaFull,
                        filtroBloco,
                        filtroDataFormatura
                      );
                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Segmentos
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      relatorioFormaturaEmpresa(
                        cronogramaFull,
                        filtroDataFormatura,
                        filtroBloco,
                        filtroEmpresa
                      );
                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Empresa
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      visualizarRelatorioProfessores(
                        cronogramaFull,
                        filtroBloco,
                        filtroDataFormatura
                      );
                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Professores
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const cronogramasParaCertificados = cronogramaFull
                        .filter((item) => Boolean(item.formatura))
                        .filter(
                          (item) =>
                            String(item.is_status ?? "").trim().toUpperCase() !==
                            "CANCELADO"
                        )
                        .filter(
                          (item) =>
                            !filtroDataFormatura ||
                            item.formatura?.data_formatura?.trim() ===
                              filtroDataFormatura.trim()
                        )
                        .filter(
                          (item) =>
                            !filtroBloco ||
                            item.bloco_curso?.bloco_Curso === filtroBloco
                        )
                        .filter(
                          (item) =>
                            !filtroSegmento ||
                            item.detentoras?.curso?.segmento?.id ===
                              filtroSegmento
                        )
                        .map((item) => ({
                          idCronograma: item.id,
                          segmentoId:
                            item.detentoras?.curso?.segmento?.id ??
                            "sem-segmento",
                          segmentoNome:
                            item.detentoras?.curso?.segmento?.name ??
                            "Sem segmento",
                        }));

                      if (cronogramasParaCertificados.length === 0) {
                        toast.warning(
                          "Nenhum curso de formatura encontrado para os filtros selecionados."
                        );
                      } else {
                        void gerarCertificadosPorSegmento(
                          cronogramasParaCertificados
                        );
                      }

                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm font-semibold text-green-700 dark:text-green-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    📜 Certificados
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const cronogramasParaRelatorio = cronogramaFull
                        .filter((item) => Boolean(item.formatura))
                        .filter(
                          (item) =>
                            String(item.is_status ?? "").trim().toUpperCase() !==
                            "CANCELADO"
                        )
                        .filter(
                          (item) =>
                            !filtroDataFormatura ||
                            item.formatura?.data_formatura?.trim() ===
                              filtroDataFormatura.trim()
                        )
                        .filter(
                          (item) =>
                            !filtroBloco ||
                            item.bloco_curso?.bloco_Curso === filtroBloco
                        )
                        .filter(
                          (item) =>
                            !filtroSegmento ||
                            item.detentoras?.curso?.segmento?.id ===
                              filtroSegmento
                        )
                        .map((item) => ({
                          idCronograma: item.id,
                          segmentoId:
                            item.detentoras?.curso?.segmento?.id ??
                            "sem-segmento",
                          segmentoNome:
                            item.detentoras?.curso?.segmento?.name ??
                            "Sem segmento",
                        }));

                      if (cronogramasParaRelatorio.length === 0) {
                        toast.warning(
                          "Nenhum curso de formatura encontrado para os filtros selecionados."
                        );
                      } else {
                        void gerarRelatorioEquipePorSegmento(
                          cronogramasParaRelatorio
                        );
                      }

                      setMenuRelatorioAberto(null);
                    }}
                    className="w-full text-left px-4 py-2 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    📋 Relatório da Mesa
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* AGRUPAMENTO */}
        {Object.keys(agrupado).map((polo) => {
          const totalCursosPolo = Object.values(agrupado[polo]).reduce(
            (total, lista) => total + lista.length,
            0
          );

          return (
            <div key={polo} className="mb-5 min-w-0">
              {/* CABEÇALHO DO POLO */}
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <h2 className="text-xl font-bold text-blue-700 dark:text-blue-300">
                  {polo}
                </h2>

                <span className="px-3 py-1 rounded-full bg-blue-100 text-sm font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-200">
                  {totalCursosPolo} Cursos
                </span>
              </div>

              {/* SALAS */}
              {Object.keys(agrupado[polo]).map((sala) => (
                <div
                  key={sala}
                  className="w-full min-w-0"
                  style={{
                    border: `4px solid ${corSala(sala)}`,
                    borderRadius: "12px",
                    padding: "1px",
                    marginBottom: "2px",
                  }}
                >
                  {/* TABELA */}
                  <div className="w-full overflow-x-auto">
                    <table className="min-w-275 w-full table-fixed bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 shadow text-sm border-amber-200 dark:border-gray-700">
                      <thead>
                        <tr className="bg-gray-200 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-left">
                          <th className="w-10 border p-2">Código</th>

                          <th className="w-50 border p-2">
                            <h3>
                              <span className="text-gray-900 dark:text-gray-100">
                                Sala:{" "}
                              </span>

                              <span style={{ color: corSala(sala) }}>
                                {sala}
                              </span>
                            </h3>
                          </th>

                          <th className="w-15 border p-2">Início</th>
                          <th className="w-15 border p-2">Fim</th>
                          <th className="w-15 border p-2">Período</th>
                          <th className="w-40 border p-2 text-center">
                            Professor
                          </th>

                          <th className="w-10 border p-2 text-center">
                            Alunos
                          </th>

                          <th className="w-10 border p-2 text-center">
                            Saldo
                          </th>

                          <th className="w-25 border p-2 text-center">
                            Ações
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {agrupado[polo][sala].map((item) => {
                          const cancelado =
                            String(item.is_status ?? "")
                              .trim()
                              .toUpperCase() === "CANCELADO";

                          return (
                            <React.Fragment key={item.id}>
                              {/* LINHA PRINCIPAL */}
                              <tr
                                className={
                                  cancelado
                                    ? `
                                      bg-red-50/70 dark:bg-red-950/30
                                      [&>td:nth-child(2)]:line-through
                                      [&>td:nth-child(5)]:line-through
                                      [&>td:nth-child(6)]:line-through
                                      [&>td:nth-child(7)]:line-through
                                      [&>td:nth-child(8)]:line-through
                                      [&>td:nth-child(2)]:decoration-red-600
                                      [&>td:nth-child(5)]:decoration-red-600
                                      [&>td:nth-child(6)]:decoration-red-600
                                      [&>td:nth-child(7)]:decoration-red-600
                                      [&>td:nth-child(8)]:decoration-red-600
                                      [&>td:nth-child(2)]:decoration-2
                                      [&>td:nth-child(5)]:decoration-2
                                      [&>td:nth-child(6)]:decoration-2
                                      [&>td:nth-child(7)]:decoration-2
                                      [&>td:nth-child(8)]:decoration-2
                                    `
                                    : ""
                                }
                              >
                                <td className="border p-2">
                                  {item.codigo}
                                </td>

                                <td className="border p-2 truncate uppercase">
                                  {item.tema}
                                </td>

                                <td className="border p-2">
                                  {item.data_inicio}
                                </td>

                                <td className="border p-2">
                                  {item.data_fim}
                                </td>

                                <td className="border px-2 py-1">
                                  {obterPeriodo(item.hora_inicio)}
                                </td>

                                <td className="border p-2 uppercase">
                                  {item.professor?.nome_professor}
                                </td>

                                <td className="border p-2 text-center">
                                  {item.quantidadeAlunos}
                                </td>

                                {/* SALDO */}
                                <td className="border p-2 text-center">
                                  {(() => {
                                    const saldo =
                                      item.saldoDetentora?.saldo ?? 0;

                                    return (
                                      <span
                                        className={`px-2 py-1 rounded-full text-white text-xs font-bold ${
                                          saldo <= 0
                                            ? "bg-red-600"
                                            : saldo <= 5
                                            ? "bg-yellow-500"
                                            : "bg-green-600"
                                        }`}
                                      >
                                        {saldo}
                                      </span>
                                    );
                                  })()}
                                </td>

                                {/* AÇÕES */}
                                <td className="border p-2 text-center">
                                  <div className="flex justify-center items-center gap-3">
                                    <button
                                      type="button"
                                      className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                                      onClick={() => editar(item.id)}
                                      title="Editar Curso"
                                    >
                                      <Pencil size={18} />
                                    </button>

                                    <button
                                      type="button"
                                      className="text-orange-600 hover:text-orange-800"
                                      title="Visualizar Solicitação de Materiais"
                                      onClick={() =>
                                        visualizarSolicitacao(item.id)
                                      }
                                    >
                                      <FileText size={18} />
                                    </button>

                                    <button
                                      type="button"
                                      className="text-red-600 hover:text-red-800"
                                      onClick={() => excluir(item.id)}
                                      title="Excluir"
                                    >
                                      <Trash2 size={18} />
                                    </button>

                                    <button
                                      type="button"
                                      className="text-green-600 hover:text-green-800"
                                      onClick={() => toggleExpandir(item.id)}
                                      title="Mais informações"
                                    >
                                      {cursoExpandido === item.id ? (
                                        <ChevronUp size={18} />
                                      ) : (
                                        <ChevronDown size={18} />
                                      )}
                                    </button>
                                  </div>
                                </td>
                              </tr>

                              {/* LINHA EXPANDIDA */}
                              {cursoExpandido === item.id && (
                                <tr>
                                  {/* INFORMAÇÕES DO CURSO */}
                                  <td
                                    colSpan={6}
                                    className="border border-blue-200 dark:border-gray-700 bg-blue-50 text-gray-900 dark:bg-gray-800 dark:text-gray-100 px-2 py-2 text-sm align-top"
                                  >
                                    <div className="space-y-3">
                                      <h3 className="font-bold text-blue-700 dark:text-blue-300 text-lg">
                                        Mais Informações
                                      </h3>

                                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                        <div className="min-w-0">
                                          <strong>Curso da Ata:</strong>{" "}
                                          {item.detentoras?.curso?.nome_curso}
                                        </div>

                                        <div className="min-w-0">
                                          <strong>Telefone do local:</strong>{" "}
                                          {item.localAula?.Telefone}
                                        </div>

                                        <div className="min-w-0">
                                          <strong>Detentora da ATA:</strong>{" "}
                                          {item.detentoras?.ata?.empresa?.nome_empresa}
                                        </div>

                                        <div className="min-w-0">
                                          <strong>Observação:</strong>{" "}
                                          {item.especificacao}
                                        </div>

                                        <div className="min-w-0">
                                          <strong>Número da Ata:</strong>{" "}
                                          {item.detentoras?.ata?.numero_ata}
                                        </div>

                                        <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                                          <strong>Saldo Contratado:</strong>{" "}
                                          {item.saldoDetentora?.contratado ?? 0}
                                        </div>

                                        <div className="text-xs font-semibold text-orange-700">
                                          <strong>Saldo Utilizados:</strong>{" "}
                                          {item.saldoDetentora?.utilizadas ?? 0}
                                        </div>

                                        <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                                          <strong>Saldo Atual:</strong>{" "}
                                          {item.saldoDetentora?.saldo ?? 0}
                                        </div>

                                        {/* BOTÃO MATERIAIS */}
                                        <Link
                                          href={`/material?id_curso=${item.detentoras?.curso?.id}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="w-full min-h-8 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-lg text-sm text-center"
                                        >
                                          Materiais deste curso
                                        </Link>

                                        {/* BOTÃO CHAT */}
                                        <Link
                                          href={
                                            `/chat/atendimento?` +
                                            `cronogramaId=${item.id}` +
                                            `&bloco=${encodeURIComponent(filtroBloco)}` +
                                            `&polo=${encodeURIComponent(filtroPolo)}` +
                                            `&empresa=${encodeURIComponent(filtroEmpresa)}` +
                                            `&data=${encodeURIComponent(filtroDataFormatura)}`
                                          }
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="w-full min-h-8 flex items-center justify-center bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded-lg text-sm text-center"
                                        >
                                          Chat
                                        </Link>

                                        {/* BOTÃO ALUNOS */}
                                        <Link
                                          href={`/matricula?id=${item.id}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="Alunos do Curso"
                                          className="w-full min-h-8 flex items-center justify-center bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded-lg text-sm text-center"
                                        >
                                          Alunos deste curso
                                        </Link>

                                        {/* BOTÃO CERTIFICADOS */}
                                        <button
                                          type="button"
                                          onClick={() => gerarCertificados(item.id)}
                                          className="w-full min-h-8 flex items-center justify-center bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded-lg text-sm"
                                        >
                                          📜 Certificados
                                        </button>
                                      </div>
                                    </div>
                                  </td>

                                  {/* INFORMAÇÕES DO PROFESSOR */}
                                  <td
                                    colSpan={3}
                                    className="border border-blue-200 dark:border-gray-700 bg-blue-50 text-gray-900 dark:bg-gray-800 dark:text-gray-100 px-2 py-2 text-sm align-top"
                                  >
                                    <h2 className="font-bold text-blue-700 dark:text-blue-300 text-lg mb-2">
                                      Professor
                                    </h2>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                      {/* FOTO */}
                                      {item.professor?.foto && (
                                        <div className="flex justify-start">
                                          <Image
                                            src={`${(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000").replace(/\/api\/?$/, "").replace(/\/$/, "")}/files/professor/${item.professor.foto}`}
                                            alt={
                                              item.professor.nome_professor ||
                                              "Professor"
                                            }
                                            width={120}
                                            height={120}
                                            className="rounded-lg object-cover border max-w-full h-auto"
                                          />
                                        </div>
                                      )}

                                      <div className="min-w-0">
                                        <div className="font-semibold wrap-break-words">
                                          {item.professor?.especialidade}
                                        </div>

                                        <div className="font-semibold wrap-break-words">
                                          Contato: {item.professor?.telefone}
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            enviarPlanejamento(item.id)
                                          }
                                          className="mt-2 text-green-600 hover:text-green-800"
                                          title="Solicitar Planejamento do Curso"
                                        >
                                          <Send size={18} />
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          );
        })}

        {/* TOTAL GERAL */}
        <div className="mt-8 border-t-2 pt-4 flex justify-center">
          <span className="text-2xl font-bold text-red-600 text-center">
            Total Geral de Cursos: {totalGeralCursos}
          </span>
        </div>
      </div>

      {/* MODAL DE CONFIRMAÇÃO DE PRESENÇA */}
      {modalConfirmacaoFormatura && (
        <div className="fixed inset-0 bg-black/70 flex justify-center items-center z-60 p-2 sm:p-4">
          <div className="bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 rounded-xl shadow-xl w-full max-w-5xl max-h-[95vh] overflow-y-auto">
            {/* CABEÇALHO DO MODAL */}
            <div className="sticky top-0 z-10 flex justify-between items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
              <div>
                <h2 className="font-bold text-lg sm:text-xl">
                  Confirmação de presença na formatura
                </h2>

                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Data da formatura:{" "}
                  <strong>{formatarData(filtroDataFormatura)}</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalConfirmacaoFormatura(false)}
                disabled={enviandoConfirmacoes}
                className="text-red-600 hover:text-red-800 text-2xl font-bold disabled:opacity-40"
                title="Fechar"
              >
                ×
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* CARREGAMENTO DA PRÉVIA */}
              {carregandoPreview && (
                <div className="py-10 text-center">
                  <p className="font-semibold">
                    Consultando alunos com matrícula aprovada...
                  </p>
                </div>
              )}

              {/* PRÉVIA */}
              {!carregandoPreview && previewFormatura && (
                <>
                  <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/30 p-3">
                    <p className="font-semibold text-blue-800 dark:text-blue-200">
                      Antes de enviar, confira os destinatários abaixo.
                    </p>

                    <p className="text-sm mt-1 text-gray-700 dark:text-gray-300">
                      Serão considerados alunos com pelo menos uma matrícula
                      aprovada em cursos cuja formatura esteja marcada para
                      esta data. Cada aluno será contado apenas uma vez.
                    </p>
                  </div>

                  {/* RESUMO */}
                  
{/* RESUMO */}
<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
  {/* TOTAL DE ALUNOS */}
  <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Total de alunos
    </p>
    <p className="text-2xl font-bold">
      {previewFormatura.totalAlunos}
    </p>
  </div>

  {/* COM TELEFONE */}
  <div className="rounded-lg border border-green-200 dark:border-green-900 p-3">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Com telefone
    </p>
    <p className="text-2xl font-bold text-green-700 dark:text-green-400">
      {previewFormatura.comTelefone}
    </p>
  </div>

  {/* SEM TELEFONE */}
  <div className="rounded-lg border border-red-200 dark:border-red-900 p-3">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Sem telefone válido
    </p>
    <p className="text-2xl font-bold text-red-700 dark:text-red-400">
      {previewFormatura.semTelefone}
    </p>
  </div>

  {/* JÁ RESPONDERAM */}
  <div className="rounded-lg border border-blue-200 dark:border-blue-900 p-3">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Já responderam
    </p>
    <p className="text-2xl font-bold text-blue-700 dark:text-blue-400">
      {
        previewFormatura.destinatarios.filter(
          (aluno) =>
            aluno.status === "CONFIRMADO" ||
            aluno.status === "RECUSADO"
        ).length
      }
    </p>
  </div>

  {/* CONFIRMADOS */}
  <div className="rounded-lg border border-green-300 dark:border-green-900 p-3">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Confirmaram presença
    </p>
    <p className="text-2xl font-bold text-green-700 dark:text-green-400">
      {
        previewFormatura.destinatarios.filter(
          (aluno) => aluno.status === "CONFIRMADO"
        ).length
      }
    </p>
  </div>

  {/* RECUSADOS */}
  <div className="rounded-lg border border-red-300 dark:border-red-900 p-3">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Recusaram presença
    </p>
    <p className="text-2xl font-bold text-red-700 dark:text-red-400">
      {
        previewFormatura.destinatarios.filter(
          (aluno) => aluno.status === "RECUSADO"
        ).length
      }
    </p>
  </div>

  {/* PENDENTES */}
  <div className="rounded-lg border border-yellow-300 dark:border-yellow-900 p-3">
    <p className="text-xs text-gray-500 dark:text-gray-400">
      Aguardando resposta
    </p>
    <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
      {
        previewFormatura.destinatarios.filter(
          (aluno) =>
            aluno.status !== "CONFIRMADO" &&
            aluno.status !== "RECUSADO"
        ).length
      }
    </p>
  </div>
</div>


                  {/* RESULTADO DO ENVIO */}
                  {resultadoEnvioFormatura && (
                    <div className="rounded-lg border border-green-300 dark:border-green-900 bg-green-50 dark:bg-green-950/30 p-3 space-y-3">
                      <h3 className="font-bold text-green-800 dark:text-green-300">
                        Resultado do envio
                      </h3>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                        <div>
                          <p className="text-gray-600 dark:text-gray-400">
                            Total
                          </p>
                          <p className="font-bold text-lg">
                            {resultadoEnvioFormatura.totalAlunos}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-600 dark:text-gray-400">
                            Enviados
                          </p>
                          <p className="font-bold text-lg text-green-700 dark:text-green-400">
                            {resultadoEnvioFormatura.enviados}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-600 dark:text-gray-400">
                            Já enviados
                          </p>
                          <p className="font-bold text-lg">
                            {resultadoEnvioFormatura.jaEnviados}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-600 dark:text-gray-400">
                            Sem telefone
                          </p>
                          <p className="font-bold text-lg text-orange-700 dark:text-orange-400">
                            {resultadoEnvioFormatura.semTelefone}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-600 dark:text-gray-400">
                            Erros
                          </p>
                          <p className="font-bold text-lg text-red-700 dark:text-red-400">
                            {resultadoEnvioFormatura.erros}
                          </p>
                        </div>
                      </div>

                      {resultadoEnvioFormatura.erros > 0 && (
                        <div className="max-h-40 overflow-y-auto border-t border-green-200 dark:border-green-900 pt-2">
                          <p className="font-semibold text-sm mb-2">
                            Falhas identificadas:
                          </p>

                          {resultadoEnvioFormatura.resultados
                            .filter((item) => item.status === "ERRO")
                            .map((item, index) => (
                              <div
                                key={`${item.aluno}-${index}`}
                                className="text-sm py-1"
                              >
                                <strong>{item.aluno}</strong>:{" "}
                                {item.mensagem || "Erro no envio"}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* LISTA DE DESTINATÁRIOS */}
                  <div>
                    <h3 className="font-bold mb-2">
                      Lista de alunos ({previewFormatura.destinatarios.length})
                    </h3>

                    <div className="w-full overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                      <table className="w-full min-w-650px text-sm">
                        <thead>
                          <tr className="bg-gray-100 dark:bg-gray-800 text-left">
                            <th className="p-2 border-b border-gray-200 dark:border-gray-700">
                              Aluno
                            </th>

                            <th className="p-2 border-b border-gray-200 dark:border-gray-700">
                              Telefone
                            </th>

                            <th className="p-2 border-b border-gray-200 dark:border-gray-700">
                              Envio
                            </th>

                            <th className="p-2 border-b border-gray-200 dark:border-gray-700">
                              Resposta
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {previewFormatura.destinatarios.map((aluno) => {
                            const statusEnvio = obterStatusEnvio(
                              aluno.statusEnvio
                            );

                            const statusResposta = obterStatusResposta(
                              aluno.status
                            );

                            return (
                              <tr
                                key={aluno.id}
                                className="border-b border-gray-100 dark:border-gray-800"
                              >
                                <td className="p-2 font-medium">
                                  {aluno.nome}
                                </td>

                                <td className="p-2">
                                  <span
                                    className={
                                      aluno.telefoneValido
                                        ? ""
                                        : "text-red-600 dark:text-red-400"
                                    }
                                  >
                                    {aluno.telefone || "Não cadastrado"}
                                  </span>
                                </td>

                                <td className="p-2">
                                  <span
                                    className={`inline-block rounded-full px-2 py-1 text-xs font-semibold ${statusEnvio.classe}`}
                                  >
                                    {statusEnvio.texto}
                                  </span>
                                </td>

                                <td className="p-2">
                                  <span
                                    className={`inline-block rounded-full px-2 py-1 text-xs font-semibold ${statusResposta.classe}`}
                                  >
                                    {statusResposta.texto}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}

                          {previewFormatura.destinatarios.length === 0 && (
                            <tr>
                              <td
                                colSpan={4}
                                className="p-5 text-center text-gray-500"
                              >
                                Nenhum aluno encontrado para esta data.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* AVISO */}
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    O sistema não enviará novamente para alunos que já
                    receberam a mensagem ou que já registraram uma resposta.
                    Alunos sem telefone válido não receberão mensagem.
                  </p>

                  {/* AÇÕES */}
                  <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-gray-200 dark:border-gray-700 pt-4">
                    <button
                      type="button"
                      onClick={() => setModalConfirmacaoFormatura(false)}
                      disabled={enviandoConfirmacoes}
                      className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-50"
                    >
                      Fechar
                    </button>

                    <button
                      type="button"
                      onClick={enviarConfirmacoesFormatura}
                      disabled={
                        enviandoConfirmacoes ||
                        previewFormatura.comTelefone === 0
                      }
                      className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-green-700 hover:bg-green-800 text-white font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      <Send size={17} />

                      {enviandoConfirmacoes
                        ? "Enviando mensagens..."
                        : "Enviar confirmações pelo WhatsApp"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO */}
      {modalEditar && cronogramaEditando && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 p-2">
          <div className="bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 rounded-xl shadow-xl w-[95%] max-w-6xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="font-bold text-xl">
                Editar Cronograma
              </h2>

              <button
                type="button"
                onClick={() => setModalEditar(false)}
                className="text-red-600 text-xl"
              >
                X
              </button>
            </div>

            <EditarCronogramaModal
              dados={cronogramaEditando}
              fechar={() => setModalEditar(false)}
              atualizarLista={loadCronograma}
            />
          </div>
        </div>
      )}
    </div>
  );
}
