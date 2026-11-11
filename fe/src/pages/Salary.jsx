import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
    Field,
    FieldDescription,
    FieldLabel,
    FieldGroup
} from "@/components/ui/field"
import { Button } from "@/components/ui/button"
import { useState } from "react"

import {
    Table,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell,
} from "@/components/ui/table"


const employees = [
    {
        id: 1,
        code: "NV001",
        name: "Nguyễn Văn An",
        department: "IT",
        position: "Developer",
        salary: "15,000,000",
    },
    {
        id: 2,
        code: "NV002",
        name: "Trần Thị Bình",
        department: "HR",
        position: "HR Manager",
        salary: "18,000,000",
    },
    {
        id: 3,
        code: "NV003",
        name: "Lê Văn Cường",
        department: "Finance",
        position: "Accountant",
        salary: "12,000,000",
    },
];


export default function Salary() {
    const [isTrial, setIsTrial] = useState(false)
    const [salary, setSalary] = useState(0)
    const [totalDay, setTotalDay] = useState(0)
    const [holidayWorkPay, setHolidayWorkPay] = useState(0)
    const [annualLeave, setAnnualLeave] = useState(0)
    const [nightPay, setNightPay] = useState(0)
    const [holidayOffWorkPay, setHolidayOffWorkPay] = useState(0)
    const [statutoryLeave, setStatutoryLeave] = useState(0)

    return (
        <div>
            <h1>Tính lương</h1>
            <div className="columns-2 gap-8">
                <div className="aspect-1/2">
                    <FieldGroup>
                        <Field>
                            <FieldLabel>Lương</FieldLabel>
                            <Input placeholder="Enter salary" value={salary} onChange={(e) => setSalary(parseFloat(e.target.value) || 0)} type="number" />
                            <FieldDescription>Nhập lương tháng</FieldDescription>
                        </Field>

                        <Field>
                            <FieldLabel>Số công ngày thường</FieldLabel>
                            <Input placeholder="Enter days" value={totalDay} onChange={(e) => setTotalDay(parseFloat(e.target.value) || 0)} type="number" />
                            <FieldDescription>Nhập số công ngày thường</FieldDescription>
                        </Field>

                        <Field>
                            <FieldLabel>Số công đêm</FieldLabel>
                            <Input placeholder="Enter nights" value={nightPay} onChange={(e) => setNightPay(parseFloat(e.target.value) || 0)} type="number" />
                            <FieldDescription>Nhập số công đêm</FieldDescription>
                        </Field>

                        <Field>
                            <FieldLabel>Số công đi làm ngày lễ/ tết</FieldLabel>
                            <Input placeholder="Enter days" value={holidayWorkPay} onChange={(e) => setHolidayWorkPay(parseFloat(e.target.value) || 0)} type="number" />
                            <FieldDescription>Nhập số công ngày đi làm lễ/ tết</FieldDescription>
                        </Field>

                        <Field>
                            <FieldLabel>Số công ngày nghỉ việc riêng có hưởng lương theo quy định</FieldLabel>
                            <Input placeholder="Enter days" value={statutoryLeave} onChange={(e) => setStatutoryLeave(parseFloat(e.target.value) || 0)} type="number" />
                            <FieldDescription>Nhập số công ngày nghỉ việc riêng có hưởng lương theo quy định</FieldDescription>
                        </Field>

                        <Field>
                            <FieldLabel>Thử việc</FieldLabel>
                            <Checkbox checked={isTrial} onCheckedChange={setIsTrial} />
                            <FieldDescription>Bạn có đang trong thời gian thử việc không?</FieldDescription>
                        </Field>

                        <Field>
                            <FieldLabel>Số công ngày phép/ nghỉ bù</FieldLabel>
                            <Input placeholder="Enter days" value={annualLeave} onChange={(e) => setAnnualLeave(parseFloat(e.target.value) || 0)} type="number" />
                            <FieldDescription>Nhập số công ngày phép/ nghỉ bù</FieldDescription>
                        </Field>

                        <Field>
                            <FieldLabel>Số công nghỉ lễ/ tết có hưởng lương</FieldLabel>
                            <Input placeholder="Enter days" value={holidayOffWorkPay} onChange={(e) => setHolidayOffWorkPay(parseFloat(e.target.value) || 0)} type="number" />
                            <FieldDescription>Nhập số công ngày lễ/ tết có hưởng lương</FieldDescription>
                        </Field>

                    </FieldGroup>
                </div>

                <div className="aspect-1/2">
                    <div className="rounded-md border">
                        <Table>

                            <TableHeader>
                                <TableRow>
                                    <TableHead>STT</TableHead>
                                    <TableHead colSpan={2} rowSpan={2}>Nội dung</TableHead>
                                    <TableHead className="text-left">CHI TIẾT</TableHead>
                                </TableRow>
                            </TableHeader>

                            <TableHeader>
                                <TableRow>
                                    <TableHead>A</TableHead>
                                    <TableHead colSpan={2} rowSpan={2} className="text-left">Ngày công</TableHead>
                                    <TableHead className="text-left">Số lượng</TableHead>
                                </TableRow>
                            </TableHeader>

                            <TableBody>

                                {/* Công thường */}
                                <TableRow>
                                    <TableCell
                                        rowSpan={2}
                                        colSpan={1}
                                    >
                                        1
                                    </TableCell>
                                    <TableCell className="font-medium text-left"
                                        rowSpan={2}
                                        colSpan={1}
                                    >
                                        Số công ngày thường
                                    </TableCell>

                                    <TableCell>Chính thức</TableCell>
                                    <TableCell className="text-left">
                                        {totalDay}
                                    </TableCell>

                                </TableRow>

                                <TableRow>
                                    <TableCell>Thử việc</TableCell>
                                    <TableCell className="text-left">
                                        {totalDay}
                                    </TableCell>
                                </TableRow>

                                {/* nghỉ phép  */}
                                <TableRow>
                                    <TableCell>
                                        2
                                    </TableCell>
                                    <TableCell colSpan={2} className="font-medium">
                                        Số công nghỉ phép/ nghỉ bù
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {annualLeave}
                                    </TableCell>
                                </TableRow>

                                {/* lễ tết */}
                                <TableRow>
                                    <TableCell
                                        rowSpan={2}
                                    >
                                        3
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        rowSpan={2}
                                    >
                                        Số công nghỉ Lễ/Tết có hưởng lương
                                    </TableCell>

                                    <TableCell>Chính thức</TableCell>
                                    <TableCell className="text-left">
                                        {holidayOffWorkPay}
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>Thử việc</TableCell>
                                    <TableCell className="text-left">
                                        {holidayOffWorkPay}
                                    </TableCell>
                                </TableRow>

                                {/* Số công đi làm ngày Lễ/Tết */}
                                <TableRow>
                                    <TableCell
                                        rowSpan={2}
                                    >
                                        4
                                    </TableCell>
                                    <TableCell rowSpan={2} className="font-medium">
                                        Số công đi làm ngày Lễ/Tết
                                    </TableCell>

                                    <TableCell>Chính thức</TableCell>
                                    <TableCell className="text-left">
                                        {holidayWorkPay}
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>Thử việc</TableCell>
                                    <TableCell className="text-left">
                                        {holidayWorkPay}
                                    </TableCell>
                                </TableRow>


                                {/* Số công nghỉ việc riêng có hưởng lương theo QĐ Công ty (Hiếu, hỷ,...); nghỉ chế độ khác.*/}
                                <TableRow>
                                    <TableCell
                                        rowSpan={2}
                                    >
                                        5
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        rowSpan={2}
                                    >
                                        Số công nghỉ việc riêng có hưởng lương theo<br />
                                        QĐ Công ty (Hiếu, hỷ,...); nghỉ chế độ khác.
                                    </TableCell>

                                    <TableCell>Chính thức</TableCell>
                                    <TableCell className="text-left">
                                        {statutoryLeave}
                                    </TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell>Thử việc</TableCell>
                                    <TableCell className="text-left">
                                        {statutoryLeave}
                                    </TableCell>
                                </TableRow>



                                {/* Số công đêm */}
                                <TableRow>
                                    <TableCell>
                                        6
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Số công đêm
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {nightPay}
                                    </TableCell>
                                </TableRow>

                                {/* Tổng  */}
                                <TableRow>
                                    <TableCell
                                        colSpan={1}
                                    >
                                        7
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Tổng công (7=1+2+3+4+5)
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {totalDay}
                                    </TableCell>
                                </TableRow>
                            </TableBody>

                            <TableRow>
                                <TableHead>B</TableHead>
                                <TableHead colSpan={2} rowSpan={2}>Tiền lương</TableHead>
                                <TableHead className="text-left">Thành tiền</TableHead>
                            </TableRow>

                            <TableBody>

                                {/* Lương ngày thường */}
                                <TableRow>
                                    <TableCell>
                                        8
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Lương ngày thường
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Lương ngày phép/nghỉ bù */}
                                <TableRow>
                                    <TableCell>
                                        9
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Lương ngày phép/nghỉ bù
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Lương nghỉ Lễ/Tết */}
                                <TableRow>
                                    <TableCell>
                                        10
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Lương nghỉ Lễ/Tết
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Lương đi làm ngày Lễ/Tết */}
                                <TableRow>
                                    <TableCell>
                                        11
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Lương đi làm ngày Lễ/Tết
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Lương nghỉ việc riêng có hưởng lương theo QĐ Công ty (Hiếu, hỷ,...) */}
                                <TableRow>
                                    <TableCell>
                                        12
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Lương nghỉ việc riêng có hưởng lương theo QĐ Công ty (Hiếu, hỷ,...)
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Hỗ trợ ăn ca */}
                                <TableRow>
                                    <TableCell>
                                        13
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Hỗ trợ ăn ca
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Hỗ trợ gửi xe */}
                                <TableRow>
                                    <TableCell>
                                        14
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Hỗ trợ gửi xe
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Hỗ trợ nặng nhọc độc hại */}
                                <TableRow>
                                    <TableCell>
                                        15
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Hỗ trợ nặng nhọc độc hại | Mức hưởng theo QĐ: IV
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Phụ cấp ca đêm*/}
                                <TableRow>
                                    <TableCell>
                                        16
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Phụ cấp ca đêm
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Lương điều chỉnh / Khác*/}
                                <TableRow>
                                    <TableCell>
                                        17
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Lương điều chỉnh / Khác
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Tổng lương tháng*/}
                                <TableRow>
                                    <TableCell>
                                        18
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Tổng lương tháng
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                <TableRow>
                                    <TableHead>C</TableHead>
                                    <TableHead colSpan={2} rowSpan={2}>Các khoản giảm trừ</TableHead>
                                    <TableHead className="text-left">Thành tiền</TableHead>
                                </TableRow>


                                {/* Phụ cấp ca đêm*/}
                                <TableRow>
                                    <TableCell>
                                        *
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Thuế TNCN
                                    </TableCell>

                                    <TableCell className="text-left">
                                    </TableCell>
                                </TableRow>

                                {/* Thu nhập tính thuế */}
                                <TableRow>
                                    <TableCell>
                                        18
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Thu nhập tính thuế
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Số người phụ thuộc */}
                                <TableRow>
                                    <TableCell>
                                        19
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Số người phụ thuộc
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Tổng giảm trừ thuế TNCN */}
                                <TableRow>
                                    <TableCell>
                                        20
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Tổng giảm trừ thuế TNCN
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Thu nhập chịu thuế */}
                                <TableRow>
                                    <TableCell>
                                        21
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Thu nhập chịu thuế
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/*
                                    Trừ thuế thu nhập cá nhân tháng
                                    Mức thuế:
                                    + NS thử việc: 10% Thu nhập chịu thuế
                                    + NS nghỉ việc: 10% Thu nhập tính thuế
                                    + NS ký Hợp đồng lao động: Theo biểu luỹ tiến */}
                                <TableRow>
                                    <TableCell>
                                        22
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >

                                        Trừ thuế thu nhập cá nhân tháng<br />
                                        <br />
                                        Mức thuế:

                                        + NS thử việc: 10% Thu nhập chịu thuế<br />

                                        + NS nghỉ việc: 10% Thu nhập tính thuế<br />

                                        + NS ký Hợp đồng lao động: Theo biểu luỹ tiến<br />
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Bảo hiểm xã hội */}
                                <TableRow>
                                    <TableCell>
                                        *
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Bảo hiểm xã hội
                                    </TableCell>

                                    <TableCell className="text-left">

                                    </TableCell>
                                </TableRow>


                                {/* Mức đóng BHXH-BHYT*/}
                                <TableRow>
                                    <TableCell>
                                        23
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Mức đóng BHXH-BHYT
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Mức đóng BHTN-BNN */}
                                <TableRow>
                                    <TableCell>
                                        24
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Mức đóng BHTN-BNN
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Trích đóng bảo hiểm (10,5%) */}
                                <TableRow>
                                    <TableCell>
                                        25
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Trích đóng bảo hiểm (10,5%)
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Tổng các khoản giảm trừ (26=22+25) */}
                                <TableRow>
                                    <TableCell>
                                        26
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Tổng các khoản giảm trừ (26=22+25)
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Khấu trừ khác */}
                                <TableRow>
                                    <TableCell>
                                        27
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Khấu trừ khác
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                                {/* Bổ sung khác */}
                                <TableRow>
                                    <TableCell>
                                        28
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Bổ sung khác
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>


                                {/* Thực lĩnh (29=18-26-27+28) */}
                                <TableRow>
                                    <TableCell>
                                        29
                                    </TableCell>
                                    <TableCell className="font-medium"
                                        colSpan={2}
                                    >
                                        Thực lĩnh (29=18-26-27+28)
                                    </TableCell>

                                    <TableCell className="text-left">
                                        {salary}
                                    </TableCell>
                                </TableRow>

                            </TableBody>

                        </Table>
                    </div>
                </div>
            </div >
        </div >
    )
}