
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

function normalizePhone(value: string) {
  let digits = value.replace(/\D/g, "");

  if (
    (digits.length === 12 || digits.length === 13) &&
    digits.startsWith("55")
  ) {
    digits = digits.slice(2);
  }

  return digits;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const phone = normalizePhone(String(body.phone || ""));

    if (phone.length !== 10 && phone.length !== 11) {
      return NextResponse.json(
        { error: "Informe um telefone válido com DDD." },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
      "lookup_public_client_by_phone",
      { p_phone: phone }
    );

    if (error) {
      console.error("Erro ao identificar cliente:", error);

      return NextResponse.json(
        { error: "Não foi possível consultar o cadastro. Tente novamente." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      found: data?.found === true,
    });
  } catch (error) {
    console.error("Erro na identificação do cliente:", error);

    return NextResponse.json(
      { error: "Ocorreu um erro ao consultar o telefone." },
      { status: 500 }
    );
  }
}
