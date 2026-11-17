"use client"

import { createColumnHelper } from "@tanstack/react-table"

// Use `accessor` for data columns and `display` for columns without one.
const columnHelper = createColumnHelper()

export const columns = columnHelper.columns([
    columnHelper.accessor("status", {
        header: "Status",
    }),
    columnHelper.accessor("email", {
        header: "Email",
    }),
    columnHelper.accessor("amount", {
        header: "Amount",
    }),
])