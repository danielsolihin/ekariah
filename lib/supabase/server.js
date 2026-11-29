import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function ciptaKlienPelayan() {
  const kedaiKuki = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !kunci) {
    throw new Error(
      "Sila tetapkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY dalam .env.local"
    );
  }

  return createServerClient(url, kunci, {
    cookies: {
      getAll() {
        return kedaiKuki.getAll();
      },
      setAll(kukiUntukDitetapkan) {
        try {
          kukiUntukDitetapkan.forEach(({ name, value, options }) =>
            kedaiKuki.set(name, value, options)
          );
        } catch {
          // Diabaikan jika dipanggil dari Server Component;
          // proxy.js akan menyegarkan sesi pengguna secara automatik.
        }
      },
    },
  });
}