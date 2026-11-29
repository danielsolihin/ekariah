"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ciptaKlienPelayar } from "@/lib/supabase/client";
import gaya from "./login.module.css";

export default function BorangLogMasuk({ ralatAwal = "" }) {
  const router = useRouter();
  const [mod, setMod] = useState("log_masuk"); // "log_masuk" | "daftar"
  const [nama, setNama] = useState("");
  const [emel, setEmel] = useState("");
  const [kataLaluan, setKataLaluan] = useState("");
  const [tunjukKataLaluan, setTunjukKataLaluan] = useState(false);
  const [sedangDiproses, setSedangDiproses] = useState(false);
  const [mesejBerjaya, setMesejBerjaya] = useState("");
  const [mesejRalat, setMesejRalat] = useState(ralatAwal);

  function tukarMod(modBaharu) {
    setMod(modBaharu);
    setMesejRalat("");
    setMesejBerjaya("");
  }

  async function kendaliHantar(e) {
    e.preventDefault();
    setMesejRalat("");
    setMesejBerjaya("");

    const emelBersih = emel.trim();
    const namaBersih = nama.trim();

    if (mod === "daftar" && namaBersih.length < 2) {
      setMesejRalat("Sila masukkan nama penuh (sekurang-kurangnya 2 aksara).");
      return;
    }

    if (!emelBersih) {
      setMesejRalat("Sila masukkan alamat e-mel anda.");
      return;
    }

    if (kataLaluan.length < 6) {
      setMesejRalat("Kata laluan mesti sekurang-kurangnya 6 aksara.");
      return;
    }

    setSedangDiproses(true);

    try {
      const supabase = ciptaKlienPelayar();

      if (mod === "log_masuk") {
        const { error } = await supabase.auth.signInWithPassword({
          email: emelBersih,
          password: kataLaluan,
        });

        if (error) {
          setMesejRalat(
            error.message === "Invalid login credentials"
              ? "E-mel atau kata laluan tidak tepat. Sila semak semula."
              : `Gagal log masuk: ${error.message}`
          );
          return;
        }

        router.push("/akaun");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: emelBersih,
          password: kataLaluan,
          options: {
            data: {
              nama: namaBersih,
            },
          },
        });

        if (error) {
          setMesejRalat(`Gagal mendaftar akaun: ${error.message}`);
          return;
        }

        if (data?.session) {
          router.push("/akaun");
          router.refresh();
        } else {
          setMesejBerjaya(
            "Akaun berjaya didaftarkan. Sila log masuk menggunakan e-mel dan kata laluan anda."
          );
          setMod("log_masuk");
          setKataLaluan("");
        }
      }
    } catch {
      setMesejRalat("Ralat sambungan berlaku. Sila cuba semula.");
    } finally {
      setSedangDiproses(false);
    }
  }

  return (
    <div>
      <div className={gaya.togolKumpulan} role="tablist" aria-label="Pilih mod akses">
        <button
          type="button"
          role="tab"
          aria-selected={mod === "log_masuk"}
          className={`${gaya.butangTogol} ${
            mod === "log_masuk" ? gaya.butangTogolAktif : ""
          }`}
          onClick={() => tukarMod("log_masuk")}
          disabled={sedangDiproses}
        >
          Log Masuk
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mod === "daftar"}
          className={`${gaya.butangTogol} ${
            mod === "daftar" ? gaya.butangTogolAktif : ""
          }`}
          onClick={() => tukarMod("daftar")}
          disabled={sedangDiproses}
        >
          Daftar Baru
        </button>
      </div>

      <form onSubmit={kendaliHantar} noValidate>
        {mod === "daftar" && (
          <div className={gaya.kumpulanMedan}>
            <label htmlFor="nama" className={gaya.label}>
              Nama Penuh
            </label>
            <input
              id="nama"
              name="nama"
              type="text"
              autoComplete="name"
              required
              placeholder="Contoh: Ahmad bin Abdullah"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className={gaya.input}
              disabled={sedangDiproses}
            />
          </div>
        )}

        <div className={gaya.kumpulanMedan}>
          <label htmlFor="emel" className={gaya.label}>
            Alamat E-mel
          </label>
          <input
            id="emel"
            name="emel"
            type="email"
            autoComplete="email"
            required
            placeholder="contoh@emel.com"
            value={emel}
            onChange={(e) => setEmel(e.target.value)}
            className={gaya.input}
            disabled={sedangDiproses}
          />
        </div>

        <div className={gaya.kumpulanMedan}>
          <label htmlFor="kataLaluan" className={gaya.label}>
            Kata Laluan
          </label>
          <div className={gaya.bungkusKataLaluan}>
            <input
              id="kataLaluan"
              name="kataLaluan"
              type={tunjukKataLaluan ? "text" : "password"}
              autoComplete={
                mod === "log_masuk" ? "current-password" : "new-password"
              }
              required
              minLength={6}
              placeholder="Minimum 6 aksara"
              value={kataLaluan}
              onChange={(e) => setKataLaluan(e.target.value)}
              className={gaya.input}
              disabled={sedangDiproses}
            />
            <button
              type="button"
              className={gaya.butangTunjuk}
              onClick={() => setTunjukKataLaluan((semasa) => !semasa)}
              disabled={sedangDiproses}
            >
              {tunjukKataLaluan ? "Sorok" : "Tunjuk"}
            </button>
          </div>
        </div>

        <button type="submit" className={gaya.butang} disabled={sedangDiproses}>
          {sedangDiproses
            ? "Memproses..."
            : mod === "log_masuk"
            ? "Log Masuk"
            : "Daftar Akaun"}
        </button>

        {mesejBerjaya && (
          <div role="status" className={gaya.notisBerjaya}>
            {mesejBerjaya}
          </div>
        )}

        {mesejRalat && (
          <div role="alert" className={gaya.notisRalat}>
            {mesejRalat}
          </div>
        )}

        <p className={gaya.notaBawah}>
          Ahli warga emas yang tidak mempunyai e-mel boleh meminta bantuan AJK masjid atau waris untuk mendaftarkan rekod isi rumah.
        </p>
      </form>
    </div>
  );
}