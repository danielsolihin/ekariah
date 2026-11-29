import { cacheLife } from "next/cache";

function formatMasa12Jam(masaMentah) {
  if (!masaMentah || typeof masaMentah !== "string") return "-";
  const bahagian = masaMentah.split(":");
  if (bahagian.length < 2) return masaMentah;
  const jam24 = Number(bahagian[0]);
  const minit = bahagian[1];
  if (Number.isNaN(jam24)) return masaMentah;

  const tempoh = jam24 >= 12 ? "PTG/MLM" : "PG";
  const jam12 = jam24 % 12 || 12;
  return `${jam12}:${minit} ${tempoh}`;
}

export async function dapatkanWaktuSolatHariIni(
  kodZon = "SGR01",
  tarikhKunci = ""
) {
  "use cache";
  cacheLife("days");

  const zonBersih = (kodZon || "SGR01").trim().toUpperCase();

  try {
    const url = `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=today&zone=${encodeURIComponent(
      zonBersih
    )}`;

    const respons = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: {
        Accept: "application/json",
      },
    });

    if (!respons.ok) return null;

    const json = await respons.json();
    if (
      json?.status !== "OK!" ||
      !Array.isArray(json?.prayerTime) ||
      json.prayerTime.length === 0
    ) {
      return null;
    }

    const hariIni = json.prayerTime[0];

    return {
      zon: zonBersih,
      tarikhMasihi: hariIni.date || tarikhKunci,
      tarikhHijri: hariIni.hijri || "",
      waktu: [
        {
          kunci: "imsak",
          label: "Imsak",
          masa24: (hariIni.imsak || "").slice(0, 5),
          papar: formatMasa12Jam(hariIni.imsak),
        },
        {
          kunci: "fajr",
          label: "Subuh",
          masa24: (hariIni.fajr || "").slice(0, 5),
          papar: formatMasa12Jam(hariIni.fajr),
        },
        {
          kunci: "syuruk",
          label: "Syuruk",
          masa24: (hariIni.syuruk || "").slice(0, 5),
          papar: formatMasa12Jam(hariIni.syuruk),
        },
        {
          kunci: "dhuhr",
          label: "Zohor",
          masa24: (hariIni.dhuhr || "").slice(0, 5),
          papar: formatMasa12Jam(hariIni.dhuhr),
        },
        {
          kunci: "asr",
          label: "Asar",
          masa24: (hariIni.asr || "").slice(0, 5),
          papar: formatMasa12Jam(hariIni.asr),
        },
        {
          kunci: "maghrib",
          label: "Maghrib",
          masa24: (hariIni.maghrib || "").slice(0, 5),
          papar: formatMasa12Jam(hariIni.maghrib),
        },
        {
          kunci: "isha",
          label: "Isyak",
          masa24: (hariIni.isha || "").slice(0, 5),
          papar: formatMasa12Jam(hariIni.isha),
        },
      ],
    };
  } catch {
    return null;
  }
}