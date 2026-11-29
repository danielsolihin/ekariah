import { createBrowserClient } from "@supabase/ssr";

export function ciptaKlienPelayar() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !kunci) {
    throw new Error(
      "Sila tetapkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY dalam .env.local"
    );
  }

  return createBrowserClient(url, kunci);
}