"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import gaya from "./awam.module.css";

const SLAID_BANER = [
  {
    lencana: "Portal Rasmi Kariah",
    tajuk: "Pengurusan Kariah Lebih Teratur, Pantas & Dekat dengan Komuniti",
    sub: "Semak hebahan rasmi masjid, jadual kuliah mingguan, pendaftaran profil isi rumah serta maklumat kebajikan terus dari telefon anda.",
    gambar:
      "https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?auto=format&fit=crop&w=1800&q=85",
    pil: [
      "Waktu Solat SGR01",
      "Hebahan & Kuliah Terkini",
      "Boleh Dipasang (PWA)",
    ],
  },
  {
    lencana: "Kebajikan & Prihatin",
    tajuk: "Menyantuni Asnaf & Anak Kariah Secara Tersusun dan Telus",
    sub: "Rekod isi rumah, pengesahan status kebajikan, dan agihan bantuan masjid diuruskan secara sistematik demi kesejahteraan bersama.",
    gambar:
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1800&q=85",
    pil: [
      "Pendaftaran Isi Rumah",
      "Sejarah Bantuan Telus",
      "Notifikasi WhatsApp & Push",
    ],
  },
  {
    lencana: "Aplikasi Mudah Alih PWA",
    tajuk: "Pasang eKariah Terus ke Skrin Utama Telefon Pintar Anda",
    sub: "Tiada muat turun berat dari Play Store atau App Store. Ringan, pantas dibuka, dan mesra bacaan untuk semua peringkat umur.",
    gambar:
      "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1800&q=85",
    pil: [
      "Mesra Warga Emas (A/A+)",
      "Akses Pantas 1 Sentuhan",
      "Percuma untuk Anak Kariah",
    ],
  },
];

const SENARAI_MODUL = [
  {
    ikon: "📢",
    tajuk: "Hebahan Masjid",
    huraian: "Pengumuman rasmi, kutipan jumaat dan makluman penting kariah.",
    pautan: "#hebahan",
  },
  {
    ikon: "📖",
    tajuk: "Jadual Kuliah",
    huraian: "Kuliah Maghrib, Subuh dan majlis ilmu bersama penceramah jemputan.",
    pautan: "#kuliah-aktiviti",
  },
  {
    ikon: "👨‍👩‍👧‍👦",
    tajuk: "Profil Isi Rumah",
    huraian: "Daftar dan kemas kini maklumat keluarga serta tanggungan kariah.",
    pautan: "/login",
  },
  {
    ikon: "🤝",
    tajuk: "Kebajikan & Bantuan",
    huraian: "Semak rekod bantuan masjid dan program santunan anak kariah.",
    pautan: "/login",
  },
  {
    ikon: "🕌",
    tajuk: "Takwim Solat",
    huraian: "Waktu solat harian rasmi JAKIM khusus bagi zon Shah Alam.",
    pautan: "#takwim-kiblat",
  },
  {
    ikon: "🧭",
    tajuk: "Arah Kiblat",
    huraian: "Panduan arah kiblat tepat (292.5° Barat Laut) dari Seksyen 16.",
    pautan: "#takwim-kiblat",
  },
  {
    ikon: "🏛️",
    tajuk: "Info Masjid & AJK",
    huraian: "Kenali latar belakang masjid serta barisan jawatankuasa kariah.",
    pautan: "#tentang-masjid",
  },
  {
    ikon: "📱",
    tajuk: "Pasang Aplikasi",
    huraian: "Panduan 3 langkah mudah memasang eKariah ke telefon pintar.",
    pautan: "#panduan-pwa",
  },
];

const SENARAI_AJK = [
  { jawatan: "Nazir Masjid", nama: "Tuan Haji Ahmad bin Abdullah" },
  { jawatan: "Timbalan Nazir", nama: "Encik Mohd Razak bin Ismail" },
  { jawatan: "Setiausaha", nama: "Encik Syahiran bin Hassan" },
  { jawatan: "Bendahari", nama: "Puan Hajah Noraini binti Yusof" },
  { jawatan: "Biro Kebajikan & Asnaf", nama: "Encik Zulkifli bin Othman" },
  { jawatan: "Biro Dakwah & Kuliah", nama: "Ustaz Muhammad Firdaus" },
];

function formatTarikhMasaMY(isoString) {
  if (!isoString) return "-";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return new Intl.DateTimeFormat("ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function LandingAwam({
  pengguna,
  namaMasjid,
  alamatRingkas,
  noTelefonMasjid,
  pautanWhatsappMasjid,
  waktuSolat,
  kuliahSeterusnya,
  hebahanAwam,
  aktivitiAwam,
  tahunSemasa,
}) {
  const [slaidAktif, setSlaidAktif] = useState(0);
  const [jedaSlaid, setJedaSlaid] = useState(false);
  const [teksBesar, setTeksBesar] = useState(false);
  const [tabMasjid, setTabMasjid] = useState("profil");
  const [tabPwa, setTabPwa] = useState("android");
  const [sudutKompas, setSudutKompas] = useState(292.5);
  const [promptPasang, setPromptPasang] = useState(null);
  const [modalPwaBuka, setModalPwaBuka] = useState(false);

  // Auto-scroll baner setiap 5.5 saat
  useEffect(() => {
    if (jedaSlaid) return;
    const pemasa = setInterval(() => {
      setSlaidAktif((prev) => (prev + 1) % SLAID_BANER.length);
    }, 5500);
    return () => clearInterval(pemasa);
  }, [jedaSlaid]);

  // Tangkap acara pemasangan PWA pelayar (Android / Chrome / Edge)
  useEffect(() => {
    const kendaliBeforeInstall = (e) => {
      e.preventDefault();
      setPromptPasang(e);
    };
    window.addEventListener("beforeinstallprompt", kendaliBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", kendaliBeforeInstall);
  }, []);

  async function kendaliPasangPwa() {
    if (promptPasang) {
      promptPasang.prompt();
      await promptPasang.userChoice;
      setPromptPasang(null);
      return;
    }
    setModalPwaBuka(true);
  }

  function ujiKompas() {
    setSudutKompas((prev) => (prev === 292.5 ? 296 : 292.5));
  }

  const slaid = SLAID_BANER[slaidAktif];

  return (
    <div
      className={`${gaya.halamanAwam} ${teksBesar ? gaya.modTeksBesar : ""}`}
    >
      {/* BAR NAVIGASI KACA */}
      <header className={gaya.navBar}>
        <div className={gaya.bekasNav}>
          <Link href="/" className={gaya.jenama}>
            <span className={gaya.logoBulat}>🕌</span>
            <div>
              <div className={gaya.jenamaUtama}>eKariah</div>
              <div className={gaya.jenamaSub}>{namaMasjid}</div>
            </div>
          </Link>

          <nav className={gaya.pautanNav} aria-label="Navigasi utama">
            <a href="#modul">Modul</a>
            <a href="#takwim-kiblat">Takwim Solat</a>
            <a href="#hebahan">Hebahan</a>
            <a href="#tentang-masjid">Masjid</a>
            <a href="#hubungi">Hubungi</a>
          </nav>

          <div className={gaya.tindakanNav}>
            <button
              type="button"
              onClick={() => setTeksBesar((v) => !v)}
              className={gaya.butangAkses}
              title="Besarkan saiz tulisan untuk bacaan lebih jelas"
            >
              {teksBesar ? "A-" : "A / A+"}
            </button>
            <button
              type="button"
              onClick={kendaliPasangPwa}
              className={gaya.butangPwaNav}
            >
              📱 Pasang
            </button>
            {pengguna ? (
              <Link href="/papan" className={gaya.butangEmasKecil}>
                Papan Utama →
              </Link>
            ) : (
              <Link href="/login" className={gaya.butangEmasKecil}>
                Log Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* HERO BANER 3 SLAID BERFOTOGRAFI */}
      <section
        className={gaya.hero}
        onMouseEnter={() => setJedaSlaid(true)}
        onMouseLeave={() => setJedaSlaid(false)}
      >
        {SLAID_BANER.map((item, idx) => (
          <div
            key={item.lencana}
            className={`${gaya.lapisanFoto} ${
              idx === slaidAktif ? gaya.lapisanFotoAktif : ""
            }`}
            style={{ backgroundImage: `url(${item.gambar})` }}
            aria-hidden="true"
          />
        ))}

        <div className={gaya.vignetHero} aria-hidden="true" />
        <div className={gaya.corakIslamik} aria-hidden="true" />

        <div className={gaya.bekasHero}>
          <div className={gaya.kandunganHero}>
            <span className={gaya.lencanaHero}>✦ {slaid.lencana}</span>
            <h1 className={gaya.tajukHero}>{slaid.tajuk}</h1>
            <p className={gaya.subHero}>{slaid.sub}</p>

            <div className={gaya.barButangHero}>
              {pengguna ? (
                <Link href="/papan" className={gaya.butangEmas}>
                  Ke Papan Utama Kariah →
                </Link>
              ) : (
                <Link href="/login" className={gaya.butangEmas}>
                  Daftar / Log Masuk Ahli →
                </Link>
              )}
              <button
                type="button"
                onClick={kendaliPasangPwa}
                className={gaya.butangKacaPutih}
              >
                📱 Pasang ke Telefon (PWA)
              </button>
            </div>
          </div>

          <div className={gaya.panelHeroKanan}>
            <div className={gaya.kepalaPanelHero}>
              <span className={gaya.labelPanelHero}>RINGKASAN PERKHIDMATAN</span>
              <span className={gaya.lencanaZonHero}>
                {waktuSolat?.zon || "SGR01"}
              </span>
            </div>

            <div className={gaya.senaraiSorotanHero}>
              {slaid.pil.map((teks, i) => (
                <div key={teks} className={gaya.barisSorotanHero}>
                  <span className={gaya.nomborSorotan}>0{i + 1}</span>
                  <span className={gaya.teksSorotan}>{teks}</span>
                </div>
              ))}
            </div>

            <div className={gaya.kakiPanelHero}>
              <span className={gaya.tarikhPanelHero}>
                {waktuSolat?.tarikhHijri ||
                  waktuSolat?.tarikhMasihi ||
                  "Masjid Kariah Seksyen 16"}
              </span>
              <a href="#takwim-kiblat" className={gaya.pautanPanelHero}>
                Takwim Solat ↓
              </a>
            </div>
          </div>
        </div>

        {/* KAWALAN SLAID */}
        <div className={gaya.kawalanSlaid}>
          <button
            type="button"
            aria-label="Slaid sebelumnya"
            className={gaya.butangPanah}
            onClick={() =>
              setSlaidAktif(
                (prev) => (prev - 1 + SLAID_BANER.length) % SLAID_BANER.length
              )
            }
          >
            ‹
          </button>
          <div className={gaya.barTitik}>
            {SLAID_BANER.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slaid ${idx + 1}`}
                onClick={() => setSlaidAktif(idx)}
                className={`${gaya.titikSlaid} ${
                  idx === slaidAktif ? gaya.titikSlaidAktif : ""
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Slaid seterusnya"
            className={gaya.butangPanah}
            onClick={() =>
              setSlaidAktif((prev) => (prev + 1) % SLAID_BANER.length)
            }
          >
            ›
          </button>
        </div>
      </section>

      {/* 8 KOTAK MODUL KACA TERAPUNG (FLOATING GLASSMORPHISM) */}
      <section id="modul" className={gaya.seksyenModul}>
        <div className={gaya.corakIslamikHalus} aria-hidden="true" />
        <div className={gaya.bekas}>
          <div className={gaya.kepalaSeksyenCerah}>
            <span className={gaya.tagKecilCerah}>PERKHIDMATAN KARIAH</span>
            <h2 className={gaya.tajukSeksyenCerah}>
              Semua Urusan Masjid dalam Satu Tempat
            </h2>
            <p className={gaya.subSeksyenCerah}>
              Direka ringkas, jelas dan tenang untuk memudahkan urusan anak
              kariah setiap hari.
            </p>
          </div>

          <div className={gaya.gridModul}>
            {SENARAI_MODUL.map((m) =>
              m.pautan.startsWith("/") ? (
                <Link key={m.tajuk} href={m.pautan} className={gaya.kadKaca}>
                  <div className={gaya.ikonModul}>{m.ikon}</div>
                  <h3 className={gaya.tajukModul}>{m.tajuk}</h3>
                  <p className={gaya.huraianModul}>{m.huraian}</p>
                </Link>
              ) : (
                <a key={m.tajuk} href={m.pautan} className={gaya.kadKaca}>
                  <div className={gaya.ikonModul}>{m.ikon}</div>
                  <h3 className={gaya.tajukModul}>{m.tajuk}</h3>
                  <p className={gaya.huraianModul}>{m.huraian}</p>
                </a>
              )
            )}
          </div>
        </div>
      </section>

      {/* TAKWIM SOLAT (DATA SEBENAR JAKIM) & KOMPAS KIBLAT */}
      <section id="takwim-kiblat" className={gaya.seksyenPutih}>
        <div className={gaya.bekas}>
          <div className={gaya.gridTakwimKiblat}>
            <div className={gaya.kadBersih}>
              <div className={gaya.kepalaBaris}>
                <div>
                  <span className={gaya.tagKecil}>e-SOLAT JAKIM</span>
                  <h2 className={gaya.tajukSeksyen}>
                    Waktu Solat Hari Ini ({waktuSolat?.zon || "SGR01"})
                  </h2>
                </div>
                {waktuSolat && (
                  <div className={gaya.tarikhSolat}>
                    <strong>{waktuSolat.tarikhMasihi}</strong>
                    {waktuSolat.tarikhHijri ? ` • ${waktuSolat.tarikhHijri}` : ""}
                  </div>
                )}
              </div>

              {waktuSolat ? (
                <div className={gaya.gridWaktu}>
                  {waktuSolat.waktu.map((w) => (
                    <div key={w.kunci} className={gaya.kotakWaktu}>
                      <div className={gaya.labelSolat}>{w.label}</div>
                      <div className={gaya.masaSolat}>{w.masa24}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={gaya.teksLembut}>
                  Waktu solat sedang disegerakkan daripada pelayan e-Solat
                  JAKIM.
                </p>
              )}
            </div>

            <div className={gaya.kadKiblat}>
              <span className={gaya.tagKecil}>PANDUAN KIBLAT</span>
              <h2 className={gaya.tajukSeksyen}>Arah Kiblat Shah Alam</h2>
              <div className={gaya.kompasBulat}>
                <div
                  className={gaya.jarumKiblat}
                  style={{ transform: `rotate(${sudutKompas}deg)` }}
                >
                  <span className={gaya.hujungJarum}>▲</span>
                </div>
                <div className={gaya.pusatKompas}>🕋</div>
              </div>
              <div className={gaya.darjahKiblat}>292.5° Barat Laut (WNW)</div>
              <button
                type="button"
                onClick={ujiKompas}
                className={gaya.butangSekunder}
              >
                Kalibrasi Arah
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* KULIAH SETERUSNYA & AKTIVITI AWAM (DATA SEBENAR SUPABASE) */}
      <section id="kuliah-aktiviti" className={gaya.seksyenPudina}>
        <div className={gaya.bekas}>
          <div className={gaya.gridDua}>
            <div className={gaya.kadBersih}>
              <span className={gaya.tagKecil}>MAJLIS ILMU</span>
              <h2 className={gaya.tajukSeksyen}>Kuliah Ilmu Seterusnya</h2>
              {kuliahSeterusnya ? (
                <div className={gaya.kadKuliahUtama}>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <span className={gaya.lencana}>
                      {kuliahSeterusnya.jenis}
                    </span>
                    {kuliahSeterusnya.status_sesi === "ganti" && (
                      <span className={gaya.lencanaEmas}>Penceramah Ganti</span>
                    )}
                  </div>
                  <h3 className={gaya.tajukItem}>{kuliahSeterusnya.tajuk}</h3>
                  {kuliahSeterusnya.kitab && (
                    <div className={gaya.teksLembut}>
                      Kitab: <em>{kuliahSeterusnya.kitab}</em>
                    </div>
                  )}
                  <div className={gaya.penceramah}>
                    🎙️{" "}
                    {kuliahSeterusnya.gelaran_penceramah
                      ? `${kuliahSeterusnya.gelaran_penceramah} `
                      : ""}
                    {kuliahSeterusnya.nama_penceramah || "Penceramah Jemputan"}
                  </div>
                  <div className={gaya.metaItem}>
                    🗓️ {formatTarikhMasaMY(kuliahSeterusnya.mula_pada)} (
                    {kuliahSeterusnya.tempoh_minit} minit)
                  </div>
                </div>
              ) : (
                <p className={gaya.teksLembut}>
                  Jadual kuliah mingguan sedang dikemas kini oleh pihak masjid.
                </p>
              )}
            </div>

            <div className={gaya.kadBersih}>
              <span className={gaya.tagKecil}>KOMUNITI</span>
              <h2 className={gaya.tajukSeksyen}>Aktiviti Masjid Akan Datang</h2>
              {aktivitiAwam.length === 0 ? (
                <p className={gaya.teksLembut}>
                  Tiada aktiviti awam dijadualkan dalam masa terdekat.
                </p>
              ) : (
                <div className={gaya.senaraiItem}>
                  {aktivitiAwam.map((ak) => (
                    <div key={ak.id} className={gaya.itemKad}>
                      <div className={gaya.tajukItemKecil}>{ak.tajuk}</div>
                      <div className={gaya.metaItem}>
                        🗓️ {formatTarikhMasaMY(ak.mula)} • 📍 {ak.tempat}
                      </div>
                      {ak.keterangan && (
                        <p className={gaya.huraianItem}>{ak.keterangan}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* HEBAHAN & PENGUMUMAN AWAM (DATA SEBENAR SUPABASE) */}
      <section id="hebahan" className={gaya.seksyenPutih}>
        <div className={gaya.bekas}>
          <div className={gaya.kepalaSeksyen}>
            <span className={gaya.tagKecil}>TERKINI</span>
            <h2 className={gaya.tajukSeksyen}>Hebahan &amp; Pengumuman Awam</h2>
          </div>

          {hebahanAwam.length === 0 ? (
            <div className={gaya.kadBersih}>
              <p className={gaya.teksLembut} style={{ margin: 0 }}>
                Tiada hebahan awam buat masa ini. Log masuk sebagai ahli kariah
                untuk melihat pengumuman khusus zon dan bantuan kariah.
              </p>
            </div>
          ) : (
            <div className={gaya.gridDua}>
              {hebahanAwam.map((hb) => (
                <article
                  key={hb.id}
                  className={`${gaya.itemKad} ${
                    hb.disematkan ? gaya.itemDisemat : ""
                  }`}
                >
                  {hb.gambar_url && (
                    <Image
                      src={hb.gambar_url}
                      alt={hb.tajuk}
                      width={600}
                      height={340}
                      unoptimized
                      className={gaya.gambarHebahan}
                    />
                  )}
                  <div className={gaya.barLencana}>
                    <span className={gaya.lencana}>{hb.kategori}</span>
                    {hb.disematkan && (
                      <span className={gaya.teksDisemat}>📌 Utama</span>
                    )}
                  </div>
                  <h3 className={gaya.tajukItemKecil}>{hb.tajuk}</h3>
                  <p className={gaya.kandunganHebahan}>{hb.kandungan}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* MAKLUMAT MASJID & BARISAN AJK */}
      <section id="tentang-masjid" className={gaya.seksyenPudina}>
        <div className={gaya.bekas}>
          <div className={gaya.kadBersih}>
            <div className={gaya.kepalaBaris}>
              <div>
                <span className={gaya.tagKecil}>KENALI KAMI</span>
                <h2 className={gaya.tajukSeksyen}>{namaMasjid}</h2>
              </div>
              <div className={gaya.barTab}>
                <button
                  type="button"
                  onClick={() => setTabMasjid("profil")}
                  className={
                    tabMasjid === "profil" ? gaya.tabAktif : gaya.tabBiasa
                  }
                >
                  Profil Masjid
                </button>
                <button
                  type="button"
                  onClick={() => setTabMasjid("ajk")}
                  className={
                    tabMasjid === "ajk" ? gaya.tabAktif : gaya.tabBiasa
                  }
                >
                  Barisan AJK
                </button>
              </div>
            </div>

            {tabMasjid === "profil" ? (
              <p className={gaya.perengganSelesa}>
                {namaMasjid} berperanan sebagai pusat ibadah, penyebaran ilmu,
                serta jaringan kebajikan penduduk setempat. Melalui inisiatif
                digital <strong>eKariah</strong>, pihak masjid komited
                memastikan setiap hebahan, jadual kuliah, pendaftaran isi rumah
                dan agihan bantuan sampai kepada anak kariah secara pantas,
                teratur dan telus.
              </p>
            ) : (
              <div className={gaya.gridAjk}>
                {SENARAI_AJK.map((a) => (
                  <div key={a.jawatan} className={gaya.kadAjk}>
                    <div className={gaya.jawatanAjk}>{a.jawatan}</div>
                    <div className={gaya.namaAjk}>{a.nama}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PANDUAN 3 LANGKAH PASANG PWA */}
      <section id="panduan-pwa" className={gaya.seksyenPutih}>
        <div className={gaya.bekas}>
          <div className={gaya.kepalaBaris}>
            <div>
              <span className={gaya.tagKecil}>APLIKASI TELEFON</span>
              <h2 className={gaya.tajukSeksyen}>
                3 Langkah Mudah Pasang eKariah (PWA)
              </h2>
            </div>
            <div className={gaya.barTab}>
              <button
                type="button"
                onClick={() => setTabPwa("android")}
                className={tabPwa === "android" ? gaya.tabAktif : gaya.tabBiasa}
              >
                Android (Chrome)
              </button>
              <button
                type="button"
                onClick={() => setTabPwa("iphone")}
                className={tabPwa === "iphone" ? gaya.tabAktif : gaya.tabBiasa}
              >
                iPhone (Safari)
              </button>
            </div>
          </div>

          <div className={gaya.gridTiga}>
            <div className={gaya.kadLangkah}>
              <div className={gaya.nomborLangkah}>1</div>
              <h3 className={gaya.tajukItemKecil}>Buka Portal eKariah</h3>
              <p className={gaya.teksLembut}>
                {tabPwa === "android"
                  ? "Buka pautan portal masjid ini menggunakan pelayar Google Chrome di telefon Android anda."
                  : "Buka pautan portal masjid ini menggunakan pelayar Safari di iPhone anda."}
              </p>
            </div>
            <div className={gaya.kadLangkah}>
              <div className={gaya.nomborLangkah}>2</div>
              <h3 className={gaya.tajukItemKecil}>Tambah ke Skrin Utama</h3>
              <p className={gaya.teksLembut}>
                {tabPwa === "android"
                  ? "Tekan butang Pasang di atas atau menu titik tiga (⋮) → pilih 'Install app' / 'Add to Home screen'."
                  : "Tekan ikon Kongsi (petak berpanah ke atas) di bahagian bawah Safari → pilih 'Add to Home Screen'."}
              </p>
            </div>
            <div className={gaya.kadLangkah}>
              <div className={gaya.nomborLangkah}>3</div>
              <h3 className={gaya.tajukItemKecil}>Guna Seperti Aplikasi</h3>
              <p className={gaya.teksLembut}>
                Ikon eKariah kini muncul di skrin utama telefon anda. Buka bila-bila
                masa untuk semak waktu solat, kuliah dan hebahan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ALAMAT & HUBUNGI KAMI + FOOTER */}
      <footer id="hubungi" className={gaya.kaki}>
        <div className={gaya.bekas}>
          <div className={gaya.gridKaki}>
            <div>
              <h3 className={gaya.tajukKaki}>🕌 {namaMasjid}</h3>
              <p className={gaya.teksKaki}>{alamatRingkas}</p>
              <p className={gaya.teksKaki}>📞 Urusetia: {noTelefonMasjid}</p>
            </div>
            <div className={gaya.tindakanKaki}>
              {pautanWhatsappMasjid && (
                <a
                  href={pautanWhatsappMasjid}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={gaya.butangEmas}
                >
                  💬 Hubungi WhatsApp Urusetia
                </a>
              )}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  namaMasjid
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={gaya.butangKacaPutih}
              >
                📍 Buka di Google Maps
              </a>
            </div>
          </div>
          <div className={gaya.hakCipta}>
            © {tahunSemasa} {namaMasjid} • Sistem Pengurusan Komuniti &amp;
            Kebajikan eKariah
          </div>
        </div>
      </footer>

      {/* MODAL PANDUAN PEMASANGAN PWA */}
      {modalPwaBuka && (
        <div
          className={gaya.modalLatar}
          role="dialog"
          aria-modal="true"
          onClick={() => setModalPwaBuka(false)}
        >
          <div
            className={gaya.modalKotak}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: "0 0 8px", color: "#0b3948" }}>
              Pasang Aplikasi eKariah ke Telefon
            </h3>
            <p className={gaya.teksLembut}>
              <strong>Android (Chrome):</strong> Tekan menu <strong>⋮</strong> di
              penjuru kanan atas → pilih <strong>Install app</strong> atau{" "}
              <strong>Add to Home screen</strong>.
            </p>
            <p className={gaya.teksLembut}>
              <strong>iPhone (Safari):</strong> Tekan ikon <strong>Kongsi</strong>{" "}
              di bahagian bawah → pilih <strong>Add to Home Screen</strong> →{" "}
              <strong>Add</strong>.
            </p>
            <div style={{ textAlign: "right", marginTop: "16px" }}>
              <button
                type="button"
                onClick={() => setModalPwaBuka(false)}
                className={gaya.butangEmasKecil}
              >
                Faham, Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}