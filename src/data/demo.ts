export type Claim = Readonly<{
  label: string;
  value: string | null;
  status: "reported" | "estimated" | "unknown";
  note: string;
}>;

export type Spec = Readonly<{ label: string; value: string }>;

export type Player = Readonly<{
  slug: string;
  name: string;
  country: string;
  tour: string;
  hand: string;
  image: string;
  description: string;
  racketSlug: string;
  claims: readonly Claim[];
}>;

export type Racket = Readonly<{
  slug: string;
  name: string;
  brand: string;
  image: string;
  description: string;
  specs: readonly Spec[];
  character: readonly string[];
}>;

export const rackets: readonly [Racket, ...Racket[]] = [
  {
    slug: "axis-98",
    name: "Axis 98",
    brand: "Atelier Court",
    image: "/images/axis-98.jpg",
    description: "Contoh raket kontrol dengan head size 98 in² dan pola senar 16 × 19. Profil produk ini memperagakan cara membaca spesifikasi model retail.",
    specs: [
      { label: "Berat tanpa senar", value: "305 g" },
      { label: "Head size", value: "98 in²" },
      { label: "Pola senar", value: "16 × 19" },
      { label: "Balance tanpa senar", value: "320 mm" },
      { label: "Panjang", value: "27 in" },
      { label: "Beam", value: "22 mm" },
    ],
    character: ["Kontrol", "Raket performa", "Pola senar terbuka"],
  },
];

export const players: readonly [Player, ...Player[]] = [
  {
    slug: "nara-pradipta",
    name: "Nara Pradipta",
    country: "Indonesia",
    tour: "Pemain tunggal",
    hand: "Tangan kanan",
    image: "/images/nara-pradipta.jpg",
    description: "Kenali setup Nara, atlet fiktif yang mewakili bagaimana TennisSpecs menyajikan spesifikasi, ketidakpastian, dan model retail terkait.",
    racketSlug: "axis-98",
    claims: [
      { label: "Berat tanpa senar", value: "315 g", status: "reported", note: "Contoh pengukuran frame pemain sebelum dipasang senar. Angka simulasi." },
      { label: "Head size", value: "98 in²", status: "reported", note: "Contoh ukuran head pada frame yang diasosiasikan dengan setup pemain." },
      { label: "Tension senar", value: null, status: "unknown", note: "Contoh nilai yang belum tersedia karena tidak ada catatan stringing untuk ditampilkan." },
      { label: "Balance tanpa senar", value: "323 mm", status: "estimated", note: "Contoh estimasi yang belum didukung pengukuran langsung." },
      { label: "Model pro stock", value: null, status: "unknown", note: "Model retail terkait tersedia sebagai rujukan. Detail model pro stock belum tersedia." },
    ],
  },
];

