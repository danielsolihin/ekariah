import { Suspense } from "react";
import Link from "next/link";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import JadualIsiRumah from "./JadualIsiRumah";
import gaya from "./isiRumah.module.css";

const HAD_BARIS = 25;

async function KandunganSenaraiIsiRumah({ searchParams }) {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
  ]);

  const parameter = await searchParams;
  const carian = (parameter?.carian || "").trim();
  const zon = (parameter?.zon || "").trim();
  const status = (parameter?.status || "").trim();
  const halaman = Math.max(1, Number(parameter?.halaman) || 1);

  const mula = (halaman - 1) * HAD_BARIS;
  const tamat = mula + HAD_BARIS - 1;

  const supabase = await ciptaKlienPelayan();

  let pertanyaan = supabase
    .from("isi_rumah")
    .select(
      "id, nama_ketua, no_kp, telefon, alamat, status_rekod, zon:zon_id (id, nama)",
      {
        count: "exact",
      }
    )
    .order("dicipta_pada", { ascending: false })
    .range(mula, tamat);

  if (carian) {
    pertanyaan = pertanyaan.or(
      `nama_ketua.ilike.%${carian}%,alamat.ilike.%${carian}%`
    );
  }
  if (zon) {
    pertanyaan = pertanyaan.eq("zon_id", zon);
  }
  if (status) {
    pertanyaan = pertanyaan.eq("status_rekod", status);
  }

  const [{ data: senaraiZon }, { data: senarai, count, error }] =
    await Promise.all([
      supabase.from("zon").select("id, nama").order("nama", { ascending: true }),
      pertanyaan,
    ]);

  if (error) {
    return (
      <div role="alert" className={gaya.keadaanRalat}>
        Gagal memuatkan senarai isi rumah: {error.message}
      </div>
    );
  }

  const baris = Array.isArray(senarai) ? senarai : [];
  const jumlah = count || 0;
  const jumlahHalaman = Math.max(1, Math.ceil(jumlah / HAD_BARIS));
  const bolehPadam = ["pentadbir", "ajk_kebajikan"].includes(pengguna.peranan);

  function binaPautanHalaman(noHalaman) {
    const params = new URLSearchParams();
    if (carian) params.set("carian", carian);
    if (zon) params.set("zon", zon);
    if (status) params.set("status", status);
    params.set("halaman", String(noHalaman));
    return `/isi-rumah?${params.toString()}`;
  }

  return (
    <div>
      <form method="GET" action="/isi-rumah" className={gaya.barTapisan}>
        <input
          type="search"
          name="carian"
          defaultValue={carian}
          placeholder="Cari nama ketua atau alamat..."
          className={gaya.input}
          aria-label="Cari nama atau alamat"
        />

        <select
          name="zon"
          defaultValue={zon}
          className={gaya.pilih}
          aria-label="Tapis mengikut zon"
        >
          <option value="">Semua Zon</option>
          {(senaraiZon || []).map((z) => (
            <option key={z.id} value={z.id}>
              {z.nama}
            </option>
          ))}
        </select>

        <select
          name="status"
          defaultValue={status}
          className={gaya.pilih}
          aria-label="Tapis mengikut status"
        >
          <option value="">Semua Status</option>
          <option value="menunggu">Menunggu</option>
          <option value="disahkan">Disahkan</option>
          <option value="tidak_aktif">Tidak Aktif</option>
        </select>

        <button type="submit" className={gaya.butangUtama}>
          Tapis
        </button>
      </form>

      {baris.length === 0 ? (
        <div className={gaya.keadaanKosong}>
          Tiada rekod isi rumah ditemui mengikut kriteria carian anda.
        </div>
      ) : (
        <>
          <JadualIsiRumah
            baris={baris}
            indeksMula={mula}
            bolehPadam={bolehPadam}
          />

          <div className={gaya.penomboran}>
            <span>
              Halaman {halaman} daripada {jumlahHalaman} ({jumlah} rekod)
            </span>
            <div className={gaya.tindakanBaris}>
              {halaman > 1 && (
                <Link
                  href={binaPautanHalaman(halaman - 1)}
                  className={gaya.butangSekunder}
                >
                  ← Sebelumnya
                </Link>
              )}
              {halaman < jumlahHalaman && (
                <Link
                  href={binaPautanHalaman(halaman + 1)}
                  className={gaya.butangSekunder}
                >
                  Seterusnya →
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function HalamanSenaraiIsiRumah({ searchParams }) {
  return (
    <section className={gaya.halaman}>
      <header className={gaya.kepalaBaris}>
        <div>
          <h1 className={gaya.tajuk}>Senarai Isi Rumah Kariah</h1>
          <p className={gaya.penerangan}>
            Semak, tapis, dan sahkan rekod pendaftaran ahli kariah.
          </p>
        </div>
        <Link href="/isi-rumah/baru" className={gaya.butangUtama}>
          + Daftar Isi Rumah Baru
        </Link>
      </header>

      <Suspense
        fallback={
          <div className={gaya.keadaanMuat}>Memuatkan senarai isi rumah...</div>
        }
      >
        <KandunganSenaraiIsiRumah searchParams={searchParams} />
      </Suspense>
    </section>
  );
}