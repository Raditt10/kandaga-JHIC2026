"use client"

import React, { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import ProfileForm from "@/components/profile/ProfileForm"
import { simpanFotoProfil, simpanProfil } from "@/lib/simpan-profil"
import { IMAGE_EXT } from "@/lib/upload-types"
import { emitAvatarUpdate, onAvatarUpdate } from "@/lib/socket"
import {
  AVATAR_CACHE_BASE,
  PROFILE_CACHE_BASE,
  purgeLegacyAccountCache,
  readUserCache,
  writeUserCache,
} from "@/lib/user-cache"

interface ProfileState {
  firstName: string
  lastName: string
  email: string
  phone: string
  nis: string
  majorName: string
  majorFullName: string
  class: string
  bio: string
  photoUrl: string
}

const KOSONG: ProfileState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  nis: "",
  majorName: "",
  majorFullName: "",
  class: "",
  bio: "",
  photoUrl: "",
}

export default function StudentProfileView() {
  const { data: session } = useSession()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<ProfileState>(KOSONG)
  const [initialForm, setInitialForm] = useState<ProfileState>(KOSONG)
  const [isEditing, setIsEditing] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Load profile from API and localStorage fallback
  useEffect(() => {
    let mounted = true

    const loadProfile = async () => {
      /*
       * 1. Pakai cache lokal MILIK AKUN INI untuk tampilan instan.
       *
       * Kunci versi lama (`kandaga_student_profile`) tidak memuat identitas
       * siapa pun, sehingga di peramban yang dipakai bergantian profil akun
       * sebelumnya ikut terbaca dan tampil. Sekarang kuncinya memuat id akun,
       * dan bila sesi belum siap pembacaan cache sengaja dilewati.
       */
      purgeLegacyAccountCache()

      const userId = session?.user?.id
      const cached = readUserCache<Partial<ProfileState>>(PROFILE_CACHE_BASE, userId)
      if (cached && mounted) {
        setForm((prev) => ({ ...prev, ...cached }))
        setInitialForm((prev) => ({ ...prev, ...cached }))
      }

      // 2. Fetch from backend API
      try {
        const res = await fetch("/api/student/profil")
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (data.profile && mounted) {
          const merged: ProfileState = {
            firstName: data.profile.firstName ?? "",
            lastName: data.profile.lastName ?? "",
            email: data.profile.email ?? "",
            phone: data.profile.phone ?? "",
            nis: data.profile.nis ?? "",
            majorName: data.profile.majorName ?? "",
            majorFullName: data.profile.majorFullName ?? "",
            class: data.profile.class ?? "",
            bio: data.profile.bio ?? "",
            photoUrl: data.profile.photoUrl || KOSONG.photoUrl,
          }
          setForm(merged)
          setInitialForm(merged)
          writeUserCache(PROFILE_CACHE_BASE, userId, merged)
        }
      } catch (err) {
        console.warn("Could not fetch remote student profile:", err)
        if (mounted) setSaveMessage({ type: "error", text: "Gagal memuat profil. Muat ulang halaman ini." })
      }
    }

    loadProfile()
    return () => {
      mounted = false
    }
  }, [session?.user?.id])

  // Berlangganan event Socket.IO pembaruan avatar
  useEffect(() => {
    const unsubscribe = onAvatarUpdate((data) => {
      if (!data.userId || data.userId === session?.user?.id) {
        setForm((prev) => ({ ...prev, photoUrl: data.photoUrl }))
        setInitialForm((prev) => ({ ...prev, photoUrl: data.photoUrl }))
      }
    })
    return unsubscribe
  }, [session?.user?.id])

  /** Menerapkan foto yang sudah tersimpan di server ke tampilan, cache, dan navbar. */
  const terapkanFoto = (photoUrl: string) => {
    const userId = session?.user?.id
    setForm((prev) => ({ ...prev, photoUrl }))
    setInitialForm((prev) => ({ ...prev, photoUrl }))
    emitAvatarUpdate({ userId, photoUrl })
    writeUserCache(PROFILE_CACHE_BASE, userId, { ...initialForm, photoUrl })
    writeUserCache(AVATAR_CACHE_BASE, userId, photoUrl)
  }

  const pesanError = (err: unknown) => (err instanceof Error ? err.message : "Gagal menyimpan perubahan profil.")

  // Handle photo upload via file dialog
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validasi tipe berkas
    if (!IMAGE_EXT.has(file.type)) {
      setSaveMessage({ type: "error", text: "Format berkas harus berupa gambar (JPG, PNG, atau WebP)." })
      return
    }

    // Validasi ukuran (maks 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setSaveMessage({ type: "error", text: "Ukuran gambar tidak boleh melebihi 5MB." })
      return
    }

    setIsUploadingPhoto(true)
    setSaveMessage(null)

    try {
      terapkanFoto(await simpanFotoProfil("/api/student/profil", file))
      setSaveMessage({ type: "success", text: "Foto profil berhasil diperbarui." })
    } catch (err) {
      setSaveMessage({ type: "error", text: pesanError(err) })
    } finally {
      setIsUploadingPhoto(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  // Handle delete / reset avatar
  const handleDeletePhoto = async () => {
    if (!confirm("Apakah Anda yakin ingin menghapus foto profil dan kembali ke foto bawaan?")) return
    const defaultPhoto = "/images/siswa.webp"
    setSaveMessage(null)
    try {
      await simpanProfil("/api/student/profil", { photoUrl: defaultPhoto })
      terapkanFoto(defaultPhoto)
      setSaveMessage({ type: "success", text: "Foto profil dikembalikan ke foto bawaan." })
    } catch (err) {
      setSaveMessage({ type: "error", text: pesanError(err) })
    }
  }

  // Handle Save Changes
  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setSaveMessage(null)

    try {
      const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim()

      await simpanProfil("/api/student/profil", {
        firstName: form.firstName,
        lastName: form.lastName,
        fullName,
        phone: form.phone,
        class: form.class,
        bio: form.bio,
        photoUrl: form.photoUrl,
      })

      writeUserCache(PROFILE_CACHE_BASE, session?.user?.id, form)
      setInitialForm(form)
      setSaveMessage({ type: "success", text: "Perubahan profil berhasil disimpan." })
      setIsEditing(false)
    } catch (err) {
      // Tetap di mode edit supaya isian pengguna tidak hilang.
      setSaveMessage({ type: "error", text: pesanError(err) })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ProfileForm
      description="Identitas, kontak, dan data akademik Anda."
      name={`${form.firstName} ${form.lastName}`.trim()}
      email={form.email}
      photoUrl={form.photoUrl}
      fields={[
        { label: "Nama depan", value: form.firstName, onChange: (v) => setForm({ ...form, firstName: v }), required: true },
        { label: "Nama belakang", value: form.lastName, onChange: (v) => setForm({ ...form, lastName: v }) },
        { label: "Email", value: form.email },
        { label: "Nomor telepon", value: form.phone, onChange: (v) => setForm({ ...form, phone: v }), required: true },
        { label: "Jurusan", value: form.majorFullName || form.majorName },
        { label: "Kelas", value: form.class, onChange: (v) => setForm({ ...form, class: v }), required: true },
        { label: "NIS", value: form.nis },
        { label: "Bio", value: form.bio, onChange: (v) => setForm({ ...form, bio: v }), multiline: true },
      ]}
      editing={isEditing}
      saving={isSaving}
      uploading={isUploadingPhoto}
      message={saveMessage}
      fileInputRef={fileInputRef}
      onEdit={() => setIsEditing(true)}
      onCancel={() => {
        setIsEditing(false)
        setForm(initialForm)
        setSaveMessage(null)
      }}
      onSubmit={handleSaveChanges}
      onPhotoSelect={handlePhotoSelect}
      onPhotoDelete={handleDeletePhoto}
    />
  )
}
