"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  kategoriPendapatan,
  perKapita,
  umurDariKP,
  formatRM,
} from "@/lib/kebajikan";
import {
  skemaLangkah1,
  skemaLangkah2,
  skemaLangkah3,
  skemaLangkah4,
  skemaLangkah5,
} from "@/lib/validasi/isiRumah";
import { simpanIsiRumah } from "@/app/(app)/daftar/actions";
import gaya from "./BorangIsiRumah.module.css";

const SENARAI_BANTUAN = [
  "JKM",
  "Zakat",
  "STR / Sumbangan Tunai Rahmah",
  "Bantuan Masjid",
  "PERKESO",
];

const LANGKAH_LABEL = [
  "1. Ketua",
  "2. Ekonomi",
  "3. Tanggungan",
  "4. Kebajikan",
  "5. Semakan",
];

function ciptaDataLalai(nilaiAwal) {
  return {
    id: nilaiAwal?.id || undefined,
    nama_ketua: nilaiAwal?.nama_ketua || "",
    no_kp: nilaiAwal?.no_kp || "",
    jantina: nilaiAwal?.jantina || "lelaki",
    telefon: nilaiAwal?.telefon || "",
    status_perkahwinan: nilaiAwal?.status_perkahwinan || "berkahwin",
    alamat: nilaiAwal?.alamat || "",
    zon_id: nilaiAwal?.zon_id || "",
    pekerjaan: nilaiAwal?.pekerjaan || "",
    pendapatan_bulanan:
      nilaiAwal?.pendapatan_bulanan !== undefined &&
      nilaiAwal?.pendapatan_bulanan !== null
        ? String(nilaiAwal.pendapatan_bulanan)
        : "0",
    status_kediaman: nilaiAwal?.status_kediaman || "milik_sendiri",
    bantuan_diterima: Array.isArray(nilaiAwal?.bantuan_diterima)
      ? nilaiAwal.bantuan_diterima
      : [],
    tanggungan: Array.isArray(nilaiAwal?.tanggungan)
      ? nilaiAwal.tanggungan.map((t) => ({
          ...t,
          nama: t.nama || "",
          hubungan: t.hubungan || "anak",
          tarikh_lahir: t.tarikh_lahir || "",
          pendidikan_pekerjaan: t.pendidikan_pekerjaan || "",
          oku: Boolean(t.oku),
          penyakit_kronik: t.penyakit_kronik || "",
        }))
      : [],
    penyakit_kronik: nilaiAwal?.penyakit_kronik || "",
    ketua_oku: Boolean(nilaiAwal?.ketua_oku),
    ada_terlantar: Boolean(nilaiAwal?.ada_terlantar),
    ibu_tunggal: Boolean(nilaiAwal?.ibu_tunggal),
    tinggal_sendiri: Boolean(nilaiAwal?.tinggal_sendiri),
    mualaf: Boolean(nilaiAwal?.mualaf),
    bil_anak_yatim:
      nilaiAwal?.bil_anak_yatim !== undefined &&
      nilaiAwal?.bil_anak_yatim !== null
        ? String(nilaiAwal.bil_anak_yatim)
        : "0",
    catatan: nilaiAwal?.catatan || "",
    persetujuanPdpa: Boolean(nilaiAwal?.persetujuan_pdpa),
    persetujuanWhatsapp:
      nilaiAwal?.persetujuan_whatsapp !== undefined
        ? Boolean(nilaiAwal.persetujuan_whatsapp)
        : true,
  };
}

export default function BorangIsiRumah({
  senaraiZon = [],
  nilaiAwal = null,
  mod = "ahli",
  laluanSelepasBerjaya = null,
}) {
  const router = useRouter();
  const kunciDraf = `ekariah_draf_${mod}_${nilaiAwal?.id || "baru"}`;

  const [langkah, setLangkah] = useState(1);
  const [data, setData] = useState(() => ciptaDataLalai(nilaiAwal));
  const [ralatLangkah, setRalatLangkah] = useState("");
  const [mesejBerjaya, setMesejBerjaya] = useState("");
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const sudahMuatRef = useRef(false);

  // Muat draf daripada sessionStorage sekali selepas mount
  useEffect(() => {
    let aktif = true;

    queueMicrotask(() => {
      if (!aktif) return;
      try {
        const tersimpan = window.sessionStorage.getItem(kunciDraf);
        if (tersimpan) {
          const parsed = JSON.parse(tersimpan);
          setData((semasa) => {
            const gabungan = { ...semasa, ...parsed };
            return {
              ...gabungan,
              tanggungan: Array.isArray(gabungan.tanggungan)
                ? gabungan.tanggungan.map((t) => ({
                    ...t,
                    nama: t.nama || "",
                    hubungan: t.hubungan || "anak",
                    tarikh_lahir: t.tarikh_lahir || "",
                    pendidikan_pekerjaan: t.pendidikan_pekerjaan || "",
                    oku: Boolean(t.oku),
                    penyakit_kronik: t.penyakit_kronik || "",
                  }))
                : [],
            };
          });
        }
      } catch {
        // Abaikan jika sessionStorage tidak tersedia
      } finally {
        sudahMuatRef.current = true;
      }
    });

    return () => {
      aktif = false;
    };
  }, [kunciDraf]);

  // Simpan draf setiap kali data berubah
  useEffect(() => {
    if (!sudahMuatRef.current) return;
    try {
      window.sessionStorage.setItem(kunciDraf, JSON.stringify(data));
    } catch {
      // Abaikan jika ruang penuh
    }
  }, [data, kunciDraf]);

  function ubahMedan(namaMedan, nilai) {
    setRalatLangkah("");
    setData((semasa) => {
      const kemaskini = { ...semasa, [namaMedan]: nilai };
      // Auto-hidup togol ibu tunggal jika status perkahwinan = ibu_tunggal
      if (namaMedan === "status_perkahwinan" && nilai === "ibu_tunggal") {
        kemaskini.ibu_tunggal = true;
      }
      return kemaskini;
    });
  }

  function togolBantuan(namaBantuan) {
    setData((semasa) => {
      const wujud = semasa.bantuan_diterima.includes(namaBantuan);
      return {
        ...semasa,
        bantuan_diterima: wujud
          ? semasa.bantuan_diterima.filter((b) => b !== namaBantuan)
          : [...semasa.bantuan_diterima, namaBantuan],
      };
    });
  }

  function tambahTanggungan() {
    if (data.tanggungan.length >= 20) {
      setRalatLangkah("Bilangan tanggungan maksimum ialah 20 orang.");
      return;
    }
    setData((semasa) => ({
      ...semasa,
      tanggungan: [
        ...semasa.tanggungan,
        {
          nama: "",
          hubungan: "anak",
          tarikh_lahir: "",
          pendidikan_pekerjaan: "",
          oku: false,
          penyakit_kronik: "",
        },
      ],
    }));
  }

  function buangTanggungan(indeks) {
    setData((semasa) => ({
      ...semasa,
      tanggungan: semasa.tanggungan.filter((_, i) => i !== indeks),
    }));
  }

  function ubahTanggungan(indeks, medan, nilai) {
    setRalatLangkah("");
    setData((semasa) => ({
      ...semasa,
      tanggungan: semasa.tanggungan.map((item, i) =>
        i === indeks ? { ...item, [medan]: nilai } : item
      ),
    }));
  }

  function sahkanLangkahSemasa() {
    const petaSkema = {
      1: skemaLangkah1,
      2: skemaLangkah2,
      3: skemaLangkah3,
      4: skemaLangkah4,
      5: skemaLangkah5,
    };

    const hasil = petaSkema[langkah].safeParse(data);
    if (!hasil.success) {
      setRalatLangkah(
        hasil.error.issues[0]?.message ||
          "Sila semak medan wajib sebelum meneruskan."
      );
      return false;
    }

    setRalatLangkah("");
    return true;
  }

  function keLangkahSeterusnya(e) {
    e?.preventDefault();
    if (sahkanLangkahSemasa() && langkah < 5) {
      setLangkah((semasa) => semasa + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function keLangkahSebelumnya() {
    setRalatLangkah("");
    if (langkah > 1) {
      setLangkah((semasa) => semasa - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function kendaliHantar(e) {
    e.preventDefault();
    if (langkah !== 5) return;
    if (!sahkanLangkahSemasa()) return;

    setSedangSimpan(true);
    setRalatLangkah("");
    setMesejBerjaya("");

    try {
      const keputusan = await simpanIsiRumah({
        ...data,
        persetujuan_whatsapp: data.persetujuanWhatsapp,
        mod,
      });

      if (keputusan.status === "ralat") {
        setRalatLangkah(keputusan.mesej);
        return;
      }

      // Padam draf daripada sessionStorage selepas berjaya
      try {
        window.sessionStorage.removeItem(kunciDraf);
      } catch {
        // Abaikan
      }

      setMesejBerjaya(keputusan.mesej);

      const destinasi =
        laluanSelepasBerjaya ||
        (mod === "staf" && keputusan.id
          ? `/isi-rumah/${keputusan.id}`
          : "/profil-keluarga");

      router.push(destinasi);
      router.refresh();
    } catch {
      setRalatLangkah("Ralat sambungan berlaku. Sila cuba semula.");
    } finally {
      setSedangSimpan(false);
    }
  }

  const umurKetua = umurDariKP(data.no_kp);
  const bilAhli = 1 + data.tanggungan.length;
  const pendapatanAngka = Number(data.pendapatan_bulanan) || 0;
  const kategori = kategoriPendapatan(pendapatanAngka);
  const nilaiPerKapita = perKapita(pendapatanAngka, data.tanggungan.length);
  const namaZonDipilih =
    senaraiZon.find((z) => z.id === data.zon_id)?.nama || "-";

  return (
    <div className={gaya.susunAtur}>
      <div className={gaya.kadBorang}>
        <nav
          className={gaya.penunjukKemajuan}
          aria-label="Kemajuan pendaftaran"
        >
          {LANGKAH_LABEL.map((label, idx) => {
            const nombor = idx + 1;
            const kelas =
              nombor === langkah
                ? `${gaya.langkahItem} ${gaya.langkahAktif}`
                : nombor < langkah
                ? `${gaya.langkahItem} ${gaya.langkahSelesai}`
                : gaya.langkahItem;

            const bolehKlik = Boolean(nilaiAwal?.id) || nombor < langkah;

            return (
              <button
                key={label}
                type="button"
                className={kelas}
                aria-current={nombor === langkah ? "step" : undefined}
                disabled={!bolehKlik && nombor !== langkah}
                onClick={() => {
                  if (bolehKlik) {
                    setRalatLangkah("");
                    setLangkah(nombor);
                  }
                }}
                style={{ cursor: bolehKlik ? "pointer" : "default" }}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <form onSubmit={kendaliHantar} noValidate>
          {/* LANGKAH 1: KETUA KELUARGA */}
          {langkah === 1 && (
            <div>
              <h2 className={gaya.tajukLangkah}>1. Maklumat Ketua Keluarga</h2>
              <div className={gaya.gridMedan}>
                <div className={`${gaya.kumpulanMedan} ${gaya.medanPenuh}`}>
                  <label htmlFor="nama_ketua" className={gaya.label}>
                    Nama Penuh Ketua Keluarga
                  </label>
                  <input
                    id="nama_ketua"
                    type="text"
                    value={data.nama_ketua}
                    onChange={(e) => ubahMedan("nama_ketua", e.target.value)}
                    className={gaya.input}
                    required
                  />
                </div>

                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="no_kp" className={gaya.label}>
                    No. Kad Pengenalan
                  </label>
                  <input
                    id="no_kp"
                    type="text"
                    inputMode="numeric"
                    maxLength={14}
                    placeholder="Contoh: 850101101234"
                    value={data.no_kp}
                    onChange={(e) => ubahMedan("no_kp", e.target.value)}
                    className={gaya.input}
                    required
                  />
                  {umurKetua !== null && (
                    <div className={gaya.infoUmur}>
                      Umur dikira automatik: {umurKetua} tahun
                    </div>
                  )}
                </div>

                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="jantina" className={gaya.label}>
                    Jantina
                  </label>
                  <select
                    id="jantina"
                    value={data.jantina}
                    onChange={(e) => ubahMedan("jantina", e.target.value)}
                    className={gaya.pilih}
                  >
                    <option value="lelaki">Lelaki</option>
                    <option value="perempuan">Perempuan</option>
                  </select>
                </div>

                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="telefon" className={gaya.label}>
                    No. Telefon
                  </label>
                  <input
                    id="telefon"
                    type="tel"
                    inputMode="numeric"
                    maxLength={13}
                    placeholder="Contoh: 0123456789"
                    value={data.telefon}
                    onChange={(e) => ubahMedan("telefon", e.target.value)}
                    className={gaya.input}
                    required
                  />
                </div>

                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="status_perkahwinan" className={gaya.label}>
                    Status Perkahwinan
                  </label>
                  <select
                    id="status_perkahwinan"
                    value={data.status_perkahwinan}
                    onChange={(e) =>
                      ubahMedan("status_perkahwinan", e.target.value)
                    }
                    className={gaya.pilih}
                  >
                    <option value="berkahwin">Berkahwin</option>
                    <option value="bujang">Bujang</option>
                    <option value="ibu_tunggal">Ibu Tunggal</option>
                    <option value="bapa_tunggal">Bapa Tunggal</option>
                    <option value="duda_balu">Duda / Balu</option>
                  </select>
                </div>

                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="zon_id" className={gaya.label}>
                    Zon Kariah
                  </label>
                  <select
                    id="zon_id"
                    value={data.zon_id}
                    onChange={(e) => ubahMedan("zon_id", e.target.value)}
                    className={gaya.pilih}
                    required
                  >
                    <option value="">-- Pilih Zon --</option>
                    {senaraiZon.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="pekerjaan" className={gaya.label}>
                    Pekerjaan
                  </label>
                  <input
                    id="pekerjaan"
                    type="text"
                    placeholder="Contoh: Pesara / Berniaga sendiri"
                    value={data.pekerjaan}
                    onChange={(e) => ubahMedan("pekerjaan", e.target.value)}
                    className={gaya.input}
                  />
                </div>

                <div className={`${gaya.kumpulanMedan} ${gaya.medanPenuh}`}>
                  <label htmlFor="alamat" className={gaya.label}>
                    Alamat Kediaman Lengkap
                  </label>
                  <textarea
                    id="alamat"
                    value={data.alamat}
                    onChange={(e) => ubahMedan("alamat", e.target.value)}
                    className={gaya.teksKawasan}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* LANGKAH 2: EKONOMI */}
          {langkah === 2 && (
            <div>
              <h2 className={gaya.tajukLangkah}>2. Maklumat Ekonomi</h2>
              <div className={gaya.gridMedan}>
                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="pendapatan_bulanan" className={gaya.label}>
                    Pendapatan Isi Rumah Sebulan (RM)
                  </label>
                  <input
                    id="pendapatan_bulanan"
                    type="number"
                    min="0"
                    step="1"
                    value={data.pendapatan_bulanan}
                    onChange={(e) =>
                      ubahMedan("pendapatan_bulanan", e.target.value)
                    }
                    className={gaya.input}
                    required
                  />
                </div>

                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="status_kediaman" className={gaya.label}>
                    Status Kediaman
                  </label>
                  <select
                    id="status_kediaman"
                    value={data.status_kediaman}
                    onChange={(e) =>
                      ubahMedan("status_kediaman", e.target.value)
                    }
                    className={gaya.pilih}
                  >
                    <option value="milik_sendiri">Milik Sendiri</option>
                    <option value="sewa">Sewa</option>
                    <option value="menumpang">Menumpang Keluarga</option>
                    <option value="kuarters">Kuarters</option>
                    <option value="lain_lain">Lain-lain</option>
                  </select>
                </div>

                <div className={`${gaya.kumpulanMedan} ${gaya.medanPenuh}`}>
                  <span className={gaya.label}>Bantuan Diterima (jika ada)</span>
                  <div className={gaya.kumpulanSemak}>
                    {SENARAI_BANTUAN.map((item) => (
                      <label key={item} className={gaya.labelSemak}>
                        <input
                          type="checkbox"
                          checked={data.bantuan_diterima.includes(item)}
                          onChange={() => togolBantuan(item)}
                        />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* LANGKAH 3: TANGGUNGAN */}
          {langkah === 3 && (
            <div>
              <h2 className={gaya.tajukLangkah}>
                3. Senarai Tanggungan ({data.tanggungan.length}/20)
              </h2>

              {data.tanggungan.length === 0 && (
                <p>Tiada tanggungan ditambah. Klik butang di bawah jika ada.</p>
              )}

              {data.tanggungan.map((item, idx) => (
                <div key={idx} className={gaya.kadTanggungan}>
                  <div className={gaya.kepalaTanggungan}>
                    <strong>Tanggungan #{idx + 1}</strong>
                    <button
                      type="button"
                      onClick={() => buangTanggungan(idx)}
                      className={gaya.butangBuang}
                    >
                      Buang
                    </button>
                  </div>

                  <div className={gaya.gridMedan}>
                    <div className={gaya.kumpulanMedan}>
                      <label className={gaya.label}>Nama Penuh</label>
                      <input
                        type="text"
                        value={item.nama}
                        onChange={(e) =>
                          ubahTanggungan(idx, "nama", e.target.value)
                        }
                        className={gaya.input}
                      />
                    </div>

                    <div className={gaya.kumpulanMedan}>
                      <label className={gaya.label}>Hubungan</label>
                      <select
                        value={item.hubungan}
                        onChange={(e) =>
                          ubahTanggungan(idx, "hubungan", e.target.value)
                        }
                        className={gaya.pilih}
                      >
                        <option value="pasangan">Pasangan</option>
                        <option value="anak">Anak</option>
                        <option value="ibu_bapa">Ibu / Bapa</option>
                        <option value="cucu">Cucu</option>
                        <option value="lain_lain">Lain-lain</option>
                      </select>
                    </div>

                    <div className={gaya.kumpulanMedan}>
                      <label className={gaya.label}>Tarikh Lahir</label>
                      <input
                        type="date"
                        value={item.tarikh_lahir}
                        onChange={(e) =>
                          ubahTanggungan(idx, "tarikh_lahir", e.target.value)
                        }
                        className={gaya.input}
                      />
                    </div>

                    <div className={gaya.kumpulanMedan}>
                      <label className={gaya.label}>
                        Pendidikan / Pekerjaan
                      </label>
                      <input
                        type="text"
                        placeholder="Contoh: Sekolah Rendah / Pelajar"
                        value={item.pendidikan_pekerjaan}
                        onChange={(e) =>
                          ubahTanggungan(
                            idx,
                            "pendidikan_pekerjaan",
                            e.target.value
                          )
                        }
                        className={gaya.input}
                      />
                    </div>

                    <div className={gaya.kumpulanMedan}>
                      <label className={gaya.label}>
                        Penyakit Kronik (jika ada)
                      </label>
                      <input
                        type="text"
                        value={item.penyakit_kronik}
                        onChange={(e) =>
                          ubahTanggungan(
                            idx,
                            "penyakit_kronik",
                            e.target.value
                          )
                        }
                        className={gaya.input}
                      />
                    </div>

                    <div className={gaya.kumpulanMedan}>
                      <label className={gaya.label}>Status OKU</label>
                      <label className={gaya.labelSemak}>
                        <input
                          type="checkbox"
                          checked={Boolean(item.oku)}
                          onChange={(e) =>
                            ubahTanggungan(idx, "oku", e.target.checked)
                          }
                        />
                        <span>Pemegang Kad OKU</span>
                      </label>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={tambahTanggungan}
                className={gaya.butangTambah}
              >
                + Tambah Tanggungan
              </button>
            </div>
          )}

          {/* LANGKAH 4: KESIHATAN & KEBAJIKAN */}
          {langkah === 4 && (
            <div>
              <h2 className={gaya.tajukLangkah}>4. Kesihatan &amp; Kebajikan</h2>
              <div className={gaya.gridMedan}>
                <div className={`${gaya.kumpulanMedan} ${gaya.medanPenuh}`}>
                  <label htmlFor="penyakit_kronik" className={gaya.label}>
                    Penyakit Kronik Isi Rumah (jika ada)
                  </label>
                  <input
                    id="penyakit_kronik"
                    type="text"
                    placeholder="Contoh: Kencing manis, darah tinggi, dialisis"
                    value={data.penyakit_kronik}
                    onChange={(e) =>
                      ubahMedan("penyakit_kronik", e.target.value)
                    }
                    className={gaya.input}
                  />
                </div>

                <div className={`${gaya.kumpulanMedan} ${gaya.medanPenuh}`}>
                  <span className={gaya.label}>Status Khas Kebajikan</span>
                  <div className={gaya.kumpulanSemak}>
                    <label className={gaya.labelSemak}>
                      <input
                        type="checkbox"
                        checked={data.ketua_oku}
                        onChange={(e) =>
                          ubahMedan("ketua_oku", e.target.checked)
                        }
                      />
                      <span>Ketua Keluarga OKU</span>
                    </label>

                    <label className={gaya.labelSemak}>
                      <input
                        type="checkbox"
                        checked={data.ada_terlantar}
                        onChange={(e) =>
                          ubahMedan("ada_terlantar", e.target.checked)
                        }
                      />
                      <span>Ada Ahli Terlantar / Uzur</span>
                    </label>

                    <label className={gaya.labelSemak}>
                      <input
                        type="checkbox"
                        checked={data.ibu_tunggal}
                        onChange={(e) =>
                          ubahMedan("ibu_tunggal", e.target.checked)
                        }
                      />
                      <span>Ibu Tunggal</span>
                    </label>

                    <label className={gaya.labelSemak}>
                      <input
                        type="checkbox"
                        checked={data.tinggal_sendiri}
                        onChange={(e) =>
                          ubahMedan("tinggal_sendiri", e.target.checked)
                        }
                      />
                      <span>Tinggal Sendiri</span>
                    </label>

                    <label className={gaya.labelSemak}>
                      <input
                        type="checkbox"
                        checked={data.mualaf}
                        onChange={(e) => ubahMedan("mualaf", e.target.checked)}
                      />
                      <span>Mualaf</span>
                    </label>
                  </div>
                </div>

                <div className={gaya.kumpulanMedan}>
                  <label htmlFor="bil_anak_yatim" className={gaya.label}>
                    Bilangan Anak Yatim dalam Isi Rumah
                  </label>
                  <input
                    id="bil_anak_yatim"
                    type="number"
                    min="0"
                    max="20"
                    value={data.bil_anak_yatim}
                    onChange={(e) =>
                      ubahMedan("bil_anak_yatim", e.target.value)
                    }
                    className={gaya.input}
                  />
                </div>

                <div className={`${gaya.kumpulanMedan} ${gaya.medanPenuh}`}>
                  <label htmlFor="catatan" className={gaya.label}>
                    Catatan Tambahan (jika ada)
                  </label>
                  <textarea
                    id="catatan"
                    value={data.catatan}
                    onChange={(e) => ubahMedan("catatan", e.target.value)}
                    className={gaya.teksKawasan}
                  />
                </div>
              </div>
            </div>
          )}

          {/* LANGKAH 5: SEMAKAN & PDPA */}
          {langkah === 5 && (
            <div>
              <h2 className={gaya.tajukLangkah}>5. Semakan &amp; Persetujuan</h2>

              <div className={gaya.kotakSemakan}>
                <h3>Ketua Keluarga</h3>
                <p>
                  <strong>Nama:</strong> {data.nama_ketua} ({data.no_kp})
                </p>
                <p>
                  <strong>Telefon:</strong> {data.telefon}
                </p>
                <p>
                  <strong>Zon:</strong> {namaZonDipilih}
                </p>
                <p>
                  <strong>Alamat:</strong> {data.alamat}
                </p>
              </div>

              <div className={gaya.kotakSemakan}>
                <h3>Ekonomi &amp; Tanggungan</h3>
                <p>
                  <strong>Pendapatan:</strong> {formatRM(pendapatanAngka)} (
                  {kategori})
                </p>
                <p>
                  <strong>Bil. Tanggungan:</strong> {data.tanggungan.length}{" "}
                  orang
                </p>
                <p>
                  <strong>Bantuan Diterima:</strong>{" "}
                  {data.bantuan_diterima.length > 0
                    ? data.bantuan_diterima.join(", ")
                    : "Tiada"}
                </p>
              </div>

              <div className={gaya.kotakPdpa}>
                <strong>Notis Perlindungan Data Peribadi (PDPA):</strong> Data
                yang diberikan hanya digunakan oleh pihak pengurusan masjid dan
                AJK kebajikan untuk tujuan pengurusan kariah, khairat, dan
                penyaluran bantuan kebajikan sahaja.
              </div>

              <label className={gaya.labelSemak}>
                <input
                  type="checkbox"
                  checked={data.persetujuanPdpa}
                  onChange={(e) =>
                    ubahMedan("persetujuanPdpa", e.target.checked)
                  }
                />
                <span>
                  Saya mengesahkan maklumat di atas adalah benar dan bersetuju
                  dengan notis PDPA.
                </span>
              </label>

              <label
                className={gaya.labelSemak}
                style={{
                  marginTop: "10px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "8px",
                }}
              >
                <input
                  type="checkbox"
                  checked={data.persetujuanWhatsapp}
                  onChange={(e) =>
                    ubahMedan("persetujuanWhatsapp", e.target.checked)
                  }
                />
                <span>
                  Benarkan penerimaan hebahan rasmi, peringatan kuliah, dan
                  makluman kebajikan masjid melalui WhatsApp.
                </span>
              </label>
            </div>
          )}

          {ralatLangkah && (
            <div role="alert" className={gaya.notisRalat}>
              {ralatLangkah}
            </div>
          )}

          {mesejBerjaya && (
            <div role="status" className={gaya.notisBerjaya}>
              {mesejBerjaya}
            </div>
          )}

          <div className={gaya.barTindakan}>
            {langkah > 1 ? (
              <button
                type="button"
                onClick={keLangkahSebelumnya}
                className={gaya.butangSekunder}
                disabled={sedangSimpan}
              >
                Kembali
              </button>
            ) : (
              <div />
            )}

            {langkah < 5 ? (
              <button
                key="butang-seterusnya"
                type="button"
                onClick={keLangkahSeterusnya}
                className={gaya.butangUtama}
              >
                Seterusnya
              </button>
            ) : (
              <button
                key="butang-hantar"
                type="submit"
                className={gaya.butangUtama}
                disabled={sedangSimpan}
              >
                {sedangSimpan
                  ? "Menyimpan..."
                  : nilaiAwal?.id
                  ? "Simpan Kemas Kini"
                  : "Hantar Pendaftaran"}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* PANEL SISI: RINGKASAN PROFIL SECARA LANGSUNG */}
      <aside className={gaya.panelSisi} aria-label="Ringkasan profil">
        <h2 className={gaya.tajukPanel}>Ringkasan Profil</h2>
        <div className={gaya.barisPanel}>
          <span>Bilangan Ahli</span>
          <strong>{bilAhli} orang</strong>
        </div>
        <div className={gaya.barisPanel}>
          <span>Kategori Pendapatan</span>
          <span className={gaya.lencanaKategori}>{kategori}</span>
        </div>
        <div className={gaya.barisPanel}>
          <span>Per Kapita</span>
          <strong>{formatRM(nilaiPerKapita)}</strong>
        </div>
      </aside>
    </div>
  );
}