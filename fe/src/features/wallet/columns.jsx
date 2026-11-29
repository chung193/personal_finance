"use client"

import { createColumnHelper } from "@tanstack/react-table"

// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper()

export const columns = columnHelper.columns([
    columnHelper.accessor("name", {
        header: "Tên",
    }),
    columnHelper.accessor("amount", {
        header: "Số dư ban đầu",
    }),
    columnHelper.accessor("include_in_total", {
        header: "Tính vào tổng",
        cell: ({ getValue }) => Number(getValue()) === 1 ? "Có" : "Không",
    }),
    columnHelper.accessor("icon", {
        icon: "Ảnh đại diện",
    }),
])