import crypto from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { normalisasiTelefonMalaysia } from "@/lib/whatsappPautan";

function ciptaKlienAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunciService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !kunciService) return null;
  return createClient(url, kunciService, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function sahkanTandatanganMeta(badanMentah, headerTandatangan) {
  const rahsiaApp = process.env.WHATSAPP_APP_SECRET;
  if (!rahsiaApp) return true; // Jika belum ditetapkan semasa ujian tempatan
  if (!headerTandatangan || !headerTandatangan.startsWith("sha256=")) {
    return false;
  }

  const jangkaan =
    "sha256=" +
    crypto
      .createHmac("sha256", rahsiaApp)
      .update(badanMentah, "utf8")
      .digest("hex");

  const bufTerima = Buffer.from(headerTandatangan, "utf8");
  const bufJangkaan = Buffer.from(jangkaan, "utf8");
  if (bufTerima.length !== bufJangkaan.length) return false;

  return crypto.timingSafeEqual(bufTerima, bufJangkaan);
}

// 1. PENGESAHAN WEBHOOK META (GET)
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const cabaran = searchParams.get("hub.challenge");

  if (
    mode === "subscribe" &&
    token &&
    token === process.env.WHATSAPP_VERIFY_TOKEN
  ) {
    return new NextResponse(cabaran || "", { status: 200 });
  }

  return NextResponse.json(
    { ralat: "Pengesahan webhook WhatsApp gagal." },
    { status: 403 }
  );
}

// 2. TERIMA STATUS PENGHANTARAN & MESEJ MASUK "BERHENTI" (POST)
export async function POST(request) {
  try {
    const badanMentah = await request.text();
    const tandatangan = request.headers.get("x-hub-signature-256");

    if (!sahkanTandatanganMeta(badanMentah, tandatangan)) {
      return NextResponse.json(
        { ralat: "Tandatangan webhook tidak sah." },
        { status: 401 }
      );
    }

    const muatan = JSON.parse(badanMentah || "{}");
    const supabase = ciptaKlienAdmin();

    if (!supabase) {
      return NextResponse.json({ diterima: true });
    }

    const entriSenarai = Array.isArray(muatan?.entry) ? muatan.entry : [];

    for (const entri of entriSenarai) {
      const perubahanSenarai = Array.isArray(entri?.changes)
        ? entri.changes
        : [];

      for (const perubahan of perubahanSenarai) {
        const nilai = perubahan?.value || {};

        // A. Kemas kini status penghantaran mesej keluar
        const senaraiStatus = Array.isArray(nilai?.statuses)
          ? nilai.statuses
          : [];

        for (const st of senaraiStatus) {
          const idLuaran = st?.id;
          const statusMeta = st?.status; // sent, delivered, read, failed
          if (!idLuaran) continue;

          if (statusMeta === "failed") {
            const mesejRalat =
              st?.errors?.[0]?.title ||
              st?.errors?.[0]?.message ||
              "Penghantaran WhatsApp gagal.";
            await supabase
              .from("baris_gilir_notifikasi")
              .update({ status: "gagal", ralat: mesejRalat })
              .eq("id_luaran", idLuaran);
          } else if (statusMeta === "delivered" || statusMeta === "read") {
            await supabase
              .from("baris_gilir_notifikasi")
              .update({ status: "dihantar", ralat: null })
              .eq("id_luaran", idLuaran);
          }
        }

        // B. Kesan balasan "BERHENTI" / "STOP" untuk nyahlanggan automatik
        const senaraiMesej = Array.isArray(nilai?.messages)
          ? nilai.messages
          : [];

        for (const msg of senaraiMesej) {
          const teks = (msg?.text?.body || "").trim().toUpperCase();
          const dariTelefon = normalisasiTelefonMalaysia(msg?.from || "");

          if (!dariTelefon) continue;

          if (
            teks === "BERHENTI" ||
            teks === "STOP" ||
            teks === "UNSUBSCRIBE"
          ) {
            const { data: senaraiProfil } = await supabase
              .from("profiles")
              .select("id, telefon")
              .not("telefon", "is", null);

            const profilPadan = (senaraiProfil || []).filter(
              (p) => normalisasiTelefonMalaysia(p.telefon) === dariTelefon
            );

            for (const pr of profilPadan) {
              await supabase.from("pilihan_notifikasi").upsert(
                {
                  profil_id: pr.id,
                  whatsapp: false,
                  dikemaskini_pada: new Date().toISOString(),
                },
                { onConflict: "profil_id" }
              );
            }
          }
        }
      }
    }

    return NextResponse.json({ diterima: true }, { status: 200 });
  } catch (ralat) {
    return NextResponse.json(
      { ralat: ralat?.message || "Ralat memproses webhook WhatsApp." },
      { status: 500 }
    );
  }
}