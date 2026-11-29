import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ciptaKlienPelayan } from "@/lib/supabase/server";

export const LABEL_PERANAN = {
  pentadbir: "Pentadbir",
  ajk_kebajikan: "AJK Kebajikan",
  wakil_zon: "Wakil Zon",
  ahli: "Ahli Kariah",
};

export const MODUL = [
  {
    laluan: "/papan",
    label: "Papan Utama",
    peranan: ["pentadbir", "ajk_kebajikan", "wakil_zon", "ahli"],
  },
  {
    laluan: "/hebahan",
    label: "Hebahan",
    peranan: ["pentadbir", "ajk_kebajikan", "wakil_zon", "ahli"],
  },
  {
    laluan: "/aktiviti",
    label: "Aktiviti",
    peranan: ["pentadbir", "ajk_kebajikan", "wakil_zon", "ahli"],
  },
  {
    laluan: "/kuliah",
    label: "Jadual Kuliah",
    peranan: ["pentadbir", "ajk_kebajikan", "wakil_zon", "ahli"],
  },
  {
    laluan: "/isi-rumah",
    label: "Isi Rumah",
    peranan: ["pentadbir", "ajk_kebajikan", "wakil_zon"],
  },
  {
    laluan: "/profil-keluarga",
    label: "Profil Keluarga",
    peranan: ["ahli"],
  },
  {
    laluan: "/kebajikan",
    label: "Kebajikan",
    peranan: ["pentadbir", "ajk_kebajikan"],
  },
  {
    laluan: "/urus/hebahan",
    label: "Urus Hebahan",
    peranan: ["pentadbir", "ajk_kebajikan"],
  },
  {
    laluan: "/urus/aktiviti",
    label: "Urus Aktiviti",
    peranan: ["pentadbir", "ajk_kebajikan"],
  },
  {
    laluan: "/urus/kuliah",
    label: "Urus Kuliah",
    peranan: ["pentadbir", "ajk_kebajikan"],
  },
  {
    laluan: "/urus/siaran",
    label: "Siaran Sasaran",
    peranan: ["pentadbir", "ajk_kebajikan"],
  },
  {
    laluan: "/pengguna",
    label: "Pengguna",
    peranan: ["pentadbir"],
  },
  {
    laluan: "/urus/tetapan",
    label: "Tetapan Sistem",
    peranan: ["pentadbir"],
  },
  {
    laluan: "/akaun",
    label: "Akaun Saya",
    peranan: ["pentadbir", "ajk_kebajikan", "wakil_zon", "ahli"],
  },
];

export async function dapatkanPengguna() {
  // Tandakan laluan yang menyemak sesi sebagai dinamik (request-time) untuk Next.js 16 Cache Components
  await connection();

  const supabase = await ciptaKlienPelayan();
  const {
    data: { user },
    error: ralatSesi,
  } = await supabase.auth.getUser();

  if (ralatSesi || !user) {
    return null;
  }

  const { data: profil } = await supabase
    .from("profiles")
    .select("id, nama, telefon, peranan, zon_id")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email || "",
    nama: profil?.nama || "",
    telefon: profil?.telefon || "",
    peranan: profil?.peranan || "ahli",
    zon_id: profil?.zon_id || null,
  };
}

export async function wajibPeranan(perananDibenarkan = []) {
  const pengguna = await dapatkanPengguna();

  if (!pengguna) {
    redirect("/login");
  }

  if (
    Array.isArray(perananDibenarkan) &&
    perananDibenarkan.length > 0 &&
    !perananDibenarkan.includes(pengguna.peranan)
  ) {
    redirect("/papan");
  }

  return pengguna;
}