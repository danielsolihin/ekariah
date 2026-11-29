import { Suspense } from "react";
import Link from "next/link";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import SenaraiHebahanAhli from "./SenaraiHebahanAhli";
import gaya from "./hebahan.module.css";

async function KandunganHebahan() {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
    "ahli",
  ]);
  const supabase = await ciptaKlienPelayan();
  const sekarangIso = new Date().toISOString();

  const [{ data: senaraiHebahan, error }, { data: senaraiZon }] =
    await Promise.all([
      supabase
        .from("hebahan")
        .select(
          "id, tajuk, kandungan, kategori, sasaran, awam, disematkan, gambar_url, terbit_pada, tamat_pada"
        )
        .lte("terbit_pada", sekarangIso)
        .or(`tamat_pada.is.null,tamat_pada.gt.${sekarangIso}`)
        .order("disematkan", { ascending: false })
        .order("terbit_pada", { ascending: false }),
      supabase.from("zon").select("id, nama"),
    ]);

  if (error) {
    return (
      <div role="alert" className={gaya.kotakKosong}>
        Gagal memuatkan senarai hebahan: {error.message}
      </div>
    );
  }

  const petaZon = {};
  for (const z of senaraiZon || []) {
    petaZon[z.id] = z.nama;
  }

  const bolehUrus = ["pentadbir", "ajk_kebajikan"].includes(pengguna.peranan);

  return (
    <>
      {bolehUrus && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Link
            href="/urus/hebahan"
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              background: "#14532d",
              color: "#ffffff",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "0.9rem",
            }}
          >
            Urus Hebahan →
          </Link>
        </div>
      )}

      <SenaraiHebahanAhli
        senaraiHebahan={Array.isArray(senaraiHebahan) ? senaraiHebahan : []}
        petaZon={petaZon}
      />
    </>
  );
}

export default function HalamanHebahan() {
  return (
    <section className={gaya.halaman}>
      <header>
        <h1 className={gaya.tajuk}>Hebahan &amp; Pengumuman Kariah</h1>
        <p className={gaya.penerangan}>
          Makluman rasmi masjid, agihan kebajikan, urusan khairat, dan hebahan
          mengikut kumpulan kariah anda.
        </p>
      </header>

      <Suspense fallback={<div className={gaya.kotakKosong}>Memuatkan hebahan...</div>}>
        <KandunganHebahan />
      </Suspense>
    </section>
  );
}