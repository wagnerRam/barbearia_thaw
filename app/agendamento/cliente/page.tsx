"use client";

import { useEffect, useState } from "react";

function onlyDigits(value: string) {
  let digits = value.replace(/\D/g, "");

  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    digits = digits.slice(2);
  }

  return digits;
}

function formatPhone(value: string) {
  const digits = onlyDigits(value);

  if (digits.length === 11) {
    return digits.replace(/^(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3");
  }

  if (digits.length === 10) {
    return digits.replace(/^(\d{2})(\d{4})(\d{4})$/, "($1) $2-$3");
  }

  return value;
}

export default function ClientePage() {
  const [darkMode, setDarkMode] = useState(false);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");

  const [existingClient, setExistingClient] = useState(false);
  const [checkedPhone, setCheckedPhone] = useState("");
  const [checkingPhone, setCheckingPhone] = useState(false);
  const [phoneMessage, setPhoneMessage] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const isDark = localStorage.getItem("thawblack-theme") === "dark";

    setDarkMode(isDark);
    document.documentElement.dataset.theme = isDark ? "dark" : "light";

    // Recupera os dados digitados anteriormente durante este agendamento.
    const nomeSalvo = sessionStorage.getItem("thawblack-cliente-nome") ?? "";
    const telefoneSalvo = sessionStorage.getItem("thawblack-cliente-telefone") ?? "";
    const emailSalvo = sessionStorage.getItem("thawblack-cliente-email") ?? "";

    setNome(nomeSalvo);
    setTelefone(telefoneSalvo);
    setEmail(emailSalvo);

    // Revalida o telefone para restaurar o estado de cliente existente/novo.
    const telefoneDigits = onlyDigits(telefoneSalvo);
    if (telefoneDigits.length === 10 || telefoneDigits.length === 11) {
      void identificarCliente(telefoneSalvo).catch(() => undefined);
    } else {
      setExistingClient(false);
      setCheckedPhone("");
    }
  }, []);

  function toggleTheme() {
    const next = !darkMode;

    setDarkMode(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("thawblack-theme", next ? "dark" : "light");
  }

  async function identificarCliente(phoneValue: string): Promise<boolean> {
    const phoneDigits = onlyDigits(phoneValue);

    setPhoneError("");
    setPhoneMessage("");
    setExistingClient(false);
    setCheckedPhone("");

    if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
      setPhoneError("Informe um telefone válido com DDD para continuar.");
      return false;
    }

    setCheckingPhone(true);

    try {
      const response = await fetch("/api/clientes/identificar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneDigits }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Não foi possível consultar o cadastro.");
      }

      setCheckedPhone(phoneDigits);

      const found = result.found === true;
      setExistingClient(found);

      if (found) {
        setPhoneMessage(
          "Este telefone já possui cadastro. Informe seu nome para continuar; os dados originais serão preservados."
        );
        return true;
      }

      setPhoneMessage(
        "Não encontramos cadastro com esse telefone. Preencha seus dados para criar seu cadastro."
      );

      return false;
    } catch (error) {
      setCheckedPhone("");
      setPhoneError(
        error instanceof Error
          ? error.message
          : "Erro ao consultar o cadastro. Tente novamente."
      );
      throw error;
    } finally {
      setCheckingPhone(false);
    }
  }

  async function continuar() {
    if (submitting || checkingPhone) return;

    setPhoneError("");

    const phoneDigits = onlyDigits(telefone);

    if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
      setPhoneError("Informe um telefone válido com DDD para continuar.");
      return;
    }

    setSubmitting(true);

    try {
      // Reutiliza a consulta feita ao sair do campo.
      let clientExists = existingClient;

      if (checkedPhone !== phoneDigits) {
        clientExists = await identificarCliente(telefone);
      }

      const nomeFinal = nome.trim();
      const telefoneFinal = formatPhone(telefone);
      const emailFinal = email.trim();

      // O SQL exige nome, mas não altera os dados de clientes existentes.
      if (!nomeFinal || nomeFinal.length < 2 || !telefoneFinal) {
        alert("Informe seu nome e confira o telefone antes de continuar.");
        return;
      }

      // Clientes novos precisam informar e-mail; existentes podem deixá-lo vazio.
      if (!clientExists && !emailFinal) {
        alert("Preencha seu e-mail para criar seu cadastro.");
        return;
      }

      if (
        emailFinal &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailFinal)
      ) {
        alert("Informe um e-mail válido.");
        return;
      }

      sessionStorage.setItem("thawblack-cliente-nome", nomeFinal);
      sessionStorage.setItem("thawblack-cliente-telefone", telefoneFinal);
      sessionStorage.setItem("thawblack-cliente-email", emailFinal);

      window.location.href = "/agendamento/confirmacao";
    } catch (error) {
      setPhoneError(
        error instanceof Error
          ? error.message
          : "Não foi possível validar seus dados."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="app-shell client-page">
      <section className="app-frame client-frame">
        <header className="services-header">
          <button
            className="back-button"
            type="button"
            onClick={() => {
              window.location.href = "/agendamento/observacoes";
            }}
            aria-label="Voltar para observações"
          >
            ‹
          </button>

          <a href="/" className="services-brand">
            <img
              src={
                darkMode
                  ? "/assets/home-logo-dark.png"
                  : "/assets/home-logo-light.png"
              }
              alt="ThawBlack — Barbearia & Escola"
            />
          </a>

          <button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar tema"
          >
            {darkMode ? "☀" : "☾"}
          </button>
        </header>

        <section className="client-page-content">
          <div className="client-page-heading">
            <span className="client-page-eyebrow">
              THAWBLACK · BARBEARIA & ESCOLA
            </span>

            <h1>Seus dados</h1>

            <p className="client-page-subtitle">
              Informe seu telefone para identificarmos seu cadastro ou registrar
              seus dados pela primeira vez.
            </p>
          </div>

          <div className="client-form">
            <div className="client-form-intro">
              <h2>Informações de contato</h2>
              <p>Preencha seus dados para continuar.</p>
            </div>

            <label htmlFor="telefoneCliente">Telefone / WhatsApp</label>
            <input
              id="telefoneCliente"
              type="tel"
              autoComplete="tel"
              placeholder="(11) 99999-9999"
              value={telefone}
              onChange={(event) => {
                setTelefone(event.target.value);
                setExistingClient(false);
                setCheckedPhone("");
                setNome("");
                setEmail("");
                setPhoneMessage("");
                setPhoneError("");
              }}
              onBlur={() => {
                const digits = onlyDigits(telefone);

                if (digits.length === 10 || digits.length === 11) {
                  void identificarCliente(telefone).catch(() => undefined);
                }
              }}
              maxLength={20}
              required
            />

            {checkingPhone && (
              <p className="client-page-privacy">Consultando cadastro...</p>
            )}

            {phoneMessage && (
              <p className="client-page-privacy" role="status">
                {phoneMessage}
              </p>
            )}

            {phoneError && (
              <p role="alert" style={{ color: "#e57373", marginTop: "8px" }}>
                {phoneError}
              </p>
            )}

            <label htmlFor="nomeCliente">Nome completo</label>
            <input
              id="nomeCliente"
              type="text"
              autoComplete="name"
              placeholder="Digite seu nome completo"
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              maxLength={120}
              readOnly={false}
              required
            />

            <label htmlFor="emailCliente">E-mail</label>
            <input
              id="emailCliente"
              type="email"
              autoComplete="email"
              placeholder="voce@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              readOnly={false}
              required={!existingClient}
            />

            {existingClient && (
              <p className="client-page-privacy">
                Este telefone já está cadastrado. O nome informado será usado
                apenas nesta solicitação; o cadastro original não será alterado.
              </p>
            )}

            <p className="client-page-privacy">
              Seus dados serão associados às informações do agendamento.
            </p>

            <button
              type="button"
              className="btn-primary client-page-continue"
              onClick={continuar}
              disabled={submitting || checkingPhone}
            >
              {submitting
                ? "Verificando dados..."
                : "Continuar para confirmação →"}
            </button>
          </div>
        </section>
      </section>
    </main>
  );
}
