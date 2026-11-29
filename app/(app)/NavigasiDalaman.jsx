"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import gaya from "./layoutDalaman.module.css";

function ikonMenu(laluan) {
  if (laluan === "/papan") return "📊";
  if (laluan.startsWith("/hebahan")) return "📢";
  if (laluan.startsWith("/aktiviti")) return "📅";
  if (laluan.startsWith("/kuliah")) return "📖";
  if (laluan.startsWith("/isi-rumah")) return "👨‍👩‍👧‍👦";
  if (laluan.startsWith("/kebajikan")) return "🤝";
  if (laluan.startsWith("/urus/bantuan")) return "🎁";
  if (laluan.startsWith("/urus/hebahan")) return "📝";
  if (laluan.startsWith("/urus/aktiviti")) return "🗂️";
  if (laluan.startsWith("/urus/kuliah")) return "🎙️";
  if (laluan.startsWith("/urus/siaran")) return "📣";
  if (laluan.startsWith("/urus/tetapan")) return "🔧";
  if (laluan.startsWith("/pengguna")) return "👥";
  if (laluan.startsWith("/akaun")) return "⚙️";
  return "•";
}

function hurufAwal(nama) {
  if (!nama) return "EK";
  const bahagian = nama.trim().split(/\s+/);
  if (bahagian.length === 1) return bahagian[0].slice(0, 2).toUpperCase();
  return (bahagian[0][0] + bahagian[bahagian.length - 1][0]).toUpperCase();
}

function formatTarikhMasaMY(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("ms-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

function formatTarikhHijri(tarikh) {
  if (!tarikh) return "";
  try {
    return new Intl.DateTimeFormat("ms-MY-u-ca-islamic-umalqura", {
      timeZone: "Asia/Kuala_Lumpur",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(tarikh);
  } catch {
    return "";
  }
}

export default function NavigasiDalaman({
  senaraiMenu = [],
  pengguna,
  children,
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sedangKeluar, setSedangKeluar] = useState(false);
  const [menuMudahAlihBuka, setMenuMudahAlihBuka] = useState(false);
  const [masaKini, setMasaKini] = useState(null);
  const [logMasukTerakhir, setLogMasukTerakhir] = useState(null);

  // Jam & tarikh real-time (dikemas kini setiap saat)
  useEffect(() => {
    const kemasKiniJam = () => setMasaKini(new Date());
    kemasKiniJam();
    const selang = setInterval(kemasKiniJam, 1000);
    return () => clearInterval(selang);
  }, []);

  // Rekod log masuk terakhir (sesi sebelumnya) dalam pelayar tanpa ubah skema DB
  useEffect(() => {
    if (!pengguna?.email || !pengguna?.masaLogMasukSemasa) return;
    const kunciSemasa = `ekariah_login_semasa_${pengguna.email}`;
    const kunciSebelum = `ekariah_login_sebelum_${pengguna.email}`;

    const rekodTersimpan = localStorage.getItem(kunciSemasa);
    if (rekodTersimpan && rekodTersimpan !== pengguna.masaLogMasukSemasa) {
      localStorage.setItem(kunciSebelum, rekodTersimpan);
    }
    localStorage.setItem(kunciSemasa, pengguna.masaLogMasukSemasa);

    const rekodSebelum = localStorage.getItem(kunciSebelum);
    setLogMasukTerakhir(rekodSebelum || null);
  }, [pengguna?.email, pengguna?.masaLogMasukSemasa]);

  // Tutup drawer mudah alih apabila laluan bertukar
  useEffect(() => {
    setMenuMudahAlihBuka(false);
  }, [pathname]);

  async function kendaliLogKeluar() {
    if (sedangKeluar) return;
    setSedangKeluar(true);

    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const kunci =
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (url && kunci) {
        const supabase = createBrowserClient(url, kunci);
        await supabase.auth.signOut();
      }
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  const teksTarikhKini = masaKini
    ? new Intl.DateTimeFormat("ms-MY", {
        timeZone: "Asia/Kuala_Lumpur",
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(masaKini)
    : "";

  const teksJamKini = masaKini
    ? new Intl.DateTimeFormat("ms-MY", {
        timeZone: "Asia/Kuala_Lumpur",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(masaKini)
    : "--:--:--";

  const teksTarikhHijri = masaKini ? formatTarikhHijri(masaKini) : "";

  return (
    <div className={gaya.rangkaUtama}>
      {/* LATAR GELAP UNTUK DRAWER MUDAH ALIH */}
      {menuMudahAlihBuka && (
        <div
          className={gaya.tiraiGelap}
          onClick={() => setMenuMudahAlihBuka(false)}
          aria-hidden="true"
        />
      )}

      {/* BAR SISI KIRI (SIDEBAR) */}
      <aside
        className={`${gaya.barSisi} ${
          menuMudahAlihBuka ? gaya.barSisiBuka : ""
        }`}
        aria-label="Menu navigasi eKariah"
      >
        <div className={gaya.kepalaSisi}>
          <Link href="/papan" className={gaya.jenama}>
            <span className={gaya.logoIkon}>🕌</span>
            <div>
              <div className={gaya.jenamaTeks}>eKariah</div>
              <div className={gaya.jenamaSub}>Seksyen 16 Shah Alam</div>
            </div>
          </Link>
          <button
            type="button"
            className={gaya.butangTutupSisi}
            onClick={() => setMenuMudahAlihBuka(false)}
            aria-label="Tutup menu"
          >
            ✕
          </button>
        </div>

        <div className={gaya.pautanAwamWrap}>
          <Link href="/" className={gaya.pautanAwam}>
            🌐 Laman Awam ↗
          </Link>
        </div>

        <nav className={gaya.senaraiNav}>
          {senaraiMenu.map((item) => {
            const aktif =
              pathname === item.laluan ||
              (item.laluan !== "/papan" &&
                pathname.startsWith(`${item.laluan}/`));

            return (
              <Link
                key={item.laluan}
                href={item.laluan}
                className={`${gaya.itemNav} ${aktif ? gaya.itemNavAktif : ""}`}
              >
                <span className={gaya.ikonNav} aria-hidden="true">
                  {ikonMenu(item.laluan)}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={gaya.kakiSisi}>
          <button
            type="button"
            onClick={kendaliLogKeluar}
            disabled={sedangKeluar}
            className={gaya.butangKeluarSisi}
          >
            🚪 {sedangKeluar ? "Sedang keluar..." : "Log Keluar"}
          </button>
        </div>
      </aside>

      {/* RUANG KANAN (BAR ATAS + KANDUNGAN UTAMA) */}
      <div className={gaya.ruangKanan}>
        <header className={gaya.barAtas}>
          <div className={gaya.kiriAtas}>
            <button
              type="button"
              className={gaya.butangMenuMudahAlih}
              onClick={() => setMenuMudahAlihBuka(true)}
              aria-label="Buka menu navigasi"
            >
              ☰
            </button>

            <div>
              <div className={gaya.barisSalam}>
                <span className={gaya.teksSalam}>
                  Assalamualaikum,{" "}
                  <strong>{pengguna?.nama || pengguna?.email}</strong>
                </span>
                <span className={gaya.lencanaPeranan}>
                  {pengguna?.labelPeranan}
                </span>
              </div>

              <div className={gaya.metaLogMasuk}>
                <span>
                  Masuk semasa:{" "}
                  <strong>
                    {formatTarikhMasaMY(pengguna?.masaLogMasukSemasa)}
                  </strong>
                </span>
                <span className={gaya.pemisahMeta}>•</span>
                <span>
                  Log masuk terakhir:{" "}
                  <strong>
                    {logMasukTerakhir
                      ? formatTarikhMasaMY(logMasukTerakhir)
                      : "Sesi pertama direkodkan"}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <div className={gaya.kananAtas}>
            <div className={gaya.kotakJam} aria-live="polite">
              <div className={gaya.jamRealTime}>{teksJamKini}</div>
              <div className={gaya.tarikhRealTime}>
                {teksTarikhKini || "Memuatkan tarikh..."}
              </div>
              {teksTarikhHijri && (
                <div className={gaya.tarikhHijri}>{teksTarikhHijri}</div>
              )}
            </div>

            <Link
              href="/akaun"
              className={gaya.profilPautan}
              title="Akaun Saya"
            >
              {pengguna?.avatarUrl ? (
                <img
                  src={pengguna.avatarUrl}
                  alt={pengguna?.nama || "Profil"}
                  className={gaya.gambarProfil}
                />
              ) : (
                <div className={gaya.avatarHuruf}>
                  {hurufAwal(pengguna?.nama || pengguna?.email)}
                </div>
              )}
            </Link>
          </div>
        </header>

        <main className={gaya.kandunganUtama}>{children}</main>
      </div>
    </div>
  );
}