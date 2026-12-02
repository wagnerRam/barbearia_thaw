// "use client";

// import Image from "next/image";
// import Link from "next/link";
// import { useEffect, useState } from "react";
// import {
//   ArrowUpRight,
//   MapPin,
//   Menu,
//   Scissors,
//   Sparkles,
//   X,
//   Sun,
//   Moon,
// } from "lucide-react";

// const photos = [
//   ["letreiro-led-interno.jpg", "Painel de LED no interior da ThawBlack"],
//   ["ambiente-01.jpg", "Lavatório da barbearia"],
//   ["ambiente-02.jpg", "Espaço de atendimento"],
//   ["corte-01.jpg", "Detalhe de um corte"],
//   ["corte-02.jpg", "Acabamento de corte"],
//   ["corte-03.jpg", "Trabalho com máquina"],
//   ["barbeiro-01.jpg", "Barbeiro atendendo cliente"],
//   ["barbeiro-02.jpg", "Thaw realizando um atendimento"],
//   ["barbeiro-03.jpg", "Profissional em ação"],
//   ["barbeiro-04.jpg", "Detalhe do atendimento"],
//   ["barbeiro-05.jpg", "Barbeiro trabalhando"],
//   ["hero.jpg", "Interior da ThawBlack"],
// ];

// const services = [
//   ["01", "Corte", "Seu estilo, sua identidade."],
//   ["02", "Barba", "Acabamento alinhado nos detalhes."],
//   ["03", "Corte + Barba", "Experiência completa."],
// ];

// const address =
//   "R. Eugênio Gura, 18 - Americanópolis, São Paulo - SP, 04412-140";

// export default function LandingPage() {
//   const [menuOpen, setMenuOpen] = useState(false);
//   const [darkMode, setDarkMode] = useState(false);
//   const [themeLoaded, setThemeLoaded] = useState(false);

//   useEffect(() => {
//     const savedTheme = localStorage.getItem("thawblack-theme");
//     const isDark = savedTheme === "dark";

//     setDarkMode(isDark);
//     document.documentElement.dataset.theme = isDark ? "dark" : "light";
//     setThemeLoaded(true);
//   }, []);

//   function toggleTheme() {
//     const nextDarkMode = !darkMode;

//     setDarkMode(nextDarkMode);

//     document.documentElement.dataset.theme = nextDarkMode
//       ? "dark"
//       : "light";

//     localStorage.setItem(
//       "thawblack-theme",
//       nextDarkMode ? "dark" : "light"
//     );
//   }

//   function closeMenu() {
//     setMenuOpen(false);
//   }

//   const logo = darkMode
//     ? "/assets/home-logo-dark.png"
//     : "/assets/home-logo-light.png";

//   return (
//     <main
//       id="topo"
//       className="min-h-screen overflow-hidden bg-[var(--bg)] text-[var(--text)] transition-colors duration-300"
//     >
//       {/* CABEÇALHO */}
//       <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-xl">
//         <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-8">
//           <Link href="/" aria-label="Página inicial ThawBlack">
//             <Image
//               src={logo}
//               alt="ThawBlack Barbearia e Escola"
//               width={125}
//               height={65}
//               priority
//               className="h-14 w-auto object-contain"
//             />
//           </Link>

//           <nav className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] md:flex">
//             <a href="#sobre" className="transition hover:text-[var(--text)]">
//               A barbearia
//             </a>
//             <a href="#historia" className="transition hover:text-[var(--text)]">
//               Nossa história
//             </a>
//             <a href="#servicos" className="transition hover:text-[var(--text)]">
//               Serviços
//             </a>
//             <a href="#galeria" className="transition hover:text-[var(--text)]">
//               Galeria
//             </a>
//             <a
//               href="#localizacao"
//               className="transition hover:text-[var(--text)]"
//             >
//               Localização
//             </a>
//           </nav>

//           <div className="flex items-center gap-3">
//             <Link
//               href="/agendamento/servicos"
//               className="hidden items-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold shadow-sm transition hover:brightness-95 md:inline-flex"
//               style={{ backgroundColor: darkMode ? "#242426" : "#f8f6ef", color: darkMode ? "#f5f3ed" : "#44433e" }}
//             >
//               Agendar horário
//               <ArrowUpRight size={16} />
//             </Link>

//             <button
//               type="button"
//               onClick={toggleTheme}
//               aria-label="Alternar tema"
//               className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-white transition hover:bg-[var(--surface-hover)]"
//             >
//               {themeLoaded &&
//                 (darkMode ? <Sun size={19} /> : <Moon size={19} />)}
//             </button>

//             <button
//               type="button"
//               aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
//               onClick={() => setMenuOpen(!menuOpen)}
//               className="p-2 md:hidden"
//             >
//               {menuOpen ? <X size={23} /> : <Menu size={23} />}
//             </button>
//           </div>
//         </div>

//         {menuOpen && (
//           <nav className="flex flex-col gap-5 border-t border-[var(--border)] bg-[var(--bg)] px-6 py-6 text-sm font-semibold uppercase tracking-wider md:hidden">
//             <a href="#sobre" onClick={closeMenu}>A barbearia</a>
//             <a href="#historia" onClick={closeMenu}>Nossa história</a>
//             <a href="#servicos" onClick={closeMenu}>Serviços</a>
//             <a href="#galeria" onClick={closeMenu}>Galeria</a>
//             <a href="#localizacao" onClick={closeMenu}>Localização</a>
//             <Link
//               href="/agendamento/servicos"
//               onClick={closeMenu}
//               className="rounded-xl px-5 py-4 text-center font-semibold transition hover:brightness-95"
//               style={{ backgroundColor: darkMode ? "#242426" : "#f8f6ef", color: darkMode ? "#f5f3ed" : "#44433e" }}
//             >
//               Agendar horário
//             </Link>
//           </nav>
//         )}
//       </header>

//       {/* APRESENTAÇÃO */}
//       <section className="relative">
//         <div className="mx-auto grid min-h-[700px] max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:py-28">
//           <div>
//             <p className="mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">
//               <span className="h-px w-9 bg-[var(--text-muted)]" />
//               Barbearia & Escola
//             </p>

//             <h1 className={`max-w-3xl font-[var(--font-heading)] text-5xl leading-[1.08] tracking-tight sm:text-6xl md:text-7xl ${darkMode ? "text-[#f5f3ed]" : "text-[#44433E]"}`}>
//               Seu estilo.
//               <br />
//               Sua identidade.
//               <br />
//               Seu espaço.
//             </h1>

//             <p className="mt-8 max-w-xl text-base leading-8 text-[var(--text-muted)] md:text-lg">
//               Mais que um corte: atitude, identidade e conexão. Conheça a
//               experiência ThawBlack.
//             </p>

//             <div className="mt-10 flex flex-col gap-4 sm:flex-row">
//               <Link
//                 href="/agendamento/servicos"
//                 className="inline-flex items-center justify-center gap-3 rounded-xl px-7 py-4 text-sm font-semibold shadow-sm transition hover:brightness-110"
//                 style={{ backgroundColor: "#2b2b2e", color: "#ffffff" }}
//               >
//                 Agendar meu horário
//                 <ArrowUpRight size={18} />
//               </Link>

//               <a
//                 href="#galeria"
//                 className="inline-flex items-center justify-center rounded-xl border border-[var(--border-strong)] px-7 py-4 text-sm font-semibold transition hover:brightness-95"
//                 style={{
//                   backgroundColor: darkMode ? "#242426" : "#f8f6ef",
//                   color: darkMode ? "#f5f3ed" : "#44433e",
//                 }}
//               >
//                 Conhecer a barbearia
//               </a>
//             </div>

//             <div className="mt-14 flex flex-wrap gap-8 border-t border-[var(--border)] pt-7 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
//               <span className="flex items-center gap-2">
//                 <Scissors size={17} />
//                 Técnica e estilo
//               </span>
//               <span className="flex items-center gap-2">
//                 <Sparkles size={17} />
//                 Identidade própria
//               </span>
//             </div>
//           </div>

//           <div className="relative mx-auto w-full max-w-[480px]">
//             <div className="absolute -inset-3 rounded-2xl border border-[var(--border-strong)]" />

//             <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-[var(--bg-elevated)]">
//               <Image
//                 src="/images/barbeiro-02.jpg"
//                 alt="Thaw realizando um atendimento na ThawBlack"
//                 fill
//                 priority
//                 className="object-cover"
//                 sizes="(max-width: 768px) 100vw, 480px"
//               />

//               <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

//               <div className="absolute bottom-7 left-7 text-white">
//                 <p className="text-xs font-semibold uppercase tracking-[0.25em]">
//                   ThawBlack
//                 </p>
//                 <p className="mt-3 font-[var(--font-heading)] text-3xl">
//                   A sua quebrada.
//                   <br />
//                   O seu estilo.
//                 </p>
//               </div>
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* SOBRE */}
//       <section
//         id="sobre"
//         className="border-y border-[var(--border)] bg-[var(--bg-elevated)]"
//       >
//         <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-2 md:items-center md:px-8 md:py-28">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">
//               Muito além da régua
//             </p>
//             <h2 className={`mt-5 font-[var(--font-heading)] text-4xl leading-tight md:text-5xl ${darkMode ? "text-[#f5f3ed]" : "text-[#44433E]"}`}>
//               Um espaço feito de atitude.
//             </h2>
//           </div>
//           <p className="max-w-2xl text-base leading-8 text-[var(--text-muted)]">
//             A ThawBlack reúne barbearia, estilo e cultura urbana em um ambiente
//             pensado para você se sentir à vontade. Nosso compromisso é valorizar
//             sua identidade em cada detalhe, do atendimento ao resultado final.
//           </p>
//         </div>
//       </section>

//       {/* ENTREVISTA / FAVELAS POTÊNCIA */}
//       <section
//         id="historia"
//         className="border-b border-[var(--border)] bg-[var(--bg)]"
//       >
//         <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-[0.85fr_1.15fr] md:items-center md:px-8 md:py-28">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">
//               Favelas Potência
//             </p>
            
//             <h2 className="mt-5 font-[var(--font-heading)] text-4xl leading-tight md:text-5xl">
//               Nossa história também merece ser ouvida.
//             </h2>
//             <p className="mt-6 max-w-xl text-base leading-8 text-[var(--text-muted)]">
//               A ThawBlack também é feita de histórias, dedicação e pessoas que
//               fazem a diferença. Conheça um pouco dessa trajetória nesta
//               participação no programa Favelas Potência.
//             </p>
//             <a
//               href="https://www.instagram.com/reel/De_-iBzRtsq/"
//               target="_blank"
//               rel="noreferrer"
//               className={`mt-8 inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] px-6 py-4 text-xs font-semibold transition hover:bg-[var(--bg-elevated)] ${darkMode ? "text-[#f5f3ed]" : "text-[#44433E]"}`}
//             >
//               Assistir no Instagram
//               <ArrowUpRight size={16} />
//             </a>
//           </div>

//           <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--border)] bg-black shadow-[var(--shadow)]">
//             <video
//               className="aspect-video h-auto w-full"
//               controls
//               playsInline
//               preload="metadata"
//               aria-label="Entrevista da Thaw no programa Favelas Potência"
//             >
//               <source src="/videos/entrevista-thaw.mp4" type="video/mp4" />
//               Seu navegador não conseguiu reproduzir este vídeo.
//             </video>
//             <div className="px-4 py-3 text-xs text-white/75">
//               Participação da Thaw no Favelas Potência
//             </div>
//           </div>
//         </div>
//       </section>

//       {/* SERVIÇOS */}
//       <section
//         id="servicos"
//         className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28"
//       >
//         <div className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">
//               Escolha seu próximo visual
//             </p>
//             <h2 className={`mt-4 font-[var(--font-heading)] text-4xl md:text-5xl ${darkMode ? "text-[#f5f3ed]" : "text-[#44433E]"}`}>
//               Na cadeira, com propósito.
//             </h2>
//           </div>
//           <Link
//             href="/agendamento/servicos"
//             className={`inline-flex items-center gap-2 text-sm font-semibold transition hover:opacity-70 ${darkMode ? "text-[#f5f3ed]" : "text-[#44433E]"}`}
//           >
//             Ver horários
//             <ArrowUpRight size={17} />
//           </Link>
//         </div>

//         <div className="grid gap-4 md:grid-cols-3">
//           {services.map(([number, name, detail]) => (
//             <article
//               key={name}
//               className="group rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-7 transition hover:border-[var(--border-strong)] hover:shadow-[var(--shadow)]"
//             >
//               <span className="text-sm font-semibold text-[var(--text-muted)]">
//                 {number}
//               </span>
//               <Scissors className="my-9 text-[var(--text-muted)]" size={28} />
//               <h3 className={`font-[var(--font-heading)] text-2xl ${darkMode ? "text-[#f5f3ed]" : "text-[#44433E]"}`}>{name}</h3>
//               <p className="mt-3 text-sm text-[var(--text-muted)]">{detail}</p>
//               <Link
//                 href="/agendamento/servicos"
//                 className="mt-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider transition group-hover:opacity-60"
//               >
//                 Agendar
//                 <ArrowUpRight size={15} />
//               </Link>
//             </article>
//           ))}
//         </div>

//         <p className="mt-5 text-xs text-[var(--text-muted)]">
//           Serviços e valores disponíveis na etapa de agendamento.
//         </p>
//       </section>

//       {/* GALERIA */}
//       <section
//         id="galeria"
//         className="border-y border-[var(--border)] bg-[var(--bg-elevated)] py-20 md:py-28"
//       >
//         <div className="mx-auto max-w-7xl px-5 md:px-8">
//           <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">
//             O espaço por dentro
//           </p>
//           <h2 className="mb-10 mt-4 font-[var(--font-heading)] text-4xl md:text-5xl">
//             Conheça a ThawBlack.
//           </h2>

//           <div className="grid auto-rows-[210px] grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-3">
//             {photos.map(([file, alt]) => (
//               <div
//                 key={file}
//                 className="relative overflow-hidden rounded-lg bg-[var(--bg)]"
//               >
//                 <Image
//                   src={`/images/${file}`}
//                   alt={alt}
//                   fill
//                   sizes="(max-width: 768px) 50vw, 33vw"
//                   className="object-cover transition duration-700 hover:scale-105"
//                 />
//               </div>
//             ))}
//           </div>
//         </div>
//       </section>

//       {/* EQUIPE */}
//       <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-2 md:items-center md:px-8 md:py-28">
//         <div>
//           <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">
//             Quem faz acontecer
//           </p>
//           <h2 className={`mt-4 font-[var(--font-heading)] text-4xl leading-tight md:text-5xl ${darkMode ? "text-[#f5f3ed]" : "text-[#44433E]"}`}>
//             Mão firme.
//             <br />
//             Visão própria.
//           </h2>
//         </div>
//         <div className="border-l-2 border-[var(--border-strong)] pl-7">
//           <p className="font-[var(--font-heading)] text-2xl">Nossa equipe</p>
//           <p className="mt-3 max-w-lg leading-7 text-[var(--text-muted)]">
//             Profissionais que vivem a cultura e respeitam seu estilo.
//           </p>
//           <p className="mt-5 text-xs uppercase tracking-wider text-[var(--text-muted)]">
//             Conheça os profissionais e escolha o seu na hora de agendar.
//           </p>
//         </div>
//       </section>

//       {/* LOCALIZAÇÃO */}
//       <section
//         id="localizacao"
//         className="border-y border-[var(--border)] bg-[var(--bg-elevated)]"
//       >
//         <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-2 md:px-8 md:py-24">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">
//               Cola com a gente
//             </p>
//             <h2 className="mt-4 font-[var(--font-heading)] text-4xl md:text-5xl">
//               Encontre a ThawBlack.
//             </h2>
//             <p className="mt-7 flex items-start gap-3 leading-7 text-[var(--text-muted)]">
//               <MapPin className="mt-1 shrink-0 text-red-600" />
//               {address}
//             </p>
//             <a
//               href="https://www.google.com/maps/search/?api=1&query=R.%20Eug%C3%AAnio%20Gura%2C%2018%20-%20American%C3%B3polis%2C%20S%C3%A3o%20Paulo%20-%20SP%2C%2004412-140"
//               target="_blank"
//               rel="noreferrer"
//               className="mt-8 inline-flex items-center gap-2 rounded-xl px-6 py-4 text-xs font-semibold transition hover:brightness-95"
//               style={{ backgroundColor: darkMode ? "#242426" : "#f8f6ef", color: darkMode ? "#f5f3ed" : "#44433e" }}
//             >
//               Como chegar
//               <ArrowUpRight size={16} />
//             </a>
//           </div>

//           <div className="min-h-[320px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
//             <iframe
//               title="Localização da ThawBlack"
//               src="https://maps.google.com/maps?q=R.%20Eug%C3%AAnio%20Gura%2C%2018%20-%20American%C3%B3polis%2C%20S%C3%A3o%20Paulo%20-%20SP%2C%2004412-140&output=embed"
//               width="100%"
//               height="100%"
//               className="min-h-[320px]"
//               loading="lazy"
//             />
//           </div>
//         </div>
//       </section>

//       {/* CHAMADA FINAL */}
//       <section className="px-5 py-20 text-center md:py-28">
//         <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">
//           Seu próximo visual começa aqui
//         </p>
//         <h2 className={`mx-auto mt-5 max-w-4xl font-[var(--font-heading)] text-4xl leading-tight md:text-6xl ${darkMode ? "text-[#f5f3ed]" : "text-[#44433E]"}`}>
//           Não deixa pra depois.
//           <br />
//           Marca seu horário.
//         </h2>
//         <Link
//           href="/agendamento/servicos"
//           className="mt-9 inline-flex items-center gap-3 rounded-xl px-8 py-5 text-sm font-semibold shadow-sm transition hover:brightness-95"
//           style={{ backgroundColor: darkMode ? "#242426" : "#f8f6ef", color: darkMode ? "#f5f3ed" : "#44433e" }}
//         >
//           Agendar na ThawBlack
//           <ArrowUpRight size={18} />
//         </Link>
//       </section>

//       {/* RODAPÉ */}
//       <footer className="border-t border-[var(--border)] px-5 py-8">
//         <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
//           <Image
//             src={logo}
//             alt="ThawBlack"
//             width={110}
//             height={55}
//             className="h-12 w-auto object-contain"
//           />
//           <p className="text-xs text-[var(--text-muted)]">
//             Barbearia & Escola · São Paulo - SP
//           </p>
//           <a
//             href="#topo"
//             onClick={(event) => {
//               event.preventDefault();
//               window.scrollTo({ top: 0, behavior: "smooth" });
//             }}
//             className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] transition hover:text-[var(--text)]"
//           >
//             Voltar ao topo ↑
//           </a>
//         </div>
//       </footer>
//     </main>
//   );
// }
