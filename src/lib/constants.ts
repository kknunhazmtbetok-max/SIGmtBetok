export const CATEGORY_LABELS: Record<string, string> = {
  pemerintahan: "Pemerintahan",
  ibadah: "Tempat ibadah",
  kesehatan: "Kesehatan",
  pendidikan: "Pendidikan",
};

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}