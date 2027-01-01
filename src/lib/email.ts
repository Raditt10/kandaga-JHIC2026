/**
 * Pengiriman email lewat SMTP. Aktif bila .env berisi:
 *   SMTP_HOST, SMTP_PORT (587 atau 465), SMTP_USER, SMTP_PASS, SMTP_FROM
 */
import nodemailer from "nodemailer"

export function emailAktif(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM)
}

/** Tidak melempar error: dipanggil setelah respons dikirim, jadi kegagalan cukup dicatat. */
export async function kirimEmail(ke: string, subject: string, text: string): Promise<void> {
  const port = Number(process.env.SMTP_PORT) || 587
  const user = process.env.SMTP_USER
  try {
    await nodemailer
      .createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        // Kata sandi SMTP tidak boleh terkirim tanpa enkripsi.
        requireTLS: Boolean(user),
        auth: user ? { user, pass: process.env.SMTP_PASS } : undefined,
      })
      .sendMail({ from: process.env.SMTP_FROM, to: { name: "", address: ke }, subject, text })
  } catch (error) {
    console.error("[kirimEmail]", error)
  }
}
