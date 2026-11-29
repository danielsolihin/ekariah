import { Suspense } from "react";
import { wajibPeranan } from "@/lib/auth";
import {
  dapatkanRingkasanTetapanWhatsApp,
  TEMPLAT_WHATSAPP_CADANGAN,
} from "@/lib/saluran/whatsapp";
import BorangTetapanWhatsApp from "./BorangTetapanWhatsApp";
import gaya from "../urus.module.css";

async function KandunganTetapan() {
  await wajibPeranan(["pentadbir"]);
  const tetapanAwal = await dapatkanRingkasanTetapanWhatsApp();
  return (
    <BorangTetapanWhatsApp
      tetapanAwal={tetapanAwal}
      senaraiTemplat={TEMPLAT_WHATSAPP_CADANGAN}
    />
  );
}

export default function HalamanTetapan() {
  return (
    <section className={gaya.halaman}>
      <header>
        <h1 className={gaya.tajuk}>Tetapan Parameter Sistem &amp; WhatsApp</h1>
        <p className={gaya.penerangan}>
          Konfigurasi ID nombor, token akses bertopeng, dan ujian penghantaran
          WhatsApp tanpa perlu menyunting fail .env.local.
        </p>
      </header>

      <Suspense
        fallback={<div className={gaya.kad}>Memuatkan tetapan sistem...</div>}
      >
        <KandunganTetapan />
      </Suspense>
    </section>
  );
}