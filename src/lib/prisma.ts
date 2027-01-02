// lib/prisma.ts or src/lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/**
 * Semua kolom id bertipe UUID, jadi id berformat lain pasti tidak ada di database.
 * Diperiksa sebelum query karena Prisma menggabungkan `findUnique` yang bersamaan:
 * satu id salah format ikut menggagalkan permintaan pengguna lain.
 */
const idSalahFormat = (where: object | undefined) =>
  Object.entries(where ?? {}).some(
    ([kolom, nilai]) => /id$/i.test(kolom) && typeof nilai === "string" && !UUID.test(nilai)
  )

const prismaClientSingleton = () => {
  return new PrismaClient().$extends({
    query: {
      $allModels: {
        findUnique: async ({ args, query }) => (idSalahFormat(args.where) ? null : query(args)),
        findFirst: async ({ args, query }) => (idSalahFormat(args.where) ? null : query(args)),
        updateMany: async ({ args, query }) => (idSalahFormat(args.where) ? { count: 0 } : query(args)),
        deleteMany: async ({ args, query }) => (idSalahFormat(args.where) ? { count: 0 } : query(args)),
      },
    },
  })
}

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>;
} & typeof global;

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()

export default prisma

if (process.env.NODE_ENV !== 'production') globalThis.prismaGlobal = prisma
