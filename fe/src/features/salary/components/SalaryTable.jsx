import { Fragment } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { salaryTableSections } from "../config/salaryTable";
import { formatMoney } from "../utils/formatMoney";

const formatQuantity = (value) =>
    new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(value ?? 0);

export default function SalaryTable({ salaryData, calculatedSalary = {} }) {
    const getValue = (field) =>
        calculatedSalary?.[field] ?? salaryData?.[field] ?? 0;

    const renderValue = (field, isQuantity) => {
        const value = getValue(field);
        return isQuantity ? formatQuantity(value) : `${formatMoney(value)} đ`;
    };

    return (
        <div className="app-panel overflow-hidden">
            <Table className="min-w-[590px]">
                <TableHeader>
                    <TableRow className="bg-muted hover:bg-muted">
                        <TableHead className="w-12 text-xs uppercase tracking-wide text-muted-foreground">
                            STT
                        </TableHead>
                        <TableHead colSpan={2} className="text-xs uppercase tracking-wide text-muted-foreground">
                            Nội dung
                        </TableHead>
                        <TableHead className="text-right text-xs uppercase tracking-wide text-muted-foreground">
                            Giá trị
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {salaryTableSections.map((section) => (
                        <Fragment key={section.code}>
                            <TableRow className="bg-primary/10 hover:bg-primary/10">
                                <TableCell className="font-semibold text-primary">
                                    {section.code}
                                </TableCell>
                                <TableCell colSpan={2} className="font-semibold text-foreground">
                                    {section.title}
                                </TableCell>
                                <TableCell className="text-right text-xs font-medium text-primary">
                                    {section.columnTitle}
                                </TableCell>
                            </TableRow>

                            {section.rows.map((row) => {
                                if (row.type === "group") {
                                    return (
                                        <TableRow key={`${section.code}-${row.id}-${row.label}`}>
                                            <TableCell className="text-muted-foreground">{row.id}</TableCell>
                                            <TableCell colSpan={2} className="font-semibold text-foreground">
                                                {row.label}
                                            </TableCell>
                                            <TableCell />
                                        </TableRow>
                                    );
                                }

                                if (row.subRows) {
                                    return (
                                        <Fragment key={`${section.code}-${row.id}`}>
                                            {row.subRows.map((subRow, index) => (
                                                <TableRow key={`${section.code}-${row.id}-${index}`}>
                                                    {index === 0 && (
                                                        <>
                                                            <TableCell rowSpan={row.subRows.length} className="text-muted-foreground">
                                                                {row.id}
                                                            </TableCell>
                                                            <TableCell rowSpan={row.subRows.length} className="font-medium text-foreground">
                                                                {row.label}
                                                            </TableCell>
                                                        </>
                                                    )}
                                                    <TableCell className="text-muted-foreground">
                                                        {subRow.label}
                                                    </TableCell>
                                                    <TableCell className="text-right tabular-nums text-foreground">
                                                        {renderValue(subRow.field, section.code === "A")}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </Fragment>
                                    );
                                }

                                const isQuantity =
                                    section.code === "A" || row.field === "numberOfDependents";
                                const isNetSalary = row.field === "netSalary";

                                return (
                                    <TableRow
                                        key={`${section.code}-${row.id}`}
                                        className={isNetSalary ? "bg-emerald-50 hover:bg-emerald-50 dark:bg-emerald-950/50 dark:hover:bg-emerald-950/50" : ""}
                                    >
                                        <TableCell className="text-muted-foreground">{row.id}</TableCell>
                                        <TableCell
                                            colSpan={2}
                                            className={`whitespace-pre-line font-medium ${
                                                isNetSalary ? "font-semibold text-emerald-800 dark:text-emerald-200" : "text-foreground"
                                            }`}
                                        >
                                            {row.label}
                                        </TableCell>
                                        <TableCell
                                            className={`text-right tabular-nums ${
                                                isNetSalary ? "font-bold text-emerald-800 dark:text-emerald-200" : "text-foreground"
                                            }`}
                                        >
                                            {renderValue(row.field, isQuantity)}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </Fragment>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
