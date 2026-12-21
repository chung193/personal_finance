import { useState } from "react"
import { Input } from "@/components/ui/input"
import { formatMoney } from "@/utils/common"
import { evaluateMoneyExpression } from "./moneyExpression"

export default function MoneyCalculatorInput({ id, value, onChange, onBlur, placeholder, "aria-invalid": ariaInvalid }) {
    const [expression, setExpression] = useState(value == null ? "" : String(value))
    const result = evaluateMoneyExpression(expression)
    const calculationId = `${id}-calculation`

    const handleChange = (event) => {
        const nextExpression = event.target.value
        setExpression(nextExpression)
        onChange(evaluateMoneyExpression(nextExpression) ?? undefined)
    }

    return (
        <div className="space-y-1">
            <Input
                id={id}
                type="text"
                inputMode="text"
                autoComplete="off"
                maxLength={128}
                value={expression}
                onChange={handleChange}
                onBlur={onBlur}
                placeholder={placeholder}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                aria-invalid={ariaInvalid}
                aria-describedby={calculationId}
            />
            <p
                id={calculationId}
                aria-live="polite"
                className={`text-xs ${expression && result == null ? "text-destructive" : "text-muted-foreground"}`}
            >
                {expression
                    ? result == null
                        ? "Phép tính chưa hoàn chỉnh hoặc không hợp lệ."
                        : <>Kết quả: <span className="money-value">{formatMoney(result)} đ</span></>
                    : "Có thể nhập phép tính với +, −, ×, ÷ và dấu ngoặc."}
            </p>
        </div>
    )
}
