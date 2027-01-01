import test from "node:test"
import assert from "node:assert/strict"
import { calculateBalances } from "../src/features/split-expenses/balances.js"
import { ui, messages } from "../src/features/split-expenses/labels.js"

test("Vietnamese split labels retain accents", () => {
    assert.equal(ui.title, "Chia tiền / Split expenses")
    assert.doesNotMatch(JSON.stringify([ui, messages(false)]), /áº|á»|Ã|Ä‘|�/)
})

test("split assigns remainder in whole dong and settles each balance", () => {
    const result = calculateBalances({
        members: [{ id: "a" }, { id: "b" }, { id: "c" }],
        expenses: [{ payerId: "a", amount: 80 }, { payerId: "b", amount: 20 }],
    })
    assert.deepEqual(result.shares, { a: 34, b: 33, c: 33 })
    assert.deepEqual(result.transfers, [
        { from: "b", to: "a", amount: 13 },
        { from: "c", to: "a", amount: 33 },
    ])
})
