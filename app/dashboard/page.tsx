
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import DashboardStats from "../../components/dashboard/DashboardStats";

type AppointmentRow = {
  id: string;
  start_at: string;
  status: string;
  clients: { name: string } | { name: string }[] | null;
  professionals: { name: string } | { name: string }[] | null;
  appointment_items:
    | { service_name: string }[]
    | { service_name: string }
    | null;
};

type ServiceStat = {
  name: string;
  count: number;
  percentage: number;
};

type RevenueDay = {
  day: string;
  amount: number;
};

const panel =
  "border-[var(--dashboard-border)] bg-[var(--dashboard-panel)]";

const mutedBorder = "border-[var(--dashboard-border)]";

const money = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function getDateKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addDays(dateKey: string, amount: number) {
  const date = new Date(`${dateKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function getDayStart(dateKey: string) {
  return new Date(`${dateKey}T00:00:00-03:00`).toISOString();
}

function getNextDayStart(dateKey: string) {
  return new Date(`${addDays(dateKey, 1)}T00:00:00-03:00`).toISOString();
}

function getRelation<T>(value: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateLabel(dateKey: string) {
  const [, month, day] = dateKey.split("-");
  return `${day}/${month}`;
}

function formatStatus(status: string) {
  const statuses: Record<string, string> = {
    confirmed: "Confirmado",
    in_progress: "Em andamento",
    completed: "Concluído",
    cancelled: "Cancelado",
    no_show: "Não compareceu",
  };

  return statuses[status] ?? status;
}

export default function DashboardPage() {
  const router = useRouter();

  const [appointmentsToday, setAppointmentsToday] = useState(0);
  const [clientsAttended, setClientsAttended] = useState(0);
  const [revenueToday, setRevenueToday] = useState(0);
  const [averageTicket, setAverageTicket] = useState(0);

  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [revenue, setRevenue] = useState<RevenueDay[]>([]);
  const [services, setServices] = useState<ServiceStat[]>([]);
  const [loading, setLoading] = useState(true);

  const todayKey = getDateKey(new Date());

  const navigateTo = (destination: string) => {
    const routes: Record<string, string> = {
      Agendamentos: "/dashboard/agendamentos",
      Clientes: "/dashboard/clientes",
      Serviços: "/dashboard/servicos",
      Profissionais: "/dashboard/profissionais",
      Financeiro: "/dashboard/financeiro",
      Relatórios: "/dashboard/relatorios",
      Configurações: "/dashboard/configuracoes",
    };

    router.push(routes[destination] ?? "/dashboard");
  };

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();

      try {
        setLoading(true);

        const today = getDateKey(new Date());
        const sevenDaysAgo = addDays(today, -6);

        // Agendamentos de hoje
        const { data: todayData, error: todayError } = await supabase
          .from("appointments")
          .select("id, client_id, status")
          .gte("start_at", getDayStart(today))
          .lt("start_at", getNextDayStart(today))
          .neq("status", "cancelled");

        if (todayError) {
          console.error("Erro ao carregar agendamentos de hoje:", todayError);
        } else {
          setAppointmentsToday(todayData?.length ?? 0);

          const attended = new Set(
            (todayData ?? [])
              .filter((item) => item.status === "completed")
              .map((item) => item.client_id)
              .filter(Boolean)
          );

          setClientsAttended(attended.size);
        }

        // Pagamentos recebidos nos últimos sete dias
        const { data: paymentsData, error: paymentsError } = await supabase
          .from("payments")
          .select("amount, paid_at")
          .eq("status", "paid")
          .not("paid_at", "is", null)
          .gte("paid_at", getDayStart(sevenDaysAgo))
          .lt("paid_at", getNextDayStart(today));

        if (paymentsError) {
          console.error("Erro ao carregar pagamentos:", paymentsError);
        } else {
          const payments = paymentsData ?? [];

          const todayPayments = payments.filter(
            (payment) =>
              payment.paid_at &&
              getDateKey(new Date(payment.paid_at)) === today
          );

          const totalToday = todayPayments.reduce(
            (sum, payment) => sum + Number(payment.amount || 0),
            0
          );

          setRevenueToday(totalToday);
          setAverageTicket(
            todayPayments.length > 0
              ? totalToday / todayPayments.length
              : 0
          );

          const revenueDays: RevenueDay[] = Array.from(
            { length: 7 },
            (_, index) => {
              const dateKey = addDays(sevenDaysAgo, index);

              const amount = payments
                .filter(
                  (payment) =>
                    payment.paid_at &&
                    getDateKey(new Date(payment.paid_at)) === dateKey
                )
                .reduce(
                  (sum, payment) => sum + Number(payment.amount || 0),
                  0
                );

              return {
                day: formatDateLabel(dateKey),
                amount,
              };
            }
          );

          setRevenue(revenueDays);
        }

        // Últimos agendamentos
        const { data: appointmentsData, error: listError } = await supabase
          .from("appointments")
          .select(`
            id,
            start_at,
            status,
            clients(name),
            professionals(name),
            appointment_items(service_name)
          `)
          .order("start_at", { ascending: false })
          .limit(5);

        if (listError) {
          console.error("Erro ao carregar lista de agendamentos:", listError);
        } else {
          setAppointments(
            (appointmentsData ?? []) as unknown as AppointmentRow[]
          );
        }

        // Serviços mais realizados em atendimentos concluídos
        const { data: completedData, error: completedError } = await supabase
          .from("appointments")
          .select("id")
          .eq("status", "completed");

        if (completedError) {
          console.error("Erro ao consultar atendimentos concluídos:", completedError);
        } else {
          const completedIds = (completedData ?? []).map((item) => item.id);

          if (completedIds.length > 0) {
            const { data: itemsData, error: itemsError } = await supabase
              .from("appointment_items")
              .select("service_name")
              .in("appointment_id", completedIds);

            if (itemsError) {
              console.error("Erro ao carregar serviços realizados:", itemsError);
            } else {
              const counts: Record<string, number> = {};

              (itemsData ?? []).forEach((item) => {
                const name = item.service_name || "Serviço sem nome";
                counts[name] = (counts[name] ?? 0) + 1;
              });

              const total = Object.values(counts).reduce(
                (sum, count) => sum + count,
                0
              );

              const serviceStats = Object.entries(counts)
                .map(([name, count]) => ({
                  name,
                  count,
                  percentage:
                    total > 0 ? Math.round((count / total) * 100) : 0,
                }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5);

              setServices(serviceStats);
            }
          } else {
            setServices([]);
          }
        }
      } catch (error) {
        console.error("Erro inesperado ao carregar Dashboard:", error);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const maxRevenue = Math.max(...revenue.map((item) => item.amount), 1);

  const serviceGradient =
    services.length > 0
      ? (() => {
          const colors = [
            "#777773",
            "#999993",
            "#B9B9B2",
            "#D2D2CA",
            "#555550",
          ];

          let current = 0;

          const stops = services.map((service, index) => {
            const start = current;
            current += service.percentage;

            return `${colors[index % colors.length]} ${start}% ${current}%`;
          });

          return `conic-gradient(${stops.join(", ")})`;
        })()
      : "var(--dashboard-muted)";

  // Calendário do mês atual
  const [year, month] = todayKey.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const calendarCells = Array.from(
    { length: Math.ceil((firstWeekday + daysInMonth) / 7) * 7 },
    (_, index) => {
      const day = index - firstWeekday + 1;
      return day >= 1 && day <= daysInMonth ? day : null;
    }
  );

  const monthLabel = new Date(
    Date.UTC(year, month - 1, 1)
  ).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <main className="min-h-screen bg-[var(--dashboard-bg)] text-[var(--dashboard-text)] transition-colors duration-200">
      <div className="p-5 md:p-8">
        <div className="mb-7">
          <p className="mb-2 text-xs uppercase tracking-[0.2em] opacity-50">
            Visão geral
          </p>

          <h1 className="text-2xl font-semibold md:text-3xl">
            Olá, administrador!
          </h1>

          <p className="mt-2 text-sm opacity-60">
            Aqui está o resumo da sua barbearia.
          </p>
        </div>

        <DashboardStats
          appointmentsToday={appointmentsToday}
          clientsAttended={clientsAttended}
          revenueToday={revenueToday}
          averageTicket={averageTicket}
        />

        {/* Gráficos */}
        <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">
          <section className={`rounded-xl border p-5 md:p-6 ${panel}`}>
            <div className="mb-6">
              <h2 className="font-semibold">Faturamento</h2>
              <p className="mt-1 text-xs opacity-50">
                Últimos sete dias
              </p>
            </div>

            <div className="flex h-48 items-end justify-around gap-3 border-b border-current/10 pb-2">
              {revenue.map((item) => (
                <div
                  key={item.day}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <div
                    className="w-full max-w-12 rounded-t-md bg-[#858580] transition"
                    style={{
                      height:
                        item.amount > 0
                          ? `${Math.max((item.amount / maxRevenue) * 100, 3)}%`
                          : "0%",
                    }}
                    title={`${item.day}: ${money(item.amount)}`}
                  />

                  <span className="text-[10px] opacity-60">
                    {item.day}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs opacity-50">
              {loading
                ? "Carregando faturamento..."
                : `Total no período: ${money(
                    revenue.reduce((sum, item) => sum + item.amount, 0)
                  )}`}
            </p>
          </section>

          <section className={`rounded-xl border p-5 md:p-6 ${panel}`}>
            <h2 className="font-semibold">Serviços mais realizados</h2>

            <p className="mt-1 text-xs opacity-50">
              Atendimentos concluídos
            </p>

            <div className="my-6 flex justify-center">
              <div
                className="flex size-36 items-center justify-center rounded-full"
                style={{ background: serviceGradient }}
              >
                <div className="flex size-24 flex-col items-center justify-center rounded-full bg-[var(--dashboard-panel)]">
                  <span className="text-xl font-semibold">
                    {services.reduce((sum, item) => sum + item.count, 0)}
                  </span>
                  <span className="text-[10px] opacity-50">
                    Serviços
                  </span>
                </div>
              </div>
            </div>

            <div className="my-6 space-y-3">
              {services.length > 0 ? (
                services.map((service) => (
                  <div
                    key={service.name}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="opacity-70">{service.name}</span>
                    <span className="font-medium">
                      {service.percentage}%
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center text-sm opacity-50">
                  Nenhum serviço concluído registrado.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Últimos agendamentos e calendário */}
        <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
          <section className={`overflow-hidden rounded-xl border ${panel}`}>
            <div className="flex items-center justify-between gap-3 p-5">
              <div>
                <h2 className="font-semibold">Últimos agendamentos</h2>
                <p className="mt-1 text-xs opacity-50">
                  Acompanhe os atendimentos
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigateTo("Agendamentos")}
                className="text-sm underline underline-offset-4 opacity-70 hover:opacity-100"
              >
                Ver todos
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead
                  className={`border-y ${mutedBorder} text-xs opacity-60`}
                >
                  <tr>
                    <th className="px-4 py-3 font-medium">Horário</th>
                    <th className="px-4 py-3 font-medium">Cliente</th>
                    <th className="px-4 py-3 font-medium">Serviço</th>
                    <th className="px-4 py-3 font-medium">Profissional</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {appointments.map((appointment) => {
                    const client = getRelation(appointment.clients);
                    const professional = getRelation(
                      appointment.professionals
                    );

                    const items = appointment.appointment_items;
                    const serviceList = Array.isArray(items)
                      ? items.map((item) => item.service_name).join(", ")
                      : items?.service_name ?? "—";

                    return (
                      <tr
                        key={appointment.id}
                        className={`border-b last:border-0 ${mutedBorder}`}
                      >
                        <td className="whitespace-nowrap px-4 py-4">
                          {formatTime(appointment.start_at)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          {client?.name ?? "Cliente"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          {serviceList || "—"}
                        </td>
                        <td className="px-4 py-4">
                          {professional?.name ?? "—"}
                        </td>
                        <td className="px-4 py-4">
                          <span className="whitespace-nowrap rounded-full border border-[var(--dashboard-border)] px-2.5 py-1 text-xs">
                            {formatStatus(appointment.status)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {!loading && appointments.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-sm opacity-50"
                      >
                        Nenhum agendamento encontrado.
                      </td>
                    </tr>
                  )}

                  {loading && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-sm opacity-50"
                      >
                        Carregando agendamentos...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className="space-y-5">
            <section className={`rounded-xl border p-5 ${panel}`}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Calendário</h2>
                <span className="text-xs capitalize opacity-50">
                  {monthLabel}
                </span>
              </div>

              <div className="grid grid-cols-7 gap-y-3 text-center text-xs">
                {["D", "S", "T", "Q", "Q", "S", "S"].map(
                  (day, index) => (
                    <span key={`${day}-${index}`} className="opacity-50">
                      {day}
                    </span>
                  )
                )}

                {calendarCells.map((day, index) => (
                  <span
                    key={index}
                    className={`mx-auto flex size-7 items-center justify-center rounded-full ${
                      day === Number(todayKey.slice(8, 10))
                        ? "bg-[var(--dashboard-muted)] font-semibold text-[var(--dashboard-text)]"
                        : day
                          ? ""
                          : "opacity-0"
                    }`}
                  >
                    {day ?? ""}
                  </span>
                ))}
              </div>
            </section>

            {/* Ações rápidas */}
            <section className={`rounded-xl border p-5 ${panel}`}>
              <h2 className="mb-4 font-semibold">Ações rápidas</h2>

              <div className="grid grid-cols-2 gap-3">
                {[
                  "Novo agendamento",
                  "Cadastrar cliente",
                  "Adicionar serviço",
                  "Ver financeiro",
                ].map((action) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => {
                      const destination = action.includes("agendamento")
                        ? "Agendamentos"
                        : action.includes("cliente")
                          ? "Clientes"
                          : action.includes("serviço")
                            ? "Serviços"
                            : "Financeiro";

                      navigateTo(destination);
                    }}
                    className="min-h-16 rounded-lg border border-[var(--dashboard-border)] p-3 text-xs transition hover:bg-[var(--dashboard-hover)]"
                  >
                    {action}
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>

        <footer className="py-6 text-center text-xs opacity-40">
          ThawBlack · Barbearia & Escola
        </footer>
      </div>
    </main>
  );
}
