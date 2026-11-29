import { Suspense } from "react";
import Link from "next/link";
import { wajibPeranan } from "@/lib/auth";
import { formatMasaKuliah, NAMA_HARI_MINGGU } from "@/lib/hebahan";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import AktifkanNotifikasi from "@/components/AktifkanNotifikasi";
import KiraanDetikMihrab from "./KiraanDetikMihrab";
import SenaraiSiriLangganan from "./SenaraiSiriLangganan";
import gaya from "./kuliah.module.css";

function janaTujuhHariMY() {
  const hasil = [];
  const asas = new Date();

  for (let i = 0; i < 7; i += 1) {
    const d = new Date(asas);
    d.setDate(asas.getDate() + i);

    const tarikhIso = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kuala_Lumpur",
    }).format(d);

    const indeksHari = new Date(`${tarikhIso}T00:00:00+08:00`).getDay();
    const labelTarikh = new Intl.DateTimeFormat("ms-MY", {
      timeZone: "Asia/Kuala_Lumpur",
      day: "numeric",
      month: "short",
    }).format(d);

    hasil.push({
      tarikhIso,
      namaHari: NAMA_HARI_MINGGU[indeksHari],
      labelTarikh,
    });
  }

  return hasil;
}

async function KandunganJadualKuliah() {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
    "ahli",
  ]);
  const supabase = await ciptaKlienPelayan();
  const sekarangIso = new Date().toISOString();

  const [
    { data: senaraiSesi, error: ralatSesi },
    { data: senaraiSiri },
    { data: senaraiPenceramah },
    { data: senaraiLangganan },
    { count: bilPeranti },
  ] = await Promise.all([
    supabase.rpc("sesi_kuliah_akan_datang", {
      dari: sekarangIso,
      hari: 7,
    }),
    supabase
      .from("kuliah_siri")
      .select(
        "id, tajuk, kitab, penceramah_id, jenis, hari_minggu, masa, tempoh_minit, minggu_bulan, aktif"
      )
      .eq("aktif", true)
      .order("hari_minggu", { ascending: true })
      .order("masa", { ascending: true }),
    supabase.from("penceramah").select("id, nama, gelaran, gambar_url"),
    supabase
      .from("langganan_kuliah")
      .select("siri_id, minit_sebelum")
      .eq("profil_id", pengguna.id),
    supabase
      .from("langganan_push")
      .select("id", { count: "exact", head: true })
      .eq("profil_id", pengguna.id),
  ]);

  if (ralatSesi) {
    return (
      <div role="alert" className={gaya.kotakKosong}>
        Gagal memuatkan jadual kuliah: {ralatSesi.message}
      </div>
    );
  }

  const petaPenceramah = {};
  for (const p of senaraiPenceramah || []) {
    petaPenceramah[p.id] = p;
  }

  const siriLengkap = (senaraiSiri || []).map((s) => ({
    ...s,
    penceramah: petaPenceramah[s.penceramah_id] || null,
  }));

  const petaLangganan = {};
  for (const lg of senaraiLangganan || []) {
    petaLangganan[lg.siri_id] = lg.minit_sebelum;
  }

  const tujuhHari = janaTujuhHariMY();
  const semuaSesi = Array.isArray(senaraiSesi) ? senaraiSesi : [];
  const bolehUrus = ["pentadbir", "ajk_kebajikan"].includes(pengguna.peranan);

  return (
    <div className={gaya.halaman}>
      {bolehUrus && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Link
            href="/urus/kuliah"
            style={{
              padding: "9px 16px",
              borderRadius: "10px",
              background: "#0f4c5c",
              color: "#ffffff",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "0.88rem",
            }}
          >
            Urus Kuliah &amp; Penceramah →
          </Link>
        </div>
      )}

      {/* BINGKAI MIHRAB KIRAAN DETIK KE KULIAH SETERUSNYA */}
      <KiraanDetikMihrab senaraiSesi={semuaSesi} />

      {/* GRID JADUAL 7 HARI AKAN DATANG */}
      <section>
        <h2 style={{ margin: "0 0 12px", fontSize: "1.25rem", color: "#0b3948" }}>
          Jadual Kuliah 7 Hari Akan Datang
        </h2>

        <div className={gaya.gridTujuhHari}>
          {tujuhHari.map((hari) => {
            const sesiHariIni = semuaSesi.filter(
              (s) => s.tarikh === hari.tarikhIso
            );

            return (
              <div key={hari.tarikhIso} className={gaya.lajurHari}>
                <div className={gaya.kepalaHari}>
                  <div className={gaya.namaHari}>{hari.namaHari}</div>
                  <div className={gaya.tarikhHari}>{hari.labelTarikh}</div>
                </div>

                {sesiHariIni.length === 0 ? (
                  <div style={{ fontSize: "0.84rem", color: "#94a3b8" }}>
                    Tiada kuliah dijadualkan
                  </div>
                ) : (
                  sesiHariIni.map((sesi) => {
                    const kelasKad =
                      sesi.status_sesi === "batal"
                        ? `${gaya.itemSesi} ${gaya.sesiBatal}`
                        : sesi.status_sesi === "ganti"
                        ? `${gaya.itemSesi} ${gaya.sesiGanti}`
                        : gaya.itemSesi;

                    return (
                      <div
                        key={`${sesi.siri_id}-${sesi.tarikh}`}
                        className={kelasKad}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            color: "#0f4c5c",
                            marginBottom: "4px",
                          }}
                        >
                          <span>{sesi.jenis}</span>
                          <span>{formatMasaKuliah(sesi.masa)}</span>
                        </div>

                        <div
                          style={{
                            fontWeight: 700,
                            color: "#0b3948",
                            textDecoration:
                              sesi.status_sesi === "batal"
                                ? "line-through"
                                : "none",
                          }}
                        >
                          {sesi.tajuk}
                        </div>

                        <div style={{ fontSize: "0.8rem", color: "#475569" }}>
                          {sesi.gelaran_penceramah
                            ? `${sesi.gelaran_penceramah} `
                            : ""}
                          {sesi.nama_penceramah || "Penceramah Jemputan"}
                        </div>

                        {sesi.status_sesi === "batal" && (
                          <div
                            style={{
                              marginTop: "4px",
                              fontSize: "0.76rem",
                              fontWeight: 700,
                              color: "#991b1b",
                            }}
                          >
                            ✕ Kuliah Ditangguh / Batal
                            {sesi.catatan_pengecualian
                              ? ` (${sesi.catatan_pengecualian})`
                              : ""}
                          </div>
                        )}

                        {sesi.status_sesi === "ganti" && (
                          <div
                            style={{
                              marginTop: "4px",
                              fontSize: "0.76rem",
                              fontWeight: 700,
                              color: "#92400e",
                            }}
                          >
                            ↻ Penceramah Ganti
                            {sesi.catatan_pengecualian
                              ? ` (${sesi.catatan_pengecualian})`
                              : ""}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* KAD AKTIFKAN NOTIFIKASI PERANTI UNTUK PERINGATAN KULIAH */}
      <AktifkanNotifikasi
        bilPerantiAktif={bilPeranti || 0}
        paparTetapanPenuh={false}
      />

      {/* SENARAI SIRI TETAP & LANGGANAN PERINGATAN */}
      <section>
        <h2 style={{ margin: "0 0 12px", fontSize: "1.25rem", color: "#0b3948" }}>
          Siri Pengajian Tetap &amp; Langganan Peringatan
        </h2>
        <SenaraiSiriLangganan
          senaraiSiri={siriLengkap}
          petaLanggananAwal={petaLangganan}
        />
      </section>
    </div>
  );
}

export default function HalamanJadualKuliah() {
  return (
    <section className={gaya.halaman}>
      <header>
        <h1 className={gaya.tajuk}>Jadual Kuliah &amp; Pengajian Masjid</h1>
        <p className={gaya.penerangan}>
          Ikuti jadual pengajian mingguan dan aktifkan loceng peringatan bagi
          siri kuliah pilihan anda.
        </p>
      </header>

      <Suspense
        fallback={
          <div className={gaya.kotakKosong}>Memuatkan jadual kuliah...</div>
        }
      >
        <KandunganJadualKuliah />
      </Suspense>
    </section>
  );
}