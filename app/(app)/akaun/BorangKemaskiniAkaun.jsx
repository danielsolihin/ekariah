"use client";

import { useActionState } from "react";
import { kemaskiniProfilSendiri } from "./actions";
import gaya from "./akaun.module.css";

const KEADAAN_AWAL = {
  status: "sedia",
  mesej: "",
};

export default function BorangKemaskiniAkaun({ profil }) {
  const [keadaan, tindakanBorang, sedangDiproses] = useActionState(
    kemaskiniProfilSendiri,
    KEADAAN_AWAL
  );

  return (
    <div className={gaya.kad}>
      <div className={gaya.ringkasanAkaun}>
        <p className={gaya.barisRingkasan}>
          <strong>E-mel:</strong> {profil.emel || "-"}
        </p>
        <p className={gaya.barisRingkasan}>
          <strong>Peranan:</strong> {profil.peranan || "ahli"}
        </p>
      </div>

      <form action={tindakanBorang}>
        <div className={gaya.kumpulanMedan}>
          <label htmlFor="nama" className={gaya.labelMedan}>
            Nama Penuh
          </label>
          <input
            id="nama"
            name="nama"
            type="text"
            defaultValue={profil.nama || ""}
            required
            className={gaya.inputKawalan}
            disabled={sedangDiproses}
          />
        </div>

        <div className={gaya.kumpulanMedan}>
          <label htmlFor="telefon" className={gaya.labelMedan}>
            Nombor Telefon
          </label>
          <input
            id="telefon"
            name="telefon"
            type="tel"
            defaultValue={profil.telefon || ""}
            placeholder="Contoh: 012-345 6789"
            className={gaya.inputKawalan}
            disabled={sedangDiproses}
          />
        </div>

        <button
          type="submit"
          className={gaya.butangSimpan}
          disabled={sedangDiproses}
        >
          {sedangDiproses ? "Menyimpan..." : "Simpan Maklumat Akaun"}
        </button>
      </form>

      {keadaan.status === "berjaya" && (
        <div role="status" className={gaya.notisBerjaya}>
          {keadaan.mesej}
        </div>
      )}
      {keadaan.status === "ralat" && (
        <div role="alert" className={gaya.notisRalat}>
          {keadaan.mesej}
        </div>
      )}
    </div>
  );
}