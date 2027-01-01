import test from "node:test"
import assert from "node:assert/strict"
import { normalizeVoiceEntry } from "../src/features/transaction/voiceEntry.js"
import { quickExpense } from "../src/features/transaction/quickExpense.js"

test("voice accepts amounts before and after a description, with event and wallet", () => {
    const categories = [{ name: "Ăn uống", type: "expense" }, { name: "Lương", type: "income" }]
    const wallets = [{ name: "Tiền mặt" }]
    const events = [{ name: "Đà Lạt" }]
    const parse = words => quickExpense(normalizeVoiceEntry(words), categories, wallets, events)
    for (const text of ["Ăn trưa năm mươi nghìn", "chi 50.000 đồng ăn trưa", "ăn trưa 50k", "năm mươi ngàn ăn trưa"]) {
        assert.equal(parse(text).amount, 50000)
        assert.equal(parse(text).category, categories[0])
    }
    const item = parse("Chi tám mươi nghìn ăn trưa Đà Lạt Tiền mặt")
    assert.equal(item.amount, 80000)
    assert.equal(item.event, events[0])
    assert.equal(item.wallet, wallets[0])
    assert.equal(parse("Thu hai triệu lương").category, categories[1])
    assert.equal(parse("Thu hai triệu rưỡi lương").amount, 2500000)
    assert.equal(parse("cà phê"), null)
})
