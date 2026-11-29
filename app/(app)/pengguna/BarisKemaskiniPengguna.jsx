"use client";

import { useActionState } from "react";
import { kemaskiniPerananDanZon } from "./actions";
import gaya from "./pengguna.module.css";

const KEADAAN_AWAL = {
  status: "sedia",
  mesej: "",
};

const SENARAI_PERANAN = [
  { nilai: "pentadbir", label: "Pentadbir" },
  { nilai: "ajk_kebajikan", label: "AJK Kebajikan" },
  { nilai: "wakil_zon", label: "Wakil Zon" },
  { nilai: "ahli", label: "Ahli" },
];

export default function BarisKemaskiniPengguna({ pengguna, senaraiZon }) {
  const [keadaan, tindakanBorang, sedangDiproses] = useActionState(
    kemaskiniPerananDanZon,
    KEADAAN_AWAL
  );

  return (
    <div>
      <form action={tindakanBorang} className={gaya.borangBaris}>
        <input type="hidden" name="profilId" value={pengguna.id} />

        <label htmlFor={`peranan-${pengguna.id}`} className={gaya.tersembunyi}>
          Peranan untuk {pengguna.nama || pengguna.emel}
        </label>
        <select
          id={`peranan-${pengguna.id}`}
          name="peranan"
          defaultValue={pengguna.peranan}
          aria-label={`Peranan untuk ${pengguna.nama || pengguna.emel}`}
          className={gaya.pilihKawalan}
          disabled={sedangDiproses}
        >
          {SENARAI_PERANAN.map((item) => (
            <option key={item.nilai} value={item.nilai}>
              {item.label}
            </option>
          ))}
        </select>

        <label htmlFor={`zon-${pengguna.id}`} className={gaya.tersembunyi}>
          Zon untuk {pengguna.nama || pengguna.emel}
        </label>
        <select
          id={`zon-${pengguna.id}`}
          name="zonId"
          defaultValue={pengguna.zon_id || ""}
          aria-label={`Zon untuk ${pengguna.nama || pengguna.emel}`}
          className={gaya.pilihKawalan}
          disabled={sedangDiproses}
        >
          <option value="">Tiada Zon</option>
          {senaraiZon.map((zon) => (
            <option key={zon.id} value={zon.id}>
              {zon.nama}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className={gaya.butangSimpan}
          disabled={sedangDiproses}
        >
          {sedangDiproses ? "Menyimpan..." : "Simpan"}
        </button>
      </form>

      {keadaan.status === "berjaya" && (
        <div role="status" className={gaya.notisMiniBerjaya}>
          ✓ {keadaan.mesej}
        </div>
      )}
      {keadaan.status === "ralat" && (
        <div role="alert" className={gaya.notisMiniRalat}>
          ✕ {keadaan.mesej}
        </div>
      )}
    </div>
  );
}