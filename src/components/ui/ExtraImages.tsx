import Image from "next/image"

/** Gambar karya selain sampul; klik untuk membuka ukuran penuh. */
export default function ExtraImages({ images, title }: { images: string[]; title: string }) {
  if (images.length === 0) return null

  return (
    <ul className="grid grid-cols-4 gap-2" aria-label="Gambar tambahan">
      {images.map((url, i) => (
        <li key={url}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="relative block aspect-[16/9] rounded-xl overflow-hidden border border-ink-150 bg-ink-100 hover:border-primary transition"
          >
            <Image src={url} alt={`${title}, gambar ${i + 2}`} fill sizes="160px" className="object-cover" />
          </a>
        </li>
      ))}
    </ul>
  )
}
