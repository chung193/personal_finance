import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useGlobalContext } from "@/providers/globalContext";
import { isWalletPhoto, walletPhoto } from "@/utils/walletIcons";
import { walletIcons } from "./walletForm";
export default function WalletIconField({ control, errors, processing, setProcessing }) {
  const { showNotification } = useGlobalContext();
  return (
    <Field>
      <FieldLabel>Biểu tượng ví</FieldLabel>
      <Controller
        name="icon"
        control={control}
        render={({ field }) => (
          <div className="grid grid-cols-5 gap-2" role="group" aria-label="Chọn biểu tượng ví">
            <label className="col-span-full flex items-center gap-3 text-sm">
              {isWalletPhoto(field.value) && (
                <img src={field.value} alt="Ảnh ví đã chọn" className="size-12 rounded-full" />
              )}
              <span>
                Ảnh riêng
                <input
                  className="block max-w-full"
                  type="file"
                  disabled={processing}
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    setProcessing(true);
                    try {
                      field.onChange(await walletPhoto(file));
                    } catch {
                      showNotification(
                        "Không đọc được ảnh",
                        "Chọn JPG, PNG hoặc WebP tối đa 10 MB.",
                        "error",
                      );
                    } finally {
                      setProcessing(false);
                    }
                  }}
                />
              </span>
            </label>
            {walletIcons.map((icon) => (
              <Button
                key={icon.fileName}
                disabled={processing}
                type="button"
                variant="outline"
                aria-pressed={field.value === icon.fileName}
                aria-label={`Chọn biểu tượng ${icon.name}`}
                className={`aspect-square h-auto w-full cursor-pointer rounded p-1.5 ${
                  field.value === icon.fileName
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border hover:bg-muted"
                }`}
                onClick={() => field.onChange(icon.fileName)}
                onBlur={field.onBlur}
              >
                <img src={icon.src} alt="" className="size-7 object-contain" />
              </Button>
            ))}
          </div>
        )}
      />
      <FieldError errors={[errors.icon]} />
    </Field>
  );
}
