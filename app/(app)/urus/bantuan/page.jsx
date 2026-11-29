import { Suspense } from "react";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import PengurusBantuan from "./PengurusBantuan";

async function KandunganUrusBantuan() {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
  ]);
  const supabase = await ciptaKlienPelayan();

  const [{ data: program }, { data: agihan }, { data: zon }] =
    await Promise.all([
      supabase
        .from("program_bantuan")
        .select("*")
        .order("tarikh", { ascending: false })
        .order("dicipta_pada", { ascending: false }),
      supabase
        .from("agihan")
        .select(
          `
          id,
          program_id,
          isi_rumah_id,
          nilai,
          item,
          status,
          diluluskan_pada,
          diserahkan_pada,
          bukti_url,
          catatan,
          dicipta_pada,
          program:program_id (id, nama, jenis, sumber, tarikh),
          isi_rumah:isi_rumah_id (id, nama_ketua, no_kp, telefon, zon:zon_id (nama))
        `
        )
        .order("dicipta_pada", { ascending: false })
        .limit(100),
      supabase.from("zon").select("id, nama").order("nama", { ascending: true }),
    ]);

  const bolehUrus = ["pentadbir", "ajk_kebajikan"].includes(pengguna.peranan);

  return (
    <PengurusBantuan
      senaraiProgram={Array.isArray(program) ? program : []}
      senaraiAgihan={Array.isArray(agihan) ? agihan : []}
      senaraiZon={Array.isArray(zon) ? zon : []}
      bolehUrus={bolehUrus}
    />
  );
}

export default function HalamanUrusBantuan() {
  return (
    <section style={{ padding: "20px", maxWidth: "1280px", margin: "0 auto" }}>
      <header style={{ marginBottom: "18px" }}>
        <h1 style={{ margin: 0, fontSize: "1.55rem", color: "#14532d" }}>
          Pengurusan Program &amp; Rekod Agihan Bantuan
        </h1>
        <p style={{ margin: "4px 0 0", color: "#4b5563" }}>
          Cipta program bantuan, jana cadangan penerima ikut kriteria, semak
          amaran 30 hari, lulus pukal, dan rekod penyerahan dengan foto bukti.
        </p>
      </header>

      <Suspense fallback={<div>Memuatkan modul bantuan...</div>}>
        <KandunganUrusBantuan />
      </Suspense>
    </section>
  );
}