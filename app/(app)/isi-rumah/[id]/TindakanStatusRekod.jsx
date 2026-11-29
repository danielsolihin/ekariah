"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { kemaskiniStatusRekod } from "@/app/(app)/daftar/actions";
import gaya from "../isiRumah.module.css";

export default function TindakanStatusRekod({ isiRumahId, statusSemasa }) {
  const router = useRouter();
  const [sedangProses, setSedangProses] = useState(false);
  const [notis, setNotis] = useState({ jenis: "", mesej: "" });

  async function tukarStatus(statusBaharu) {
    setSedangProses(true);
    setNotis({ jenis: "", mesej: "" });

    try {
      const keputusan = await kemaskiniStatusRekod(isiRumahId, statusBaharu);
      setNotis({
        jenis: keputusan.status,
        mesej: keputusan.mesej,
      });
      if (keputusan.status === "berjaya") {
        router.refresh();
      }
    } catch {
      setNotis({
        jenis: "ralat",
        mesej: "Ralat sambungan berlaku.",
      });
    } finally {
      setSedangProses(false);
    }
  }

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
      {statusSemasa !== "disahkan" && (
        <button
          type="button"
          onClick={() => tukarStatus("disahkan")}
          disabled={sedangProses}
          className={gaya.butangUtama}
          style={{
            height: "44px",
            display: "inline-flex",
            alignItems: "center",
            padding: "0 16px",
            margin: 0,
          }}
        >
          {sedangProses ? "Memproses..." : "Sahkan Rekod"}
        </button>
      )}

      {statusSemasa !== "tidak_aktif" && (
        <button
          type="button"
          onClick={() => tukarStatus("tidak_aktif")}
          disabled={sedangProses}
          className={gaya.butangBahaya}
          style={{
            height: "44px",
            display: "inline-flex",
            alignItems: "center",
            padding: "0 16px",
            margin: 0,
          }}
        >
          Tandakan Tidak Aktif
        </button>
      )}

      {notis.jenis === "berjaya" && (
        <span
          role="status"
          className={gaya.notisBerjaya}
          style={{ margin: 0, padding: "8px 12px", fontSize: "0.85rem" }}
        >
          {notis.mesej}
        </span>
      )}
      {notis.jenis === "ralat" && (
        <span
          role="alert"
          className={gaya.notisRalat}
          style={{ margin: 0, padding: "8px 12px", fontSize: "0.85rem" }}
        >
          {notis.mesej}
        </span>
      )}
    </div>
  );
}