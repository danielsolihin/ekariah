import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import dotenv from "dotenv";

// Baca pemboleh ubah daripada .env.local
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const { Client } = pg;

const skripMigrasiAsas = `-- ============================================================================
-- eKariah — Migrasi 001: Skema Teras, Fungsi Keselamatan, Audit Log & RLS
-- Dijana secara automatik oleh scripts/bina-database.js
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. JADUAL TERAS
-- ----------------------------------------------------------------------------

-- 1.1 Jadual Zon Kariah
CREATE TABLE IF NOT EXISTS public.zon (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nama text NOT NULL UNIQUE,
  keterangan text,
  dicipta_pada timestamptz NOT NULL DEFAULT now()
);

-- 1.2 Jadual Profil Pengguna (sambungan kepada auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nama text NOT NULL DEFAULT '',
  telefon text,
  peranan text NOT NULL DEFAULT 'ahli'
    CHECK (peranan IN ('pentadbir', 'ajk_kebajikan', 'wakil_zon', 'ahli')),
  zon_id uuid REFERENCES public.zon(id) ON DELETE SET NULL,
  dicipta_pada timestamptz NOT NULL DEFAULT now(),
  dikemaskini_pada timestamptz NOT NULL DEFAULT now()
);

-- 1.3 Jadual Isi Rumah
CREATE TABLE IF NOT EXISTS public.isi_rumah (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pemilik_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  nama_ketua text NOT NULL,
  no_kp text NOT NULL UNIQUE,
  jantina text NOT NULL CHECK (jantina IN ('lelaki', 'perempuan')),
  telefon text NOT NULL,
  alamat text NOT NULL,
  zon_id uuid NOT NULL REFERENCES public.zon(id) ON DELETE RESTRICT,
  status_perkahwinan text NOT NULL
    CHECK (status_perkahwinan IN ('bujang', 'berkahwin', 'balu_duda', 'bercerai')),
  pekerjaan text,
  status_kediaman text NOT NULL
    CHECK (status_kediaman IN ('milik_sendiri', 'sewa', 'menumpang', 'kuarters', 'lain_lain')),
  status_rekod text NOT NULL DEFAULT 'menunggu'
    CHECK (status_rekod IN ('menunggu', 'disahkan', 'tidak_aktif')),
  dicipta_oleh uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  dicipta_pada timestamptz NOT NULL DEFAULT now(),
  dikemaskini_pada timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_isi_rumah_zon ON public.isi_rumah(zon_id);
CREATE INDEX IF NOT EXISTS idx_isi_rumah_pemilik ON public.isi_rumah(pemilik_id);
CREATE INDEX IF NOT EXISTS idx_isi_rumah_status ON public.isi_rumah(status_rekod);

-- 1.4 Jadual Kebajikan (1-ke-1 dengan isi_rumah, wajib persetujuan PDPA)
CREATE TABLE IF NOT EXISTS public.kebajikan (
  isi_rumah_id uuid PRIMARY KEY REFERENCES public.isi_rumah(id) ON DELETE CASCADE,
  pendapatan_bulanan numeric(10, 2) NOT NULL DEFAULT 0 CHECK (pendapatan_bulanan >= 0),
  bantuan text[] NOT NULL DEFAULT '{}',
  penyakit_kronik text[] NOT NULL DEFAULT '{}',
  ketua_oku boolean NOT NULL DEFAULT false,
  ada_terlantar boolean NOT NULL DEFAULT false,
  ibu_tunggal boolean NOT NULL DEFAULT false,
  tinggal_sendiri boolean NOT NULL DEFAULT false,
  mualaf boolean NOT NULL DEFAULT false,
  bil_anak_yatim integer NOT NULL DEFAULT 0 CHECK (bil_anak_yatim >= 0),
  catatan text,
  persetujuan_pdpa_pada timestamptz NOT NULL,
  dikemaskini_pada timestamptz NOT NULL DEFAULT now()
);

-- 1.5 Jadual Tanggungan
CREATE TABLE IF NOT EXISTS public.tanggungan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  isi_rumah_id uuid NOT NULL REFERENCES public.isi_rumah(id) ON DELETE CASCADE,
  nama text NOT NULL,
  hubungan text NOT NULL,
  tarikh_lahir date NOT NULL,
  oku boolean NOT NULL DEFAULT false,
  pendidikan_pekerjaan text,
  penyakit_kronik text[] NOT NULL DEFAULT '{}',
  dicipta_pada timestamptz NOT NULL DEFAULT now(),
  dikemaskini_pada timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tanggungan_isi_rumah ON public.tanggungan(isi_rumah_id);

-- 1.6 Jadual Audit Log (Kekal & Tidak Boleh Diubah)
CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jadual text NOT NULL,
  rekod_id text NOT NULL,
  tindakan text NOT NULL CHECK (tindakan IN ('INSERT', 'UPDATE', 'DELETE', 'EXPORT')),
  oleh uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  data_lama jsonb,
  data_baru jsonb,
  pada timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_jadual_pada ON public.audit_log(jadual, pada DESC);

-- ----------------------------------------------------------------------------
-- 2. FUNGSI SQL PEMBANTU KESELAMATAN (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.peranan_saya()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT peranan FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.zon_saya()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT zon_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.adalah_staf()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.peranan_saya() IN ('pentadbir', 'ajk_kebajikan'), false);
$$;

CREATE OR REPLACE FUNCTION public.boleh_lihat_isi_rumah(sasaran_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.isi_rumah ir
    WHERE ir.id = sasaran_id
      AND (
        public.adalah_staf()
        OR ir.pemilik_id = auth.uid()
        OR (
          public.peranan_saya() = 'wakil_zon'
          AND ir.zon_id IS NOT NULL
          AND ir.zon_id = public.zon_saya()
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.boleh_urus_kebajikan(sasaran_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.isi_rumah ir
    WHERE ir.id = sasaran_id
      AND (
        public.adalah_staf()
        OR ir.pemilik_id = auth.uid()
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. PENCETUS (TRIGGERS): MASA KEMASKINI, PROFIL AUTOMATIK & AUDIT LOG
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.kemaskini_masa_diubah()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.dikemaskini_pada = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_masa ON public.profiles;
CREATE TRIGGER trg_profiles_masa
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.kemaskini_masa_diubah();

DROP TRIGGER IF EXISTS trg_isi_rumah_masa ON public.isi_rumah;
CREATE TRIGGER trg_isi_rumah_masa
  BEFORE UPDATE ON public.isi_rumah
  FOR EACH ROW EXECUTE FUNCTION public.kemaskini_masa_diubah();

DROP TRIGGER IF EXISTS trg_kebajikan_masa ON public.kebajikan;
CREATE TRIGGER trg_kebajikan_masa
  BEFORE UPDATE ON public.kebajikan
  FOR EACH ROW EXECUTE FUNCTION public.kemaskini_masa_diubah();

DROP TRIGGER IF EXISTS trg_tanggungan_masa ON public.tanggungan;
CREATE TRIGGER trg_tanggungan_masa
  BEFORE UPDATE ON public.tanggungan
  FOR EACH ROW EXECUTE FUNCTION public.kemaskini_masa_diubah();

-- Cipta rekod profiles secara automatik apabila pengguna log masuk kali pertama
CREATE OR REPLACE FUNCTION public.urus_pengguna_baru()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nama, peranan)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nama', split_part(NEW.email, '@', 1), 'Ahli Kariah'),
    'ahli'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.urus_pengguna_baru();

-- Rekod semua perubahan data peribadi dalam audit_log
CREATE OR REPLACE FUNCTION public.rekod_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  id_rekod text;
  json_lama jsonb := NULL;
  json_baru jsonb := NULL;
BEGIN
  IF TG_OP = 'DELETE' THEN
    json_lama := to_jsonb(OLD);
    id_rekod := COALESCE(json_lama->>'id', json_lama->>'isi_rumah_id', 'tiada_id');
  ELSIF TG_OP = 'UPDATE' THEN
    json_lama := to_jsonb(OLD);
    json_baru := to_jsonb(NEW);
    id_rekod := COALESCE(json_baru->>'id', json_baru->>'isi_rumah_id', 'tiada_id');
  ELSIF TG_OP = 'INSERT' THEN
    json_baru := to_jsonb(NEW);
    id_rekod := COALESCE(json_baru->>'id', json_baru->>'isi_rumah_id', 'tiada_id');
  END IF;

  INSERT INTO public.audit_log (jadual, rekod_id, tindakan, oleh, data_lama, data_baru)
  VALUES (TG_TABLE_NAME, id_rekod, TG_OP, auth.uid(), json_lama, json_baru);

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_profiles ON public.profiles;
CREATE TRIGGER audit_profiles
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.rekod_audit_log();

DROP TRIGGER IF EXISTS audit_isi_rumah ON public.isi_rumah;
CREATE TRIGGER audit_isi_rumah
  AFTER INSERT OR UPDATE OR DELETE ON public.isi_rumah
  FOR EACH ROW EXECUTE FUNCTION public.rekod_audit_log();

DROP TRIGGER IF EXISTS audit_kebajikan ON public.kebajikan;
CREATE TRIGGER audit_kebajikan
  AFTER INSERT OR UPDATE OR DELETE ON public.kebajikan
  FOR EACH ROW EXECUTE FUNCTION public.rekod_audit_log();

DROP TRIGGER IF EXISTS audit_tanggungan ON public.tanggungan;
CREATE TRIGGER audit_tanggungan
  AFTER INSERT OR UPDATE OR DELETE ON public.tanggungan
  FOR EACH ROW EXECUTE FUNCTION public.rekod_audit_log();

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) & POLISI AKSES EKSPLISIT
-- ----------------------------------------------------------------------------

ALTER TABLE public.zon ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.isi_rumah ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kebajikan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tanggungan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- 4.1 Polisi Jadual: zon
DROP POLICY IF EXISTS "zon_baca_pengguna_log_masuk" ON public.zon;
CREATE POLICY "zon_baca_pengguna_log_masuk" ON public.zon
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "zon_urus_pentadbir" ON public.zon;
CREATE POLICY "zon_urus_pentadbir" ON public.zon
  FOR ALL TO authenticated
  USING (public.peranan_saya() = 'pentadbir')
  WITH CHECK (public.peranan_saya() = 'pentadbir');

-- 4.2 Polisi Jadual: profiles
DROP POLICY IF EXISTS "profiles_baca_sendiri_atau_staf" ON public.profiles;
CREATE POLICY "profiles_baca_sendiri_atau_staf" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.adalah_staf());

DROP POLICY IF EXISTS "profiles_kemaskini_sendiri" ON public.profiles;
CREATE POLICY "profiles_kemaskini_sendiri" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND peranan = public.peranan_saya()
    AND zon_id IS NOT DISTINCT FROM public.zon_saya()
  );

DROP POLICY IF EXISTS "profiles_urus_pentadbir" ON public.profiles;
CREATE POLICY "profiles_urus_pentadbir" ON public.profiles
  FOR ALL TO authenticated
  USING (public.peranan_saya() = 'pentadbir')
  WITH CHECK (public.peranan_saya() = 'pentadbir');

-- 4.3 Polisi Jadual: isi_rumah
DROP POLICY IF EXISTS "isi_rumah_baca_ikut_peranan" ON public.isi_rumah;
CREATE POLICY "isi_rumah_baca_ikut_peranan" ON public.isi_rumah
  FOR SELECT TO authenticated
  USING (public.boleh_lihat_isi_rumah(id));

DROP POLICY IF EXISTS "isi_rumah_daftar_ahli" ON public.isi_rumah;
CREATE POLICY "isi_rumah_daftar_ahli" ON public.isi_rumah
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      pemilik_id = auth.uid()
      AND dicipta_oleh = auth.uid()
      AND status_rekod = 'menunggu'
    )
    OR public.adalah_staf()
  );

DROP POLICY IF EXISTS "isi_rumah_kemaskini_pemilik" ON public.isi_rumah;
CREATE POLICY "isi_rumah_kemaskini_pemilik" ON public.isi_rumah
  FOR UPDATE TO authenticated
  USING (pemilik_id = auth.uid())
  WITH CHECK (
    pemilik_id = auth.uid()
    AND status_rekod = 'menunggu'
  );

DROP POLICY IF EXISTS "isi_rumah_kemaskini_staf" ON public.isi_rumah;
CREATE POLICY "isi_rumah_kemaskini_staf" ON public.isi_rumah
  FOR UPDATE TO authenticated
  USING (public.adalah_staf())
  WITH CHECK (public.adalah_staf());

DROP POLICY IF EXISTS "isi_rumah_padam_pentadbir" ON public.isi_rumah;
CREATE POLICY "isi_rumah_padam_pentadbir" ON public.isi_rumah
  FOR DELETE TO authenticated
  USING (public.peranan_saya() = 'pentadbir');

-- 4.4 Polisi Jadual: kebajikan (TIADA akses untuk wakil_zon)
DROP POLICY IF EXISTS "kebajikan_baca_dibenarkan" ON public.kebajikan;
CREATE POLICY "kebajikan_baca_dibenarkan" ON public.kebajikan
  FOR SELECT TO authenticated
  USING (public.boleh_urus_kebajikan(isi_rumah_id));

DROP POLICY IF EXISTS "kebajikan_cipta_dibenarkan" ON public.kebajikan;
CREATE POLICY "kebajikan_cipta_dibenarkan" ON public.kebajikan
  FOR INSERT TO authenticated
  WITH CHECK (
    public.boleh_urus_kebajikan(isi_rumah_id)
    AND persetujuan_pdpa_pada IS NOT NULL
  );

DROP POLICY IF EXISTS "kebajikan_kemaskini_dibenarkan" ON public.kebajikan;
CREATE POLICY "kebajikan_kemaskini_dibenarkan" ON public.kebajikan
  FOR UPDATE TO authenticated
  USING (public.boleh_urus_kebajikan(isi_rumah_id))
  WITH CHECK (
    public.boleh_urus_kebajikan(isi_rumah_id)
    AND persetujuan_pdpa_pada IS NOT NULL
  );

DROP POLICY IF EXISTS "kebajikan_padam_pentadbir" ON public.kebajikan;
CREATE POLICY "kebajikan_padam_pentadbir" ON public.kebajikan
  FOR DELETE TO authenticated
  USING (public.peranan_saya() = 'pentadbir');

-- 4.5 Polisi Jadual: tanggungan (TIADA akses untuk wakil_zon kerana mengandungi penyakit_kronik)
DROP POLICY IF EXISTS "tanggungan_baca_dibenarkan" ON public.tanggungan;
CREATE POLICY "tanggungan_baca_dibenarkan" ON public.tanggungan
  FOR SELECT TO authenticated
  USING (public.boleh_urus_kebajikan(isi_rumah_id));

DROP POLICY IF EXISTS "tanggungan_cipta_dibenarkan" ON public.tanggungan;
CREATE POLICY "tanggungan_cipta_dibenarkan" ON public.tanggungan
  FOR INSERT TO authenticated
  WITH CHECK (public.boleh_urus_kebajikan(isi_rumah_id));

DROP POLICY IF EXISTS "tanggungan_kemaskini_dibenarkan" ON public.tanggungan;
CREATE POLICY "tanggungan_kemaskini_dibenarkan" ON public.tanggungan
  FOR UPDATE TO authenticated
  USING (public.boleh_urus_kebajikan(isi_rumah_id))
  WITH CHECK (public.boleh_urus_kebajikan(isi_rumah_id));

DROP POLICY IF EXISTS "tanggungan_padam_dibenarkan" ON public.tanggungan;
CREATE POLICY "tanggungan_padam_dibenarkan" ON public.tanggungan
  FOR DELETE TO authenticated
  USING (public.boleh_urus_kebajikan(isi_rumah_id));

-- 4.6 Polisi Jadual: audit_log (Hanya pentadbir boleh baca; rekod eksport dibenarkan untuk staf)
DROP POLICY IF EXISTS "audit_log_baca_pentadbir" ON public.audit_log;
CREATE POLICY "audit_log_baca_pentadbir" ON public.audit_log
  FOR SELECT TO authenticated
  USING (public.peranan_saya() = 'pentadbir');

DROP POLICY IF EXISTS "audit_log_rekod_eksport_staf" ON public.audit_log;
CREATE POLICY "audit_log_rekod_eksport_staf" ON public.audit_log
  FOR INSERT TO authenticated
  WITH CHECK (
    public.adalah_staf()
    AND tindakan = 'EXPORT'
    AND oleh = auth.uid()
  );

-- ----------------------------------------------------------------------------
-- 5. DATA AWAL (ZON KARIAH CONTOH)
-- ----------------------------------------------------------------------------

INSERT INTO public.zon (nama, keterangan)
VALUES
  ('Zon 1 - Utara', 'Kawasan perumahan bahagian utara masjid'),
  ('Zon 2 - Selatan', 'Kawasan perumahan bahagian selatan masjid'),
  ('Zon 3 - Timur', 'Kawasan kampung dan taman sebelah timur'),
  ('Zon 4 - Barat', 'Kawasan pangsapuri dan taman sebelah barat')
ON CONFLICT (nama) DO NOTHING;
`;

async function binaPangkalanData() {
  const urlDatabase = process.env.DATABASE_URL;

  if (!urlDatabase || urlDatabase.includes("isi_connection_string")) {
    console.error(
      "❌ Ralat: DATABASE_URL tidak dijumpai atau belum lengkap dalam fail .env.local."
    );
    process.exit(1);
  }

  // Simpan salinan rasmi ke dalam supabase/001_asas.sql mengikut spesifikasi projek
  const folderSupabase = path.resolve(process.cwd(), "supabase");
  if (!fs.existsSync(folderSupabase)) {
    fs.mkdirSync(folderSupabase, { recursive: true });
  }
  const laluanFailSql = path.join(folderSupabase, "001_asas.sql");
  fs.writeFileSync(laluanFailSql, skripMigrasiAsas, "utf8");
  console.log("📄 Fail migrasi disimpan di: supabase/001_asas.sql");

  const klien = new Client({
    connectionString: urlDatabase,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log("🔌 Menyambung ke pangkalan data Supabase...");
    await klien.connect();

    await klien.query("BEGIN");
    await klien.query(skripMigrasiAsas);
    await klien.query("COMMIT");

    const semakanJadual = await klien.query(`
      SELECT tablename, rowsecurity
      FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename IN ('zon', 'profiles', 'isi_rumah', 'kebajikan', 'tanggungan', 'audit_log')
      ORDER BY tablename;
    `);

    console.log("\n✅ Pangkalan data eKariah berjaya dibina! Senarai jadual & status RLS:");
    console.table(semakanJadual.rows);
  } catch (ralat) {
    await klien.query("ROLLBACK").catch(() => {});
    console.error("\n❌ Gagal membina pangkalan data:", ralat.message);
    process.exit(1);
  } finally {
    await klien.end();
  }
}

binaPangkalanData();