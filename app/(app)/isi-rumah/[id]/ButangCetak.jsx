"use client";

import { useState } from "react";

export default function ButangCetak() {
  const [hover, setHover] = useState(false);

  function kendaliCetak(e) {
    e.preventDefault();
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        window.print();
      });
    }
  }

  return (
    <button
      type="button"
      onClick={kendaliCetak}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        height: "44px",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px",
        padding: "0 16px",
        margin: 0,
        borderRadius: "var(--radius-kawalan, 8px)",
        border: "1px solid var(--sempadan, #d1d5db)",
        backgroundColor: hover ? "#f3f4f6" : "#ffffff",
        color: "var(--teks-utama, #111827)",
        fontWeight: 600,
        fontSize: "0.95rem",
        fontFamily: "inherit",
        cursor: "pointer",
        userSelect: "none",
        transition: "background-color 0.15s ease, border-color 0.15s ease",
      }}
    >
      🖨️ Cetak Profil
    </button>
  );
}