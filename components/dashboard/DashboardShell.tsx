
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";

const labels: Record<string, string> = {
  clientes: "Clientes",
  servicos: "Serviços",
  agendamentos: "Agendamentos",
  profissionais: "Profissionais",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  configuracoes: "Configurações",
};

export default function DashboardShell({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  const [lightMode, setLightMode] = useState(false);
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("thawblack-theme");
    setLightMode(savedTheme === "light");
    setThemeLoaded(true);
  }, []);

  useEffect(() => {
    if (!themeLoaded) return;

    localStorage.setItem(
      "thawblack-theme",
      lightMode ? "light" : "dark"
    );
  }, [lightMode, themeLoaded]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileMenuOpen]);

  const lastSegment =
    pathname.split("/").filter(Boolean).at(-1) ?? "dashboard";

  const activeItem =
    lastSegment === "dashboard"
      ? "Dashboard"
      : labels[lastSegment] ?? "Dashboard";

  return (
    <div
      className={`dashboard-admin min-h-screen min-w-0 transition-colors duration-200 ${
        lightMode
          ? "[--dashboard-bg:#F1EEE3] [--dashboard-panel:#FFFFFF] [--dashboard-text:#171716] [--dashboard-border:#D8D3C7] [--dashboard-muted:#E9E5DC] [--dashboard-hover:#E9E5DC]"
          : "[--dashboard-bg:#0A0A0A] [--dashboard-panel:#171716] [--dashboard-text:#F1EEE3] [--dashboard-border:#3B3B3F] [--dashboard-muted:#2B2B2E] [--dashboard-hover:#2B2B2E]"
      } bg-[var(--dashboard-bg)] text-[var(--dashboard-text)]`}
    >
      {/* Menu desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <DashboardSidebar
          activeItem={activeItem}
          lightMode={lightMode}
        />
      </aside>

      {/* Menu mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 h-full w-full bg-black/60"
          />

          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            <DashboardSidebar
              activeItem={activeItem}
              lightMode={lightMode}
              mobile
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="min-h-screen min-w-0 lg:ml-64">
        <DashboardHeader
          lightMode={lightMode}
          onToggleTheme={() =>
            setLightMode((current) => !current)
          }
          onOpenMenu={() => setMobileMenuOpen(true)}
        />

        <main className="min-w-0 w-full">{children}</main>
      </div>
    </div>
  );
}
