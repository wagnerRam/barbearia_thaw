"use client";

import { useMemo, useState } from "react";

type CalendarAppointment = {
  id: string;
  customer: string;
  service: string;
  professional: string;
  professionalId: string;
  date: string;
  time: string;
  endTime: string;
  status: string;
};

type Professional = { id: string; name: string };

type Props = {
  appointments: CalendarAppointment[];
  professionals: Professional[];
  onShowList: () => void;
};

function dateKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function labelDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    ...options,
  }).format(new Date(`${value}T12:00:00`));
}

function todayKey() {
  return dateKey(new Date());
}

export default function AppointmentsCalendar({
  appointments,
  professionals,
  onShowList,
}: Props) {
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [view, setView] = useState<"Semana" | "Dia">("Semana");
  const [professionalFilter, setProfessionalFilter] = useState("Todos");
  const [selectedAppointment, setSelectedAppointment] = useState<CalendarAppointment | null>(null);

  const days = useMemo(() => {
    const selected = new Date(`${selectedDate}T12:00:00`);
    if (view === "Dia") {
      return [{
        key: selectedDate,
        weekday: labelDate(selectedDate, { weekday: "short" }),
        day: labelDate(selectedDate, { day: "2-digit" }),
      }];
    }
    selected.setDate(selected.getDate() - ((selected.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(selected);
      date.setDate(selected.getDate() + index);
      const key = dateKey(date);
      return {
        key,
        weekday: labelDate(key, { weekday: "short" }),
        day: labelDate(key, { day: "2-digit" }),
      };
    });
  }, [selectedDate, view]);

  const heading = useMemo(() => {
    if (view === "Dia") {
      return labelDate(selectedDate, { day: "numeric", month: "long", year: "numeric" });
    }
    const first = days[0]?.key ?? selectedDate;
    const last = days[6]?.key ?? selectedDate;
    return `${labelDate(first, { day: "numeric", month: "short" })} – ${labelDate(last, { day: "numeric", month: "short", year: "numeric" })}`;
  }, [days, selectedDate, view]);

  function movePeriod(direction: number) {
    const next = new Date(`${selectedDate}T12:00:00`);
    next.setDate(next.getDate() + direction * (view === "Semana" ? 7 : 1));
    setSelectedDate(dateKey(next));
  }

  return (
    <section className="panel calendar-panel">
      <style jsx global>{`
        .calendar-panel { margin-bottom: 20px; overflow: hidden; }
        .calendar-toolbar {
          display: flex; align-items: center; justify-content: space-between;
          gap: 12px; flex-wrap: wrap; padding: 16px 18px;
          border-bottom: 1px solid var(--dashboard-border, #3b3b3f);
        }
        .calendar-toolbar-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .calendar-heading { min-width: 190px; font-size: 17px; font-weight: 700; text-transform: capitalize; }
        .calendar-panel button, .calendar-panel select { font: inherit; }
        .calendar-panel button { cursor: pointer; }
        .calendar-control {
          border: 1px solid var(--dashboard-border, #3b3b3f); border-radius: 8px;
          padding: 8px 10px; background: transparent; color: var(--dashboard-text, #f1eee3);
          font-size: 13px;
        }
        .calendar-control.active { background: var(--dashboard-text, #f1eee3); color: var(--dashboard-bg, #0a0a0a); }
        .calendar-scroll { overflow-x: auto; }
        .calendar-grid { display: grid; min-width: 980px; grid-template-rows: 58px 720px; }
        .calendar-day-heading {
          border: 0; border-right: 1px solid var(--dashboard-border, #3b3b3f);
          border-bottom: 1px solid var(--dashboard-border, #3b3b3f);
          display: flex; flex-direction: column; justify-content: center;
          align-items: center; gap: 3px; text-transform: capitalize;
          background: transparent; color: var(--dashboard-text, #f1eee3);
        }
        .calendar-day-heading strong { font-size: 17px; }
        .calendar-day-heading span { color: var(--dashboard-muted, #999); font-size: 11px; font-weight: 700; }
        .calendar-day-heading.today { background: color-mix(in srgb, var(--dashboard-text, #fff) 7%, transparent); }
        .calendar-time-labels {
          display: grid; grid-template-rows: repeat(12, 60px);
          border-right: 1px solid var(--dashboard-border, #3b3b3f);
        }
        .calendar-time-labels span { color: var(--dashboard-muted, #999); font-size: 11px; text-align: right; padding: 0 9px; transform: translateY(-7px); }
        .calendar-day-column {
          position: relative; height: 720px; min-width: 0;
          border-right: 1px solid var(--dashboard-border, #3b3b3f);
          background-image: repeating-linear-gradient(
            to bottom, transparent 0, transparent 59px,
            var(--dashboard-border, #3b3b3f) 59px, var(--dashboard-border, #3b3b3f) 60px
          );
        }
        .calendar-event {
          position: absolute; z-index: 1; overflow: hidden;
          border: 0; border-left: 3px solid currentColor; border-radius: 5px;
          padding: 5px 6px; text-align: left; display: flex; flex-direction: column;
          gap: 2px; font-size: 11px; line-height: 1.25;
        }
        .calendar-event strong, .calendar-event span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .calendar-event.professional-a { color: #bfdbfe; background: rgba(30, 90, 160, .82); }
        .calendar-event.professional-b { color: #bbf7d0; background: rgba(22, 101, 52, .82); }
        .calendar-event.completed { opacity: .58; filter: saturate(.65); }
        .calendar-event.cancelled { opacity: .38; text-decoration: line-through; }
        .calendar-legend {
          display: flex; flex-wrap: wrap; gap: 14px; padding: 12px 18px;
          border-top: 1px solid var(--dashboard-border, #3b3b3f);
          color: var(--dashboard-muted, #999); font-size: 12px;
        }
        .calendar-legend-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 5px; }
        .calendar-mobile-only { display: none; }
        @media (max-width: 700px) {
          .calendar-toolbar { padding: 12px; gap: 10px; }
          .calendar-toolbar-group { width: 100%; gap: 6px; }
          .calendar-toolbar-group:first-child { display: grid; grid-template-columns: auto auto auto 1fr; }
          .calendar-toolbar-group:nth-child(2) { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .calendar-heading { min-width: 0; font-size: 14px; text-align: right; }
          .calendar-control { padding: 9px 8px; font-size: 12px; min-height: 38px; }
          .calendar-scroll { display: none; }
          .calendar-mobile-only { display: block; padding: 12px; }
          .calendar-mobile-days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; margin-bottom: 14px; }
          .calendar-mobile-day {
            min-width: 0; border: 1px solid var(--dashboard-border, #3b3b3f);
            border-radius: 9px; padding: 7px 1px; background: transparent;
            color: var(--dashboard-text, #f1eee3); display: flex;
            flex-direction: column; align-items: center; gap: 5px;
          }
          .calendar-mobile-day span { font-size: 10px; color: var(--dashboard-muted, #999); text-transform: capitalize; }
          .calendar-mobile-day strong { font-size: 14px; }
          .calendar-mobile-day.selected { background: var(--dashboard-text, #f1eee3); color: var(--dashboard-bg, #0a0a0a); border-color: var(--dashboard-text, #f1eee3); }
          .calendar-mobile-day.selected span { color: inherit; opacity: .7; }
          .calendar-mobile-summary { font-size: 12px; color: var(--dashboard-muted, #999); margin: 0 0 10px; }
          .calendar-mobile-list { display: grid; gap: 8px; }
          .calendar-mobile-event {
            width: 100%; min-width: 0; text-align: left; display: grid;
            grid-template-columns: 52px minmax(0, 1fr); gap: 10px;
            padding: 11px; border-radius: 10px;
            border: 1px solid var(--dashboard-border, #3b3b3f);
            background: var(--dashboard-panel, #171716); color: var(--dashboard-text, #f1eee3);
          }
          .calendar-mobile-event-time { font-size: 13px; font-weight: 700; padding-top: 2px; }
          .calendar-mobile-event-content { min-width: 0; display: grid; gap: 3px; }
          .calendar-mobile-event-content strong { overflow-wrap: anywhere; font-size: 13px; }
          .calendar-mobile-event-content span { color: var(--dashboard-muted, #999); font-size: 11px; overflow-wrap: anywhere; }
          .calendar-mobile-event.professional-a { border-left: 4px solid #3b82f6; }
          .calendar-mobile-event.professional-b { border-left: 4px solid #22c55e; }
          .calendar-mobile-event.completed { opacity: .62; }
          .calendar-mobile-empty { text-align: center; padding: 24px 12px; color: var(--dashboard-muted, #999); font-size: 13px; border: 1px dashed var(--dashboard-border, #3b3b3f); border-radius: 10px; }
          .calendar-legend { padding: 10px 12px; gap: 8px 12px; font-size: 11px; }
        }

      `}</style>

      <div className="calendar-toolbar">
        <div className="calendar-toolbar-group">
          <button type="button" className="calendar-control" onClick={() => setSelectedDate(todayKey())}>Hoje</button>
          <button type="button" className="calendar-control" aria-label="Período anterior" onClick={() => movePeriod(-1)}>‹</button>
          <button type="button" className="calendar-control" aria-label="Próximo período" onClick={() => movePeriod(1)}>›</button>
          <strong className="calendar-heading">{heading}</strong>
        </div>
        <div className="calendar-toolbar-group">
          {professionals.map((person) => (
            <button
              type="button"
              key={person.id}
              className={`calendar-control ${professionalFilter === person.id ? "active" : ""}`}
              onClick={() => setProfessionalFilter(person.id)}
              aria-pressed={professionalFilter === person.id}
            >
              Calendário {person.name}
            </button>
          ))}
          <button type="button" className={`calendar-control ${view === "Dia" ? "active" : ""}`} onClick={() => setView("Dia")}>Dia</button>
          <button type="button" className={`calendar-control ${view === "Semana" ? "active" : ""}`} onClick={() => setView("Semana")}>Semana</button>
          <button type="button" className="calendar-control" onClick={onShowList}>Ver lista</button>
        </div>
      </div>

      <div className="calendar-scroll">
        <div className="calendar-grid" style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(130px, 1fr))` }}>
          <div className="calendar-day-heading"><span>HORÁRIO</span></div>
          {days.map((day) => (
            <button type="button" key={day.key} className={`calendar-day-heading ${day.key === todayKey() ? "today" : ""}`} onClick={() => { setSelectedDate(day.key); setView("Dia"); }}>
              <span>{day.weekday}</span><strong>{day.day}</strong>
            </button>
          ))}
          <div className="calendar-time-labels">
            {Array.from({ length: 12 }, (_, hour) => <span key={hour}>{String(hour + 8).padStart(2, "0")}:00</span>)}
          </div>
          {days.map((day) => {
            const dayAppointments = appointments.filter((appointment) =>
              appointment.date === day.key &&
              (professionalFilter === "Todos" || appointment.professionalId === professionalFilter)
            );
            return (
              <div className="calendar-day-column" key={day.key}>
                {dayAppointments.map((appointment) => {
                  const [startHour, startMinute] = appointment.time.split(":").map(Number);
                  const [endHour, endMinute] = appointment.endTime.split(":").map(Number);
                  const top = Math.max(0, (startHour - 8) * 60 + startMinute);
                  const duration = Math.max(30, endHour * 60 + endMinute - startHour * 60 - startMinute);
                  const personIndex = Math.max(0, professionals.findIndex((person) => person.id === appointment.professionalId));
                  const split = professionals.length > 1;
                  const left = split ? (personIndex % 2) * 50 + 3 : 3;
                  const width = split ? "calc(50% - 6px)" : "calc(100% - 6px)";
                  const statusClass = appointment.status === "Concluído" ? "completed" : appointment.status === "Cancelado" ? "cancelled" : "";
                  return (
                    <button
                      type="button"
                      key={appointment.id}
                      className={`calendar-event ${personIndex % 2 === 0 ? "professional-a" : "professional-b"} ${statusClass}`}
                      style={{ top: `${top}px`, height: `${Math.max(26, Math.min(duration, 720 - top))}px`, left: `${left}%`, width }}
                      title={`${appointment.time} · ${appointment.customer} · ${appointment.professional} · ${appointment.service}`}
                      onClick={() => setSelectedAppointment(appointment)}
                    >
                      <strong>{appointment.time} · {appointment.customer}</strong>
                      <span>{appointment.service}</span>
                      <span>{appointment.professional}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="calendar-mobile-only">
        <div className="calendar-mobile-days">
          {days.map((day) => (
            <button
              type="button"
              key={day.key}
              className={`calendar-mobile-day ${selectedDate === day.key ? "selected" : ""}`}
              onClick={() => setSelectedDate(day.key)}
              aria-pressed={selectedDate === day.key}
            >
              <span>{day.weekday}</span>
              <strong>{day.day}</strong>
            </button>
          ))}
        </div>
        {(() => {
          const dayAppointments = appointments
            .filter((appointment) =>
              appointment.date === selectedDate &&
              (professionalFilter === "Todos" || appointment.professionalId === professionalFilter)
            )
            .sort((a, b) => a.time.localeCompare(b.time));
          return (
            <>
              <p className="calendar-mobile-summary">
                {labelDate(selectedDate, { weekday: "long", day: "numeric", month: "long" })} · {dayAppointments.length} agendamento(s)
              </p>
              {dayAppointments.length ? (
                <div className="calendar-mobile-list">
                  {dayAppointments.map((appointment) => {
                    const personIndex = Math.max(0, professionals.findIndex((person) => person.id === appointment.professionalId));
                    const statusClass = appointment.status === "Concluído" ? "completed" : "";
                    return (
                      <button
                        type="button"
                        key={appointment.id}
                        className={`calendar-mobile-event ${personIndex % 2 === 0 ? "professional-a" : "professional-b"} ${statusClass}`}
                        onClick={() => setSelectedAppointment(appointment)}
                      >
                        <span className="calendar-mobile-event-time">{appointment.time}</span>
                        <span className="calendar-mobile-event-content">
                          <strong>{appointment.customer}</strong>
                          <span>{appointment.service}</span>
                          <span>{appointment.professional} · até {appointment.endTime}</span>
                          <span>{appointment.status}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="calendar-mobile-empty">Nenhum agendamento para este dia.</div>
              )}
            </>
          );
        })()}
      </div>

      <div className="calendar-legend">
        {professionals.map((person, index) => <span key={person.id}><i className="calendar-legend-dot" style={{ background: index % 2 === 0 ? "#3b82f6" : "#22c55e" }} />{person.name}</span>)}
        <span>Agenda conjunta · horários de funcionamento: terça a sábado, 08h às 20h.</span>
      </div>

      {selectedAppointment && (
        <div className="calendar-detail-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedAppointment(null);
        }}>
          <section className="calendar-detail-modal" role="dialog" aria-modal="true" aria-labelledby="calendar-appointment-title">
            <h2 id="calendar-appointment-title">{selectedAppointment.customer}</h2>
            <p><strong>Horário:</strong> {selectedAppointment.time}–{selectedAppointment.endTime}</p>
            <p><strong>Profissional:</strong> {selectedAppointment.professional}</p>
            <p><strong>Serviço:</strong> {selectedAppointment.service}</p>
            <p><strong>Status:</strong> {selectedAppointment.status}</p>
            <button type="button" className="calendar-control active" onClick={() => setSelectedAppointment(null)}>Fechar</button>
          </section>
        </div>
      )}
      <style jsx global>{`
        .calendar-detail-backdrop { position: fixed; inset: 0; z-index: 1100; display: grid; place-items: center; padding: 18px; background: rgba(0,0,0,.72); }
        .calendar-detail-modal { width: min(100%, 420px); padding: 24px; border: 1px solid var(--dashboard-border, #3b3b3f); border-radius: 14px; background: var(--dashboard-panel, #171716); color: var(--dashboard-text, #f1eee3); }
        .calendar-detail-modal h2 { margin: 0 0 16px; }
        .calendar-detail-modal p { margin: 10px 0; font-size: 14px; }
      `}</style>
    </section>
  );
}
