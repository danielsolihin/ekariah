"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatMasaKuliah, NAMA_HARI_MINGGU } from "@/lib/hebahan";
import { batalLanggananKuliah, simpanLanggananKuliah } from "./actions";
import gaya from "./kuliah.module.css";

function labelMingguBulan(mingguArr) {
  if (!Array.isArray(mingguArr) || mingguArr.length === 0) {
    return "Setiap minggu";
  }
  return `Minggu ke-${mingguArr.join(", ")}`;
}

export default function SenaraiSiriLangganan({
  senaraiSiri = [],
  petaLanggananAwal = {},
}) {
  const router = useRouter();
  const [petaLangganan, setPetaLangganan] = useState(petaLanggananAwal);
  const [asalLangganan, setAsalLangganan] = useState(petaLanggananAwal);
  if (petaLanggananAwal !== asalLangganan) {
    setAsalLangganan(petaLanggananAwal);
    setPetaLangganan(petaLanggananAwal);
  }

  const [pilihanMinit, setPilihanMinit] = useState(() => {
    const permulaan = {};
    for (const s of senaraiSiri) {
      permulaan[s.id] = petaLanggananAwal[s.id] || 30;
    }
    return permulaan;
  });
  const [sibukId, setSibukId] = useState(null);
  const [notis, setNotis] = useState("");

  async function togolLangganan(siriId) {
    setSibukId(siriId);
    setNotis("");
    const dilanggan = Boolean(petaLangganan[siriId]);

    try {
      if (dilanggan) {
        const res = await batalLanggananKuliah(siriId);
        setNotis(res.mesej);
        if (res.status === "berjaya") {
          setPetaLangganan((semasa) => {
            const baharu = { ...semasa };
            delete baharu[siriId];
            return baharu;
          });
          router.refresh();
        }
      } else {
        const minit = pilihanMinit[siriId] || 30;
        const res = await simpanLanggananKuliah(siriId, minit);
        setNotis(res.mesej);
        if (res.status === "berjaya") {
          setPetaLangganan((semasa) => ({
            ...semasa,
            [siriId]: res.minit_sebelum,
          }));
          router.refresh();
        }
      }
    } finally {
      setSibukId(null);
    }
  }

  async function tukarMinitLangganan(siriId, nilaiBaharu) {
    const minit = Number(nilaiBaharu);
    setPilihanMinit((semasa) => ({ ...semasa, [siriId]: minit }));

    if (petaLangganan[siriId]) {
      setSibukId(siriId);
      const res = await simpanLanggananKuliah(siriId, minit);
      setNotis(res.mesej);
      if (res.status === "berjaya") {
        setPetaLangganan((semasa) => ({ ...semasa, [siriId]: minit }));
      }
      setSibukId(null);
    }
  }

  if (senaraiSiri.length === 0) {
    return (
      <div className={gaya.kotakKosong}>
        Belum ada siri kuliah tetap didaftarkan.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {notis && (
        <div
          role="status"
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            background: "#dcfce7",
            color: "#166534",
            border: "1px solid #86efac",
            fontSize: "0.88rem",
          }}
        >
          {notis}
        </div>
      )}

      <div className={gaya.gridSiri}>
        {senaraiSiri.map((siri) => {
          const dilanggan = Boolean(petaLangganan[siri.id]);
          const minitSemasa =
            petaLangganan[siri.id] || pilihanMinit[siri.id] || 30;

          return (
            <div key={siri.id} className={gaya.kadSiri}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    padding: "3px 9px",
                    borderRadius: "999px",
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                  }}
                >
                  {siri.jenis}
                </span>
                <span style={{ fontSize: "0.82rem", color: "#4b5563" }}>
                  {NAMA_HARI_MINGGU[siri.hari_minggu]} •{" "}
                  {formatMasaKuliah(siri.masa)}
                </span>
              </div>

              <h3 style={{ margin: 0, fontSize: "1.08rem" }}>{siri.tajuk}</h3>
              {siri.kitab && (
                <div style={{ fontSize: "0.88rem", color: "#4b5563" }}>
                  📖 Kitab: <em>{siri.kitab}</em>
                </div>
              )}

              <div style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                🎙️{" "}
                {siri.penceramah
                  ? `${siri.penceramah.gelaran ? `${siri.penceramah.gelaran} ` : ""}${siri.penceramah.nama}`
                  : "Penceramah Jemputan"}
              </div>

              <div style={{ fontSize: "0.82rem", color: "#6b7280" }}>
                Kekerapan: {labelMingguBulan(siri.minggu_bulan)} (
                {siri.tempoh_minit} minit)
              </div>

              <div className={gaya.barLangganan}>
                <select
                  value={minitSemasa}
                  onChange={(e) => tukarMinitLangganan(siri.id, e.target.value)}
                  className={gaya.pilihMinit}
                  aria-label="Minit peringatan sebelum kuliah"
                >
                  <option value={10}>10 minit sebelum</option>
                  <option value={15}>15 minit sebelum</option>
                  <option value={30}>30 minit sebelum</option>
                  <option value={60}>60 minit sebelum</option>
                  <option value={120}>2 jam sebelum</option>
                </select>

                <button
                  type="button"
                  disabled={sibukId === siri.id}
                  onClick={() => togolLangganan(siri.id)}
                  className={
                    dilanggan
                      ? `${gaya.butangLoceng} ${gaya.butangLocengAktif}`
                      : gaya.butangLoceng
                  }
                >
                  {dilanggan ? "🔔 Dilanggan" : "🔕 Langgan"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}