"use client"

/**
 * Tampilan profil yang dipakai bersama oleh siswa, guru, BKK, dan admin.
 * Saat dibaca datanya tampil sebagai teks; kolom isian baru muncul setelah "Edit Profil".
 */

import React from "react"
import Image from "next/image"
import {
  BTN_PRIMARY, BTN_SECONDARY, CARD, DataList, INPUT, LABEL, LINK, Loading, Notice, PageHeader,
} from "@/components/dashboard/kit"
import { ACCEPT_GAMBAR } from "@/lib/upload-types"
import { getInitials } from "@/lib/avatar"

export type ProfileField = {
  label: string
  value: string
  /** Tanpa `onChange` berarti data resmi yang tidak bisa diubah di sini. */
  onChange?: (value: string) => void
  required?: boolean
  multiline?: boolean
}

export default function ProfileForm({
  description,
  name,
  email,
  photoUrl,
  fields,
  editing,
  saving,
  uploading,
  message,
  fileInputRef,
  onEdit,
  onCancel,
  onSubmit,
  onPhotoSelect,
  onPhotoDelete,
}: {
  description: string
  name: string
  email: string
  photoUrl: string
  fields: ProfileField[]
  editing: boolean
  saving: boolean
  uploading: boolean
  message: { type: "success" | "error"; text: string } | null
  fileInputRef: React.RefObject<HTMLInputElement | null>
  onEdit: () => void
  onCancel: () => void
  onSubmit: (e: React.FormEvent) => void
  onPhotoSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onPhotoDelete: () => void
}) {
  // Email selalu ada setelah profil termuat; sebelum itu formulir kosong bisa menimpa data asli.
  if (!email) return message ? <Notice tone="error">{message.text}</Notice> : <Loading />

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <PageHeader
        title="Profil"
        description={description}
        actions={
          editing ? (
            <>
              <button type="button" onClick={onCancel} disabled={saving} className={BTN_SECONDARY}>Batal</button>
              <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                {saving ? "Menyimpan…" : "Simpan Perubahan"}
              </button>
            </>
          ) : (
            // `key` memaksa tombol baru, supaya klik ini tidak ikut mengirim formulir.
            <button key="edit" type="button" onClick={onEdit} className={BTN_PRIMARY}>Edit Profil</button>
          )
        }
      />

      {message && <Notice tone={message.type === "success" ? "ok" : "error"}>{message.text}</Notice>}

      <div className={CARD}>
        <div className="flex items-center gap-5 border-b border-ink-150 p-6">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink-100">
            {photoUrl ? (
              <Image src={photoUrl} alt="Foto profil" width={80} height={80} className="h-full w-full object-cover" unoptimized />
            ) : (
              <span className="text-xl font-semibold text-ink-600">{getInitials(name) || "?"}</span>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept={ACCEPT_GAMBAR} className="hidden" onChange={onPhotoSelect} />
          {editing ? (
            <div>
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                <button type="button" disabled={uploading} onClick={() => fileInputRef.current?.click()} className={LINK}>
                  {uploading ? "Mengunggah…" : "Ganti foto"}
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={onPhotoDelete}
                  className="cursor-pointer text-sm font-semibold text-ink-600 hover:underline"
                >
                  Hapus foto
                </button>
              </div>
              <p className="mt-1 text-sm text-ink-600">JPG, PNG, atau WebP, maksimal 5 MB.</p>
            </div>
          ) : (
            <div className="min-w-0">
              <h2 className="truncate font-heading text-lg font-semibold text-ink">{name}</h2>
              <p className="truncate text-sm text-ink-600">{email}</p>
            </div>
          )}
        </div>

        <div className="p-6">
          {editing ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {fields.map((f) => {
                const id = `profil-${f.label.replace(/\W+/g, "-").toLowerCase()}`
                const bersama = {
                  id,
                  value: f.value,
                  required: f.required,
                  disabled: !f.onChange,
                  className: INPUT,
                  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => f.onChange?.(e.target.value),
                }
                return (
                  <div key={f.label} className={f.multiline ? "sm:col-span-2" : ""}>
                    <label htmlFor={id} className={LABEL}>
                      {f.label}
                      {f.required && <span className="text-rose-600"> *</span>}
                    </label>
                    {f.multiline ? <textarea rows={4} {...bersama} /> : <input type="text" {...bersama} />}
                  </div>
                )
              })}
            </div>
          ) : (
            <DataList items={fields.map((f) => [f.label, f.value])} />
          )}
        </div>
      </div>
    </form>
  )
}
