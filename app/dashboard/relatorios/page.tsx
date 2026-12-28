
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import {
  BarChart3,
  CalendarDays,
  Download,
  FileSpreadsheet,
  FileText,
  TrendingDown,
  TrendingUp,
  Wallet,
  Users,
  Scissors,
  RefreshCw,
} from "lucide-react";

type Payment = {
  id: string;
  appointment_id: string | null;
  amount: number | string;
  paid_at: string | null;
  created_at: string;
};

type Expense = {
  id: string;
  description: string;
  category: string | null;
  amount: number | string;
  expense_date: string;
};

type ManualRevenue = {
  id: string;
  description: string;
  category: string | null;
  amount: number | string;
  revenue_date: string;
};

type MonthlyReport = {
  key: string;
  label: string;
  revenue: number;
  expenses: number;
  profit: number;
  averageTicket: number;
  appointments: number;
  paymentCount: number;
};

const supabase = createClient();

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function getDateInSaoPaulo(value: string | Date) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function getCurrentMonth() {
  return getDateInSaoPaulo(new Date()).slice(0, 7);
}

function getMonthKey(date: string) {
  return date ? date.slice(0, 7) : "";
}

function formatMonth(key: string) {
  const [year, month] = key.split("-").map(Number);

  return new Date(year, month - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

function getLast12Months(): string[] {
  const current = getCurrentMonth();
  const [year, month] = current.split("-").map(Number);

  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(year, month - 1 - (11 - index), 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });
}

function percentageChange(current: number, previous: number) {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return ((current - previous) / Math.abs(previous)) * 100;
}

function StatCard({
  title,
  value,
  description,
  icon,
  positive,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ReactNode;
  positive?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm opacity-65">{title}</p>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--dashboard-muted)]">
          {icon}
        </span>
      </div>

      <p className="text-2xl font-semibold tracking-tight">{value}</p>

      <p
        className={`mt-2 text-xs ${
          positive === undefined
            ? "opacity-50"
            : positive
              ? "text-emerald-500"
              : "text-red-400"
        }`}
      >
        {description}
      </p>
    </div>
  );
}

export default function RelatoriosPage() {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [manualRevenues, setManualRevenues] = useState<ManualRevenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadReports() {
    setLoading(true);
    setErrorMessage("");

    try {
      const [
        paymentsResult,
        expensesResult,
        revenuesResult,
      ] = await Promise.all([
        supabase
          .from("payments")
          .select("id, appointment_id, amount, paid_at, created_at")
          .eq("status", "paid"),

        supabase
          .from("expenses")
          .select("id, description, category, amount, expense_date"),

        supabase
          .from("manual_revenues")
          .select("id, description, category, amount, revenue_date"),
      ]);

      if (paymentsResult.error) throw paymentsResult.error;
      if (expensesResult.error) throw expensesResult.error;
      if (revenuesResult.error) throw revenuesResult.error;

      setPayments((paymentsResult.data ?? []) as Payment[]);
      setExpenses((expensesResult.data ?? []) as Expense[]);
      setManualRevenues((revenuesResult.data ?? []) as ManualRevenue[]);
    } catch (error) {
      console.error("Erro ao carregar relatórios:", error);
      setErrorMessage(
        "Não foi possível carregar os relatórios. Verifique sua conexão e as permissões do Supabase."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  const monthlyReports = useMemo<MonthlyReport[]>(() => {
    const months = getLast12Months();

    return months.map((monthKey) => {
      const monthPayments = payments.filter((payment) => {
        const date = getDateInSaoPaulo(
          payment.paid_at || payment.created_at
        );

        return getMonthKey(date) === monthKey;
      });

      const monthManualRevenues = manualRevenues.filter(
        (item) => getMonthKey(item.revenue_date) === monthKey
      );

      const monthExpenses = expenses.filter(
        (item) => getMonthKey(item.expense_date) === monthKey
      );

      const automaticRevenue = monthPayments.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
      );

      const manualRevenue = monthManualRevenues.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
      );

      const totalExpenses = monthExpenses.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
      );

      const uniqueAppointments = new Set(
        monthPayments
          .map((payment) => payment.appointment_id)
          .filter((id): id is string => Boolean(id))
      );

      const averageTicket =
        monthPayments.length > 0
          ? automaticRevenue / monthPayments.length
          : 0;

      const revenue = automaticRevenue + manualRevenue;

      return {
        key: monthKey,
        label: formatMonth(monthKey),
        revenue,
        expenses: totalExpenses,
        profit: revenue - totalExpenses,
        averageTicket,
        appointments: uniqueAppointments.size,
        paymentCount: monthPayments.length,
      };
    });
  }, [payments, expenses, manualRevenues]);

  const selectedReport = useMemo(() => {
    const monthPayments = payments.filter((payment) => {
      const date = getDateInSaoPaulo(
        payment.paid_at || payment.created_at
      );

      return getMonthKey(date) === selectedMonth;
    });

    const monthManualRevenues = manualRevenues.filter(
      (item) => getMonthKey(item.revenue_date) === selectedMonth
    );

    const monthExpenses = expenses.filter(
      (item) => getMonthKey(item.expense_date) === selectedMonth
    );

    const automaticRevenue = monthPayments.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    const manualRevenue = monthManualRevenues.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    const totalExpenses = monthExpenses.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    const uniqueAppointments = new Set(
      monthPayments
        .map((payment) => payment.appointment_id)
        .filter((id): id is string => Boolean(id))
    );

    return {
      revenue: automaticRevenue + manualRevenue,
      automaticRevenue,
      manualRevenue,
      expenses: totalExpenses,
      profit: automaticRevenue + manualRevenue - totalExpenses,
      averageTicket:
        monthPayments.length > 0
          ? automaticRevenue / monthPayments.length
          : 0,
      appointments: uniqueAppointments.size,
      paymentCount: monthPayments.length,
    };
  }, [payments, expenses, manualRevenues, selectedMonth]);

  const previousReport = useMemo(() => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const previousDate = new Date(year, month - 2, 1);

    const previousKey = `${previousDate.getFullYear()}-${String(
      previousDate.getMonth() + 1
    ).padStart(2, "0")}`;

    const existing = monthlyReports.find(
      (item) => item.key === previousKey
    );

    if (existing) return existing;

    const monthPayments = payments.filter((payment) => {
      const date = getDateInSaoPaulo(
        payment.paid_at || payment.created_at
      );

      return getMonthKey(date) === previousKey;
    });

    const monthManualRevenues = manualRevenues.filter(
      (item) => getMonthKey(item.revenue_date) === previousKey
    );

    const monthExpenses = expenses.filter(
      (item) => getMonthKey(item.expense_date) === previousKey
    );

    const automaticRevenue = monthPayments.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    const manualRevenue = monthManualRevenues.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    const totalExpenses = monthExpenses.reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

    const revenue = automaticRevenue + manualRevenue;

    return {
      key: previousKey,
      label: formatMonth(previousKey),
      revenue,
      expenses: totalExpenses,
      profit: revenue - totalExpenses,
      averageTicket:
        monthPayments.length > 0
          ? automaticRevenue / monthPayments.length
          : 0,
      appointments: new Set(
        monthPayments
          .map((payment) => payment.appointment_id)
          .filter(Boolean)
      ).size,
      paymentCount: monthPayments.length,
    };
  }, [
    selectedMonth,
    monthlyReports,
    payments,
    expenses,
    manualRevenues,
  ]);

  const revenueChange = percentageChange(
    selectedReport.revenue,
    previousReport.revenue
  );

  const profitChange = percentageChange(
    selectedReport.profit,
    previousReport.profit
  );

  const maxChartValue = Math.max(
    ...monthlyReports.map((item) =>
      Math.max(item.revenue, item.expenses)
    ),
    1
  );

  function exportExcel() {
    const monthlyData = monthlyReports.map((item) => ({
      Mês: item.label,
      Receitas: item.revenue,
      Despesas: item.expenses,
      Lucro: item.profit,
      "Ticket médio": item.averageTicket,
      Atendimentos: item.appointments,
      "Pagamentos confirmados": item.paymentCount,
    }));

    const selectedData = [
      {
        Indicador: "Receitas automáticas",
        Valor: selectedReport.automaticRevenue,
      },
      {
        Indicador: "Receitas manuais",
        Valor: selectedReport.manualRevenue,
      },
      {
        Indicador: "Receitas totais",
        Valor: selectedReport.revenue,
      },
      {
        Indicador: "Despesas",
        Valor: selectedReport.expenses,
      },
      {
        Indicador: "Lucro",
        Valor: selectedReport.profit,
      },
      {
        Indicador: "Ticket médio",
        Valor: selectedReport.averageTicket,
      },
      {
        Indicador: "Atendimentos",
        Valor: selectedReport.appointments,
      },
      {
        Indicador: "Pagamentos confirmados",
        Valor: selectedReport.paymentCount,
      },
    ];

    const workbook = XLSX.utils.book_new();

    const monthlySheet = XLSX.utils.json_to_sheet(monthlyData);
    const selectedSheet = XLSX.utils.json_to_sheet(selectedData);

    monthlySheet["!cols"] = [
      { wch: 22 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 16 },
      { wch: 25 },
    ];

    selectedSheet["!cols"] = [
      { wch: 28 },
      { wch: 18 },
    ];

    // Formato monetário brasileiro: mantém os valores como números
    // para permitir somas, médias e outros cálculos no Excel.
    const currencyFormat = '"R$" #,##0.00';
    const integerFormat = '0';

    // Aba "Últimos 12 meses": Receitas, Despesas, Lucro e Ticket médio.
    for (let row = 2; row <= monthlyData.length + 1; row++) {
      for (const column of ["B", "C", "D", "E"]) {
        const cellAddress = `${column}${row}`;
        const cell = monthlySheet[cellAddress];

        if (cell) {
          cell.z = currencyFormat;
        }
      }

      for (const column of ["F", "G"]) {
        const cellAddress = `${column}${row}`;
        const cell = monthlySheet[cellAddress];

        if (cell) {
          cell.z = integerFormat;
        }
      }
    }

    // Aba "Mês selecionado": aplica moeda somente aos indicadores financeiros.
    const monetaryIndicators = new Set([
      "Receitas automáticas",
      "Receitas manuais",
      "Receitas totais",
      "Despesas",
      "Lucro",
      "Ticket médio",
    ]);

    for (let row = 2; row <= selectedData.length + 1; row++) {
      const indicatorCell = selectedSheet[`A${row}`];
      const valueCell = selectedSheet[`B${row}`];

      if (!valueCell) continue;

      valueCell.z = monetaryIndicators.has(String(indicatorCell?.v))
        ? currencyFormat
        : integerFormat;
    }

    XLSX.utils.book_append_sheet(
      workbook,
      monthlySheet,
      "Últimos 12 meses"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      selectedSheet,
      "Mês selecionado"
    );

    XLSX.writeFile(
      workbook,
      `ThawBlack-Relatorios-${selectedMonth}.xlsx`
    );
  }

  function exportPDF() {
    const doc = new jsPDF();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(19);
    doc.text("THAWBLACK - RELATORIO FINANCEIRO", 14, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      `Periodo selecionado: ${formatMonth(selectedMonth)}`,
      14,
      29
    );

    doc.text(
      `Receitas: ${currency(selectedReport.revenue)}`,
      14,
      40
    );

    doc.text(
      `Despesas: ${currency(selectedReport.expenses)}`,
      14,
      47
    );

    doc.text(
      `Lucro: ${currency(selectedReport.profit)}`,
      14,
      54
    );

    doc.text(
      `Ticket medio: ${currency(selectedReport.averageTicket)}`,
      14,
      61
    );

    doc.text(
      `Atendimentos: ${selectedReport.appointments}`,
      14,
      68
    );

    autoTable(doc, {
      startY: 78,
      head: [[
        "Mes",
        "Receitas",
        "Despesas",
        "Lucro",
        "Ticket medio",
        "Atendimentos",
      ]],
      body: monthlyReports.map((item) => [
        item.label,
        currency(item.revenue),
        currency(item.expenses),
        currency(item.profit),
        currency(item.averageTicket),
        String(item.appointments),
      ]),
      styles: {
        fontSize: 8,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [45, 45, 48],
      },
    });

    doc.save(`ThawBlack-Relatorios-${selectedMonth}.pdf`);
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[var(--dashboard-bg)] text-[var(--dashboard-text)]">
        <div className="flex items-center gap-3 text-sm opacity-70">
          <RefreshCw className="h-5 w-5 animate-spin" />
          Carregando relatórios...
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div className="min-h-screen bg-[var(--dashboard-bg)] p-6 text-[var(--dashboard-text)]">
        <div className="mx-auto max-w-4xl rounded-xl border border-red-500/30 bg-[var(--dashboard-panel)] p-6">
          <p className="text-sm text-red-400">{errorMessage}</p>

          <button
            onClick={loadReports}
            className="mt-4 rounded-lg bg-[var(--dashboard-muted)] px-4 py-2 text-sm font-medium"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--dashboard-bg)] p-4 text-[var(--dashboard-text)] transition-colors sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Cabeçalho */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1 text-sm opacity-50">
              Gestão e desempenho
            </p>

            <h1 className="text-2xl font-semibold sm:text-3xl">
              Relatórios
            </h1>

            <p className="mt-2 text-sm opacity-60">
              Acompanhe os resultados financeiros e operacionais da barbearia.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={exportPDF}
              className="flex items-center gap-2 rounded-lg border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] px-4 py-3 text-sm font-medium transition hover:bg-[var(--dashboard-muted)]"
            >
              <FileText size={17} />
              Exportar PDF
            </button>

            <button
              onClick={exportExcel}
              className="flex items-center gap-2 rounded-lg bg-[#333336] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#454549]"
            >
              <FileSpreadsheet size={17} />
              Exportar Excel
            </button>
          </div>
        </div>

        {/* Filtro */}
        <section className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] p-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays size={18} className="opacity-70" />
              <h2 className="font-semibold">Período do relatório</h2>
            </div>

            <p className="mt-1 text-xs opacity-50">
              Selecione o mês que deseja analisar.
            </p>
          </div>

          <input
            type="month"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            className="rounded-lg border border-[var(--dashboard-border)] bg-[var(--dashboard-bg)] px-4 py-3 text-sm text-[var(--dashboard-text)] outline-none focus:border-neutral-400"
          />
        </section>

        {/* Indicadores */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold capitalize">
              Resumo de {formatMonth(selectedMonth)}
            </h2>

            <p className="mt-1 text-xs opacity-50">
              Comparação percentual em relação ao mês anterior.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Receitas totais"
              value={currency(selectedReport.revenue)}
              description={
                revenueChange === null
                  ? "Sem histórico no mês anterior"
                  : `${revenueChange >= 0 ? "+" : ""}${revenueChange.toFixed(1)}% em relação ao mês anterior`
              }
              positive={revenueChange === null ? undefined : revenueChange >= 0}
              icon={<TrendingUp size={20} />}
            />

            <StatCard
              title="Despesas"
              value={currency(selectedReport.expenses)}
              description="Total de saídas no período"
              icon={<TrendingDown size={20} />}
            />

            <StatCard
              title="Lucro líquido"
              value={currency(selectedReport.profit)}
              description={
                profitChange === null
                  ? "Sem histórico no mês anterior"
                  : `${profitChange >= 0 ? "+" : ""}${profitChange.toFixed(1)}% em relação ao mês anterior`
              }
              positive={selectedReport.profit >= 0}
              icon={<Wallet size={20} />}
            />

            <StatCard
              title="Ticket médio"
              value={currency(selectedReport.averageTicket)}
              description="Média dos pagamentos confirmados"
              icon={<BarChart3 size={20} />}
            />

            <StatCard
              title="Atendimentos"
              value={String(selectedReport.appointments)}
              description="Agendamentos únicos com pagamento confirmado"
              icon={<Users size={20} />}
            />

            <StatCard
              title="Pagamentos confirmados"
              value={String(selectedReport.paymentCount)}
              description="Registros com status paid"
              icon={<Scissors size={20} />}
            />
          </div>
        </section>

        {/* Composição das receitas */}
        <section className="rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] p-5">
          <h2 className="font-semibold">Composição das receitas</h2>

          <p className="mt-1 text-xs opacity-50">
            Separação entre pagamentos de serviços e lançamentos manuais.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-[var(--dashboard-muted)] p-4">
              <p className="text-sm opacity-60">Receitas automáticas</p>
              <p className="mt-2 text-xl font-semibold">
                {currency(selectedReport.automaticRevenue)}
              </p>
              <p className="mt-1 text-xs opacity-50">
                Pagamentos confirmados de serviços
              </p>
            </div>

            <div className="rounded-lg bg-[var(--dashboard-muted)] p-4">
              <p className="text-sm opacity-60">Receitas manuais</p>
              <p className="mt-2 text-xl font-semibold">
                {currency(selectedReport.manualRevenue)}
              </p>
              <p className="mt-1 text-xs opacity-50">
                Lançamentos registrados manualmente
              </p>
            </div>
          </div>
        </section>

        {/* Gráfico dos últimos 12 meses */}
        <section className="rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] p-5 sm:p-6">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold">
                Evolução dos últimos 12 meses
              </h2>

              <p className="mt-1 text-xs opacity-50">
                Comparativo mensal de receitas e despesas.
              </p>
            </div>

            <div className="flex gap-4 text-xs">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Receitas
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-red-400" />
                Despesas
              </span>
            </div>
          </div>

          <div className="space-y-5">
            {monthlyReports.map((item) => {
              const revenueWidth =
                (item.revenue / maxChartValue) * 100;

              const expenseWidth =
                (item.expenses / maxChartValue) * 100;

              return (
                <div key={item.key}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                    <span className="w-28 shrink-0 capitalize opacity-70">
                      {item.label}
                    </span>

                    <span className="text-right font-medium">
                      {currency(item.revenue)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-2.5 overflow-hidden rounded-full bg-[var(--dashboard-muted)]">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${revenueWidth}%` }}
                      />
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-[var(--dashboard-muted)]">
                      <div
                        className="h-full rounded-full bg-red-400 transition-all"
                        style={{ width: `${expenseWidth}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tabela comparativa */}
        <section className="overflow-hidden rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)]">
          <div className="border-b border-[var(--dashboard-border)] p-5">
            <h2 className="text-lg font-semibold">
              Comparativo mensal
            </h2>

            <p className="mt-1 text-xs opacity-50">
              Indicadores detalhados dos últimos 12 meses.
            </p>
          </div>

          <div className="space-y-3 p-4 md:hidden">
            {monthlyReports.map((item) => (
              <button
                type="button"
                key={item.key}
                onClick={() => setSelectedMonth(item.key)}
                className={`block w-full rounded-xl border p-4 text-left transition ${selectedMonth === item.key ? "border-current bg-[var(--dashboard-muted)]" : "border-[var(--dashboard-border)]"}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold capitalize">{item.label}</span>
                  <span className={`text-sm font-semibold ${item.profit >= 0 ? "text-emerald-500" : "text-red-400"}`}>{currency(item.profit)}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs opacity-50">Receitas</p><p className="mt-1">{currency(item.revenue)}</p></div>
                  <div><p className="text-xs opacity-50">Despesas</p><p className="mt-1">{currency(item.expenses)}</p></div>
                  <div><p className="text-xs opacity-50">Ticket médio</p><p className="mt-1">{currency(item.averageTicket)}</p></div>
                  <div><p className="text-xs opacity-50">Atendimentos</p><p className="mt-1">{item.appointments}</p></div>
                </div>
              </button>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[var(--dashboard-muted)] text-xs uppercase tracking-wide opacity-70">
                <tr>
                  <th className="px-5 py-4">Mês</th>
                  <th className="px-5 py-4">Receitas</th>
                  <th className="px-5 py-4">Despesas</th>
                  <th className="px-5 py-4">Lucro</th>
                  <th className="px-5 py-4">Ticket médio</th>
                  <th className="px-5 py-4">Atendimentos</th>
                </tr>
              </thead>

              <tbody>
                {monthlyReports.map((item) => (
                  <tr
                    key={item.key}
                    onClick={() => setSelectedMonth(item.key)}
                    className={`cursor-pointer border-t border-[var(--dashboard-border)] transition hover:bg-[var(--dashboard-muted)] ${
                      selectedMonth === item.key
                        ? "bg-[var(--dashboard-muted)]"
                        : ""
                    }`}
                  >
                    <td className="px-5 py-4 font-medium capitalize">
                      {item.label}
                    </td>

                    <td className="px-5 py-4">
                      {currency(item.revenue)}
                    </td>

                    <td className="px-5 py-4">
                      {currency(item.expenses)}
                    </td>

                    <td
                      className={`px-5 py-4 font-medium ${
                        item.profit >= 0
                          ? "text-emerald-500"
                          : "text-red-400"
                      }`}
                    >
                      {currency(item.profit)}
                    </td>

                    <td className="px-5 py-4">
                      {currency(item.averageTicket)}
                    </td>

                    <td className="px-5 py-4">
                      {item.appointments}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-[var(--dashboard-border)] p-4 text-xs opacity-50">
            Clique em uma linha para selecionar outro mês.
          </div>
        </section>

        <div className="flex items-start gap-2 text-xs opacity-50">
          <Download size={15} className="mt-0.5 shrink-0" />
          <p>
            Os arquivos exportados incluem o resumo do mês selecionado e
            a comparação dos últimos 12 meses.
          </p>
        </div>
      </div>
    </div>
  );
}
