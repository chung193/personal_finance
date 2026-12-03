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
        <div className="overflow-hidden rounded border border-slate-200 dark:border-slate-800">
            <Table className="min-w-[590px]">
                <TableHeader>
                    <TableRow className="bg-slate-50 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-800">
                        <TableHead className="w-12 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            STT
                        </TableHead>
                        <TableHead colSpan={2} className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            Nội dung
                        </TableHead>
                        <TableHead className="text-right text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            Giá trị
                        </TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {salaryTableSections.map((section) => (
                        <Fragment key={section.code}>
                            <TableRow className="bg-blue-50 hover:bg-blue-50 dark:bg-blue-950/50 dark:hover:bg-blue-950/50">
                                <TableCell className="font-semibold text-blue-700 dark:text-blue-300">
                                    {section.code}
                                </TableCell>
                                <TableCell colSpan={2} className="font-semibold text-blue-900 dark:text-blue-100">
                                    {section.title}
                                </TableCell>
                                <TableCell className="text-right text-xs font-medium text-blue-700 dark:text-blue-300">
                                    {section.columnTitle}
                                </TableCell>
                            </TableRow>

                            {section.rows.map((row) => {
                                if (row.type === "group") {
                                    return (
                                        <TableRow key={`${section.code}-${row.id}-${row.label}`}>
                                            <TableCell className="text-slate-400 dark:text-slate-500">{row.id}</TableCell>
                                            <TableCell colSpan={2} className="font-semibold text-slate-700 dark:text-slate-200">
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
                                                            <TableCell rowSpan={row.subRows.length} className="text-slate-500 dark:text-slate-400">
                                                                {row.id}
                                                            </TableCell>
                                                            <TableCell rowSpan={row.subRows.length} className="font-medium text-slate-700 dark:text-slate-200">
                                                                {row.label}
                                                            </TableCell>
                                                        </>
                                                    )}
                                                    <TableCell className="text-slate-500 dark:text-slate-400">
                                                        {subRow.label}
                                                    </TableCell>
                                                    <TableCell className="text-right tabular-nums text-slate-700 dark:text-slate-200">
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
                                        <TableCell className="text-slate-500 dark:text-slate-400">{row.id}</TableCell>
                                        <TableCell
                                            colSpan={2}
                                            className={`whitespace-pre-line font-medium ${
                                                isNetSalary ? "font-semibold text-emerald-800 dark:text-emerald-200" : "text-slate-700 dark:text-slate-200"
                                            }`}
                                        >
                                            {row.label}
                                        </TableCell>
                                        <TableCell
                                            className={`text-right tabular-nums ${
                                                isNetSalary ? "font-bold text-emerald-800 dark:text-emerald-200" : "text-slate-700 dark:text-slate-200"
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
