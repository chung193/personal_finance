import test from "node:test";
import assert from "node:assert/strict";
import { initialSalary } from "../src/features/salary/config/initialSalary.js";
import { salaryEngine } from "../src/features/salary/engine/salaryCalculations.js";

test("17-day payslip rounds each pay line and taxes only the base holiday rate", () => {
    const result = salaryEngine.update(salaryEngine.calculateAll(initialSalary), {
        totalDay: 17, normalDays: 15, annualLeave: 1, holidayWorkPay: 1,
    });
    assert.equal(result.workedSalary, 21_176_471);
    assert.equal(result.paidLeaveSalary, 1_411_765);
    assert.equal(result.holidayWorkSalary, 6_000_000);
    assert.equal(result.totalMonthMoney, 33_073_530);
    assert.equal(result.taxableIncomeMoney, 24_370_589);
    assert.equal(result.taxableIncome, 6_350_589);
    assert.equal(result.tax, 317_529);
    assert.equal(result.totalTaxMoney, 2_837_529);
    assert.equal(result.netSalary, 30_236_001);
});

test("18 days worked and one paid day off cover the default 19-day month", () => {
    const result = salaryEngine.calculateAll(initialSalary);
    assert.equal(result.officialNormalDays, 18);
    assert.equal(result.normalSalary, initialSalary.salary);
    assert.equal(result.paidLeaveSalary, 1_263_158);
    assert.equal(result.workedSalary, 22_736_842);
    assert.equal(result.totalMonthMoney, 24_000_000 + 3_000_000 + 450_000 + 284_211 + 757_895);
    assert.equal(result.parkingMoney, Math.round(initialSalary.parkingAllowance * 18 / 19));
    assert.equal(result.hazardousMoney, Math.round(initialSalary.hazardousAllowance * 18 / 19));
});

test("editing paid leave updates gross pay, tax and take-home pay", () => {
    const before = salaryEngine.calculateAll({
        ...initialSalary, totalDay: 24, normalDays: 22, annualLeave: 0,
        parkingAllowance: 0, hazardousAllowance: 0, nightPay: 0,
    });
    const annual = salaryEngine.update(before, { annualLeave: 1 });
    assert.equal(annual.totalMonthMoney, 23_000_000);
    assert.equal(annual.tax - before.tax, 50_000);
    assert.equal(annual.netSalary - before.netSalary, 950_000);
    const both = salaryEngine.update(annual, { statutoryLeave: 0.5 });
    assert.equal(both.paidLeaveSalary, 1_500_000);
    assert.equal(both.workedSalary, 22_000_000);
    assert.equal(both.totalMonthMoney, 23_500_000);
    assert.equal(both.netSalary - annual.netSalary, 475_000);
});
