import { Controller } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { NumericFormat } from "react-number-format";
export default function CardFields({ control, errors, register, reminding }) {
  return (
    <>
      <Field>
        <FieldLabel htmlFor="wallet-credit-limit">Hạn mức thẻ tín dụng</FieldLabel>
        <InputGroup className="rounded-lg focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
          <Controller
            name="credit_limit"
            control={control}
            render={({ field }) => (
              <NumericFormat
                id="wallet-credit-limit"
                customInput={InputGroupInput}
                value={field.value ?? ""}
                thousandSeparator=","
                decimalScale={0}
                allowNegative={false}
                onValueChange={(values) => field.onChange(values.value)}
                onBlur={field.onBlur}
                placeholder="Nhập hạn mức thẻ"
                aria-invalid={Boolean(errors.credit_limit)}
              />
            )}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupText>VNĐ</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
        <FieldError errors={[errors.credit_limit]} />
      </Field>
      <section className="space-y-3 rounded-xl border p-3">
        <div className="flex items-center gap-2">
          <Controller
            name="remind"
            control={control}
            render={({ field }) => (
              <Checkbox
                id="card-remind"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
            )}
          />
          <Label htmlFor="card-remind">Nhắc trả thẻ hằng tháng</Label>
        </div>
        {reminding && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="card-due">Hạn trả tiếp theo</FieldLabel>
                <input
                  className="h-10 rounded-lg border bg-background px-2"
                  id="card-due"
                  type="date"
                  {...register("due")}
                />
                <FieldError errors={[errors.due]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="card-lead">Nhắc trước (ngày)</FieldLabel>
                <input
                  className="h-10 rounded-lg border bg-background px-2"
                  id="card-lead"
                  type="number"
                  min="0"
                  max="365"
                  {...register("lead")}
                />
                <FieldError errors={[errors.lead]} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="card-expected">Số tiền dự kiến (đ, tùy chọn)</FieldLabel>
              <Controller
                name="expected"
                control={control}
                render={({ field }) => (
                  <NumericFormat
                    id="card-expected"
                    className="h-10 rounded-lg border bg-background px-2"
                    value={field.value}
                    thousandSeparator=","
                    decimalScale={0}
                    allowNegative={false}
                    onValueChange={(value) => field.onChange(value.value)}
                  />
                )}
              />
              <FieldError errors={[errors.expected]} />
            </Field>
            <p className="text-sm text-muted-foreground">
              Đặt 0 để nhắc đúng hạn. Xác nhận đã đóng trong Lịch thanh toán.
            </p>
          </>
        )}
      </section>
    </>
  );
}
