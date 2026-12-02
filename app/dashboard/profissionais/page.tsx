
"use client";

import { createClient } from "@/utils/supabase/client";
import { useEffect, useMemo, useState, type FormEvent, type CSSProperties, type ReactNode } from "react";
import {
    Users, Plus, Search, Pencil, Power, Clock3, CalendarDays,
    CheckCircle2, X, UserRound,
} from "lucide-react";

const DAYS = [
    { index: 1, label: "Segunda" },
    { index: 2, label: "Terça" },
    { index: 3, label: "Quarta" },
    { index: 4, label: "Quinta" },
    { index: 5, label: "Sexta" },
    { index: 6, label: "Sábado" },
    { index: 0, label: "Domingo" },
];

type Schedule = {
    isOpen: boolean;
    startTime: string;
    endTime: string;
};

type Professional = {
    id: string;
    name: string;
    active: boolean;
    schedules: Record<number, Schedule>;
};


type ProfessionalSchedule = {
    id: string;
    professional_id: string;
    day_of_week: number;
    is_open: boolean;
    opening_time: string | null;
    closing_time: string | null;
};

function emptySchedules(): Record<number, Schedule> {
    return {
        0: { isOpen: false, startTime: "08:00", endTime: "20:00" },
        1: { isOpen: false, startTime: "08:00", endTime: "20:00" },
        2: { isOpen: false, startTime: "08:00", endTime: "20:00" },
        3: { isOpen: false, startTime: "08:00", endTime: "20:00" },
        4: { isOpen: false, startTime: "08:00", endTime: "20:00" },
        5: { isOpen: false, startTime: "08:00", endTime: "20:00" },
        6: { isOpen: false, startTime: "08:00", endTime: "20:00" },
    };
}

function formatTime(value: string | null) {
    return value ? value.slice(0, 5) : "";
}

export default function ProfissionaisPage() {
    const supabase = useMemo(() => createClient(), []);

    const [professionals, setProfessionals] = useState<Professional[]>([]);

    const [loaded, setLoaded] = useState(false);
    const [loadingError, setLoadingError] = useState("");
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<"todos" | "ativos" | "inativos">("todos");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    const [name, setName] = useState("");
    const [schedules, setSchedules] = useState<Record<number, Schedule>>(emptySchedules());
    const [active, setActive] = useState(true);
    const [error, setError] = useState("");

    async function loadData() {
        setLoadingError("");

        try {
            const [professionalsResult, schedulesResult] = await Promise.all([
                supabase
                    .from("professionals")
                    .select("id,name,active")
                    .order("name"),
                supabase
                    .from("professional_schedules")
                    .select("id,professional_id,day_of_week,is_open,opening_time,closing_time"),
            ]);

            if (professionalsResult.error) throw professionalsResult.error;
            if (schedulesResult.error) throw schedulesResult.error;

            const professionalsData = professionalsResult.data ?? [];
            const schedulesData = (schedulesResult.data ?? []) as ProfessionalSchedule[];

            const mappedProfessionals: Professional[] = professionalsData.map((professional) => {
                const professionalSchedules = emptySchedules();

                schedulesData
                    .filter((schedule) => schedule.professional_id === professional.id)
                    .forEach((schedule) => {
                        professionalSchedules[schedule.day_of_week] = {
                            isOpen: schedule.is_open,
                            startTime: formatTime(schedule.opening_time),
                            endTime: formatTime(schedule.closing_time),
                        };
                    });

                return {
                    id: professional.id,
                    name: professional.name,
                    active: professional.active,
                    schedules: professionalSchedules,
                };
            });

            setProfessionals(mappedProfessionals);
        } catch (err) {
            console.error("Erro ao carregar profissionais:", err);
            setLoadingError(
                err instanceof Error
                    ? err.message
                    : "Não foi possível carregar os profissionais."
            );
        } finally {
            setLoaded(true);
        }
    }

    useEffect(() => {
        loadData();
        // A instância do Supabase é estável durante a vida deste componente.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredProfessionals = useMemo(() => {
        return professionals.filter((professional) => {
            const matchesSearch = professional.name
                .toLowerCase()
                .includes(search.toLowerCase());

            const matchesFilter =
                filter === "todos" ||
                (filter === "ativos" && professional.active) ||
                (filter === "inativos" && !professional.active);

            return matchesSearch && matchesFilter;
        });
    }, [professionals, search, filter]);

    const activeCount = professionals.filter((professional) => professional.active).length;
    const inactiveCount = professionals.length - activeCount;

    function resetForm() {
        setEditingId(null);
        setName("");
        setSchedules(emptySchedules());
        setActive(true);
        setError("");
    }

    function openNewProfessional() {
        resetForm();
        setModalOpen(true);
    }

    function openEditProfessional(professional: Professional) {
        setEditingId(professional.id);
        setName(professional.name);
        setSchedules({
            ...emptySchedules(),
            ...Object.fromEntries(
                Object.entries(professional.schedules).map(([day, schedule]) => [
                    day,
                    { ...schedule },
                ])
            ),
        });
        setActive(professional.active);
        setError("");
        setModalOpen(true);
    }


    function updateSchedule(day: number, changes: Partial<Schedule>) {
        setSchedules((current) => ({
            ...current,
            [day]: {
                ...current[day],
                ...changes,
            },
        }));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        if (!name.trim()) {
            setError("Informe o nome do profissional.");
            return;
        }

        const openDays = DAYS.filter((day) => schedules[day.index].isOpen);

        if (openDays.length === 0) {
            setError("Selecione pelo menos um dia de funcionamento.");
            return;
        }

        for (const day of openDays) {
            const schedule = schedules[day.index];

            if (!schedule.startTime || !schedule.endTime) {
                setError(`Informe os horários de ${day.label}.`);
                return;
            }

            if (schedule.startTime >= schedule.endTime) {
                setError(`O fechamento de ${day.label} precisa ser posterior à abertura.`);
                return;
            }
        }

        const duplicate = professionals.some(
            (professional) =>
                professional.name.trim().toLowerCase() === name.trim().toLowerCase() &&
                professional.id !== editingId
        );

        if (duplicate) {
            setError("Já existe um profissional com esse nome.");
            return;
        }

        setSaving(true);
        
        let etapa = "Inicialização do salvamento";
        
        try {
            let professionalId = editingId;

            if (editingId) {
                const { error: updateError } = await supabase
                    .from("professionals")
                    .update({
                        name: name.trim(),
                        active,
                    })
                    .eq("id", editingId);

                if (updateError) throw updateError;
            } else {
                const { data, error: insertError } = await supabase
                    .from("professionals")
                    .insert({
                        name: name.trim(),
                        active,
                    })
                    .select("id")
                    .single();

                if (insertError) throw insertError;
                professionalId = data.id;
            }

            if (!professionalId) {
                throw new Error("Não foi possível identificar o profissional.");
            }

            const scheduleRows = DAYS.map((day) => {
                const schedule = schedules[day.index];

                return {
                    professional_id: professionalId,
                    day_of_week: day.index,
                    is_open: schedule.isOpen,
                    opening_time: schedule.isOpen ? schedule.startTime : null,
                    closing_time: schedule.isOpen ? schedule.endTime : null,
                };
            });

            const { error: scheduleError } = await supabase
                .from("professional_schedules")
                .upsert(scheduleRows, {
                    onConflict: "professional_id,day_of_week",
                });

            if (scheduleError) throw scheduleError;

            await loadData();
            setModalOpen(false);
            resetForm();
        } catch (err) {
            console.error("Erro ao salvar profissional:", err);
            setError(
                err instanceof Error
                    ? err.message
                    : "Não foi possível salvar as alterações."
            );
        } finally {
            setSaving(false);
        }
    }

    async function toggleProfessional(id: string) {
        const professional = professionals.find((item) => item.id === id);
        if (!professional) return;

        const nextActive = !professional.active;

        try {
            const { error: updateError } = await supabase
                .from("professionals")
                .update({ active: nextActive })
                .eq("id", id);

            if (updateError) throw updateError;

            setProfessionals((current) =>
                current.map((item) =>
                    item.id === id ? { ...item, active: nextActive } : item
                )
            );
        } catch (err) {
            console.error("Erro ao alterar status:", err);
            setLoadingError(
                err instanceof Error
                    ? err.message
                    : "Não foi possível alterar o status do profissional."
            );
        }
    }

    function getWorkingDays(professional: Professional) {
        return DAYS
            .filter((day) => professional.schedules[day.index]?.isOpen)
            .map((day) => day.label)
            .join(", ");
    }

    function getScheduleSummary(professional: Professional) {
        return DAYS
            .filter((day) => professional.schedules[day.index]?.isOpen)
            .map((day) => {
                const schedule = professional.schedules[day.index];
                return `${day.label}: ${schedule.startTime}–${schedule.endTime}`;
            })
            .join(" · ");
    }

    if (!loaded) {
        return (
            <div className="p-8" style={{ color: "var(--dashboard-text)" }}>
                Carregando profissionais...
            </div>
        );
    }

    return (
        <main
            className="min-h-screen p-4 sm:p-6 lg:p-8"
            style={{
                background: "var(--dashboard-bg)",
                color: "var(--dashboard-text)",
                ["--dashboard-muted" as string]:
                    "color-mix(in srgb, var(--dashboard-text) 68%, var(--dashboard-bg))",
            }}
        >
            <div className="mx-auto max-w-7xl space-y-7">
                <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="text-sm opacity-60">Equipe ThawBlack</div>
                        <h1 className="text-2xl font-bold sm:text-3xl">Profissionais</h1>
                        <p className="mt-2 text-sm" style={{ color: "var(--dashboard-muted)" }}>
                            Gerencie os profissionais e seus horários de funcionamento.
                        </p>
                    </div>

                    <button
                        onClick={openNewProfessional}
                        className="flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold hover:opacity-90"
                        style={{ background: "#3F3F46", color: "#FFFFFF" }}
                    >
                        <Plus size={18} />
                        Novo profissional
                    </button>
                </header>

                {loadingError && (
                    <div
                        className="rounded-xl border p-4 text-sm"
                        style={{
                            borderColor: "rgba(239,68,68,0.3)",
                            color: "#EF4444",
                            background: "rgba(239,68,68,0.08)",
                        }}
                    >
                        {loadingError}
                        <button
                            onClick={loadData}
                            className="ml-3 underline"
                        >
                            Tentar novamente
                        </button>
                    </div>
                )}

                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    <StatCard
                        icon={<Users size={21} />}
                        label="Total da equipe"
                        value={professionals.length}
                        description="Profissionais cadastrados"
                    />
                    <StatCard
                        icon={<CheckCircle2 size={21} />}
                        label="Profissionais ativos"
                        value={activeCount}
                        description="Disponíveis no cadastro"
                    />
                    <StatCard
                        icon={<UserRound size={21} />}
                        label="Profissionais inativos"
                        value={inactiveCount}
                        description="Desativados no cadastro"
                    />
                </section>

                <section
                    className="overflow-hidden rounded-2xl border"
                    style={{
                        background: "var(--dashboard-panel)",
                        borderColor: "var(--dashboard-border)",
                    }}
                >
                    <div
                        className="flex flex-col gap-4 border-b p-5 lg:flex-row lg:items-center lg:justify-between"
                        style={{ borderColor: "var(--dashboard-border)" }}
                    >
                        <div>
                            <h2 className="font-semibold">Equipe cadastrada</h2>
                            <p className="mt-1 text-sm" style={{ color: "var(--dashboard-muted)" }}>
                                Consulte e gerencie os profissionais.
                            </p>
                        </div>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative">
                                <Search
                                    size={18}
                                    className="absolute left-3 top-1/2 -translate-y-1/2"
                                    style={{ color: "var(--dashboard-muted)" }}
                                />
                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Buscar profissional..."
                                    className="w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none sm:w-64"
                                    style={{
                                        background: "var(--dashboard-bg)",
                                        color: "var(--dashboard-text)",
                                        borderColor: "var(--dashboard-border)",
                                    }}
                                />
                            </div>

                            <select
                                value={filter}
                                onChange={(event) =>
                                    setFilter(event.target.value as "todos" | "ativos" | "inativos")
                                }
                                className="rounded-xl border px-3 py-2.5 text-sm outline-none"
                                style={{
                                    background: "var(--dashboard-bg)",
                                    color: "var(--dashboard-text)",
                                    borderColor: "var(--dashboard-border)",
                                }}
                            >
                                <option value="todos">Todos</option>
                                <option value="ativos">Ativos</option>
                                <option value="inativos">Inativos</option>
                            </select>
                        </div>
                    </div>

                    {filteredProfessionals.length === 0 ? (
                        <div className="px-6 py-16 text-center">
                            <Users
                                size={32}
                                className="mx-auto mb-3"
                                style={{ color: "var(--dashboard-muted)" }}
                            />
                            <p className="font-medium">Nenhum profissional encontrado</p>
                            <p className="mt-1 text-sm" style={{ color: "var(--dashboard-muted)" }}>
                                Tente outra busca ou cadastre um profissional.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
                            {filteredProfessionals.map((professional) => (
                                <article
                                    key={professional.id}
                                    className="rounded-xl border p-5"
                                    style={{
                                        background: "var(--dashboard-bg)",
                                        borderColor: "var(--dashboard-border)",
                                    }}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div
                                            className="flex h-12 w-12 items-center justify-center rounded-full"
                                            style={{
                                                background: "rgba(115,115,115,0.12)",
                                                color: "#737373",
                                            }}
                                        >
                                            <UserRound size={24} />
                                        </div>

                                        <span
                                            className="rounded-full px-3 py-1 text-xs font-medium"
                                            style={{
                                                background: professional.active
                                                    ? "rgba(34,197,94,0.12)"
                                                    : "rgba(148,163,184,0.15)",
                                                color: professional.active ? "#22C55E" : "#94A3B8",
                                            }}
                                        >
                                            {professional.active ? "Ativo" : "Inativo"}
                                        </span>
                                    </div>

                                    <h3 className="mt-4 text-lg font-semibold">
                                        {professional.name}
                                    </h3>

                                    <div
                                        className="mt-4 space-y-3 border-t pt-4"
                                        style={{ borderColor: "var(--dashboard-border)" }}
                                    >
                                        <div className="flex items-start gap-2 text-sm">
                                            <CalendarDays
                                                size={16}
                                                className="mt-0.5 shrink-0"
                                                style={{ color: "#737373" }}
                                            />
                                            <span>{getWorkingDays(professional) || "Sem dias configurados"}</span>
                                        </div>

                                        <div className="flex items-start gap-2 text-sm">
                                            <Clock3
                                                size={16}
                                                className="mt-0.5 shrink-0"
                                                style={{ color: "#737373" }}
                                            />
                                            <span>{getScheduleSummary(professional) || "Sem horários configurados"}</span>
                                        </div>

                                    </div>

                                    <div
                                        className="mt-5 flex gap-2 border-t pt-4"
                                        style={{ borderColor: "var(--dashboard-border)" }}
                                    >
                                        <button
                                            onClick={() => openEditProfessional(professional)}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:opacity-80"
                                            style={{
                                                borderColor: "var(--dashboard-border)",
                                                color: "var(--dashboard-text)",
                                            }}
                                        >
                                            <Pencil size={15} />
                                            Editar
                                        </button>

                                        <button
                                            onClick={() => toggleProfessional(professional.id)}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:opacity-80"
                                            style={{
                                                background: professional.active
                                                    ? "rgba(239,68,68,0.10)"
                                                    : "rgba(34,197,94,0.10)",
                                                color: professional.active ? "#EF4444" : "#22C55E",
                                            }}
                                        >
                                            <Power size={15} />
                                            {professional.active ? "Desativar" : "Ativar"}
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <p className="text-xs" style={{ color: "var(--dashboard-muted)" }}>
                    Os profissionais, serviços e horários são carregados e salvos no Supabase.
                </p>
            </div>

            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
                    style={{ background: "rgba(0,0,0,0.65)" }}
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !saving) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <section
                        className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border p-6 shadow-2xl"
                        style={{
                            background: "var(--dashboard-panel)",
                            borderColor: "var(--dashboard-border)",
                            color: "var(--dashboard-text)",
                        }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="professional-modal-title"
                    >
                        <div className="mb-6 flex items-start justify-between gap-4">
                            <div>
                                <p className="mb-2 text-sm" style={{ color: "#737373" }}>
                                    Equipe ThawBlack
                                </p>
                                <h2 id="professional-modal-title" className="text-xl font-bold">
                                    {editingId ? "Editar profissional" : "Novo profissional"}
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                disabled={saving}
                                aria-label="Fechar"
                                className="rounded-lg p-2 hover:opacity-70"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label="Nome completo">
                                    <input
                                        value={name}
                                        onChange={(event) => setName(event.target.value)}
                                        placeholder="Nome do profissional"
                                        className={inputClass}
                                        style={inputStyle}
                                        required
                                    />
                                </Field>

                                <Field label="Status">
                                    <select
                                        value={active ? "ativo" : "inativo"}
                                        onChange={(event) => setActive(event.target.value === "ativo")}
                                        className={inputClass}
                                        style={inputStyle}
                                    >
                                        <option value="ativo">Ativo</option>
                                        <option value="inativo">Inativo</option>
                                    </select>
                                </Field>
                            </div>

                            <div>
                                <p className="mb-3 text-sm font-medium">Horários por dia da semana</p>

                                <div className="space-y-3">
                                    {DAYS.map((day) => {
                                        const schedule = schedules[day.index];

                                        return (
                                            <div
                                                key={day.index}
                                                className="rounded-xl border p-3"
                                                style={{ borderColor: "var(--dashboard-border)" }}
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-3">
                                                    <label className="flex items-center gap-2 text-sm font-medium">
                                                        <input
                                                            type="checkbox"
                                                            checked={schedule.isOpen}
                                                            onChange={(event) =>
                                                                updateSchedule(day.index, {
                                                                    isOpen: event.target.checked,
                                                                })
                                                            }
                                                            className="accent-neutral-500"
                                                        />
                                                        {day.label}
                                                    </label>

                                                    {!schedule.isOpen && (
                                                        <span
                                                            className="text-xs"
                                                            style={{ color: "var(--dashboard-muted)" }}
                                                        >
                                                            Folga
                                                        </span>
                                                    )}
                                                </div>

                                                {schedule.isOpen && (
                                                    <div className="mt-3 grid grid-cols-2 gap-3">
                                                        <Field label="Abertura">
                                                            <input
                                                                type="time"
                                                                value={schedule.startTime}
                                                                onChange={(event) =>
                                                                    updateSchedule(day.index, {
                                                                        startTime: event.target.value,
                                                                    })
                                                                }
                                                                className={inputClass}
                                                                style={inputStyle}
                                                                required
                                                            />
                                                        </Field>

                                                        <Field label="Fechamento">
                                                            <input
                                                                type="time"
                                                                value={schedule.endTime}
                                                                onChange={(event) =>
                                                                    updateSchedule(day.index, {
                                                                        endTime: event.target.value,
                                                                    })
                                                                }
                                                                className={inputClass}
                                                                style={inputStyle}
                                                                required
                                                            />
                                                        </Field>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {error && (
                                <p
                                    className="rounded-lg p-3 text-sm"
                                    style={{
                                        background: "rgba(239,68,68,0.10)",
                                        color: "#EF4444",
                                    }}
                                >
                                    {error}
                                </p>
                            )}

                            <div
                                className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end"
                                style={{ borderColor: "var(--dashboard-border)" }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    disabled={saving}
                                    className="rounded-xl border px-5 py-3 text-sm"
                                    style={{ borderColor: "var(--dashboard-border)" }}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                                    style={{ background: "#3F3F46", color: "#FFFFFF" }}
                                >
                                    {saving
                                        ? "Salvando..."
                                        : editingId
                                            ? "Salvar alterações"
                                            : "Cadastrar profissional"}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </main>
    );
}

const inputClass = "w-full rounded-xl border px-4 py-3 text-sm outline-none";

const inputStyle: CSSProperties = {
    background: "var(--dashboard-bg)",
    color: "var(--dashboard-text)",
    borderColor: "var(--dashboard-border)",
};

function Field({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    return (
        <label className="block">
            <span className="mb-2 block text-sm font-medium">{label}</span>
            {children}
        </label>
    );
}

function StatCard({
    icon,
    label,
    value,
    description,
}: {
    icon: ReactNode;
    label: string;
    value: string | number;
    description: string;
}) {
    return (
        <article
            className="rounded-2xl border p-5"
            style={{
                background: "var(--dashboard-panel)",
                borderColor: "var(--dashboard-border)",
            }}
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm" style={{ color: "var(--dashboard-muted)" }}>
                        {label}
                    </p>
                    <p className="mt-2 text-2xl font-bold">{value}</p>
                    <p className="mt-1 text-xs" style={{ color: "var(--dashboard-muted)" }}>
                        {description}
                    </p>
                </div>

                <div
                    className="rounded-xl p-3"
                    style={{
                        background: "rgba(115,115,115,0.12)",
                        color: "#737373",
                    }}
                >
                    {icon}
                </div>
            </div>
        </article>
    );
}
