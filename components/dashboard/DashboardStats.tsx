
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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.title}
          className="rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] p-5"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm opacity-60">{stat.title}</p>
            <span className="text-sm opacity-60">{stat.icon}</span>
          </div>

          <p className="mt-4 text-2xl font-semibold">{stat.value}</p>
          <p className="mt-1 text-xs opacity-50">{stat.detail}</p>
        </div>
      ))}
    </div>
  );
}
