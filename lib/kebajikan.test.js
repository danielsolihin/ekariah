import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  kategoriPendapatan,
  perKapita,
  umurDariKP,
  umurDariTarikh,
  formatRM,
  topengKP,
} from "./kebajikan.js";

describe("lib/kebajikan", () => {
  it("mengelaskan kategoriPendapatan dengan tepat", () => {
    assert.equal(kategoriPendapatan(0), "B40");
    assert.equal(kategoriPendapatan(5250), "B40");
    assert.equal(kategoriPendapatan(5251), "M40");
    assert.equal(kategoriPendapatan(11820), "M40");
    assert.equal(kategoriPendapatan(11821), "T20");
  });

  it("mengira perKapita berdasarkan ketua keluarga + bilTanggungan", () => {
    assert.equal(perKapita(3000, 0), 3000);
    assert.equal(perKapita(3000, 2), 1000);
    assert.equal(perKapita(2500, 3), 625);
    assert.equal(perKapita(0, 4), 0);
  });

  it("mengira umurDariKP dengan peraturan tahun > tahun semasa = 19xx", () => {
    const rujukan = new Date(2026, 5, 15); // 15 Jun 2026
    assert.equal(umurDariKP("850101-10-1234", rujukan), 41);
    assert.equal(umurDariKP("050620-14-5678", rujukan), 20); // belum hari lahir
    assert.equal(umurDariKP("050610-14-5678", rujukan), 21); // sudah hari lahir
    assert.equal(umurDariKP("990230-10-1234", rujukan), null); // 30 Feb tidak sah
    assert.equal(umurDariKP("abc", rujukan), null);
  });

  it("mengira umurDariTarikh dan menolak tarikh masa depan", () => {
    const rujukan = new Date(2026, 5, 15);
    assert.equal(umurDariTarikh("2000-01-01", rujukan), 26);
    assert.equal(umurDariTarikh("2028-01-01", rujukan), null);
    assert.equal(umurDariTarikh("", rujukan), null);
  });

  it("memformat mata wang dengan formatRM", () => {
    const hasil = formatRM(1250.5);
    assert.match(hasil, /1,250\.50/);
  });

  it("menopeng No. KP dengan topengKP", () => {
    assert.equal(topengKP("850101-10-1234"), "850101-**-****");
    assert.equal(topengKP("850101101234"), "850101-**-****");
    assert.equal(topengKP("123"), "-");
  });
});