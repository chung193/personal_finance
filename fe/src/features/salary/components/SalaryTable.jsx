
import { Fragment } from "react";

import {
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
} from "@/components/ui/table";

import { salaryTableSections } from "../config/salaryTable";
import { formatMoney } from "../utils/formatMoney";

export default function SalaryTable({
    salaryData,
    calculatedSalary = {},
}) {
    // Nhận field hoặc object có field
    const getValue = (field) => {
        return (
            calculatedSalary?.[field] ??
            salaryData?.[field] ??
            0
        );
    };

    return (
        <div className="overflow-x-auto rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>STT</TableHead>
                        <TableHead colSpan={2}>Nội dung</TableHead>
                        <TableHead>CHI TIẾT</TableHead>
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {salaryTableSections.map((section) => (
                        <Fragment key={section.code}>
                            {/* Tiêu đề section */}
                            <TableRow className="bg-muted">
                                <TableCell className="font-bold">
                                    {section.code}
                                </TableCell>

                                <TableCell colSpan={2} className="font-bold">
                                    {section.title}
                                </TableCell>

                                <TableCell className="font-semibold">
                                    {section.columnTitle}
                                </TableCell>
                            </TableRow>

                            {section.rows.map((row) => {
                                // Dòng tiêu đề nhóm
                                if (row.type === "group") {
                                    return (
                                        <TableRow
                                            key={`${section.code}-${row.id}-${row.label}`}
                                        >
                                            <TableCell>{row.id}</TableCell>
                                            <TableCell
                                                colSpan={2}
                                                className="font-medium"
                                            >
                                                {row.label}
                                            </TableCell>
                                            <TableCell />
                                        </TableRow>
                                    );
                                }

                                // Dòng có phân loại chính thức / thử việc
                                if (row.subRows) {
                                    return (
                                        <Fragment
                                            key={`${section.code}-${row.id}`}
                                        >
                                            {row.subRows.map((subRow, index) => (
                                                <TableRow
                                                    key={`${section.code}-${row.id}-${index}`}
                                                >
                                                    {index === 0 && (
                                                        <>
                                                            <TableCell
                                                                rowSpan={row.subRows.length}
                                                            >
                                                                {row.id}
                                                            </TableCell>

                                                            <TableCell
                                                                rowSpan={row.subRows.length}
                                                                className="font-medium"
                                                            >
                                                                {row.label}
                                                            </TableCell>
                                                        </>
                                                    )}

                                                    <TableCell>
                                                        {subRow.label}
                                                    </TableCell>

                                                    <TableCell>
                                                        {formatMoney(getValue(subRow.field))}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </Fragment>
                                    );
                                }

                                // Dòng thông thường
                                return (
                                    <TableRow
                                        key={`${section.code}-${row.id}`}
                                    >
                                        <TableCell>{row.id}</TableCell>

                                        <TableCell
                                            colSpan={2}
                                            className={`font-medium ${row.multiline
                                                ? "whitespace-pre-line"
                                                : ""
                                                }`}
                                        >
                                            {row.label}
                                        </TableCell>

                                        <TableCell>
                                            {formatMoney(getValue(row.field))}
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
