
type DashboardStatsProps = {
  appointmentsToday?: number;
  clientsAttended?: number;
  revenueToday?: number;
  averageTicket?: number;
};

const money = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export default function DashboardStats({
  appointmentsToday = 0,
  clientsAttended = 0,
  revenueToday = 0,
  averageTicket = 0,
}: DashboardStatsProps) {
  const stats = [
    {
      title: "Agendamentos hoje",
      value: appointmentsToday.toString().padStart(2, "0"),
      detail: "Horários registrados",
      icon: "▦",
    },
    {
      title: "Clientes atendidos",
      value: clientsAttended.toString().padStart(2, "0"),
      detail: "Atendimentos concluídos",
      icon: "♙",
    },
    {
      title: "Faturamento hoje",
      value: money(revenueToday),
      detail: "Pagamentos confirmados",
      icon: "R$",
    },
    {
      title: "Ticket médio",
      value: money(averageTicket),
      detail: "Média por pagamento",
      icon: "↗",
    },
  ];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.title}
          className="min-w-0 rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] p-4 transition-colors sm:p-5"
        >
          <div className="flex min-w-0 items-center justify-between gap-2">
            <p className="min-w-0 text-xs leading-relaxed opacity-60 sm:text-sm">
              {stat.title}
            </p>

            <span className="shrink-0 text-sm opacity-60">
              {stat.icon}
            </span>
          </div>

          <p className="mt-3 break-words text-xl font-semibold leading-tight tabular-nums sm:mt-4 sm:text-2xl">
            {stat.value}
          </p>

          <p className="mt-2 text-[11px] leading-relaxed opacity-50 sm:text-xs">
            {stat.detail}
          </p>
        </div>
      ))}
    </div>
  );
}
