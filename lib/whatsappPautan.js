export function normalisasiTelefonMalaysia(telefonMentah) {
  if (!telefonMentah || typeof telefonMentah !== "string") return "";

  const digitSahaja = telefonMentah.replace(/\D/g, "");
  if (!digitSahaja) return "";

  if (digitSahaja.startsWith("00")) {
    return digitSahaja.slice(2);
  }
  if (digitSahaja.startsWith("60")) {
    return digitSahaja;
  }
  if (digitSahaja.startsWith("0")) {
    return `60${digitSahaja.slice(1)}`;
  }

  return digitSahaja;
}

export function binaPautanWhatsApp(telefonMentah, teksMesej = "") {
  const nomborBersih = normalisasiTelefonMalaysia(telefonMentah);
  if (!nomborBersih || nomborBersih.length < 9) return "";

  const teksBersih = (teksMesej || "").trim();
  if (!teksBersih) {
    return `https://wa.me/${nomborBersih}`;
  }

  return `https://wa.me/${nomborBersih}?text=${encodeURIComponent(teksBersih)}`;
}