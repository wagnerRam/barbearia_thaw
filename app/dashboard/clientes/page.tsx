
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";

const supabase = createClient();

type AppointmentItem = {
  id: string;
  service_name: string;
  price_snapshot: number;
  duration_snapshot: number;
};

type Appointment = {
  id: string;
  status: string;
  start_at: string;
  end_at: string | null;
  notes: string | null;
  professional: {
    name: string;
  } | null;
  items: AppointmentItem[];
};

type Client = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  created_at: string;
  appointments: Appointment[] | null;
};

type ClientView = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  appointments: Appointment[];
  totalAppointments: number;
  completedCount: number;
  totalSpent: number;
  lastAppointment: Appointment | null;
};

function normalizePhone(phone: string) {
  let digits = phone.replace(/\D/g, "");

  // Remove o código do Brasil quando o cliente informar +55 ou 55.
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    digits = digits.slice(2);
  }

  return digits;
}

function formatPhone(phone: string) {
  const digits = normalizePhone(phone);

  if (digits.length === 11) {
    return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  }

  if (digits.length === 10) {
    return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
  }

  return phone;
}

function formatPhoneInput(value: string) {
  const digits = normalizePhone(value).slice(0, 11);

  if (!digits) return "";

  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

function isCompleted(status: string) {
  return status.toLowerCase() === "completed";
}

function getAppointmentTotal(appointment: Appointment) {
  return (appointment.items ?? []).reduce(
    (total, item) => total + Number(item.price_snapshot || 0),
    0
  );
}

export default function ClientesPage() {
  const [clients, setClients] = useState<ClientView[]>([]);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error: queryError } = await supabase
      .from("clients")
      .select(`
        id,
        name,
        phone,
        email,
        created_at,
        appointments (
          id,
          status,
          start_at,
          end_at,
          notes,
          professional:professionals (
            name
          ),
          items:appointment_items (
            id,
            service_name,
            price_snapshot,
            duration_snapshot
          )
        )
      `)
      .order("name", { ascending: true });

    if (queryError) {
      console.error("Erro ao carregar clientes:", queryError);
      setError(
        "Não foi possível carregar os clientes. Verifique as permissões do Supabase."
      );
      setLoading(false);
      return;
    }

    const databaseClients = (data ?? []) as unknown as Client[];

    const formattedClients: ClientView[] = databaseClients.map((client) => {
      const appointments = [...(client.appointments ?? [])].sort(
        (a, b) =>
          new Date(b.start_at).getTime() -
          new Date(a.start_at).getTime()
      );

      const completedAppointments = appointments.filter((appointment) =>
        isCompleted(appointment.status)
      );

      const totalSpent = completedAppointments.reduce(
        (total, appointment) =>
          total + getAppointmentTotal(appointment),
        0
      );

      return {
        id: client.id,
        name: client.name,
        phone: client.phone,
        email: client.email,
        appointments,
        totalAppointments: appointments.length,
        completedCount: completedAppointments.length,
        totalSpent,
        lastAppointment: appointments[0] ?? null,
      };
    });

    setClients(formattedClients);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const filteredClients = useMemo(() => {
    const term = search.toLowerCase().trim();
    const phoneTerm = normalizePhone(search);

    return clients.filter((client) => {
      return (
        client.name.toLowerCase().includes(term) ||
        client.phone.includes(search) ||
        normalizePhone(client.phone).includes(phoneTerm)
      );
    });
  }, [clients, search]);

  const selectedClient = clients.find(
    (client) => client.id === selectedClientId
  );

  const totalCompleted = clients.reduce(
    (total, client) => total + client.completedCount,
    0
  );

  const totalSpent = clients.reduce(
    (total, client) => total + client.totalSpent,
    0
  );

  const clientsWithoutAppointments = clients.filter(
    (client) => client.totalAppointments === 0
  ).length;

  async function saveClient(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);

    if (!cleanName || !cleanPhone) {
      setError("Preencha o nome e o telefone.");
      return;
    }

    if (cleanPhone.length !== 10 && cleanPhone.length !== 11) {
      setError("Informe um telefone válido com DDD (10 ou 11 dígitos).");
      return;
    }

    // Consulta novamente o banco antes de inserir. Assim não dependemos
    // apenas da lista que está carregada na tela.
    setSaving(true);

    const { data: databaseClients, error: duplicateCheckError } = await supabase
      .from("clients")
      .select("id, name, phone");

    if (duplicateCheckError) {
      console.error("Erro ao verificar telefone:", duplicateCheckError);
      setError("Não foi possível verificar se esse telefone já está cadastrado. Tente novamente.");
      setSaving(false);
      return;
    }

    const existingClient = (databaseClients ?? []).find(
      (client) => normalizePhone(client.phone) === cleanPhone
    );

    if (existingClient) {
      setError(
        `Este telefone já está cadastrado para ${existingClient.name}.`
      );
      setSaving(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("clients")
      .insert({
        name: cleanName,
        phone: cleanPhone,
      });

    if (insertError) {
      // Exibe os detalhes do erro retornado pelo Supabase no Console.
      console.error("Erro ao cadastrar cliente:", {
        message: insertError.message,
        code: insertError.code,
        details: insertError.details,
        hint: insertError.hint,
        properties: Object.getOwnPropertyNames(insertError),
      });

      setError(
        insertError.message || "Erro desconhecido ao cadastrar cliente."
      );

      setSaving(false);
      return;
    }

    setName("");
    setPhone("");
    setModalOpen(false);
    setSaving(false);

    await loadClients();
  }

  if (loading) {
    return (
      <div className="p-8 text-sm text-[var(--dashboard-text)]">
        Carregando clientes...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--dashboard-bg)] p-4 text-[var(--dashboard-text)] sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* CABEÇALHO */}

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm opacity-60">
              Dashboard / Clientes
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              Clientes
            </h1>

            <p className="mt-2 text-sm opacity-60">
              Gerencie os clientes e acompanhe o histórico de atendimentos.
            </p>
          </div>

          <button
            onClick={() => {
              setError("");
              setModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#343434] px-5 py-3 font-semibold text-white transition hover:bg-[#4A4A4A]"
          >
            <span className="text-xl">+</span>
            Novo cliente
          </button>
        </header>

        {/* ERROS */}

        {error && !modalOpen && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
            <button
              onClick={loadClients}
              className="ml-3 underline"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* INDICADORES */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total de clientes",
              value: clients.length.toString(),
              icon: "♙",
            },
            {
              label: "Cortes concluídos",
              value: totalCompleted.toString(),
              icon: "✂",
            },
            {
              label: "Faturamento registrado",
              value: formatCurrency(totalSpent),
              icon: "R$",
            },
            {
              label: "Clientes sem agendamentos",
              value: clientsWithoutAppointments.toString(),
              icon: "＋",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm opacity-60">
                  {item.label}
                </p>

                <span className="text-lg text-[#858580]">
                  {item.icon}
                </span>
              </div>

              <p className="mt-4 text-2xl font-bold">
                {item.value}
              </p>
            </div>
          ))}
        </section>

        {/* LISTA DE CLIENTES */}

        <section className="overflow-hidden rounded-2xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)]">
          <div className="flex flex-col gap-4 border-b border-[var(--dashboard-border)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                Lista de clientes
              </h2>

              <p className="mt-1 text-sm opacity-60">
                {filteredClients.length} cliente(s) encontrado(s)
              </p>
            </div>

            <div className="flex w-full items-center gap-3 rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-bg)] px-4 sm:max-w-sm">
              <span className="opacity-50">⌕</span>

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar nome ou telefone..."
                className="w-full bg-transparent py-3 text-sm outline-none"
              />
            </div>
          </div>

          {filteredClients.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--dashboard-muted)] text-2xl">
                ♙
              </div>

              <h3 className="mt-4 font-semibold">
                {search
                  ? "Nenhum cliente encontrado"
                  : "Nenhum cliente cadastrado"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm opacity-60">
                {search
                  ? "Tente buscar por outro nome ou telefone."
                  : "Os clientes aparecerão aqui quando forem cadastrados ou realizarem agendamentos."}
              </p>
            </div>
          ) : (
            <>
            <div className="space-y-3 p-4 md:hidden">
              {filteredClients.map((client) => (
                <article key={client.id} className="rounded-xl border border-[var(--dashboard-border)] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--dashboard-muted)] text-lg">♙</div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{client.name}</p>
                        <p className="mt-1 text-xs opacity-60">{formatPhone(client.phone)}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[var(--dashboard-muted)] px-2 py-1 text-xs">{client.completedCount} cortes</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div><p className="text-xs opacity-50">Total gasto</p><p className="mt-1 font-semibold">{formatCurrency(client.totalSpent)}</p></div>
                    <div><p className="text-xs opacity-50">Último agendamento</p><p className="mt-1">{client.lastAppointment ? formatDate(client.lastAppointment.start_at) : "—"}</p></div>
                  </div>
                  <button onClick={() => setSelectedClientId(client.id)} className="mt-4 w-full rounded-lg border border-[var(--dashboard-border)] px-3 py-2.5 text-sm font-medium">Ver histórico</button>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[var(--dashboard-muted)] text-xs uppercase tracking-wide opacity-70">
                  <tr>
                    <th className="px-5 py-4 font-medium">Cliente</th>
                    <th className="px-5 py-4 font-medium">Telefone</th>
                    <th className="px-5 py-4 font-medium">Cortes</th>
                    <th className="px-5 py-4 font-medium">Total gasto</th>
                    <th className="px-5 py-4 font-medium">Último agendamento</th>
                    <th className="px-5 py-4 text-right font-medium">Ação</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredClients.map((client) => (
                    <tr
                      key={client.id}
                      className="border-t border-[var(--dashboard-border)] transition hover:bg-[var(--dashboard-hover)]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--dashboard-muted)] text-lg">
                            ♙
                          </div>

                          <div>
                            <p className="font-semibold">
                              {client.name}
                            </p>

                            <p className="mt-1 text-xs opacity-50">
                              {client.totalAppointments === 0
                                ? "Sem agendamentos"
                                : "Via agendamento"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 opacity-75">
                        {formatPhone(client.phone)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-[var(--dashboard-muted)] px-3 py-1.5">
                          {client.completedCount}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-medium">
                        {formatCurrency(client.totalSpent)}
                      </td>

                      <td className="px-5 py-4 opacity-75">
                        {client.lastAppointment
                          ? formatDate(client.lastAppointment.start_at)
                          : "—"}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedClientId(client.id)}
                          className="rounded-lg border border-[var(--dashboard-border)] px-3 py-2 text-sm transition hover:border-[#858580] hover:text-[#555550]"
                        >
                          Histórico
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
      </div>

      {/* MODAL NOVO CLIENTE */}

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <form
            onSubmit={saveClient}
            className="w-full max-w-md rounded-2xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">
                  Novo cliente
                </h2>

                <p className="mt-1 text-sm opacity-60">
                  Cadastro para clientes presenciais.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="text-xl opacity-60 hover:opacity-100"
                aria-label="Fechar"
              >
                ×
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Nome completo
                </label>

                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  autoFocus
                  placeholder="Ex.: Carlos Oliveira"
                  className="w-full rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-bg)] px-4 py-3 outline-none focus:border-[#858580]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Telefone com DDD
                </label>

                <input
                  value={phone}
                  onChange={(event) => setPhone(formatPhoneInput(event.target.value))}
                  required
                  inputMode="tel"
                  placeholder="(11) 99999-9999"
                  className="w-full rounded-xl border border-[var(--dashboard-border)] bg-[var(--dashboard-bg)] px-4 py-3 outline-none focus:border-[#858580]"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
                  {error}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[var(--dashboard-border)] px-4 py-3 text-sm"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#343434] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4A4A4A] disabled:opacity-50"
              >
                {saving ? "Salvando..." : "Salvar cliente"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL HISTÓRICO */}

      {selectedClient && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedClientId(null);
            }
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--dashboard-border)] bg-[var(--dashboard-panel)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--dashboard-border)] p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--dashboard-muted)] text-xl">
                  ♙
                </div>

                <div>
                  <h2 className="text-lg font-bold">
                    {selectedClient.name}
                  </h2>

                  <p className="mt-1 text-sm opacity-60">
                    {formatPhone(selectedClient.phone)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedClientId(null)}
                className="text-2xl opacity-60 hover:opacity-100"
                aria-label="Fechar histórico"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-5 sm:p-6">
              <div className="rounded-xl bg-[var(--dashboard-muted)] p-4">
                <p className="text-xs opacity-60">
                  Cortes concluídos
                </p>

                <p className="mt-2 text-xl font-bold">
                  {selectedClient.completedCount}
                </p>
              </div>

              <div className="rounded-xl bg-[var(--dashboard-muted)] p-4">
                <p className="text-xs opacity-60">
                  Total gasto
                </p>

                <p className="mt-2 text-xl font-bold">
                  {formatCurrency(selectedClient.totalSpent)}
                </p>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 sm:px-6">
              <h3 className="mb-4 font-semibold">
                Histórico de agendamentos
              </h3>

              {selectedClient.appointments.length === 0 ? (
                <p className="rounded-xl border border-[var(--dashboard-border)] p-5 text-sm opacity-60">
                  Este cliente ainda não possui agendamentos registrados.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedClient.appointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="rounded-xl border border-[var(--dashboard-border)] p-4"
                    >
                      <div className="flex flex-col justify-between gap-2 sm:flex-row">
                        <div>
                          {appointment.items?.length ? (
                            appointment.items.map((item) => (
                              <div key={item.id} className="mb-2">
                                <p className="font-semibold">
                                  {item.service_name}
                                </p>

                                <p className="text-sm opacity-70">
                                  {formatCurrency(
                                    Number(item.price_snapshot || 0)
                                  )}
                                </p>
                              </div>
                            ))
                          ) : (
                            <p className="font-semibold">
                              Serviços não informados
                            </p>
                          )}

                          <p className="mt-2 text-sm opacity-60">
                            {appointment.professional?.name ??
                              "Profissional não informado"}
                          </p>

                          <p className="mt-1 text-sm opacity-60">
                            {formatDate(appointment.start_at)} às{" "}
                            {formatTime(appointment.start_at)}
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="font-semibold">
                            {formatCurrency(
                              getAppointmentTotal(appointment)
                            )}
                          </p>

                          <p
                            className={`mt-1 text-xs ${
                              isCompleted(appointment.status)
                                ? "text-green-500"
                                : "opacity-60"
                            }`}
                          >
                            {appointment.status}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
