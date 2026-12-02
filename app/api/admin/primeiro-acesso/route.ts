
import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let supabaseAdmin: SupabaseClient<any> | null = null;
  let registrationClaimed = false;
  let createdUserId: string | null = null;

  async function releaseClaim() {
    if (!supabaseAdmin || !registrationClaimed) return;

    const { error } = await supabaseAdmin
      .from("admin_registration_control")
      .update({ claimed: false })
      .eq("id", true)
      .eq("claimed", true);

    if (error) {
      console.error("Erro ao liberar vaga:", error);
    } else {
      registrationClaimed = false;
    }
  }

  try {
    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      console.error("Configuração do Supabase incompleta.");

      return NextResponse.json(
        { error: "Configuração do servidor incompleta." },
        { status: 500 }
      );
    }

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Preencha todos os campos." },
        { status: 400 }
      );
    }

    if (name.length > 120) {
      return NextResponse.json(
        { error: "O nome deve ter no máximo 120 caracteres." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Informe um e-mail válido." },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 72) {
      return NextResponse.json(
        { error: "A senha deve ter entre 8 e 72 caracteres." },
        { status: 400 }
      );
    }

    supabaseAdmin = createClient<any>(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Reserva a única vaga adicional de administrador.
    const { data: claimed, error: claimError } =
      await supabaseAdmin.rpc("claim_second_admin_registration");

    if (claimError) {
      console.error("Erro ao reservar vaga:", claimError);

      return NextResponse.json(
        { error: "Não foi possível verificar a disponibilidade do cadastro." },
        { status: 500 }
      );
    }

    if (claimed !== true) {
      return NextResponse.json(
        {
          error: "O primeiro acesso já foi utilizado ou não está disponível.",
        },
        { status: 403 }
      );
    }

    registrationClaimed = true;

    // Cria o usuário no Supabase Auth.
    const { data: createdUser, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name },
      });

    if (createError || !createdUser.user) {
      await releaseClaim();

      return NextResponse.json(
        {
          error: createError?.message ?? "Não foi possível criar a conta.",
        },
        { status: 400 }
      );
    }

    createdUserId = createdUser.user.id;

    // Registra o usuário como administrador.
    const { error: insertError } = await supabaseAdmin
      .from("admin_users")
      .insert({
        id: createdUser.user.id,
        name,
      });

    if (insertError) {
      console.error("Erro ao cadastrar administrador:", insertError);

      const { error: deleteError } =
        await supabaseAdmin.auth.admin.deleteUser(createdUser.user.id);

      if (!deleteError) {
        createdUserId = null;
        await releaseClaim();
      } else {
        console.error("Erro ao remover usuário Auth:", deleteError);
      }

      return NextResponse.json(
        {
          error: "Não foi possível concluir o cadastro administrativo.",
        },
        { status: 500 }
      );
    }

    // Cadastro concluído: mantém a vaga consumida.
    createdUserId = null;
    registrationClaimed = false;

    return NextResponse.json(
      { message: "Conta administrativa criada com sucesso." },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro no primeiro acesso:", error);

    if (supabaseAdmin && createdUserId) {
      const { error: deleteError } =
        await supabaseAdmin.auth.admin.deleteUser(createdUserId);

      if (deleteError) {
        console.error("Erro ao limpar usuário criado:", deleteError);
      } else {
        createdUserId = null;
      }
    }

    if (!createdUserId) {
      await releaseClaim();
    }

    return NextResponse.json(
      { error: "Ocorreu um erro inesperado no cadastro." },
      { status: 500 }
    );
  }
}
