"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {
  const [mod, setMod] = useState("masuk"); // "masuk" | "daftar"
  const [emel, setEmel] = useState("");
  const [kataLaluan, setKataLaluan] = useState("");
  const [tunjukKataLaluan, setTunjukKataLaluan] = useState(false);
  const [sedangMuat, setSedangMuat] = useState(false);
  const [ralat, setRalat] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setRalat("");
    setSedangMuat(true);
    try {
      // TODO: Kekalkan logik supabase.auth.signInWithPassword / signUp anda di sini
      console.log({ mod, emel, kataLaluan });
    } catch (err) {
      setRalat(err.message || "Gagal memproses permintaan.");
    } finally {
      setSedangMuat(false);
    }
  }

  return (
    <div className="login-shell">
      {/* PANEL KIRI: IDENTITI ISLAMIK & MASJID */}
      <aside className="login-hero">
        <div className="islamic-pattern" aria-hidden="true" />
        <div className="hero-content">
          <Link href="/" className="brand-badge">
            <span className="brand-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3c-2.5 2.5-5 4.5-5 8v9h10v-9c0-3.5-2.5-5.5-5-8Z" />
                <path d="M4 20h16M7 20v-6M17 20v-6M12 3V1" />
              </svg>
            </span>
            <div>
              <div className="brand-title">eKariah</div>
              <div className="brand-sub">Portal Rasmi Pengurusan Kariah</div>
            </div>
          </Link>

          <div className="hero-copy">
            <span className="salam-pill">✦ Assalamualaikum wbt</span>
            <h1>Menyantuni Anak Kariah dengan Tersusun &amp; Telus</h1>
            <p>
              Akses rekod isi rumah, status kebajikan, hebahan kuliah, serta
              notifikasi rasmi masjid dalam satu platform bersepadu.
            </p>
          </div>

          <ul className="hero-features">
            <li><span>01</span> Pendaftaran &amp; kemas kini maklumat isi rumah</li>
            <li><span>02</span> Semakan sejarah bantuan kebajikan &amp; asnaf</li>
            <li><span>03</span> Peringatan kuliah &amp; hebahan terus ke WhatsApp</li>
          </ul>
        </div>
      </aside>

      {/* PANEL KANAN: BORANG LOG MASUK */}
      <main className="login-main">
        <div className="login-card">
          <div className="card-header">
            <h2>{mod === "masuk" ? "Log Masuk Akaun" : "Daftar Akaun Baharu"}</h2>
            <p>
              {mod === "masuk"
                ? "Masukkan e-mel dan kata laluan berdaftar anda untuk meneruskan."
                : "Lengkapkan maklumat di bawah untuk mendaftar sebagai ahli kariah."}
            </p>
          </div>

          {/* TAB MOD */}
          <div className="tab-group" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mod === "masuk"}
              className={`tab-btn ${mod === "masuk" ? "active" : ""}`}
              onClick={() => setMod("masuk")}
            >
              Log Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mod === "daftar"}
              className={`tab-btn ${mod === "daftar" ? "active" : ""}`}
              onClick={() => setMod("daftar")}
            >
              Daftar Baru
            </button>
          </div>

          {ralat && <div className="alert-error">{ralat}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="emel">Alamat E-mel</label>
              <input
                id="emel"
                type="email"
                required
                placeholder="nama@contoh.com"
                value={emel}
                onChange={(e) => setEmel(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="kataLaluan">Kata Laluan</label>
              <div className="password-wrap">
                <input
                  id="kataLaluan"
                  type={tunjukKataLaluan ? "text" : "password"}
                  required
                  placeholder="Masukkan kata laluan"
                  value={kataLaluan}
                  onChange={(e) => setKataLaluan(e.target.value)}
                />
                <button
                  type="button"
                  className="toggle-pass"
                  onClick={() => setTunjukKataLaluan((v) => !v)}
                >
                  {tunjukKataLaluan ? "Sembunyi" : "Tunjuk"}
                </button>
              </div>
            </div>

            <button type="submit" className="submit-btn" disabled={sedangMuat}>
              {sedangMuat
                ? "Sedang memproses..."
                : mod === "masuk"
                ? "Log Masuk"
                : "Daftar Akaun"}
            </button>
          </form>

          <div className="elderly-note">
            <strong>Bantuan Warga Emas:</strong> Ahli kariah yang tidak
            mempunyai e-mel boleh meminta bantuan AJK masjid atau waris untuk
            mendaftarkan rekod isi rumah.
          </div>

          <div className="back-link-wrap">
            <Link href="/" className="back-link">
              ← Kembali ke Halaman Utama
            </Link>
          </div>
        </div>
      </main>

      <style jsx>{`
        .login-shell {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1.05fr 1fr;
          background: var(--latar, #faf8f5);
        }

        /* PANEL KIRI */
        .login-hero {
          position: relative;
          background: linear-gradient(155deg, #0b3948 0%, #0f4c5c 60%, #082a35 100%);
          color: #ffffff;
          padding: 48px 56px;
          display: flex;
          align-items: center;
          overflow: hidden;
        }

        .islamic-pattern {
          position: absolute;
          inset: 0;
          opacity: 0.08;
          background-image: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23c89b3c' stroke-width='1'%3E%3Cpath d='M30 0L60 30L30 60L0 30Z'/%3E%3Ccircle cx='30' cy='30' r='12'/%3E%3Cpath d='M30 10L50 30L30 50L10 30Z'/%3E%3C/g%3E%3C/svg%3E");
          background-size: 64px 64px;
        }

        .hero-content {
          position: relative;
          z-index: 1;
          max-width: 460px;
          display: flex;
          flex-direction: column;
          gap: 32px;
        }

        .brand-badge {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          text-decoration: none;
          color: #ffffff;
        }

        .brand-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          background: rgba(200, 155, 60, 0.16);
          border: 1px solid rgba(200, 155, 60, 0.45);
          color: #e6c273;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .brand-title {
          font-family: "Playfair Display", Georgia, serif;
          font-size: 1.35rem;
          font-weight: 700;
          line-height: 1.1;
        }

        .brand-sub {
          font-size: 0.78rem;
          color: rgba(255, 255, 255, 0.72);
        }

        .salam-pill {
          display: inline-block;
          padding: 6px 14px;
          border-radius: 999px;
          background: rgba(200, 155, 60, 0.15);
          border: 1px solid rgba(200, 155, 60, 0.4);
          color: #f3d796;
          font-size: 0.78rem;
          font-weight: 600;
          margin-bottom: 14px;
        }

        .hero-copy h1 {
          color: #ffffff;
          font-size: 2.15rem;
          line-height: 1.25;
          margin: 0 0 14px 0;
        }

        .hero-copy p {
          margin: 0;
          color: rgba(255, 255, 255, 0.82);
          line-height: 1.65;
          font-size: 0.94rem;
        }

        .hero-features {
          list-style: none;
          padding: 20px 0 0 0;
          margin: 0;
          border-top: 1px solid rgba(255, 255, 255, 0.14);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .hero-features li {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 0.88rem;
          color: rgba(255, 255, 255, 0.9);
        }

        .hero-features span {
          width: 26px;
          height: 26px;
          border-radius: 8px;
          background: rgba(200, 155, 60, 0.22);
          color: #f3d796;
          font-size: 0.72rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        /* PANEL KANAN */
        .login-main {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 32px 24px;
        }

        .login-card {
          width: 100%;
          max-width: 430px;
          background: #ffffff;
          border: 1px solid var(--sempadan, #e5dfd3);
          border-radius: 20px;
          padding: 36px 32px;
          box-shadow: 0 12px 36px rgba(11, 57, 72, 0.06);
          box-sizing: border-box;
        }

        .card-header h2 {
          margin: 0 0 6px 0;
          font-size: 1.6rem;
          color: var(--teks-utama, #0b3948);
        }

        .card-header p {
          margin: 0 0 24px 0;
          color: var(--teks-lembut, #64748b);
          font-size: 0.88rem;
          line-height: 1.5;
        }

        .tab-group {
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #f3efe8;
          padding: 4px;
          border-radius: 12px;
          margin-bottom: 22px;
        }

        .tab-btn {
          border: none;
          background: transparent;
          padding: 10px 12px;
          border-radius: 9px;
          font-weight: 600;
          font-size: 0.86rem;
          color: #475569;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .tab-btn.active {
          background: #ffffff;
          color: #0b3948;
          box-shadow: 0 2px 8px rgba(11, 57, 72, 0.08);
        }

        .alert-error {
          background: var(--ralat-bg, #fef2f2);
          color: var(--ralat-teks, #991b1b);
          border: 1px solid var(--ralat-sempadan, #fecaca);
          padding: 10px 12px;
          border-radius: 10px;
          font-size: 0.84rem;
          margin-bottom: 16px;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .form-group label {
          font-size: 0.84rem;
          font-weight: 600;
          color: #0b3948;
        }

        .form-group input {
          width: 100%;
          box-sizing: border-box;
          padding: 11px 14px;
          font-size: 0.92rem;
          border-radius: 10px;
        }

        .password-wrap {
          display: flex;
          gap: 8px;
          align-items: stretch;
        }

        .password-wrap input {
          flex: 1;
          min-width: 0;
        }

        .toggle-pass {
          padding: 0 14px;
          border-radius: 10px;
          border: 1px solid #d8d1c5;
          background: #faf8f5;
          color: #0b3948;
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }

        .toggle-pass:hover {
          background: #f3efe8;
        }

        .submit-btn {
          margin-top: 6px;
          width: 100%;
          padding: 12px 16px;
          border: none;
          border-radius: 10px;
          background: linear-gradient(135deg, #0f4c5c 0%, #0b3948 100%);
          color: #ffffff;
          font-size: 0.94rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }

        .submit-btn:hover:not(:disabled) {
          box-shadow: 0 6px 18px rgba(15, 76, 92, 0.25);
          transform: translateY(-1px);
        }

        .submit-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .elderly-note {
          margin-top: 22px;
          padding: 12px 14px;
          border-radius: 10px;
          background: #faf8f5;
          border-left: 3px solid var(--emas, #c89b3c);
          font-size: 0.8rem;
          line-height: 1.55;
          color: #475569;
        }

        .back-link-wrap {
          margin-top: 18px;
          text-align: center;
        }

        .back-link {
          font-size: 0.82rem;
          font-weight: 600;
          text-decoration: none;
          color: #0f4c5c;
        }

        .back-link:hover {
          text-decoration: underline;
        }

        @media (max-width: 900px) {
          .login-shell {
            grid-template-columns: 1fr;
          }
          .login-hero {
            padding: 32px 24px;
          }
          .hero-features {
            display: none;
          }
          .hero-copy h1 {
            font-size: 1.6rem;
          }
        }
      `}</style>
    </div>
  );
}