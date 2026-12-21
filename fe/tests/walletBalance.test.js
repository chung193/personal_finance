import test from "node:test"
import assert from "node:assert/strict"
import { getTotalWalletBalance } from "../src/features/analytics/financeAnalytics.js"

test("wallet total includes only enabled current balances, including negative amounts", () => {
    assert.equal(getTotalWalletBalance([
        { include_in_total: true, current_balance: "100000", amount: 20 },
        { include_in_total: 1, current_balance: -30000 },
        { include_in_total: "1", current_balance: 5000 },
        { include_in_total: false, current_balance: 200000 },
        { include_in_total: 0, current_balance: -100000 },
        { include_in_total: "0", current_balance: 10000 },
        { current_balance: 30000 },
    ]), 75000)
})

test("wallet total is zero without included wallets", () => {
    assert.equal(getTotalWalletBalance([]), 0)
    assert.equal(getTotalWalletBalance([{ include_in_total: 0, current_balance: 50000 }]), 0)
})
