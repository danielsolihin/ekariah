import { NextResponse } from "next/server";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const kod = searchParams.get("code");
  const seterusnya = searchParams.get("next") || "/akaun";

  // Pastikan laluan pengalihan ialah laluan dalaman sahaja
  const laluanSelamat =
    seterusnya.startsWith("/") && !seterusnya.startsWith("//")
      ? seterusnya
      : "/akaun";

  if (kod) {
    const supabase = await ciptaKlienPelayan();
    const { error } = await supabase.auth.exchangeCodeForSession(kod);

    if (!error) {
      return NextResponse.redirect(`${origin}${laluanSelamat}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?ralat=pengesahan_gagal`);
}