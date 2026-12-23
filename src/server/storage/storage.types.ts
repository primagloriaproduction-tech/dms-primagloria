export interface StorageProvider {
  /** Menyimpan file baru. Gagal jika key sudah ada (file tidak pernah ditimpa). */
  put(key: string, data: Buffer): Promise<void>;
  /** Mengembalikan isi file, atau null jika tidak ada. */
  get(key: string): Promise<Buffer | null>;
  /** Menghapus file. Aman dipanggil untuk key yang tidak ada. */
  delete(key: string): Promise<void>;
}