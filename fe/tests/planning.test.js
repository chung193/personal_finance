import test from "node:test"
import assert from "node:assert/strict"
import { quickExpense } from "../src/features/transaction/quickExpense.js"
import { chartItems, reportPeriod, summarize } from "../src/features/planning/report.js"

test("Vietnamese quick expenses preserve the note and only match expense categories", () => {
    const category = { name: "Cà phê / Trà sữa", type: "expense" }
    const categories = [{ name: "Cafe", type: "income" }, category]
    assert.deepEqual(quickExpense("50k cafe", categories), {
        amount: 50000, note: "50k cafe", category, suggestion: "Cà phê & trà sữa",
    })
    assert.equal(quickExpense("50.000 trà sữa", categories).category, category)
    assert.equal(quickExpense("1,5tr mua sắm", []).amount, 1500000)
    assert.equal(quickExpense("50k cafe", []).suggestion, "Cà phê & trà sữa")
    assert.equal(quickExpense("0k cafe", []), null)
    assert.equal(quickExpense("cafe", []), null)
})

test("report periods and completed cash flows", () => {
    const year = reportPeriod(2026, 0)
    assert.equal(year.months.length, 12)
    assert.equal(year.to, "2026-12-31")
    const quarter = reportPeriod(2026, 2)
    assert.equal(quarter.from, "2026-04-01")
    assert.equal(quarter.to, "2026-06-30")
    const item = { date: "2026-04-01", category: { type: "expense", name: "Cafe" }, amount: 50000 }
    const result = summarize(quarter.months, [item, { ...item, status: "pending" },
        { ...item, date: "2026-07-01" }, { ...item, transaction_subtype: "transfer" },
        { ...item, amount: 100000, category: { type: "income", name: "Salary" } }])
    assert.deepEqual(result.totals, { income: 100000, expense: 50000 })
    assert.equal(result.groups.expense.categories.get("Cafe"), 50000)
})

test("charts separate flows, distinguish wallets with identical names and exclude transfers", () => {
    const item = { date: "2026-12-01", category: { name: "Cafe", type: "expense" }, wallet: { id: 1, name: "Bank" }, amount: 50 }
    const { groups } = summarize(["2026-12"], [item, item,
        { ...item, wallet: { id: 2, name: "Bank" } },
        { ...item, category: { name: "Salary", type: "income" } },
        { ...item, transaction_subtype: "transfer" }])
    assert.deepEqual(chartItems(groups.expense).wallets, [{name: "Bank #1", amount: 100}, {name: "Bank #2", amount: 50}])
    assert.deepEqual(chartItems(groups.expense).categories, [{name: "Cafe", amount: 150}])
    assert.deepEqual(chartItems(groups.income).wallets, [{name: "Bank", amount: 50}])
})

test("family reports group by author and exclude transfers and out-of-period expenses", () => {
    const payment = { user_id: 1, date: "2026-04-05", amount: 50000, category: { type: "expense", name: "Cafe" } }
    const { byMember, totals } = summarize(["2026-04"], [
        payment, { ...payment, user_id: 2 }, { ...payment, date: "2026-05-01" },
        { ...payment, transaction_subtype: "transfer" }, { ...payment, user_id: 3, status: "pending" },
    ])
    assert.equal(byMember.size, 2)
    assert.equal(byMember.get(1).expense, 50000)
    assert.equal(byMember.get(2).expense, 50000)
    assert.equal(totals.expense, 100000)
})
