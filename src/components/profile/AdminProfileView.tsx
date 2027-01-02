"use client"

import React, { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import ProfileForm from "@/components/profile/ProfileForm"
import { simpanFotoProfil, simpanProfil } from "@/lib/simpan-profil"
import { IMAGE_EXT } from "@/lib/upload-types"
import { emitAvatarUpdate, onAvatarUpdate } from "@/lib/socket"
import {
  AVATAR_CACHE_BASE,
  readUserCache,
  writeUserCache,
} from "@/lib/user-cache"

export const ADMIN_PROFILE_CACHE_BASE = "kandaga_admin_profile"

interface AdminProfileState {
  firstName: string
  lastName: string
  email: string
  phone: string
  adminId: string
  division: string
  address: string
  bio: string
  photoUrl: string
}

const KOSONG: AdminProfileState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  adminId: "",
  division: "",
  address: "",
  bio: "",
  photoUrl: "/images/admin.webp",
}

export default function AdminProfileView() {
  const { data: session } = useSession()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<AdminProfileState>(KOSONG)
  const [initialForm, setInitialForm] = useState<AdminProfileState>(KOSONG)
  const [isEditing, setIsEditing] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Load profile from API and localStorage per-user cache
  useEffect(() => {
    let mounted = true
    const userId = session?.user?.id

    const cached = readUserCache<AdminProfileState>(ADMIN_PROFILE_CACHE_BASE, userId)
    if (cached && mounted) {
      setForm((prev) => ({ ...prev, ...cached }))
      setInitialForm((prev) => ({ ...prev, ...cached }))
    }

    const loadRemote = async () => {
      try {
        const res = await fetch("/api/admin/profil")
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (data.profile && mounted) {
          const merged: AdminProfileState = {
            firstName: data.profile.firstName ?? "",
            lastName: data.profile.lastName ?? "",
            email: data.profile.email ?? "",
            phone: data.profile.phone ?? "",
            adminId: data.profile.adminId ?? "",
            division: data.profile.division ?? "",
            address: data.profile.address ?? "",
            bio: data.profile.bio ?? "",
            photoUrl: data.profile.photoUrl || KOSONG.photoUrl,
          }
          setForm(merged)
          setInitialForm(merged)
          writeUserCache(ADMIN_PROFILE_CACHE_BASE, userId, merged)
          if (merged.photoUrl) {
            writeUserCache(AVATAR_CACHE_BASE, userId, merged.photoUrl)
          }
        }
      } catch (err) {
        console.warn("Could not fetch remote admin profile:", err)
        if (mounted) setSaveMessage({ type: "error", text: "Gagal memuat profil. Muat ulang halaman ini." })
      }
    }

    loadRemote()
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
    writeUserCache(ADMIN_PROFILE_CACHE_BASE, userId, { ...initialForm, photoUrl })
    writeUserCache(AVATAR_CACHE_BASE, userId, photoUrl)
  }

  const pesanError = (err: unknown) => (err instanceof Error ? err.message : "Gagal menyimpan perubahan profil.")

  // Handle photo upload via file dialog
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!IMAGE_EXT.has(file.type)) {
      setSaveMessage({ type: "error", text: "Format berkas harus berupa gambar (JPG, PNG, atau WebP)." })
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setSaveMessage({ type: "error", text: "Ukuran gambar tidak boleh melebihi 5MB." })
      return
    }

    setIsUploadingPhoto(true)
    setSaveMessage(null)

    try {
      terapkanFoto(await simpanFotoProfil("/api/admin/profil", file))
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
    const defaultPhoto = "/images/admin.webp"
    setSaveMessage(null)
    try {
      await simpanProfil("/api/admin/profil", { photoUrl: defaultPhoto })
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

      await simpanProfil("/api/admin/profil", {
        firstName: form.firstName,
        lastName: form.lastName,
        fullName,
        phone: form.phone,
        adminId: form.adminId,
        address: form.address,
        bio: form.bio,
        photoUrl: form.photoUrl,
      })

      writeUserCache(ADMIN_PROFILE_CACHE_BASE, session?.user?.id, form)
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
      description="Identitas dan kontak administrator."
      name={`${form.firstName} ${form.lastName}`.trim()}
      email={form.email}
      photoUrl={form.photoUrl}
      fields={[
        { label: "Nama depan", value: form.firstName, onChange: (v) => setForm({ ...form, firstName: v }), required: true },
        { label: "Nama belakang", value: form.lastName, onChange: (v) => setForm({ ...form, lastName: v }) },
        { label: "Email", value: form.email },
        { label: "Nomor telepon / WhatsApp", value: form.phone, onChange: (v) => setForm({ ...form, phone: v }), required: true },
        { label: "ID petugas", value: form.adminId, onChange: (v) => setForm({ ...form, adminId: v }) },
        { label: "Unit kerja", value: form.division },
        { label: "Alamat kantor", value: form.address, onChange: (v) => setForm({ ...form, address: v }), multiline: true },
        { label: "Catatan pengelolaan", value: form.bio, onChange: (v) => setForm({ ...form, bio: v }), multiline: true },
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
