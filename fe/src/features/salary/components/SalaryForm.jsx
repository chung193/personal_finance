
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Field,
    FieldDescription,
    FieldLabel,
    FieldGroup,
} from "@/components/ui/field";

import { salaryFields } from "../config/salary-fields";

export default function SalaryForm({ salaryData, updateField }) {
    return (
        <FieldGroup>
            {salaryFields
                .filter((field) => field.name !== "insuranceContribution")
                .map((field) => (
                    <Field key={field.name}>
                        {field.type === "checkbox" ? (
                            <div className="flex w-fit items-center gap-2">
                                <Checkbox
                                    id={field.name}
                                    className="size-4 shrink-0"
                                    checked={salaryData[field.name]}
                                    onCheckedChange={(checked) =>
                                        updateField(field.name, checked)
                                    }
                                />
                                <FieldLabel htmlFor={field.name}>
                                    {field.label}
                                </FieldLabel>
                            </div>
                        ) : (
                            <>
                                <FieldLabel htmlFor={field.name}>
                                    {field.label}
                                </FieldLabel>

                                <Input
                                    id={field.name}
                                    type="number"
                                    value={salaryData[field.name]}
                                    placeholder={field.label}
                                    onChange={(e) =>
                                        updateField(
                                            field.name,
                                            parseFloat(e.target.value) || 0
                                        )
                                    }
                                />
                            </>
                        )}

                        <FieldDescription>
                            {field.description}
                        </FieldDescription>
                    </Field>
                ))}
        </FieldGroup>
    );
}
