import { categoryMeta, type Category } from "../constants";

export function CategoryTag({ category }: { category: Category }) {
  const { label, color } = categoryMeta(category);
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold">
      <span className="size-3 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
      {label}
    </span>
  );
}
