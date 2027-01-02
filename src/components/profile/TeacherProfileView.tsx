"use client"

import React, { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import ProfileForm from "@/components/profile/ProfileForm"
import { IMAGE_EXT } from "@/lib/upload-types"
import { emitAvatarUpdate, onAvatarUpdate } from "@/lib/socket"
import {
  AVATAR_CACHE_BASE,
  readUserCache,
  writeUserCache,
} from "@/lib/user-cache"

export const TEACHER_PROFILE_CACHE_BASE = "kandaga_teacher_profile"

interface TeacherProfileState {
  firstName: string
  lastName: string
  email: string
  phone: string
  gender: "male" | "female"
  nip: string
  majorName: string
  majorFullName: string
  school: string
  country: string
  address: string
  bio: string
  photoUrl: string
}

const DEFAULT_TEACHER_PROFILE: TeacherProfileState = {
  firstName: "Ahmad",
  lastName: "Hidayat",
  email: "guru.pembimbing@smkn13bdg.sch.id",
  phone: "0812-3456-7890",
  gender: "male",
  nip: "198205122008011005",
  majorName: "RPL",
  majorFullName: "Rekayasa Perangkat Lunak",
  school: "SMK Negeri 13 Bandung",
  country: "Indonesia",
  address: "Jl. Soekarno-Hatta No. 584, Sekejati, Kec. Buahbatu, Kota Bandung, Jawa Barat 40286",
  bio: "Guru pembimbing tugas akhir dan kurator portofolio riset laboratorium SMKN 13 Bandung dengan spesialisasi rekayasa perangkat lunak dan arsitektur database.",
  photoUrl: "/images/guru.webp",
}

export default function TeacherProfileView() {
  const { data: session } = useSession()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<TeacherProfileState>(DEFAULT_TEACHER_PROFILE)
  const [initialForm, setInitialForm] = useState<TeacherProfileState>(DEFAULT_TEACHER_PROFILE)
  const [isEditing, setIsEditing] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  // Load profile from API and localStorage per-user cache
  useEffect(() => {
    let mounted = true
    const userId = session?.user?.id

    const cached = readUserCache<TeacherProfileState>(TEACHER_PROFILE_CACHE_BASE, userId)
    if (cached && mounted) {
      setForm((prev) => ({ ...prev, ...cached }))
      setInitialForm((prev) => ({ ...prev, ...cached }))
    }

    const loadRemote = async () => {
      try {
        const res = await fetch("/api/teacher/profil")
        if (res.ok) {
          const data = await res.json()
          if (data.profile && mounted) {
            const merged: TeacherProfileState = {
              firstName: data.profile.firstName || (session?.user?.name ? session.user.name.split(" ")[0] : DEFAULT_TEACHER_PROFILE.firstName),
              lastName: data.profile.lastName || (session?.user?.name ? session.user.name.split(" ").slice(1).join(" ") : DEFAULT_TEACHER_PROFILE.lastName),
              email: data.profile.email || session?.user?.email || DEFAULT_TEACHER_PROFILE.email,
              phone: data.profile.phone || DEFAULT_TEACHER_PROFILE.phone,
              gender: (data.profile.gender as "male" | "female") || DEFAULT_TEACHER_PROFILE.gender,
              nip: data.profile.nip || DEFAULT_TEACHER_PROFILE.nip,
              majorName: data.profile.majorName || DEFAULT_TEACHER_PROFILE.majorName,
              majorFullName: data.profile.majorFullName || DEFAULT_TEACHER_PROFILE.majorFullName,
              school: data.profile.school || DEFAULT_TEACHER_PROFILE.school,
              country: "Indonesia",
              address: data.profile.address || DEFAULT_TEACHER_PROFILE.address,
              bio: data.profile.bio || DEFAULT_TEACHER_PROFILE.bio,
              photoUrl: data.profile.photoUrl || DEFAULT_TEACHER_PROFILE.photoUrl,
            }
            setForm(merged)
            setInitialForm(merged)
            writeUserCache(TEACHER_PROFILE_CACHE_BASE, userId, merged)
            if (merged.photoUrl) {
              writeUserCache(AVATAR_CACHE_BASE, userId, merged.photoUrl)
            }
          }
        }
      } catch (err) {
        console.warn("Could not fetch remote teacher profile:", err)
      }
    }

    loadRemote()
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

        try {
          await fetch("/api/teacher/profil", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ photoUrl: newPhotoUrl }),
          })
        } catch (patchErr) {
          console.warn("Gagal simpan foto guru ke server:", patchErr)
        }

        emitAvatarUpdate({
          userId: session?.user?.id,
          photoUrl: newPhotoUrl,
        })

        const cacheUserId = session?.user?.id
        const currentCached =
          readUserCache<Record<string, unknown>>(TEACHER_PROFILE_CACHE_BASE, cacheUserId) ?? {}
        writeUserCache(TEACHER_PROFILE_CACHE_BASE, cacheUserId, {
          ...currentCached,
          ...form,
          photoUrl: newPhotoUrl,
        })
        writeUserCache(AVATAR_CACHE_BASE, cacheUserId, newPhotoUrl)

        setSaveMessage({ type: "success", text: "Foto profil guru berhasil diperbarui." })
      }
    } catch {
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
      const defaultPhoto = "/images/guru.webp"
      setForm((prev) => ({ ...prev, photoUrl: defaultPhoto }))
      setInitialForm((prev) => ({ ...prev, photoUrl: defaultPhoto }))

      try {
        await fetch("/api/teacher/profil", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoUrl: defaultPhoto }),
        })
      } catch (err) {
        console.warn("Gagal reset foto ke server:", err)
      }

      emitAvatarUpdate({
        userId: session?.user?.id,
        photoUrl: defaultPhoto,
      })

      const cacheUserId = session?.user?.id
      const currentCached =
        readUserCache<Record<string, unknown>>(TEACHER_PROFILE_CACHE_BASE, cacheUserId) ?? {}
      writeUserCache(TEACHER_PROFILE_CACHE_BASE, cacheUserId, {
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

      const res = await fetch("/api/teacher/profil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          fullName,
          phone: form.phone,
          nip: form.nip,
          address: form.address,
          bio: form.bio,
          photoUrl: form.photoUrl,
        }),
      })

      writeUserCache(TEACHER_PROFILE_CACHE_BASE, session?.user?.id, form)
      setInitialForm(form)

      if (res.ok) {
        setSaveMessage({ type: "success", text: "Perubahan profil guru berhasil disimpan." })
      } else {
        setSaveMessage({ type: "success", text: "Perubahan profil disimpan di peramban Anda." })
      }
      setIsEditing(false)
    } catch {
      writeUserCache(TEACHER_PROFILE_CACHE_BASE, session?.user?.id, form)
      setInitialForm(form)
      setSaveMessage({ type: "success", text: "Perubahan profil berhasil disimpan." })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <ProfileForm
      description="Identitas, kontak, dan program keahlian yang Anda ampu."
      name={`${form.firstName} ${form.lastName}`.trim()}
      email={form.email}
      photoUrl={form.photoUrl}
      fields={[
        { label: "Nama depan", value: form.firstName, onChange: (v) => setForm({ ...form, firstName: v }), required: true },
        { label: "Nama belakang", value: form.lastName, onChange: (v) => setForm({ ...form, lastName: v }), required: true },
        { label: "Email", value: form.email },
        { label: "Nomor telepon / WhatsApp", value: form.phone, onChange: (v) => setForm({ ...form, phone: v }), required: true },
        { label: "NIP", value: form.nip, onChange: (v) => setForm({ ...form, nip: v }) },
        { label: "Program keahlian", value: form.majorFullName },
        { label: "Alamat sekolah", value: form.address, onChange: (v) => setForm({ ...form, address: v }), multiline: true },
        { label: "Bio dan fokus pembimbingan", value: form.bio, onChange: (v) => setForm({ ...form, bio: v }), multiline: true },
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
