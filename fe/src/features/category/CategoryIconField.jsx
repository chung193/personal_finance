import { useMemo, useState } from "react";
import { Controller } from "react-hook-form";
import { DynamicIcon } from "@/components/CategoryGlyph";
import { iconNames } from "@/utils/categoryIcons";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { bi } from "@/lib/bilingual";

const iconOptions = [...iconNames].sort((first, second) => first.localeCompare(second));
const ICONS_PER_PAGE = 80;
export default function CategoryIconField({ category, control, errors }) {
  const [iconSearch, setIconSearch] = useState("");
  const [library, setLibrary] = useState(category?.icon?.startsWith("fa-") ? "fa" : "lucide");
  const [visibleIconCount, setVisibleIconCount] = useState(ICONS_PER_PAGE);
  const filteredIcons = useMemo(() => {
    const query = iconSearch.trim().toLowerCase();
    return iconOptions.filter(
      (name) => name.startsWith("fa-") === (library === "fa") && name.includes(query),
    );
  }, [iconSearch, library]);
  const visibleIcons = filteredIcons.slice(0, visibleIconCount);
  return (
    <Field>
      <FieldLabel>Biểu tượng</FieldLabel>
      <Controller
        name="icon"
        control={control}
        render={({ field }) => (
          <>
            <select
              aria-label="Bộ biểu tượng"
              className="rounded border bg-background p-2"
              value={library}
              onChange={(e) => {
                setLibrary(e.target.value);
                setVisibleIconCount(ICONS_PER_PAGE);
              }}
            >
              <option value="lucide">Lucide</option>
              <option value="fa">Font Awesome Free</option>
            </select>
            <Input
              className="rounded-lg focus-visible:border-ring focus-visible:ring-ring/30"
              value={iconSearch}
              onChange={(event) => {
                setIconSearch(event.target.value);
                setVisibleIconCount(ICONS_PER_PAGE);
              }}
              placeholder="Tìm biểu tượng, ví dụ: coffee, car"
              aria-label="Tìm biểu tượng"
            />
            <div
              className="mt-2 grid max-h-64 grid-cols-5 gap-2 overflow-y-auto p-1 sm:grid-cols-8"
              role="group"
              aria-label="Chọn biểu tượng danh mục"
            >
              {visibleIcons.map((iconName) => (
                <Button
                  key={iconName}
                  type="button"
                  variant="outline"
                  aria-pressed={field.value === iconName}
                  aria-label={`Chọn biểu tượng ${iconName}`}
                  title={iconName}
                  className={`aspect-square h-auto w-full rounded p-1.5 ${
                    field.value === iconName
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
                  }`}
                  onClick={() => field.onChange(iconName)}
                  onBlur={field.onBlur}
                >
                  <DynamicIcon name={iconName} aria-hidden="true" className="size-5" />
                </Button>
              ))}
            </div>
            {visibleIcons.length === 0 && (
              <p className="text-sm text-muted-foreground">Không tìm thấy biểu tượng phù hợp.</p>
            )}
            {visibleIcons.length < filteredIcons.length && (
              <Button
                type="button"
                variant="outline"
                className="mt-2 w-full rounded"
                onClick={() => setVisibleIconCount((count) => count + ICONS_PER_PAGE)}
              >
                {bi("Hiện thêm", "Show more")}
              </Button>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Đang hiển thị {visibleIcons.length} / {filteredIcons.length} biểu tượng phù hợp
              {field.value && ` · Đã chọn: ${field.value}`}
            </p>
          </>
        )}
      />
      <FieldError errors={[errors.icon]} />
    </Field>
  );
}
