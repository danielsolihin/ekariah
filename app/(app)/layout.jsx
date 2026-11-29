import { Suspense } from "react";
import { LABEL_PERANAN, MODUL, wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import NavigasiDalaman from "./NavigasiDalaman";

async function KerangkaPengguna({ children }) {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
    "ahli",
  ]);

  const supabase = await ciptaKlienPelayan();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const menuDibenarkan = MODUL.filter((m) =>
    m.peranan.includes(pengguna.peranan)
  );

  const avatarUrl =
    pengguna.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    null;

  return (
    <NavigasiDalaman
      senaraiMenu={menuDibenarkan}
      pengguna={{
        id: pengguna.id || user?.id || "",
        nama: pengguna.nama || user?.user_metadata?.full_name || pengguna.email,
        email: pengguna.email,
        labelPeranan: LABEL_PERANAN[pengguna.peranan] || pengguna.peranan,
        avatarUrl,
        masaLogMasukSemasa: user?.last_sign_in_at || null,
      }}
    >
      {children}
    </NavigasiDalaman>
  );
}

export default function SusunAturAplikasi({ children }) {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#faf8f5",
            color: "#0f4c5c",
            fontWeight: 600,
          }}
        >
          Memuatkan ruang kariah...
        </div>
      }
    >
      <KerangkaPengguna>{children}</KerangkaPengguna>
    </Suspense>
  );
}