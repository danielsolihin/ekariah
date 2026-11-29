import { Suspense } from "react";
import Link from "next/link";
import { wajibPeranan } from "@/lib/auth";
import { ciptaKlienPelayan } from "@/lib/supabase/server";
import { formatRM } from "@/lib/kebajikan";
import { binaPautanWhatsApp } from "@/lib/whatsappPautan";
import gaya from "./papan.module.css";

function dapatkanTarikhSempadan(hariLalu = 0) {
  const tarikh = new Date();
  tarikh.setDate(tarikh.getDate() - hariLalu);
  return tarikh.toISOString().slice(0, 10);
}

function kelasLencanaTahap(tahap) {
  const t = (tahap || "").toLowerCase();
  if (t === "kritikal") return gaya.lencanaKritikal;
  if (t === "tinggi") return gaya.lencanaTinggi;
  if (t === "sederhana") return gaya.lencanaSederhana;
  return gaya.lencanaRendah;
}

function CartaDonatKategori({ b40, m40, t20 }) {
  const jumlah = b40 + m40 + t20;
  const jejari = 58;
  const lilitan = 2 * Math.PI * jejari;

  const segmen = [
    { label: "B40", sub: "Keutamaan Bantuan", nilai: b40, warna: "#0f4c5c" },
    { label: "M40", sub: "Pertengahan", nilai: m40, warna: "#c89b3c" },
    { label: "T20", sub: "Penyumbang Potensi", nilai: t20, warna: "#14867c" },
  ];

  let ofsetSemasa = 0;

  return (
    <div className={gaya.bekasDonat}>
      <div className={gaya.svgDonatWrap}>
        <svg
          width="164"
          height="164"
          viewBox="0 0 164 164"
          role="img"
          aria-label="Carta donat kategori pendapatan"
        >
          <circle
            cx="82"
            cy="82"
            r={jejari}
            fill="none"
            stroke="#ede8df"
            strokeWidth="18"
          />
          {jumlah > 0 &&
            segmen.map((s) => {
              if (s.nilai <= 0) return null;
              const panjang = (s.nilai / jumlah) * lilitan;
              const dashArray = `${Math.max(0, panjang - 4)} ${lilitan}`;
              const dashOffset = -ofsetSemasa;
              ofsetSemasa += panjang;

              return (
                <circle
                  key={s.label}
                  cx="82"
                  cy="82"
                  r={jejari}
                  fill="none"
                  stroke={s.warna}
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 82 82)"
                />
              );
            })}
          <text
            x="82"
            y="77"
            textAnchor="middle"
            fontSize="24"
            fontWeight="800"
            fill="#0b3948"
          >
            {jumlah}
          </text>
          <text
            x="82"
            y="97"
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fill="#64748b"
          >
            Isi Rumah
          </text>
        </svg>
      </div>

      <div className={gaya.legendaDonat}>
        {segmen.map((s) => {
          const peratus =
            jumlah > 0 ? Math.round((s.nilai / jumlah) * 100) : 0;
          return (
            <div key={s.label} className={gaya.itemLegenda}>
              <div className={gaya.kiriLegenda}>
                <span
                  className={gaya.titikLegenda}
                  style={{ background: s.warna }}
                />
                <div>
                  <div className={gaya.labelLegenda}>{s.label}</div>
                  <div className={gaya.subLegenda}>{s.sub}</div>
                </div>
              </div>
              <div className={gaya.kananLegenda}>
                <strong>{s.nilai}</strong>
                <span>{peratus}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CartaBarKebajikan({ itemBar, jumlahIsiRumah }) {
  const maksimum = Math.max(1, ...itemBar.map((i) => i.nilai));

  return (
    <div className={gaya.senaraiBar}>
      {itemBar.map((item) => {
        const lebar = Math.round((item.nilai / maksimum) * 100);
        const peratusKeseluruhan =
          jumlahIsiRumah > 0
            ? Math.round((item.nilai / jumlahIsiRumah) * 100)
            : 0;

        return (
          <div key={item.label} className={gaya.barisBar}>
            <div className={gaya.kepalaBar}>
              <span className={gaya.labelBar}>{item.label}</span>
              <span className={gaya.nilaiBar}>
                <strong>{item.nilai}</strong>
                <span className={gaya.peratusBar}>
                  ({peratusKeseluruhan}%)
                </span>
              </span>
            </div>
            <div className={gaya.trekBar}>
              <div
                className={gaya.isiBar}
                style={{
                  width: `${item.nilai > 0 ? Math.max(6, lebar) : 0}%`,
                  background: item.warna,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

async function KandunganPapanUtama() {
  const pengguna = await wajibPeranan([
    "pentadbir",
    "ajk_kebajikan",
    "wakil_zon",
    "ahli",
  ]);
  const supabase = await ciptaKlienPelayan();

  // =========================================================================
  // 1. PAPARAN AHLI KARIAH BIASA
  // =========================================================================
  if (pengguna.peranan === "ahli") {
    const masaSekarangIso = new Date().toISOString();

    const [
      { data: rekodSendiri },
      { data: senaraiHebahan },
      { data: tetapanMasjid },
    ] = await Promise.all([
      supabase
        .from("isi_rumah")
        .select("id, nama_ketua, status_rekod, zon:zon_id (nama)")
        .eq("pemilik_id", pengguna.id)
        .maybeSingle(),
      supabase
        .from("hebahan")
        .select("id, tajuk, kandungan, kategori, disematkan, terbit_pada")
        .lte("terbit_pada", masaSekarangIso)
        .or(`tamat_pada.is.null,tamat_pada.gt.${masaSekarangIso}`)
        .order("disematkan", { ascending: false })
        .order("terbit_pada", { ascending: false })
        .limit(5),
      supabase
        .from("tetapan_masjid")
        .select("nama_masjid, no_whatsapp_urusetia, mesej_pembuka_whatsapp")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    const hebahanTerkini = Array.isArray(senaraiHebahan) ? senaraiHebahan : [];
    const pautanWhatsappMasjid = binaPautanWhatsApp(
      tetapanMasjid?.no_whatsapp_urusetia,
      tetapanMasjid?.mesej_pembuka_whatsapp
    );

    return (
      <div className={gaya.bekasUtama}>
        <div className={gaya.kad}>
          <span className={gaya.tagKecil}>REKOD KELUARGA</span>
          <h2 className={gaya.tajukKad}>Status Pendaftaran Keluarga Anda</h2>
          {rekodSendiri ? (
            <div className={gaya.barisTindakan}>
              <p className={gaya.teksLembut} style={{ margin: 0 }}>
                Ketua Keluarga: <strong>{rekodSendiri.nama_ketua}</strong> (
                {rekodSendiri.zon?.nama || "Zon Kariah"}) — Status:{" "}
                <span className={gaya.lencanaRendah}>
                  {rekodSendiri.status_rekod.replace("_", " ")}
                </span>
              </p>
              <Link href="/profil-keluarga" className={gaya.butangUtama}>
                Lihat &amp; Kemas Kini Profil Keluarga
              </Link>
            </div>
          ) : (
            <div className={gaya.barisTindakan}>
              <p className={gaya.teksLembut} style={{ margin: 0 }}>
                Anda belum mendaftarkan maklumat isi rumah untuk rekod kariah
                masjid.
              </p>
              <Link href="/profil-keluarga" className={gaya.butangUtama}>
                Daftar Isi Rumah Sekarang
              </Link>
            </div>
          )}
        </div>

        {pautanWhatsappMasjid && (
          <div className={gaya.kadWhatsapp}>
            <div>
              <h2 className={gaya.tajukKad} style={{ marginBottom: "4px" }}>
                Perlukan Bantuan atau Pertanyaan Kariah?
              </h2>
              <p className={gaya.teksLembut} style={{ margin: 0 }}>
                Hubungi terus pihak urusetia{" "}
                {tetapanMasjid?.nama_masjid || "masjid"} melalui WhatsApp rasmi.
              </p>
            </div>
            <a
              href={pautanWhatsappMasjid}
              target="_blank"
              rel="noopener noreferrer"
              className={gaya.butangEmas}
            >
              💬 Hubungi Urusetia (WhatsApp)
            </a>
          </div>
        )}

        <div className={gaya.kad}>
          <div className={gaya.kepalaKad}>
            <div>
              <span className={gaya.tagKecil}>TERKINI</span>
              <h2 className={gaya.tajukKad}>Hebahan &amp; Pengumuman Terkini</h2>
            </div>
            <Link href="/hebahan" className={gaya.pautanKecil}>
              Lihat Semua →
            </Link>
          </div>

          {hebahanTerkini.length === 0 ? (
            <p className={gaya.teksKosong}>
              Tiada hebahan baharu buat masa ini. Pengumuman aktiviti masjid dan
              agihan bantuan akan dipaparkan di sini.
            </p>
          ) : (
            <div className={gaya.senaraiItem}>
              {hebahanTerkini.map((h) => (
                <div
                  key={h.id}
                  className={`${gaya.itemSenarai} ${
                    h.disematkan ? gaya.itemDisemat : ""
                  }`}
                >
                  <div className={gaya.barLencana}>
                    <span className={gaya.lencanaRendah}>{h.kategori}</span>
                    {h.disematkan && (
                      <span className={gaya.lencanaSederhana}>📌 Disematkan</span>
                    )}
                  </div>
                  <div className={gaya.tajukItem}>{h.tajuk}</div>
                  <p className={gaya.huraianItem}>
                    {h.kandungan.length > 160
                      ? `${h.kandungan.slice(0, 160)}...`
                      : h.kandungan}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. PAPARAN WAKIL ZON
  // =========================================================================
  if (pengguna.peranan === "wakil_zon") {
    const tarikhHariIni = dapatkanTarikhSempadan(0);
    const tarikh90HariLalu = dapatkanTarikhSempadan(90);

    const [{ data: profilZon }, { data: lawatanSusulan }] = await Promise.all([
      supabase
        .from("v_profil_kebajikan")
        .select("*")
        .neq("status_rekod", "tidak_aktif")
        .order("skor", { ascending: false }),
      supabase
        .from("lawatan")
        .select(
          "id, tarikh, tindakan_susulan, tarikh_susulan, isi_rumah:isi_rumah_id (id, nama_ketua, alamat)"
        )
        .not("tarikh_susulan", "is", null)
        .lte("tarikh_susulan", tarikhHariIni)
        .order("tarikh_susulan", { ascending: true }),
    ]);

    const senarai = Array.isArray(profilZon) ? profilZon : [];
    const belumDilawati = senarai.filter(
      (p) =>
        !p.tarikh_lawatan_terakhir ||
        p.tarikh_lawatan_terakhir < tarikh90HariLalu
    );

    return (
      <div className={gaya.bekasUtama}>
        <div className={gaya.gridKpi}>
          <div className={gaya.kadKpi}>
            <div className={gaya.kepalaKpi}>
              <span className={gaya.labelKpi}>Isi Rumah Zon Anda</span>
              <span className={gaya.ikonKpi}>🏠</span>
            </div>
            <div className={gaya.angkaKpi}>{senarai.length}</div>
            <div className={gaya.subKpi}>Rekod aktif di bawah jagaan</div>
          </div>

          <div className={gaya.kadKpi}>
            <div className={gaya.kepalaKpi}>
              <span className={gaya.labelKpi}>Belum Dilawati &gt; 90 Hari</span>
              <span className={gaya.ikonKpi}>🗓️</span>
            </div>
            <div className={gaya.angkaKpi} style={{ color: "#b45309" }}>
              {belumDilawati.length}
            </div>
            <div className={gaya.subKpi}>Disarankan untuk ziarah berkala</div>
          </div>

          <div className={gaya.kadKpi}>
            <div className={gaya.kepalaKpi}>
              <span className={gaya.labelKpi}>Susulan Tertunggak</span>
              <span className={gaya.ikonKpi}>🔔</span>
            </div>
            <div className={gaya.angkaKpi} style={{ color: "#b91c1c" }}>
              {(lawatanSusulan || []).length}
            </div>
            <div className={gaya.subKpi}>Perlu tindakan segera</div>
          </div>
        </div>

        <div className={gaya.kad}>
          <div className={gaya.kepalaKad}>
            <div>
              <span className={gaya.tagKecil}>DIREKTORI ZON</span>
              <h2 className={gaya.tajukKad}>Senarai Isi Rumah Zon Jagaan</h2>
            </div>
            <Link href="/isi-rumah" className={gaya.pautanKecil}>
              Lihat Semua →
            </Link>
          </div>

          {senarai.length === 0 ? (
            <p className={gaya.teksKosong}>
              Tiada rekod isi rumah dalam zon anda.
            </p>
          ) : (
            <div className={gaya.jadualWrap}>
              <table className={gaya.jadual}>
                <thead>
                  <tr>
                    <th>Ketua Keluarga</th>
                    <th>Indeks Kebajikan</th>
                    <th>Lawatan Terakhir</th>
                    <th>Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {senarai.slice(0, 10).map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.nama_ketua}</strong>
                      </td>
                      <td>
                        <span className={kelasLencanaTahap(item.tahap)}>
                          Skor {item.skor} ({item.tahap})
                        </span>
                      </td>
                      <td>{item.tarikh_lawatan_terakhir || "Belum dilawati"}</td>
                      <td>
                        <Link
                          href={`/isi-rumah/${item.id}`}
                          className={gaya.pautanKecil}
                        >
                          Buka Profil →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. PAPARAN STAF (PENTADBIR & AJK KEBAJIKAN)
  // =========================================================================
  const { data: semuaProfil, error } = await supabase
    .from("v_profil_kebajikan")
    .select("*")
    .neq("status_rekod", "tidak_aktif")
    .order("skor", { ascending: false });

  if (error) {
    return (
      <div role="alert" className={gaya.kad}>
        Gagal memuatkan statistik papan utama: {error.message}
      </div>
    );
  }

  const profil = Array.isArray(semuaProfil) ? semuaProfil : [];
  const jumlahIsiRumah = profil.length;
  const jumlahAhli = profil.reduce((j, p) => j + (p.bil_ahli || 0), 0);
  const purataAhli =
    jumlahIsiRumah > 0 ? (jumlahAhli / jumlahIsiRumah).toFixed(1) : "0.0";

  const bilB40 = profil.filter((p) => p.kategori === "B40").length;
  const bilM40 = profil.filter((p) => p.kategori === "M40").length;
  const bilT20 = profil.filter((p) => p.kategori === "T20").length;
  const peratusB40 =
    jumlahIsiRumah > 0 ? Math.round((bilB40 / jumlahIsiRumah) * 100) : 0;

  const bilOkuWargaEmas = profil.reduce(
    (j, p) => j + (p.bil_oku || 0) + (p.bil_warga_emas || 0),
    0
  );
  const bilCalonAsnaf = profil.filter((p) => Boolean(p.calon_asnaf)).length;

  const menungguPengesahan = profil.filter(
    (p) => p.status_rekod === "menunggu"
  );
  const limaKeutamaan = profil.slice(0, 5);

  const dataBarKebajikan = [
    {
      label: "Tahap Kritikal (Skor ≥ 60)",
      nilai: profil.filter((p) => p.tahap === "Kritikal").length,
      warna: "linear-gradient(90deg, #dc2626, #ef4444)",
    },
    {
      label: "Tahap Tinggi (Skor 40–59)",
      nilai: profil.filter((p) => p.tahap === "Tinggi").length,
      warna: "linear-gradient(90deg, #ea580c, #f97316)",
    },
    {
      label: "Calon Asnaf (Fakir / Miskin / Muallaf)",
      nilai: bilCalonAsnaf,
      warna: "linear-gradient(90deg, #b45309, #c89b3c)",
    },
    {
      label: "Ibu Tunggal",
      nilai: profil.filter(
        (p) => p.ibu_tunggal || p.status_perkahwinan === "ibu_tunggal"
      ).length,
      warna: "linear-gradient(90deg, #0f4c5c, #14867c)",
    },
    {
      label: "Isi Rumah Ada OKU",
      nilai: profil.filter((p) => (p.bil_oku || 0) > 0).length,
      warna: "linear-gradient(90deg, #4f46e5, #6366f1)",
    },
  ];

  // Ringkasan komprehensif mengikut zon
  const petaZon = new Map();
  for (const p of profil) {
    const namaZon = p.nama_zon || "Zon Belum Ditetapkan";
    const rekod = petaZon.get(namaZon) || {
      namaZon,
      isiRumah: 0,
      ahli: 0,
      b40: 0,
      keutamaan: 0,
    };
    rekod.isiRumah += 1;
    rekod.ahli += p.bil_ahli || 0;
    if (p.kategori === "B40") rekod.b40 += 1;
    if (p.tahap === "Kritikal" || p.tahap === "Tinggi") rekod.keutamaan += 1;
    petaZon.set(namaZon, rekod);
  }
  const ringkasanZon = Array.from(petaZon.values()).sort(
    (a, b) => b.isiRumah - a.isiRumah
  );

  return (
    <div className={gaya.bekasUtama}>
      {/* BAR TINDAKAN PANTAS */}
      <div className={gaya.barPintasan}>
        <Link href="/isi-rumah" className={gaya.butangUtama}>
          👨‍👩‍👧‍👦 Direktori Isi Rumah
        </Link>
        <Link href="/kebajikan" className={gaya.butangSekunder}>
          🤝 Indeks Kebajikan
        </Link>
        <Link href="/urus/hebahan" className={gaya.butangSekunder}>
          📢 Urus Hebahan
        </Link>
      </div>

      {/* 4 KAD KPI EKSEKUTIF */}
      <div className={gaya.gridKpi}>
        <div className={gaya.kadKpi}>
          <div className={gaya.kepalaKpi}>
            <span className={gaya.labelKpi}>Jumlah Isi Rumah Aktif</span>
            <span className={gaya.ikonKpi}>🏠</span>
          </div>
          <div className={gaya.angkaKpi}>{jumlahIsiRumah}</div>
          <div className={gaya.subKpi}>
            {menungguPengesahan.length} menunggu pengesahan
          </div>
        </div>

        <div className={gaya.kadKpi}>
          <div className={gaya.kepalaKpi}>
            <span className={gaya.labelKpi}>Jumlah Ahli Kariah</span>
            <span className={gaya.ikonKpi}>👥</span>
          </div>
          <div className={gaya.angkaKpi}>{jumlahAhli}</div>
          <div className={gaya.subKpi}>
            Purata {purataAhli} orang / isi rumah
          </div>
        </div>

        <div className={gaya.kadKpi}>
          <div className={gaya.kepalaKpi}>
            <span className={gaya.labelKpi}>Keluarga Kategori B40</span>
            <span className={gaya.ikonKpi}>📊</span>
          </div>
          <div className={gaya.angkaKpi} style={{ color: "#0f4c5c" }}>
            {bilB40}
          </div>
          <div className={gaya.subKpi}>
            {peratusB40}% daripada keseluruhan kariah
          </div>
        </div>

        <div className={gaya.kadKpi}>
          <div className={gaya.kepalaKpi}>
            <span className={gaya.labelKpi}>OKU, Warga Emas &amp; Asnaf</span>
            <span className={gaya.ikonKpi}>🤲</span>
          </div>
          <div className={gaya.angkaKpi} style={{ color: "#b45309" }}>
            {bilOkuWargaEmas}
          </div>
          <div className={gaya.subKpi}>
            {bilCalonAsnaf} keluarga calon asnaf dikenal pasti
          </div>
        </div>
      </div>

      {/* CARTA BAR PROFIL KEBAJIKAN & CARTA DONAT PENDAPATAN */}
      <div className={gaya.gridDua}>
        <div className={gaya.kad}>
          <div className={gaya.kepalaKad}>
            <div>
              <span className={gaya.tagKecil}>ANALISIS KEBAJIKAN</span>
              <h2 className={gaya.tajukKad}>Profil Keperluan Kebajikan Kariah</h2>
            </div>
          </div>
          <CartaBarKebajikan
            itemBar={dataBarKebajikan}
            jumlahIsiRumah={jumlahIsiRumah}
          />
        </div>

        <div className={gaya.kad}>
          <div className={gaya.kepalaKad}>
            <div>
              <span className={gaya.tagKecil}>DEMOGRAFI PENDAPATAN</span>
              <h2 className={gaya.tajukKad}>
                Taburan Kategori Pendapatan (Selangor)
              </h2>
            </div>
          </div>
          <CartaDonatKategori b40={bilB40} m40={bilM40} t20={bilT20} />
        </div>
      </div>

      {/* LAPORAN KOMPREHENSIF MENGIKUT ZON KARIAH */}
      <div className={gaya.kad}>
        <div className={gaya.kepalaKad}>
          <div>
            <span className={gaya.tagKecil}>LAPORAN KOMPREHENSIF</span>
            <h2 className={gaya.tajukKad}>Ringkasan Kariah Mengikut Zon</h2>
          </div>
          <Link href="/isi-rumah" className={gaya.pautanKecil}>
            Eksport / Lihat Direktori →
          </Link>
        </div>

        {ringkasanZon.length === 0 ? (
          <p className={gaya.teksKosong}>
            Tiada data zon untuk dipaparkan buat masa ini.
          </p>
        ) : (
          <div className={gaya.jadualWrap}>
            <table className={gaya.jadual}>
              <thead>
                <tr>
                  <th>Zon Kariah</th>
                  <th>Isi Rumah</th>
                  <th>Jumlah Ahli</th>
                  <th>Kategori B40</th>
                  <th>Kes Kritikal / Tinggi</th>
                </tr>
              </thead>
              <tbody>
                {ringkasanZon.map((z) => (
                  <tr key={z.namaZon}>
                    <td>
                      <strong>{z.namaZon}</strong>
                    </td>
                    <td>{z.isiRumah}</td>
                    <td>{z.ahli}</td>
                    <td>{z.b40}</td>
                    <td>
                      <span
                        className={
                          z.keutamaan > 0
                            ? gaya.lencanaTinggi
                            : gaya.lencanaRendah
                        }
                      >
                        {z.keutamaan} kes
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SENARAI 5 KEUTAMAAN TERTINGGI & MENUNGGU PENGESAHAN */}
      <div className={gaya.gridDua}>
        <div className={gaya.kad}>
          <div className={gaya.kepalaKad}>
            <div>
              <span className={gaya.tagKecil}>TINDAKAN SUSULAN</span>
              <h2 className={gaya.tajukKad}>5 Keutamaan Kebajikan Tertinggi</h2>
            </div>
            <Link href="/kebajikan" className={gaya.pautanKecil}>
              Direktori →
            </Link>
          </div>

          {limaKeutamaan.length === 0 ? (
            <p className={gaya.teksKosong}>Tiada rekod profil kebajikan lagi.</p>
          ) : (
            <div className={gaya.senaraiItem}>
              {limaKeutamaan.map((item, idx) => (
                <div key={item.id} className={gaya.barisKeutamaan}>
                  <div className={gaya.kiriKeutamaan}>
                    <span className={gaya.nomborIndeks}>{idx + 1}</span>
                    <div>
                      <div className={gaya.tajukItem}>{item.nama_ketua}</div>
                      <div className={gaya.metaItem}>
                        {item.nama_zon || "-"} • Per Kapita:{" "}
                        {formatRM(item.per_kapita)}
                        {item.calon_asnaf ? ` • Calon ${item.calon_asnaf}` : ""}
                      </div>
                    </div>
                  </div>
                  <Link
                    href={`/isi-rumah/${item.id}`}
                    className={kelasLencanaTahap(item.tahap)}
                    style={{ textDecoration: "none", whiteSpace: "nowrap" }}
                  >
                    Skor {item.skor} ({item.tahap})
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={gaya.kad}>
          <div className={gaya.kepalaKad}>
            <div>
              <span className={gaya.tagKecil}>SEMAKAN PENDAFTARAN</span>
              <h2 className={gaya.tajukKad}>
                Menunggu Pengesahan ({menungguPengesahan.length})
              </h2>
            </div>
            <Link
              href="/isi-rumah?status=menunggu"
              className={gaya.pautanKecil}
            >
              Semua →
            </Link>
          </div>

          {menungguPengesahan.length === 0 ? (
            <div className={gaya.kotakSelesai}>
              <span className={gaya.ikonSelesai}>✓</span>
              <div>
                <strong>Semua rekod pendaftaran telah disahkan.</strong>
                <div className={gaya.metaItem}>
                  Tiada permohonan baharu yang menunggu semakan buat masa ini.
                </div>
              </div>
            </div>
          ) : (
            <div className={gaya.senaraiItem}>
              {menungguPengesahan.slice(0, 5).map((item) => (
                <div key={item.id} className={gaya.barisKeutamaan}>
                  <div>
                    <div className={gaya.tajukItem}>{item.nama_ketua}</div>
                    <div className={gaya.metaItem}>
                      {item.nama_zon || "-"} • {item.telefon || "-"}
                    </div>
                  </div>
                  <Link
                    href={`/isi-rumah/${item.id}`}
                    className={gaya.butangSemak}
                  >
                    Semak →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HalamanPapanUtama() {
  return (
    <section className={gaya.halamanPapan}>
      <header className={gaya.kepalaHalaman}>
        <div>
          <span className={gaya.tagKecil}>LAPORAN EKSEKUTIF KARIAH</span>
          <h1 className={gaya.tajukHalaman}>Papan Utama eKariah</h1>
          <p className={gaya.subHalaman}>
            Ringkasan pengurusan ahli kariah, indeks kebajikan, taburan zon, dan
            tindakan susulan secara masa nyata.
          </p>
        </div>
      </header>

      <Suspense
        fallback={
          <div className={gaya.kad}>Memuatkan data papan utama eKariah...</div>
        }
      >
        <KandunganPapanUtama />
      </Suspense>
    </section>
  );
}