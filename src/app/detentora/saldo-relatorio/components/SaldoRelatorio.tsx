
"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { api } from "@/services/api";
import {
  FileText,
  Printer,
  FileSpreadsheet,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

type RegistroUtilizado = {
  id: string;
  quantidade_aluno: string;
  tema: string;
  data_inicio: string;
  data_fim: string;
  hora_inicio: string;
  professor: string;
  especificacao: string;
  status: string;
  cancelado: boolean;
};

type CursoSaldo = {
  id: string;
  empresa: string;
  curso: string;
  contratado: number;
  utilizadas: number;
  saldo: number;
  valorUnitario: number;
  valorContratado: number;
  valorUtilizado: number;
  valorSaldo: number;
  registrosUtilizados: RegistroUtilizado[];
};

type EmpresaSaldo = {
  empresa: string;
  cursos: CursoSaldo[];
  totalContratado: number;
  totalUtilizado: number;
  saldoAtual: number;
  totalValorContratado: number;
  totalValorUtilizado: number;
  totalValorSaldo: number;
};

type SaldoRelatorioResponse = {
  empresas: EmpresaSaldo[];
  totalGeral: {
    contratado: number;
    utilizado: number;
    saldo: number;
    valorContratado: number;
    valorUtilizado: number;
    valorSaldo: number;
  };
};

export default function SaldoRelatorio() {
  const [dados, setDados] = useState<SaldoRelatorioResponse | null>(null);
  const [empresaSelecionada, setEmpresaSelecionada] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [cursosExpandidos, setCursosExpandidos] = useState<string[]>([]);

  const alternarExpansao = (cursoId: string) => {
    setCursosExpandidos((atuais) =>
      atuais.includes(cursoId)
        ? atuais.filter((id) => id !== cursoId)
        : [...atuais, cursoId]
    );
  };

  useEffect(() => {
    const carregar = async () => {
      try {
        setCarregando(true);
        setErro("");

        const response = await api.get<SaldoRelatorioResponse>(
          "/detentora/saldo-relatorio"
        );

        console.log("RETORNO SALDO RELATÓRIO:", response.data);
        setDados(response.data);
      } catch (error: unknown) {
        console.error("Erro ao carregar relatório de saldo:", error);

        let mensagem = "Não foi possível carregar o relatório de saldo.";

        if (
          typeof error === "object" &&
          error !== null &&
          "response" in error
        ) {
          const response = (
            error as {
              response?: {
                data?: {
                  message?: string;
                  error?: string;
                };
              };
            }
          ).response;

          mensagem =
            response?.data?.message ||
            response?.data?.error ||
            mensagem;
        }

        setErro(mensagem);
      } finally {
        setCarregando(false);
      }
    };

    carregar();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const empresa = params.get("empresa");

    if (empresa) {
      setEmpresaSelecionada(empresa);
    }
  }, []);

  const empresas = useMemo(() => {
    if (!dados?.empresas) return [];

    return [...dados.empresas]
      .map((item) => item.empresa?.trim() || "SEM EMPRESA")
      .sort((a, b) => a.localeCompare(b));
  }, [dados]);

  const empresasFiltradas = useMemo(() => {
    if (!dados?.empresas) return [];

    if (!empresaSelecionada) return dados.empresas;

    return dados.empresas.filter(
      (empresa) =>
        empresa.empresa.trim() === empresaSelecionada.trim()
    );
  }, [dados, empresaSelecionada]);

  const totais = useMemo(() => {
    return empresasFiltradas.reduce(
      (total, empresa) => ({
        contratado:
          total.contratado + Number(empresa.totalContratado || 0),
        utilizado:
          total.utilizado + Number(empresa.totalUtilizado || 0),
        saldo: total.saldo + Number(empresa.saldoAtual || 0),
      }),
      { contratado: 0, utilizado: 0, saldo: 0 }
    );
  }, [empresasFiltradas]);

  const totaisFinanceiros = useMemo(() => {
    return empresasFiltradas.reduce(
      (total, empresa) => ({
        valorContratado:
          total.valorContratado +
          Number(empresa.totalValorContratado || 0),
        valorUtilizado:
          total.valorUtilizado +
          Number(empresa.totalValorUtilizado || 0),
        valorSaldo:
          total.valorSaldo + Number(empresa.totalValorSaldo || 0),
      }),
      {
        valorContratado: 0,
        valorUtilizado: 0,
        valorSaldo: 0,
      }
    );
  }, [empresasFiltradas]);

  const formatarNumero = (valor: number) =>
    Number(valor || 0).toLocaleString("pt-BR");

  const formatarMoeda = (valor: number) =>
    Number(valor || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

  const formatarData = (data: string) => {
    if (!data) return "-";

    const partes = data.split("T")[0].split("-");

    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }

    return data;
  };

  const imprimir = () => {
    window.print();
  };

  const exportarExcel = () => {
    const escaparHtml = (valor: unknown) =>
      String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const numeroExcel = (valor: number) =>
      Number(valor || 0).toLocaleString("pt-BR");

    const moedaExcel = (valor: number) =>
      Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });

    const linhasEmpresas = empresasFiltradas
      .map((empresa) => {
        const cursos = empresa.cursos
          .map((curso) => {
            const saldo = Number(curso.saldo || 0);
            const corSaldo =
              saldo <= 0
                ? "#dc2626"
                : saldo <= 5
                  ? "#eab308"
                  : "#16a34a";

            return `
              <tr>
                <td class="curso">${escaparHtml(
                  curso.curso?.trim().toLocaleUpperCase("pt-BR") ||
                    "SEM CURSO"
                )}</td>
                <td class="centro">${numeroExcel(curso.contratado)}</td>
                <td class="centro">${numeroExcel(curso.utilizadas)}</td>
                <td class="centro saldo" style="background-color:${corSaldo};color:#ffffff;">
                  ${numeroExcel(saldo)}
                </td>
                <td class="direita">${moedaExcel(curso.valorUnitario)}</td>
                <td class="direita">${moedaExcel(curso.valorContratado)}</td>
                <td class="direita">${moedaExcel(curso.valorUtilizado)}</td>
                <td class="direita">${moedaExcel(curso.valorSaldo)}</td>
              </tr>`;
          })
          .join("");

        return `
          <table>
            <tr>
              <th colspan="8" class="empresa">
                ${escaparHtml(
                  empresa.empresa.trim().toLocaleUpperCase("pt-BR")
                )}
              </th>
            </tr>
            <tr class="cabecalho">
              <th>CURSO</th>
              <th>CONTRATADO</th>
              <th>UTILIZADO</th>
              <th>SALDO</th>
              <th>VALOR UNITÁRIO</th>
              <th>V.CONTRATADO</th>
              <th>VALOR USADO</th>
              <th>SALDO</th>
            </tr>
            ${cursos}
            <tr class="total">
              <td class="direita">TOTAL DA EMPRESA:</td>
              <td class="centro">${numeroExcel(empresa.totalContratado)}</td>
              <td class="centro">${numeroExcel(empresa.totalUtilizado)}</td>
              <td class="centro">${numeroExcel(empresa.saldoAtual)}</td>
              <td class="direita">—</td>
              <td class="direita">${moedaExcel(empresa.totalValorContratado)}</td>
              <td class="direita">${moedaExcel(empresa.totalValorUtilizado)}</td>
              <td class="direita">${moedaExcel(empresa.totalValorSaldo)}</td>
            </tr>
          </table>
          <br/>`;
      })
      .join("");

    const nomeArquivo = empresaSelecionada
      ? `relatorio_saldo_${empresaSelecionada
          .trim()
          .replace(/[^a-zA-Z0-9À-ÿ]+/g, "_")}`
      : "relatorio_saldo_todas_as_empresas";

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:x="urn:schemas-microsoft-com:office:excel"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="UTF-8"/>
        <style>
          body { font-family: Arial, sans-serif; color: #111827; }
          h1 { text-align: center; font-size: 20pt; font-weight: bold; }
          h2 { text-align: center; font-size: 14pt; }
          .identificacao { text-align: center; font-weight: bold; font-size: 12pt; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #9ca3af; padding: 6px; font-size: 10pt; }
          .empresa { background: #1d4ed8; color: #ffffff; text-align: left; font-size: 12pt; }
          .cabecalho th { background: #e5e7eb; color: #111827; font-weight: bold; text-align: center; }
          td.curso { text-align: left; font-weight: bold; }
          td.centro { text-align: center; }
          td.direita { text-align: right; white-space: nowrap; }
          td.saldo { font-weight: bold; text-align: center; }
          .total td { background: #eff6ff; font-weight: bold; }
          .resumo-titulo { background: #1d4ed8; color: #ffffff; font-weight: bold; text-align: center; }
          .resumo-label { background: #f3f4f6; font-weight: bold; }
          .resumo-valor { background: #eff6ff; font-weight: bold; text-align: right; }
        </style>
      </head>
      <body>
        <h1>SECRETARIA DA MULHER E DA FAMÍLIA</h1>
        <h2>RELATÓRIO DE SALDO</h2>
        <p class="identificacao">
          ${escaparHtml(
            empresaSelecionada
              ? empresaSelecionada.toLocaleUpperCase("pt-BR")
              : "TODAS AS EMPRESAS"
          )}
        </p>
        ${linhasEmpresas}
        <table>
          <tr><th colspan="3" class="resumo-titulo">RESUMO GERAL - QUANTIDADE DE TURMAS</th></tr>
          <tr>
            <td class="resumo-label">TOTAL CONTRATADO</td>
            <td class="resumo-label">TOTAL UTILIZADO</td>
            <td class="resumo-label">TOTAL DE TURMAS EM SALDO</td>
          </tr>
          <tr>
            <td class="resumo-valor">${numeroExcel(totais.contratado)}</td>
            <td class="resumo-valor">${numeroExcel(totais.utilizado)}</td>
            <td class="resumo-valor">${numeroExcel(totais.saldo)}</td>
          </tr>
          <tr><th colspan="3" class="resumo-titulo">RESUMO GERAL - VALORES FINANCEIROS</th></tr>
          <tr>
            <td class="resumo-label">VALOR TOTAL CONTRATADO</td>
            <td class="resumo-label">VALOR TOTAL UTILIZADO</td>
            <td class="resumo-label">VALOR TOTAL DO SALDO</td>
          </tr>
          <tr>
            <td class="resumo-valor">${moedaExcel(totaisFinanceiros.valorContratado)}</td>
            <td class="resumo-valor">${moedaExcel(totaisFinanceiros.valorUtilizado)}</td>
            <td class="resumo-valor">${moedaExcel(totaisFinanceiros.valorSaldo)}</td>
          </tr>
        </table>
      </body>
      </html>`;

    const blob = new Blob(["\ufeff", html], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${nomeArquivo}.xls`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const obterClasseSaldo = (saldo: number) => {
    if (saldo <= 0) return "bg-red-600";
    if (saldo <= 5) return "bg-yellow-500";
    return "bg-green-600";
  };

  if (carregando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-950 p-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-lg p-8">
          <span className="text-lg font-semibold text-gray-700 dark:text-gray-200">
            Carregando relatório de saldo...
          </span>
        </div>
      </div>
    );
  }

  if (erro) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-950 p-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-lg p-8 max-w-lg w-full text-center">
          <div className="text-red-600 dark:text-red-400 font-bold text-lg mb-3">
            Erro ao carregar relatório
          </div>

          <p className="text-gray-600 dark:text-gray-300 mb-5">{erro}</p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg font-semibold transition"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="saldo-relatorio-page min-h-screen bg-gray-100 dark:bg-gray-950 p-3 sm:p-6 transition-colors">
      <div className="print-only text-center">
        SECRETARIA DA MULHER E DA FAMÍLIA
      </div>

      <div className="report-header bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-md p-4 sm:p-5 mb-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FileText
              size={30}
              className="text-blue-700 dark:text-blue-400 shrink-0 no-print"
            />

            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-blue-800 dark:text-blue-400">
                Relatório de Saldo
              </h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-1">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Saldo de cursos por empresa
                </p>

                <p className="report-identification text-sm font-bold text-gray-700 dark:text-gray-200">
                  {empresaSelecionada
                    ? empresaSelecionada.toLocaleUpperCase("pt-BR")
                    : "TODAS AS EMPRESAS"}
                </p>
              </div>
            </div>
          </div>

          <div className="no-print flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={exportarExcel}
              className="flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg font-semibold transition w-full sm:w-auto"
            >
              <FileSpreadsheet size={18} />
              Exportar Excel
            </button>

            <button
              type="button"
              onClick={imprimir}
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition w-full sm:w-auto"
            >
              <Printer size={18} />
              Imprimir / PDF
            </button>
          </div>
        </div>

        <div className="no-print mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <label
            htmlFor="empresa"
            className="font-semibold text-gray-700 dark:text-gray-300"
          >
            Empresa:
          </label>

          <select
            id="empresa"
            value={empresaSelecionada}
            onChange={(e) => setEmpresaSelecionada(e.target.value)}
            className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 min-w-0 sm:min-w-[320px] outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Todas as empresas</option>

            {empresas.map((empresa) => (
              <option key={empresa} value={empresa}>
                {empresa}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="report-content bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-md p-3 sm:p-6">
        {empresasFiltradas.length === 0 ? (
          <div className="text-center py-10 text-gray-500 dark:text-gray-400">
            Nenhum registro de saldo encontrado.
          </div>
        ) : (
          empresasFiltradas.map((empresa) => {
            const totalEmpresaContratado =
              Number(empresa.totalContratado || 0);
            const totalEmpresaUtilizado =
              Number(empresa.totalUtilizado || 0);
            const totalEmpresaSaldo = Number(empresa.saldoAtual || 0);
            const totalValorContratado =
              Number(empresa.totalValorContratado || 0);
            const totalValorUtilizado =
              Number(empresa.totalValorUtilizado || 0);
            const totalValorSaldo = Number(empresa.totalValorSaldo || 0);

            return (
              <div key={empresa.empresa} className="mb-8">
                <div className="bg-blue-700 dark:bg-blue-800 text-white px-4 py-3 rounded-t-lg font-bold text-base sm:text-lg">
                  {empresa.empresa.trim().toLocaleUpperCase("pt-BR")}
                </div>

                <div className="overflow-x-auto rounded-b-lg border border-gray-300 dark:border-gray-700">
                  <table className="w-full min-w-0 border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-100">
                        <th className="border border-gray-300 dark:border-gray-700 p-2 text-left">
                          CURSO
                        </th>

                        <th className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                          CONTRATADO
                        </th>

                        <th className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                          UTILIZADO
                        </th>

                        <th className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                          SALDO
                        </th>

                        <th className="border border-gray-300 dark:border-gray-700 p-2 text-right">
                          VALOR UNITÁRIO
                        </th>

                        <th className="border border-gray-300 dark:border-gray-700 p-2 text-right">
                          V.CONTRATADO
                        </th>

                        <th className="border border-gray-300 dark:border-gray-700 p-2 text-right">
                          VALOR USADO
                        </th>

                        <th className="border border-gray-300 dark:border-gray-700 p-2 text-right">
                          SALDO
                        </th>

                        <th className="no-print border border-gray-300 dark:border-gray-700 p-2 text-center whitespace-nowrap">
                          REGISTROS
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {empresa.cursos.map((curso) => {
                        const saldo = Number(curso.saldo || 0);
                        const expandido =
                          cursosExpandidos.includes(curso.id);
                        const registros = curso.registrosUtilizados ?? [];

                        return (
                          <Fragment key={curso.id}>
                            <tr className="bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-800 dark:text-gray-200 transition-colors">
                              <td className="border border-gray-300 dark:border-gray-700 p-2 font-medium">
                                {curso.curso
                                  ?.trim()
                                  .toLocaleUpperCase("pt-BR") || "SEM CURSO"}
                              </td>

                              <td className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                                {formatarNumero(
                                  Number(curso.contratado || 0)
                                )}
                              </td>

                              <td className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                                {formatarNumero(
                                  Number(curso.utilizadas || 0)
                                )}
                              </td>

                              <td className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                                <span
                                  className={`saldo-badge inline-block min-w-42px px-2 py-1 rounded-full font-bold text-white ${obterClasseSaldo(
                                    saldo
                                  )}`}
                                >
                                  {formatarNumero(saldo)}
                                </span>
                              </td>

                              <td className="border border-gray-300 dark:border-gray-700 p-2 text-right whitespace-nowrap">
                                {formatarMoeda(
                                  Number(curso.valorUnitario || 0)
                                )}
                              </td>

                              <td className="border border-gray-300 dark:border-gray-700 p-2 text-right whitespace-nowrap">
                                {formatarMoeda(
                                  Number(curso.valorContratado || 0)
                                )}
                              </td>

                              <td className="border border-gray-300 dark:border-gray-700 p-2 text-right whitespace-nowrap">
                                {formatarMoeda(
                                  Number(curso.valorUtilizado || 0)
                                )}
                              </td>

                              <td className="border border-gray-300 dark:border-gray-700 p-2 text-right whitespace-nowrap font-semibold text-gray-900 dark:text-gray-100">
                                {formatarMoeda(
                                  Number(curso.valorSaldo || 0)
                                )}
                              </td>

                              <td className="no-print border border-gray-300 dark:border-gray-700 p-2 text-center whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    alternarExpansao(curso.id)
                                  }
                                  className="inline-flex items-center justify-center gap-1 text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 font-semibold whitespace-nowrap"
                                  title={
                                    expandido
                                      ? "Ocultar registros"
                                      : "Ver registros"
                                  }
                                >
                                  {expandido ? (
                                    <ChevronDown size={18} />
                                  ) : (
                                    <ChevronRight size={18} />
                                  )}

                                  <span className="text-xs">
                                    {expandido
                                      ? "Ocultar"
                                      : "Ver registros"}
                                  </span>
                                </button>
                              </td>
                            </tr>

                            {expandido && (
                              <tr className="no-print">
                                <td
                                  colSpan={9}
                                  className="border border-gray-300 dark:border-gray-700 p-3 bg-gray-50 dark:bg-gray-950"
                                >
                                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <h4 className="font-bold text-gray-800 dark:text-gray-100">
                                      REGISTROS DO CURSO
                                    </h4>

                                    <span className="text-xs text-gray-600 dark:text-gray-400">
                                      {registros.length} registro(s)
                                    </span>
                                  </div>

                                  {registros.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400 py-3">
                                      Nenhum cronograma vinculado a este
                                      curso.
                                    </p>
                                  ) : (
                                    <div className="space-y-3">
                                      {registros.map((registro) => (
                                        <div
                                          key={registro.id}
                                          className={`rounded-lg border p-3 ${
                                            registro.cancelado
                                              ? "border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40"
                                              : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
                                          }`}
                                        >
                                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                            <span className="font-bold text-gray-800 dark:text-gray-100">
                                              {registro.tema ||
                                                "SEM TEMA INFORMADO"}
                                            </span>

                                            {registro.cancelado ? (
                                              <span className="inline-flex items-center rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">
                                                CANCELADO
                                              </span>
                                            ) : (
                                              <span className="inline-flex items-center rounded-full bg-green-100 dark:bg-green-900/50 px-3 py-1 text-xs font-bold text-green-800 dark:text-green-300">
                                                {registro.status || "ATIVO"}
                                              </span>
                                            )}
                                          </div>

                                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                                            <div>
                                              <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                QUANTIDADE DE ALUNOS
                                              </span>
                                              <span className="font-medium text-gray-800 dark:text-gray-200">
                                                {registro.quantidade_aluno ||
                                                  "-"}
                                              </span>
                                            </div>

                                            <div>
                                              <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                DATA DE INÍCIO
                                              </span>
                                              <span className="font-medium text-gray-800 dark:text-gray-200">
                                                {formatarData(
                                                  registro.data_inicio
                                                )}
                                              </span>
                                            </div>

                                            <div>
                                              <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                DATA DE TÉRMINO
                                              </span>
                                              <span className="font-medium text-gray-800 dark:text-gray-200">
                                                {formatarData(
                                                  registro.data_fim
                                                )}
                                              </span>
                                            </div>

                                            <div>
                                              <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                HORÁRIO DE INÍCIO
                                              </span>
                                              <span className="font-medium text-gray-800 dark:text-gray-200">
                                                {registro.hora_inicio || "-"}
                                              </span>
                                            </div>

                                            <div className="sm:col-span-2">
                                              <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                PROFESSOR
                                              </span>
                                              <span className="font-medium text-gray-800 dark:text-gray-200">
                                                {registro.professor || "-"}
                                              </span>
                                            </div>

                                            <div className="sm:col-span-2">
                                              <span className="block text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                ESPECIFICAÇÃO
                                              </span>
                                              <span className="font-medium text-gray-800 dark:text-gray-200">
                                                {registro.especificacao || "-"}
                                              </span>
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>

                    <tfoot>
                      <tr className="bg-blue-50 dark:bg-blue-950 font-bold text-gray-900 dark:text-gray-100">
                        <td className="border border-gray-300 dark:border-gray-700 p-2 text-right">
                          TOTAL DA EMPRESA:
                        </td>

                        <td className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                          {formatarNumero(totalEmpresaContratado)}
                        </td>

                        <td className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                          {formatarNumero(totalEmpresaUtilizado)}
                        </td>

                        <td className="border border-gray-300 dark:border-gray-700 p-2 text-center">
                          {formatarNumero(totalEmpresaSaldo)}
                        </td>

                        <td className="border border-gray-300 dark:border-gray-700 p-2 text-right">
                          —
                        </td>

                        <td className="border border-gray-300 dark:border-gray-700 p-2 text-right whitespace-nowrap">
                          {formatarMoeda(totalValorContratado)}
                        </td>

                        <td className="border border-gray-300 dark:border-gray-700 p-2 text-right whitespace-nowrap">
                          {formatarMoeda(totalValorUtilizado)}
                        </td>

                        <td className="border border-gray-300 dark:border-gray-700 p-2 text-right whitespace-nowrap text-blue-700 dark:text-blue-300">
                          {formatarMoeda(totalValorSaldo)}
                        </td>

                        <td className="no-print border border-gray-300 dark:border-gray-700 p-2" />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            );
          })
        )}

        {empresasFiltradas.length > 0 && (
          <div className="border-t-4 border-blue-700 dark:border-blue-500 mt-8 pt-5">
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-4 text-center">
              RESUMO GERAL
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center mb-5">
              <div className="bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 font-semibold">
                  TOTAL CONTRATADO
                </div>
                <div className="text-2xl font-bold text-gray-800 dark:text-gray-100 mt-1">
                  {formatarNumero(totais.contratado)}
                </div>
              </div>

              <div className="bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 font-semibold">
                  TOTAL UTILIZADO
                </div>
                <div className="text-2xl font-bold text-gray-800 dark:text-gray-100 mt-1">
                  {formatarNumero(totais.utilizado)}
                </div>
              </div>

              <div className="bg-blue-100 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="text-sm text-blue-700 dark:text-blue-300 font-semibold">
                  TOTAL DE TURMAS EM SALDO
                </div>
                <div className="text-3xl font-bold text-blue-800 dark:text-blue-200 mt-1">
                  {formatarNumero(totais.saldo)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 font-semibold">
                  VALOR TOTAL CONTRATADO
                </div>
                <div className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mt-1">
                  {formatarMoeda(totaisFinanceiros.valorContratado)}
                </div>
              </div>

              <div className="bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                <div className="text-sm text-gray-600 dark:text-gray-400 font-semibold">
                  VALOR TOTAL UTILIZADO
                </div>
                <div className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100 mt-1">
                  {formatarMoeda(totaisFinanceiros.valorUtilizado)}
                </div>
              </div>

              <div className="bg-blue-100 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="text-sm text-blue-700 dark:text-blue-300 font-semibold">
                  VALOR TOTAL DO SALDO
                </div>
                <div className="text-xl sm:text-2xl font-bold text-blue-800 dark:text-blue-200 mt-1">
                  {formatarMoeda(totaisFinanceiros.valorSaldo)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        .print-only {
          display: none;
        }

        @media print {
          @page {
            size: A4 landscape;
            margin: 8mm 10mm 8mm 10mm;
          }

          html,
          body {
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            color: black !important;
            overflow: visible !important;
          }

          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body header,
          body nav,
          .no-print {
            display: none !important;
          }

          .saldo-relatorio-page {
            display: block !important;
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            overflow: visible !important;
            break-after: auto !important;
            page-break-after: auto !important;
          }

          .print-only {
            display: block !important;
            width: 100% !important;
            text-align: center !important;
            font-size: 21px !important;
            font-weight: 900 !important;
            line-height: 1.2 !important;
            text-transform: uppercase !important;
            color: black !important;
            margin: 0 0 7px 0 !important;
            padding: 0 !important;
            break-after: avoid !important;
            page-break-after: avoid !important;
          }

          .report-header {
            display: block !important;
            width: 100% !important;
            box-sizing: border-box !important;
            background: white !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            padding: 0 0 5px 0 !important;
            margin: 0 0 5px 0 !important;
          }

          .report-header h1 {
            color: black !important;
            font-size: 15px !important;
            line-height: 1.2 !important;
            margin: 0 !important;
          }

          .report-header p {
            color: black !important;
            font-size: 11px !important;
            line-height: 1.2 !important;
            margin: 2px 0 0 0 !important;
          }

          .report-identification {
            font-weight: bold !important;
          }

          .report-content {
            display: block !important;
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
            background: white !important;
            color: black !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
            break-after: auto !important;
            page-break-after: auto !important;
          }

          .report-content,
          .report-content > div,
          .report-content .overflow-x-auto {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
            margin-left: 0 !important;
            margin-right: 0 !important;
            padding-left: 0 !important;
            padding-right: 0 !important;
            overflow: visible !important;
          }

          .report-content .bg-blue-700 {
            font-size: 11px !important;
            padding: 5px 7px !important;
            margin: 0 !important;
            color: white !important;
            background: #1d4ed8 !important;
          }

          .report-content table {
            width: 100% !important;
            max-width: 100% !important;
            min-width: 0 !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
            margin: 0 !important;
            font-size: 11px !important;
            page-break-inside: auto !important;
            break-inside: auto !important;
          }

          .report-content table th:first-child,
          .report-content table td:first-child {
            width: 25% !important;
            min-width: 0 !important;
            text-align: left !important;
            padding-left: 8px !important;
            padding-right: 6px !important;
            box-sizing: border-box !important;
          }

          .report-content table th:not(:first-child):not(.no-print),
          .report-content table td:not(:first-child):not(.no-print) {
            width: 9.7% !important;
          }

          .report-content table th,
          .report-content table td {
            box-sizing: border-box !important;
            padding: 5px 4px !important;
            font-size: 12px !important;
            line-height: 1.25 !important;
            white-space: normal !important;
            overflow-wrap: break-word !important;
            vertical-align: middle !important;
            color: black !important;
          }

          .report-content table th {
            font-size: 9.5px !important;
            font-weight: 900 !important;
          }

          .report-content table thead {
            display: table-header-group !important;
          }

          .report-content table tfoot {
            display: table-row-group !important;
          }

          .report-content table tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }

          .report-content table td .saldo-badge {
            padding: 2px 5px !important;
            min-width: 0 !important;
            color: white !important;
          }

          .report-content h3 {
            font-size: 13px !important;
            margin: 5px 0 !important;
          }

          .report-content .grid {
            grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
            gap: 5px !important;
          }

          .report-content .grid > div {
            padding: 5px !important;
            min-width: 0 !important;
          }

          .report-content .grid > div div:first-child {
            font-size: 9px !important;
          }

          .report-content .grid > div div:last-child {
            font-size: 14px !important;
            margin-top: 2px !important;
          }

          .report-content .mb-8 {
            margin-bottom: 7px !important;
          }

          .report-content .mb-6,
          .report-content .mb-5 {
            margin-bottom: 5px !important;
          }

          .report-content .mb-4 {
            margin-bottom: 3px !important;
          }

          .report-content .mt-8 {
            margin-top: 6px !important;
          }

          .report-content .pt-5 {
            padding-top: 5px !important;
          }

          .shadow-md,
          .shadow-lg {
            box-shadow: none !important;
          }

          .rounded-xl,
          .rounded-lg {
            border-radius: 0 !important;
          }

          .dark\\:bg-gray-950,
          .dark\\:bg-gray-900,
          .dark\\:bg-gray-800 {
            background: white !important;
          }

          .dark\\:bg-blue-950 {
            background: #eff6ff !important;
          }

          .dark\\:text-gray-100,
          .dark\\:text-gray-200,
          .dark\\:text-gray-300,
          .dark\\:text-gray-400 {
            color: black !important;
          }

          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
}
