export const TETAPAN_INDEKS_LALAI = {
  ambang_b40: 7000,
  ambang_m40: 15000,
  hk_ketua_asas: 700,
  hk_tambahan_sewa: 450,
  hk_dewasa_bekerja: 450,
  hk_dewasa_tidak_bekerja: 220,
  hk_remaja_sekolah: 200,
  hk_kanak_sekolah: 150,
  hk_kanak_kecil: 100,
  hk_tambahan_oku: 250,
  hk_tambahan_kronik: 250,
  pemberat_fakir: 35,
  pemberat_miskin_tegar: 25,
  pemberat_miskin: 15,
  pemberat_hampir_miskin: 8,
  pemberat_ibu_tunggal: 15,
  pemberat_oku_seorang: 10,
  had_pemberat_oku: 20,
  pemberat_penyakit_kronik: 8,
  pemberat_terlantar: 12,
  pemberat_warga_emas_sendiri: 12,
  pemberat_isi_rumah_besar: 8,
  pemberat_anak_yatim: 10,
  pemberat_rumah_sewa: 5,
  pemberat_b40_tiada_bantuan: 10,
  pemberat_mualaf: 5,
};

export function kategoriPendapatan(
  pendapatanBulanan,
  tetapan = TETAPAN_INDEKS_LALAI
) {
  const jumlah = Number(pendapatanBulanan) || 0;
  const ambangB40 = Number(tetapan?.ambang_b40) || 7000;
  const ambangM40 = Number(tetapan?.ambang_m40) || 15000;

  if (jumlah <= ambangB40) return "B40";
  if (jumlah <= ambangM40) return "M40";
  return "T20";
}

export function perKapita(pendapatanBulanan, bilTanggungan) {
  const pendapatan = Number(pendapatanBulanan) || 0;
  const ahli = 1 + Math.max(0, Number(bilTanggungan) || 0);
  return Math.round((pendapatan / ahli) * 100) / 100;
}

export function umurDariKP(noKP, tarikhRujukan = new Date()) {
  if (!noKP || typeof noKP !== "string") return null;
  const bersih = noKP.replace(/\D/g, "");
  if (bersih.length < 6) return null;

  const yy = Number(bersih.slice(0, 2));
  const mm = Number(bersih.slice(2, 4));
  const dd = Number(bersih.slice(4, 6));

  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;

  const tahunSemasa = tarikhRujukan.getFullYear();
  const duaDigitSemasa = tahunSemasa % 100;
  const tahunPenuh = yy <= duaDigitSemasa ? 2000 + yy : 1900 + yy;

  const tarikhLahir = new Date(tahunPenuh, mm - 1, dd);
  if (Number.isNaN(tarikhLahir.getTime())) return null;

  let umur = tahunSemasa - tahunPenuh;
  const bezaBulan = tarikhRujukan.getMonth() - (mm - 1);
  if (
    bezaBulan < 0 ||
    (bezaBulan === 0 && tarikhRujukan.getDate() < dd)
  ) {
    umur -= 1;
  }
  return umur >= 0 ? umur : null;
}

export function umurDariTarikh(tarikhLahir, tarikhRujukan = new Date()) {
  if (!tarikhLahir) return null;
  const tarikh = new Date(tarikhLahir);
  if (Number.isNaN(tarikh.getTime())) return null;

  let umur = tarikhRujukan.getFullYear() - tarikh.getFullYear();
  const bezaBulan = tarikhRujukan.getMonth() - tarikh.getMonth();
  if (
    bezaBulan < 0 ||
    (bezaBulan === 0 && tarikhRujukan.getDate() < tarikh.getDate())
  ) {
    umur -= 1;
  }
  return umur >= 0 ? umur : null;
}

export function topengKP(noKP) {
  if (!noKP || typeof noKP !== "string") return "-";
  const bersih = noKP.replace(/\D/g, "");
  if (bersih.length < 6) return noKP;
  return `${bersih.slice(0, 6)}-**-****`;
}

export function formatRM(nilai) {
  const angka = Number(nilai) || 0;
  return new Intl.NumberFormat("ms-MY", {
    style: "currency",
    currency: "MYR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(angka);
}

/**
 * Pengiraan Indeks Keperluan Keluarga (Selari 100% dengan v_profil_kebajikan SQL)
 */
export function kiraIndeks(
  profil,
  tetapan = TETAPAN_INDEKS_LALAI,
  tarikhRujukan = new Date()
) {
  const t = { ...TETAPAN_INDEKS_LALAI, ...(tetapan || {}) };
  const tanggungan = Array.isArray(profil?.tanggungan) ? profil.tanggungan : [];
  const bilTanggungan = tanggungan.length;
  const bilAhli = 1 + bilTanggungan;

  const pendapatan = Number(profil?.pendapatan_bulanan) || 0;
  const nilaiPerKapita = perKapita(pendapatan, bilTanggungan);
  const kategori = kategoriPendapatan(pendapatan, t);

  const umurKetua = umurDariKP(profil?.no_kp, tarikhRujukan) ?? 0;
  const isSewa = ["sewa", "menumpang"].includes(profil?.status_kediaman || "");

  let hkTanggungan = 0;
  let bilTanggunganOku = 0;
  let bilTanggunganWargaEmas = 0;
  let bilTanggunganKronik = 0;

  for (const item of tanggungan) {
    const umur = umurDariTarikh(item.tarikh_lahir, tarikhRujukan) ?? 0;
    const statusKerja = (item.pendidikan_pekerjaan || "").trim();
    const bukanBekerja =
      /(pelajar|sekolah|universiti|kolej|ipt|tidak bekerja|suri)/i.test(
        statusKerja
      );

    if (umur >= 18 && !bukanBekerja) {
      hkTanggungan += Number(t.hk_dewasa_bekerja);
    } else if (umur >= 18) {
      hkTanggungan += Number(t.hk_dewasa_tidak_bekerja);
    } else if (umur >= 13 && umur <= 17) {
      hkTanggungan += Number(t.hk_remaja_sekolah);
    } else if (umur >= 7 && umur <= 12) {
      hkTanggungan += Number(t.hk_kanak_sekolah);
    } else {
      hkTanggungan += Number(t.hk_kanak_kecil);
    }

    if (item.oku) bilTanggunganOku += 1;
    if (umur >= 60) bilTanggunganWargaEmas += 1;
    if ((item.penyakit_kronik || "").trim() !== "") bilTanggunganKronik += 1;
  }

  const bilOku = (profil?.ketua_oku ? 1 : 0) + bilTanggunganOku;
  const bilWargaEmas = (umurKetua >= 60 ? 1 : 0) + bilTanggunganWargaEmas;
  const adaKronik =
    (profil?.penyakit_kronik || "").trim() !== "" || bilTanggunganKronik > 0;

  const haddulKifayah =
    Number(t.hk_ketua_asas) +
    (isSewa ? Number(t.hk_tambahan_sewa) : 0) +
    hkTanggungan +
    bilOku * Number(t.hk_tambahan_oku) +
    (adaKronik ? Number(t.hk_tambahan_kronik) : 0);

  const peratusKifayah =
    haddulKifayah > 0
      ? Math.round((pendapatan / haddulKifayah) * 1000) / 10
      : 100;

  let skor = 0;
  const sebab = [];

  // 1. Pemberat Ekonomi (Nisbah Haddul Kifayah Selangor)
  if (peratusKifayah < 50) {
    skor += Number(t.pemberat_fakir);
    sebab.push(
      `Pendapatan < 50% Haddul Kifayah Selangor (RM${Math.round(
        pendapatan
      )} / RM${Math.round(haddulKifayah)}) (+${t.pemberat_fakir})`
    );
  } else if (peratusKifayah <= 75) {
    skor += Number(t.pemberat_miskin_tegar);
    sebab.push(
      `Pendapatan 50%–75% Haddul Kifayah (RM${Math.round(
        pendapatan
      )} / RM${Math.round(haddulKifayah)}) (+${t.pemberat_miskin_tegar})`
    );
  } else if (peratusKifayah <= 100) {
    skor += Number(t.pemberat_miskin);
    sebab.push(
      `Pendapatan 76%–100% Haddul Kifayah (RM${Math.round(
        pendapatan
      )} / RM${Math.round(haddulKifayah)}) (+${t.pemberat_miskin})`
    );
  } else if (peratusKifayah <= 130) {
    skor += Number(t.pemberat_hampir_miskin);
    sebab.push(
      `Hampir garisan Haddul Kifayah (101%–130%) (+${t.pemberat_hampir_miskin})`
    );
  }

  // 2. Ibu tunggal
  const isIbuTunggal =
    Boolean(profil?.ibu_tunggal) || profil?.status_perkahwinan === "ibu_tunggal";
  if (isIbuTunggal) {
    skor += Number(t.pemberat_ibu_tunggal);
    sebab.push(`Ketua keluarga ibu tunggal (+${t.pemberat_ibu_tunggal})`);
  }

  // 3. OKU
  if (bilOku > 0) {
    const skorOku = Math.min(
      bilOku * Number(t.pemberat_oku_seorang),
      Number(t.had_pemberat_oku)
    );
    skor += skorOku;
    sebab.push(`${bilOku} orang ahli OKU dalam isi rumah (+${skorOku})`);
  }

  // 4. Penyakit kronik
  if (adaKronik) {
    skor += Number(t.pemberat_penyakit_kronik);
    sebab.push(
      `Terdapat penyakit kronik dalam isi rumah (+${t.pemberat_penyakit_kronik})`
    );
  }

  // 5. Ahli terlantar
  if (profil?.ada_terlantar) {
    skor += Number(t.pemberat_terlantar);
    sebab.push(`Terdapat ahli terlantar / uzur (+${t.pemberat_terlantar})`);
  }

  // 6. Warga emas tinggal sendirian
  if (umurKetua >= 60 && (profil?.tinggal_sendiri || bilAhli === 1)) {
    skor += Number(t.pemberat_warga_emas_sendiri);
    sebab.push(
      `Warga emas (>=60 tahun) tinggal sendirian (+${t.pemberat_warga_emas_sendiri})`
    );
  }

  // 7. Isi rumah besar (>= 6 orang)
  if (bilAhli >= 6) {
    skor += Number(t.pemberat_isi_rumah_besar);
    sebab.push(
      `Isi rumah besar (${bilAhli} orang ahli) (+${t.pemberat_isi_rumah_besar})`
    );
  }

  // 8. Anak yatim
  if ((Number(profil?.bil_anak_yatim) || 0) > 0) {
    skor += Number(t.pemberat_anak_yatim);
    sebab.push(
      `Menanggung ${profil.bil_anak_yatim} orang anak yatim (+${t.pemberat_anak_yatim})`
    );
  }

  // 9. Rumah sewa / menumpang
  if (isSewa) {
    skor += Number(t.pemberat_rumah_sewa);
    sebab.push(`Kediaman sewa / menumpang (+${t.pemberat_rumah_sewa})`);
  }

  // 10. B40 tiada bantuan
  const bantuan = Array.isArray(profil?.bantuan_diterima)
    ? profil.bantuan_diterima
    : [];
  if (kategori === "B40" && bantuan.length === 0) {
    skor += Number(t.pemberat_b40_tiada_bantuan);
    sebab.push(
      `Kategori B40 dan belum menerima sebarang bantuan (+${t.pemberat_b40_tiada_bantuan})`
    );
  }

  // 11. Mualaf
  if (profil?.mualaf) {
    skor += Number(t.pemberat_mualaf);
    sebab.push(`Status Mualaf (+${t.pemberat_mualaf})`);
  }

  skor = Math.min(100, Math.max(0, skor));

  let tahap = "Rendah";
  if (skor >= 60) tahap = "Kritikal";
  else if (skor >= 40) tahap = "Tinggi";
  else if (skor >= 20) tahap = "Sederhana";

  let calonAsnaf = null;
  if (kategori === "B40" && peratusKifayah < 50) {
    calonAsnaf = "Fakir";
  } else if (kategori === "B40" && peratusKifayah <= 100) {
    calonAsnaf = "Miskin";
  } else if (profil?.mualaf) {
    calonAsnaf = "Muallaf";
  }

  return {
    bil_ahli: bilAhli,
    umur_ketua: umurKetua,
    bil_oku: bilOku,
    bil_warga_emas: bilWargaEmas,
    haddul_kifayah: haddulKifayah,
    peratus_kifayah: peratusKifayah,
    per_kapita: nilaiPerKapita,
    kategori,
    skor,
    tahap,
    calon_asnaf: calonAsnaf,
    sebab,
  };
}