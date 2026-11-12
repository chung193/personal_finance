
import {
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
} from "@/components/ui/table";

import { salaryTableSections } from "../config/salaryTable";

export default function SalaryTable({ salaryData }) {
    const getValue = (field) => {
        const value = salaryData?.[field];

        return value ?? "-";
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
                        <>
                            <TableRow key={`section-${section.code}`} className="bg-muted">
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
                                // Dòng tiêu đề nhóm: Thuế TNCN, Bảo hiểm xã hội
                                if (row.type === "group") {
                                    return (
                                        <TableRow key={`${section.code}-${row.id}-${row.label}`}>
                                            <TableCell>{row.id}</TableCell>
                                            <TableCell colSpan={2} className="font-medium">
                                                {row.label}
                                            </TableCell>
                                            <TableCell />
                                        </TableRow>
                                    );
                                }

                                // Dòng có phân loại chính thức / thử việc
                                if (row.subRows) {
                                    return (
                                        <>
                                            {row.subRows.map((subRow, index) => (
                                                <TableRow key={`${row.id}-${index}`}>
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

                                                    <TableCell>{subRow.label}</TableCell>

                                                    <TableCell>
                                                        {getValue(subRow.field)}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </>
                                    );
                                }

                                // Dòng thông thường
                                return (
                                    <TableRow key={`${section.code}-${row.id}`}>
                                        <TableCell>{row.id}</TableCell>

                                        <TableCell
                                            colSpan={2}
                                            className={`font-medium ${row.multiline ? "whitespace-pre-line" : ""
                                                }`}
                                        >
                                            {row.label}
                                        </TableCell>

                                        <TableCell>
                                            {getValue(row.field)}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
