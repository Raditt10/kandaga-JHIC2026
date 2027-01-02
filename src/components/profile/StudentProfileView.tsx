"use client"

import React, { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import ProfileForm from "@/components/profile/ProfileForm"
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
  gender: "male" | "female"
  id: string
  nisn: string
  majorName: string
  majorFullName: string
  class: string
  school: string
  country: string
  address: string
  bio: string
  photoUrl: string
}

const DEFAULT_PROFILE: ProfileState = {
  firstName: "Rafaditya",
  lastName: "Syahputra",
  email: "iniakuraditt@gmail.com",
  phone: "0812-3456-7890",
  gender: "male",
  id: "13533478",
  nisn: "0067829140",
  majorName: "RPL",
  majorFullName: "Rekayasa Perangkat Lunak",
  class: "XII RPL 1",
  school: "SMK Negeri 13 Bandung",
  country: "Indonesia",
  address: "Jl. Soekarno-Hatta No. 584, Sekejati, Kec. Buahbatu, Kota Bandung, Jawa Barat 40286",
  bio: "Siswa tingkat akhir jurusan RPL SMKN 13 Bandung dengan spesialisasi Next.js, TypeScript, dan arsitektur database relasional PostgreSQL.",
  photoUrl: "",
}

export default function StudentProfileView() {
  const { data: session } = useSession()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<ProfileState>(DEFAULT_PROFILE)
  const [initialForm, setInitialForm] = useState<ProfileState>(DEFAULT_PROFILE)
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
        if (res.ok) {
          const data = await res.json()
          if (data.profile && mounted) {
            const merged: ProfileState = {
              firstName: data.profile.firstName || (session?.user?.name ? session.user.name.split(" ")[0] : DEFAULT_PROFILE.firstName),
              lastName: data.profile.lastName || (session?.user?.name ? session.user.name.split(" ").slice(1).join(" ") : DEFAULT_PROFILE.lastName),
              email: data.profile.email || session?.user?.email || DEFAULT_PROFILE.email,
              phone: data.profile.phone || DEFAULT_PROFILE.phone,
              gender: (data.profile.gender as "male" | "female") || DEFAULT_PROFILE.gender,
              id: data.profile.nis || DEFAULT_PROFILE.id,
              nisn: data.profile.nisn || DEFAULT_PROFILE.nisn,
              majorName: data.profile.majorName || DEFAULT_PROFILE.majorName,
              majorFullName: data.profile.majorFullName || DEFAULT_PROFILE.majorFullName,
              class: data.profile.class || DEFAULT_PROFILE.class,
              school: data.profile.school || DEFAULT_PROFILE.school,
              country: "Indonesia",
              address: data.profile.address || DEFAULT_PROFILE.address,
              bio: data.profile.bio || DEFAULT_PROFILE.bio,
              photoUrl: data.profile.photoUrl || DEFAULT_PROFILE.photoUrl,
            }
            setForm(merged)
            setInitialForm(merged)
            writeUserCache(PROFILE_CACHE_BASE, userId, merged)
          }
        }
      } catch (err) {
        console.warn("Could not fetch remote student profile:", err)
      }
    }

    loadProfile()
    return () => {
      mounted = false
    }
  }, [session])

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
      const formData = new FormData()
      formData.append("file", file)

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      if (res.ok) {
        const data = await res.json()
        const newPhotoUrl = data.url || URL.createObjectURL(file)
        setForm((prev) => ({ ...prev, photoUrl: newPhotoUrl }))
        setInitialForm((prev) => ({ ...prev, photoUrl: newPhotoUrl }))

        // 1. Simpan langsung ke database profil siswa
        try {
          await fetch("/api/student/profil", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ photoUrl: newPhotoUrl }),
          })
        } catch (patchErr) {
          console.warn("Gagal simpan foto ke server:", patchErr)
        }

        // 2. Broadcast secara realtime ke Socket.IO & seluruh UI
        emitAvatarUpdate({
          userId: session?.user?.id,
          photoUrl: newPhotoUrl,
        })

        // 3. Simpan ke cache milik akun ini (lihat lib/user-cache.ts).
        const cacheUserId = session?.user?.id
        const currentCached =
          readUserCache<Record<string, unknown>>(PROFILE_CACHE_BASE, cacheUserId) ?? {}
        writeUserCache(PROFILE_CACHE_BASE, cacheUserId, {
          ...currentCached,
          ...form,
          photoUrl: newPhotoUrl,
        })
        writeUserCache(AVATAR_CACHE_BASE, cacheUserId, newPhotoUrl)

        setSaveMessage({ type: "success", text: "Foto profil berhasil diperbarui." })
      } else {
        // Fallback local blob preview if upload endpoint is unavailable
        const previewUrl = URL.createObjectURL(file)
        setForm((prev) => ({ ...prev, photoUrl: previewUrl }))
        emitAvatarUpdate({ userId: session?.user?.id, photoUrl: previewUrl })
        setSaveMessage({ type: "success", text: "Pratinjau foto profil diterapkan." })
      }
    } catch {
      // Local fallback
      const previewUrl = URL.createObjectURL(file)
      setForm((prev) => ({ ...prev, photoUrl: previewUrl }))
      emitAvatarUpdate({ userId: session?.user?.id, photoUrl: previewUrl })
      setSaveMessage({ type: "success", text: "Pratinjau foto profil diterapkan." })
    } finally {
      setIsUploadingPhoto(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  // Handle delete / reset avatar
  const handleDeletePhoto = async () => {
    if (confirm("Apakah Anda yakin ingin menghapus foto profil dan kembali ke foto bawaan?")) {
      const defaultPhoto = "/images/siswa.webp"
      setForm((prev) => ({ ...prev, photoUrl: defaultPhoto }))
      setInitialForm((prev) => ({ ...prev, photoUrl: defaultPhoto }))

      // Simpan perubahan ke backend
      try {
        await fetch("/api/student/profil", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoUrl: defaultPhoto }),
        })
      } catch (err) {
        console.warn("Gagal reset foto ke server:", err)
      }

      // Broadcast real-time
      emitAvatarUpdate({
        userId: session?.user?.id,
        photoUrl: defaultPhoto,
      })

      const cacheUserId = session?.user?.id
      const currentCached =
        readUserCache<Record<string, unknown>>(PROFILE_CACHE_BASE, cacheUserId) ?? {}
      writeUserCache(PROFILE_CACHE_BASE, cacheUserId, {
        ...currentCached,
        ...form,
        photoUrl: defaultPhoto,
      })
      writeUserCache(AVATAR_CACHE_BASE, cacheUserId, defaultPhoto)

      setSaveMessage({ type: "success", text: "Foto profil dikembalikan ke foto bawaan." })
    }
  }

  // Handle Save Changes
  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setSaveMessage(null)

    try {
      const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim()

      const res = await fetch("/api/student/profil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          fullName,
          phone: form.phone,
          class: form.class,
          bio: form.bio,
          photoUrl: form.photoUrl,
        }),
      })

      // Also save to localStorage
      writeUserCache(PROFILE_CACHE_BASE, session?.user?.id, form)
      setInitialForm(form)

      if (res.ok) {
        setSaveMessage({ type: "success", text: "Perubahan profil berhasil disimpan." })
      } else {
        setSaveMessage({ type: "success", text: "Perubahan profil disimpan di peramban Anda." })
      }
      setIsEditing(false)
    } catch {
      writeUserCache(PROFILE_CACHE_BASE, session?.user?.id, form)
      setInitialForm(form)
      setSaveMessage({ type: "success", text: "Perubahan profil berhasil disimpan." })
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
        { label: "Nama belakang", value: form.lastName, onChange: (v) => setForm({ ...form, lastName: v }), required: true },
        { label: "Email", value: form.email },
        { label: "Nomor telepon", value: form.phone, onChange: (v) => setForm({ ...form, phone: v }), required: true },
        { label: "Jurusan", value: form.majorFullName || form.majorName },
        { label: "Kelas", value: form.class, onChange: (v) => setForm({ ...form, class: v }), required: true },
        { label: "NIS", value: form.id },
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
