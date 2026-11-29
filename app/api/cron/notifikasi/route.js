import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as webpush from "web-push";
import {
  adakahWhatsAppAktif,
  hantarTemplatWhatsApp,
} from "@/lib/saluran/whatsapp";

function ciptaKlienServiceRole() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !kunci) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum ditetapkan."
    );
  }
  return createClient(url, kunci, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function semakPengesahanCron(request) {
  const rahsia = process.env.CRON_SECRET;
  if (!rahsia) return false;
  const header = request.headers.get("authorization") || "";
  return header === `Bearer ${rahsia}`;
}

function tukarMasaKeMinit(masaStr = "00:00") {
  const [jStr, mStr] = String(masaStr).split(":");
  const j = Number(jStr) || 0;
  const m = Number(mStr) || 0;
  return j * 60 + m;
}

function kiraMasaTamatJikaSenyap(mulaStr, tamatStr, masaKini = new Date()) {
  if (!mulaStr || !tamatStr) return null;

  const bahagianMY = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(masaKini);

  const nilai = {};
  for (const b of bahagianMY) nilai[b.type] = b.value;

  const minitSemasa = Number(nilai.hour) * 60 + Number(nilai.minute);
  const minitMula = tukarMasaKeMinit(mulaStr);
  const minitTamat = tukarMasaKeMinit(tamatStr);

  if (minitMula === minitTamat) return null;

  const merentasTengahMalam = minitMula > minitTamat;
  const dalamSenyap = merentasTengahMalam
    ? minitSemasa >= minitMula || minitSemasa < minitTamat
    : minitSemasa >= minitMula && minitSemasa < minitTamat;

  if (!dalamSenyap) return null;

  const [jamTamat, minTamat] = String(tamatStr).split(":");
  const tarikhHariIni = `${nilai.year}-${nilai.month}-${nilai.day}`;
  const sasaran = new Date(
    `${tarikhHariIni}T${String(jamTamat).padStart(2, "0")}:${String(
      minTamat || "00"
    ).padStart(2, "0")}:00+08:00`
  );

  if (merentasTengahMalam && minitSemasa >= minitMula) {
    sasaran.setDate(sasaran.getDate() + 1);
  }

  return sasaran.toISOString();
}

async function prosesBarisGilir(request) {
  if (!semakPengesahanCron(request)) {
    return NextResponse.json({ ralat: "Tidak dibenarkan." }, { status: 401 });
  }

  const supabase = ciptaKlienServiceRole();
  const masaKini = new Date();
  const sekarangIso = masaKini.toISOString();

  const vapidAwam = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPeribadi = process.env.VAPID_PRIVATE_KEY;
  const vapidSubjek = process.env.VAPID_SUBJECT || "mailto:urusetia@ekariah.my";
  const webPushSedia = Boolean(vapidAwam && vapidPeribadi);

  if (webPushSedia) {
    webpush.setVapidDetails(vapidSubjek, vapidAwam, vapidPeribadi);
  }

  const ringkasan = {
    peringatan_kuliah_dijana: 0,
    diproses: 0,
    dihantar: 0,
    ditangguh_senyap: 0,
    gagal: 0,
    langganan_mati_dipadam: 0,
    senarai_ralat: [],
  };

  // =========================================================================
  // LANGKAH 1: JANA BARIS GILIR PERINGATAN KULIAH
  // =========================================================================
  const [
    { data: sesiAkanDatang },
    { data: senaraiLangganan },
    { data: tetapan },
  ] = await Promise.all([
    supabase.rpc("sesi_kuliah_akan_datang", {
      dari: sekarangIso,
      hari: 1,
    }),
    supabase
      .from("langganan_kuliah")
      .select("profil_id, siri_id, minit_sebelum"),
    supabase
      .from("tetapan_masjid")
      .select("nama_masjid")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  const namaMasjid =
    tetapan?.nama_masjid || "Masjid Kariah Seksyen 16 Shah Alam";

  const barisBaharuKuliah = [];
  for (const sesi of sesiAkanDatang || []) {
    if (sesi.status_sesi === "batal") continue;

    const mulaMs = new Date(sesi.mula_pada).getTime();
    const bakiMinit = (mulaMs - masaKini.getTime()) / 60000;
    if (bakiMinit < 0 || bakiMinit > 130) continue;

    const pelangganSiri = (senaraiLangganan || []).filter(
      (lg) => lg.siri_id === sesi.siri_id
    );

    for (const lg of pelangganSiri) {
      const ambang = Number(lg.minit_sebelum) || 30;
      if (bakiMinit <= ambang) {
        const namaPenceramah = sesi.nama_penceramah
          ? `${sesi.gelaran_penceramah ? `${sesi.gelaran_penceramah} ` : ""}${
              sesi.nama_penceramah
            }`
          : "Penceramah Jemputan";

        barisBaharuKuliah.push({
          siaran_id: null,
          profil_id: lg.profil_id,
          saluran: "push",
          tajuk: `🕌 Peringatan ${sesi.jenis}`,
          mesej: `${sesi.tajuk} oleh ${namaPenceramah} akan bermula dalam ${Math.max(
            1,
            Math.round(bakiMinit)
          )} minit.`,
          url: "/kuliah",
          kunci_unik: `kuliah:${sesi.siri_id}:${sesi.tarikh}:${lg.profil_id}`,
          hantar_pada: sekarangIso,
          status: "menunggu",
        });
      }
    }
  }

  if (barisBaharuKuliah.length > 0) {
    const { data: dimasukkan } = await supabase
      .from("baris_gilir_notifikasi")
      .upsert(barisBaharuKuliah, {
        onConflict: "kunci_unik",
        ignoreDuplicates: true,
      })
      .select("id");

    ringkasan.peringatan_kuliah_dijana = (dimasukkan || []).length;
  }

  // =========================================================================
  // LANGKAH 2: AMBIL MAKSIMUM 200 ITEM YANG TIBA MASANYA
  // =========================================================================
  const { data: senaraiItem, error: ralatAmbil } = await supabase
    .from("baris_gilir_notifikasi")
    .select("*")
    .eq("status", "menunggu")
    .lte("hantar_pada", sekarangIso)
    .lt("cubaan", 3)
    .order("hantar_pada", { ascending: true })
    .limit(200);

  if (ralatAmbil) {
    return NextResponse.json(
      { ralat: `Gagal membaca baris gilir: ${ralatAmbil.message}` },
      { status: 500 }
    );
  }

  const itemUntukProses = Array.isArray(senaraiItem) ? senaraiItem : [];
  if (itemUntukProses.length === 0) {
    return NextResponse.json({ ok: true, ringkasan });
  }

  // Semak status WhatsApp Cloud API daripada pangkalan data sekali sahaja
  const whatsappAktif = await adakahWhatsAppAktif();

  // Tapis hanya ID yang wujud (elak ralat UUID apabila NULL)
  const profilIds = [
    ...new Set(itemUntukProses.map((i) => i.profil_id).filter(Boolean)),
  ];
  const isiRumahIds = [
    ...new Set(itemUntukProses.map((i) => i.isi_rumah_id).filter(Boolean)),
  ];

  const [
    { data: semuaPilihan },
    { data: semuaPush },
    { data: semuaProfil },
    { data: semuaIsiRumah },
  ] = await Promise.all([
    profilIds.length > 0
      ? supabase
          .from("pilihan_notifikasi")
          .select("*")
          .in("profil_id", profilIds)
      : Promise.resolve({ data: [] }),
    profilIds.length > 0
      ? supabase
          .from("langganan_push")
          .select("id, profil_id, endpoint, p256dh, auth")
          .in("profil_id", profilIds)
      : Promise.resolve({ data: [] }),
    profilIds.length > 0
      ? supabase
          .from("profiles")
          .select("id, nama, telefon")
          .in("id", profilIds)
      : Promise.resolve({ data: [] }),
    isiRumahIds.length > 0
      ? supabase
          .from("isi_rumah")
          .select("id, persetujuan_whatsapp")
          .in("id", isiRumahIds)
      : Promise.resolve({ data: [] }),
  ]);

  const petaPilihan = {};
  for (const pl of semuaPilihan || []) petaPilihan[pl.profil_id] = pl;

  const petaPush = {};
  for (const ps of semuaPush || []) {
    if (!petaPush[ps.profil_id]) petaPush[ps.profil_id] = [];
    petaPush[ps.profil_id].push(ps);
  }

  const petaProfil = {};
  for (const pr of semuaProfil || []) petaProfil[pr.id] = pr;

  const petaIsiRumah = {};
  for (const ir of semuaIsiRumah || []) petaIsiRumah[ir.id] = ir;

  const siaranTerlibat = new Set();

  // =========================================================================
  // LANGKAH 3, 4 & 5: HORMATI WAKTU SENYAP, HANTAR, PADAM 404/410 & CUBA SEMULA
  // =========================================================================
  for (const item of itemUntukProses) {
    ringkasan.diproses += 1;
    if (item.siaran_id) siaranTerlibat.add(item.siaran_id);

    const pilihan = (item.profil_id && petaPilihan[item.profil_id]) || {
      push: true,
      whatsapp: true,
      waktu_senyap_mula: "22:30:00",
      waktu_senyap_tamat: "05:30:00",
    };

    if (item.saluran === "push" && pilihan.push === false) {
      await supabase
        .from("baris_gilir_notifikasi")
        .update({
          status: "dibatalkan",
          ralat: "Penerima mematikan notifikasi push.",
        })
        .eq("id", item.id);
      continue;
    }

    const isiRumahRekod = item.isi_rumah_id
      ? petaIsiRumah[item.isi_rumah_id]
      : null;

    if (
      item.saluran === "whatsapp" &&
      (pilihan.whatsapp === false ||
        isiRumahRekod?.persetujuan_whatsapp === false)
    ) {
      await supabase
        .from("baris_gilir_notifikasi")
        .update({
          status: "dibatalkan",
          ralat: "Penerima tidak bersetuju menerima WhatsApp.",
        })
        .eq("id", item.id);
      continue;
    }

    const ialahKecemasan = item.templat_whatsapp === "makluman_kecemasan";
    if (!ialahKecemasan) {
      const masaTamatSenyap = kiraMasaTamatJikaSenyap(
        pilihan.waktu_senyap_mula,
        pilihan.waktu_senyap_tamat,
        masaKini
      );
      if (masaTamatSenyap) {
        await supabase
          .from("baris_gilir_notifikasi")
          .update({ hantar_pada: masaTamatSenyap })
          .eq("id", item.id);
        ringkasan.ditangguh_senyap += 1;
        continue;
      }
    }

    let berjaya = false;
    let idLuaran = null;
    let mesejRalat = "";

    // --- SALURAN PUSH ---
    if (item.saluran === "push") {
      const perantiSenarai =
        (item.profil_id && petaPush[item.profil_id]) || [];

      if (!webPushSedia) {
        mesejRalat = "Kunci VAPID pelayan belum dikonfigurasi.";
      } else if (perantiSenarai.length === 0) {
        await supabase
          .from("baris_gilir_notifikasi")
          .update({
            status: "dibatalkan",
            ralat: "Tiada peranti push berdaftar bagi penerima ini.",
          })
          .eq("id", item.id);
        continue;
      } else {
        const muatanPush = JSON.stringify({
          tajuk: item.tajuk,
          mesej: item.mesej,
          url: item.url || "/papan",
        });

        for (const sub of perantiSenarai) {
          try {
            await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: { p256dh: sub.p256dh, auth: sub.auth },
              },
              muatanPush
            );
            berjaya = true;
          } catch (err) {
            const kodStatus = err?.statusCode;
            if (kodStatus === 404 || kodStatus === 410) {
              await supabase
                .from("langganan_push")
                .delete()
                .eq("id", sub.id);
              ringkasan.langganan_mati_dipadam += 1;
            }
            mesejRalat = err?.message || `Ralat Web Push (${kodStatus || "?"})`;
          }
        }
      }
    }

    // --- SALURAN WHATSAPP CLOUD API ---
    if (item.saluran === "whatsapp") {
      if (!whatsappAktif) {
        mesejRalat =
          "Integrasi WhatsApp Cloud API tidak aktif atau belum lengkap dalam Tetapan Sistem.";
      } else {
        const pr = (item.profil_id && petaProfil[item.profil_id]) || {};
        const telefonSasaran =
          item.telefon_penerima ||
          item.parameter_templat?.telefon ||
          pr.telefon ||
          "";
        const namaSasaran =
          item.parameter_templat?.nama || pr.nama || "Ahli Kariah";

        const hasilWa = await hantarTemplatWhatsApp({
          telefon: telefonSasaran,
          namaTemplat: item.templat_whatsapp || "hebahan_umum",
          parameter: [namaSasaran, item.mesej, namaMasjid],
        });
        berjaya = hasilWa.berjaya;
        idLuaran = hasilWa.idLuaran || null;
        mesejRalat = hasilWa.ralat || "";
      }
    }

    if (berjaya) {
      await supabase
        .from("baris_gilir_notifikasi")
        .update({
          status: "dihantar",
          cubaan: item.cubaan + 1,
          id_luaran: idLuaran,
          ralat: null,
        })
        .eq("id", item.id);
      ringkasan.dihantar += 1;
    } else {
      const cubaanBaharu = item.cubaan + 1;
      const tamatCubaan = cubaanBaharu >= 3;
      const tunda5Minit = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      await supabase
        .from("baris_gilir_notifikasi")
        .update({
          status: tamatCubaan ? "gagal" : "menunggu",
          cubaan: cubaanBaharu,
          hantar_pada: tamatCubaan ? item.hantar_pada : tunda5Minit,
          ralat: mesejRalat || "Penghantaran gagal.",
        })
        .eq("id", item.id);

      if (tamatCubaan) ringkasan.gagal += 1;
      ringkasan.senarai_ralat.push(
        `[${item.saluran}] ${mesejRalat || "Penghantaran gagal."}`
      );
    }
  }

  // Kemas kini ringkasan status pada jadual induk siaran
  for (const siaranId of siaranTerlibat) {
    const { data: rekodItem } = await supabase
      .from("baris_gilir_notifikasi")
      .select("status")
      .eq("siaran_id", siaranId);

    const semua = rekodItem || [];
    const bilBerjaya = semua.filter((r) => r.status === "dihantar").length;
    const bilGagal = semua.filter((r) => r.status === "gagal").length;
    const masihMenunggu = semua.some((r) => r.status === "menunggu");

    const statusSiaran = masihMenunggu
      ? "dijadual"
      : bilBerjaya > 0
      ? "dihantar"
      : bilGagal > 0
      ? "gagal"
      : "dihantar";

    await supabase
      .from("siaran")
      .update({
        bil_berjaya: bilBerjaya,
        bil_gagal: bilGagal,
        status: statusSiaran,
      })
      .eq("id", siaranId);
  }

  return NextResponse.json({ ok: true, ringkasan });
}

export async function POST(request) {
  return prosesBarisGilir(request);
}

export async function GET(request) {
  return prosesBarisGilir(request);
}