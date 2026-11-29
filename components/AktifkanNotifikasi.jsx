"use client";

import { useEffect, useState } from "react";
import {
  padamLanggananPush,
  simpanLanggananPush,
  simpanPilihanNotifikasi,
} from "@/app/(app)/notifikasiActions";
import gaya from "./AktifkanNotifikasi.module.css";

function tukarBase64KeUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const dataMentah = window.atob(base64);
  const output = new Uint8Array(dataMentah.length);
  for (let i = 0; i < dataMentah.length; i += 1) {
    output[i] = dataMentah.charCodeAt(i);
  }
  return output;
}

export default function AktifkanNotifikasi({
  bilPerantiAktif = 0,
  pilihanAwal = null,
  paparTetapanPenuh = false,
}) {
  const [statusSokongan, setStatusSokongan] = useState("semak");
  const [perluTambahSkrinIos, setPerluTambahSkrinIos] = useState(false);
  const [dilangganPerantiIni, setDilangganPerantiIni] = useState(false);
  const [endpointSemasa, setEndpointSemasa] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  // Tetapan saluran & waktu senyap (paparan penuh di /akaun)
  const [pushAktif, setPushAktif] = useState(pilihanAwal?.push ?? true);
  const [whatsappAktif, setWhatsappAktif] = useState(
    pilihanAwal?.whatsapp ?? true
  );
  const [senyapMula, setSenyapMula] = useState(
    (pilihanAwal?.waktu_senyap_mula || "22:30").slice(0, 5)
  );
  const [senyapTamat, setSenyapTamat] = useState(
    (pilihanAwal?.waktu_senyap_tamat || "05:30").slice(0, 5)
  );
  const [sibukSimpanPilihan, setSibukSimpanPilihan] = useState(false);

  useEffect(() => {
    let aktif = true;

    async function semakKeadaanPelayar() {
      if (typeof window === "undefined") return;

      const ua = window.navigator.userAgent || "";
      const ialahIos = /iPhone|iPad|iPod/i.test(ua);
      const ialahStandalone =
        window.navigator.standalone === true ||
        window.matchMedia("(display-mode: standalone)").matches;

      if (ialahIos && !ialahStandalone) {
        if (aktif) {
          setPerluTambahSkrinIos(true);
          setStatusSokongan("ios_bukan_pwa");
        }
        return;
      }

      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        if (aktif) setStatusSokongan("tidak_disokong");
        return;
      }

      try {
        const pendaftaran = await navigator.serviceWorker.getRegistration("/sw.js");
        if (pendaftaran) {
          const langganan = await pendaftaran.pushManager.getSubscription();
          if (aktif && langganan) {
            setDilangganPerantiIni(true);
            setEndpointSemasa(langganan.endpoint);
          }
        }
        if (aktif) setStatusSokongan("sedia");
      } catch {
        if (aktif) setStatusSokongan("sedia");
      }
    }

    semakKeadaanPelayar();
    return () => {
      aktif = false;
    };
  }, []);

  async function kendaliAktifkan() {
    setSibuk(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const kunciAwam = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!kunciAwam) {
        setNotis({
          jenis: "ralat",
          mesej:
            "Kunci VAPID awam (NEXT_PUBLIC_VAPID_PUBLIC_KEY) belum dikonfigurasi.",
        });
        return;
      }

      const kebenaran = await Notification.requestPermission();
      if (kebenaran !== "granted") {
        setNotis({
          jenis: "ralat",
          mesej:
            "Kebenaran notifikasi ditolak. Sila benarkan notifikasi pada tetapan pelayar anda.",
        });
        return;
      }

      const pendaftaran = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      let langganan = await pendaftaran.pushManager.getSubscription();
      if (!langganan) {
        langganan = await pendaftaran.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: tukarBase64KeUint8Array(kunciAwam),
        });
      }

      const jsonLangganan = langganan.toJSON();
      const res = await simpanLanggananPush({
        endpoint: jsonLangganan.endpoint,
        keys: jsonLangganan.keys,
        peranti: navigator.userAgent,
      });

      setNotis({ jenis: res.status, mesej: res.mesej });
      if (res.status === "berjaya") {
        setDilangganPerantiIni(true);
        setEndpointSemasa(jsonLangganan.endpoint);
      }
    } catch (ralat) {
      setNotis({
        jenis: "ralat",
        mesej: ralat?.message || "Gagal mengaktifkan notifikasi peranti.",
      });
    } finally {
      setSibuk(false);
    }
  }

  async function kendaliNyahaktifkan() {
    setSibuk(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const pendaftaran = await navigator.serviceWorker.getRegistration("/sw.js");
      let endpointUntukPadam = endpointSemasa;

      if (pendaftaran) {
        const langganan = await pendaftaran.pushManager.getSubscription();
        if (langganan) {
          endpointUntukPadam = langganan.endpoint;
          await langganan.unsubscribe();
        }
      }

      if (endpointUntukPadam) {
        const res = await padamLanggananPush(endpointUntukPadam);
        setNotis({ jenis: res.status, mesej: res.mesej });
      }

      setDilangganPerantiIni(false);
      setEndpointSemasa("");
    } catch (ralat) {
      setNotis({
        jenis: "ralat",
        mesej: ralat?.message || "Gagal menyahaktifkan notifikasi.",
      });
    } finally {
      setSibuk(false);
    }
  }

  async function kendaliSimpanPilihan(e) {
    e.preventDefault();
    setSibukSimpanPilihan(true);
    setNotis({ jenis: "", mesej: "" });

    const res = await simpanPilihanNotifikasi({
      push: pushAktif,
      whatsapp: whatsappAktif,
      waktu_senyap_mula: senyapMula,
      waktu_senyap_tamat: senyapTamat,
    });

    setNotis({ jenis: res.status, mesej: res.mesej });
    setSibukSimpanPilihan(false);
  }

  return (
    <section className={gaya.kad} aria-label="Tetapan notifikasi peranti">
      <div className={gaya.kepala}>
        <div>
          <h2 className={gaya.tajuk}>🔔 Notifikasi Telefon &amp; Peringatan</h2>
          <p className={gaya.penerangan}>
            Terima peringatan kuliah dan hebahan penting masjid secara percuma
            terus ke telefon anda.
            {bilPerantiAktif > 0 && ` (${bilPerantiAktif} peranti berdaftar)`}
          </p>
        </div>

        {statusSokongan === "sedia" &&
          (dilangganPerantiIni ? (
            <button
              type="button"
              disabled={sibuk}
              onClick={kendaliNyahaktifkan}
              className={gaya.butangNyahaktif}
            >
              {sibuk ? "Memproses..." : "🔕 Nyahaktifkan Peranti Ini"}
            </button>
          ) : (
            <button
              type="button"
              disabled={sibuk}
              onClick={kendaliAktifkan}
              className={gaya.butangAktif}
            >
              {sibuk ? "Mengaktifkan..." : "🔔 Aktifkan Notifikasi"}
            </button>
          ))}
      </div>

      {perluTambahSkrinIos && (
        <div className={gaya.panduanIos}>
          <strong>📱 Pengguna iPhone / iPad (iOS):</strong> Notifikasi Web Push
          pada iOS hanya berfungsi selepas aplikasi dipasang ke skrin utama.
          <ol style={{ margin: "6px 0 0", paddingLeft: "20px" }}>
            <li>
              Ketik ikon <strong>Kongsi (Share ⬆️)</strong> di bahagian bawah
              pelayar Safari.
            </li>
            <li>
              Pilih <strong>&ldquo;Tambah ke Skrin Utama&rdquo;</strong>{" "}
              (<em>Add to Home Screen</em>).
            </li>
            <li>
              Buka ikon <strong>eKariah</strong> daripada skrin utama telefon
              anda, kemudian ketik butang <strong>Aktifkan Notifikasi</strong>.
            </li>
          </ol>
        </div>
      )}

      {statusSokongan === "tidak_disokong" && (
        <div className={gaya.penerangan}>
          Pelayar semasa anda tidak menyokong Web Push Notification. Sila
          gunakan Chrome, Edge, Firefox, atau Safari versi terkini.
        </div>
      )}

      {notis.mesej && (
        <div
          role={notis.jenis === "ralat" ? "alert" : "status"}
          className={
            notis.jenis === "ralat" ? gaya.notisRalat : gaya.notisBerjaya
          }
        >
          {notis.mesej}
        </div>
      )}

      {paparTetapanPenuh && (
        <form onSubmit={kendaliSimpanPilihan} className={gaya.borangTetapan}>
          <div className={gaya.barisSemak}>
            <label className={gaya.labelSemak}>
              <input
                type="checkbox"
                checked={pushAktif}
                onChange={(e) => setPushAktif(e.target.checked)}
              />
              Terima Notifikasi Push (Aplikasi / Pelayar)
            </label>

            <label className={gaya.labelSemak}>
              <input
                type="checkbox"
                checked={whatsappAktif}
                onChange={(e) => setWhatsappAktif(e.target.checked)}
              />
              Terima Makluman WhatsApp Rasmi Masjid
            </label>
          </div>

          <div className={gaya.gridMasa}>
            <div>
              <label className={gaya.labelMasa}>Waktu Senyap Mula</label>
              <input
                type="time"
                value={senyapMula}
                onChange={(e) => setSenyapMula(e.target.value)}
                className={gaya.inputMasa}
              />
            </div>

            <div>
              <label className={gaya.labelMasa}>Waktu Senyap Tamat</label>
              <input
                type="time"
                value={senyapTamat}
                onChange={(e) => setSenyapTamat(e.target.value)}
                className={gaya.inputMasa}
              />
            </div>
          </div>

          <small style={{ color: "#6b7280", fontSize: "0.8rem" }}>
            Notifikasi yang tiba dalam julat waktu senyap akan ditangguhkan
            secara automatik sehingga waktu senyap tamat.
          </small>

          <div>
            <button
              type="submit"
              disabled={sibukSimpanPilihan}
              className={gaya.butangAktif}
            >
              {sibukSimpanPilihan
                ? "Menyimpan..."
                : "Simpan Pilihan & Waktu Senyap"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}