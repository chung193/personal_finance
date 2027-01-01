import test from "node:test"
import assert from "node:assert/strict"
import { parseReceipt } from "../src/features/transaction/receipt.js"

const sample = `QUÁN CƠM NHÀ
123 Nguyễn Trãi, Quận 1, TP.HCM
ĐT: 028 3812 3456
HÓA ĐƠN THANH TOÁN
Bàn 05   19/10/2026 19:42
Món SL T.Tiền
Cơm tấm sườn bì 2 100.000
Canh chua cá lóc 1 45.000
Rau muống xào tỏi 1 30.000
Trà đá 2 10.000
TỔNG CỘNG 185.000đ
Tiền mặt 200.000
Tiền thối 15.000
Wifi: QuanComNha - MK: 88888888`

test("receipt totals exclude phone, quantities, cash, change and Wi-Fi", () => {
    const categories = ["Ăn uống", "Đồ uống"].map(name => ({ name, type: "expense" }))
    const cash = { wallet_type: "cash" }
    const receipt = parseReceipt(sample, categories, [cash, { wallet_type: "bank" }])
    assert.equal(receipt.combined.amount, 185000)
    assert.equal(receipt.combined.category, categories[0])
    assert.equal(receipt.sum, receipt.total)
    assert.equal(receipt.wallet, cash)
    assert.equal(receipt.date.getDate(), 19)
    assert.deepEqual(receipt.items.map(item => item.amount), [100000, 45000, 30000, 10000])
    assert.deepEqual(receipt.items.map(item => item.category.name), ["Ăn uống", "Ăn uống", "Ăn uống", "Đồ uống"])
})

test("duplicate items stay separate, ambiguous wallets are not guessed", () => {
    const receipt = parseReceipt("Cafe\nTrà 1 12000\nTrà 1 12000\nTotal 25000\nCash 50000", [], [{wallet_type:"cash"}, {wallet_type:"cash"}])
    assert.equal(receipt.sum, 24000)
    assert.equal(receipt.total, 25000)
    assert.equal(receipt.wallet, null)
})
