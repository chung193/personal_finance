package com.example.wallet

import com.example.wallet.core.BankNotificationParser
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class BankNotificationParserTest {

    private val fixedDate = LocalDate.of(2026, 12, 28)

    @Test
    fun momoPaymentExtractsExpenseAmountAndCleanNote() {
        val draft = BankNotificationParser.parse(
            packageName = "com.mservice.momotransfer",
            appName = "MoMo",
            title = "MoMo",
            text = "Bạn đã thanh toán 120.000đ tại Highlands Coffee. Số dư hiện tại 1.250.000đ. Mã giao dịch 123456.",
            date = fixedDate,
            nowMillis = 1_700_000_000_000L,
        )

        assertNotNull(draft)
        draft!!
        assertEquals(120_000L, draft.amount)
        assertEquals("expense", draft.type)
        assertEquals("MoMo", draft.appName)
        assertEquals("com.mservice.momotransfer", draft.packageName)
        assertEquals("2026-12-28", draft.date)
        assertEquals(1_700_000_000_000L, draft.createdAt)
        assertEquals("Bạn đã thanh toán 120.000đ tại Highlands Coffee", draft.note)
    }

    @Test
    fun bankCreditWithSignedAmountAndNdFieldIsIncome() {
        val draft = BankNotificationParser.parse(
            packageName = "com.vietcombank.mobilebanking",
            appName = "VCB Digibank",
            title = "VCB Digibank",
            text = "TK 0123456789: +2,500,000 VND; ND: LUONG THANG 12; SD: 10,000,000 VND",
            date = fixedDate,
        )

        assertNotNull(draft)
        draft!!
        assertEquals(2_500_000L, draft.amount)
        assertEquals("income", draft.type)
        assertEquals("LUONG THANG 12", draft.note)
    }

    @Test
    fun bankDebitWithNegativeSignIsExpense() {
        val draft = BankNotificationParser.parse(
            packageName = "com.vietcombank.mobilebanking",
            appName = "VCB Digibank",
            title = "VCB Digibank",
            text = "TK 0123456789: -50,000 VND; ND: NGUYEN VAN A CHUYEN TIEN; SD: 10,000,000 VND",
            date = fixedDate,
        )

        assertNotNull(draft)
        draft!!
        assertEquals(50_000L, draft.amount)
        assertEquals("expense", draft.type)
        assertEquals("NGUYEN VAN A CHUYEN TIEN", draft.note)
    }

    @Test
    fun incomingTransferWithoutSignIsIncome() {
        val draft = BankNotificationParser.parse(
            packageName = "vn.com.techcombank.bb.app",
            appName = "Techcombank",
            title = "Techcombank",
            text = "Chuyển khoản đến 1.500.000 VND từ NGUYEN VAN B. Số dư khả dụng 4.200.000 VND.",
            date = fixedDate,
        )

        assertNotNull(draft)
        draft!!
        assertEquals(1_500_000L, draft.amount)
        assertEquals("income", draft.type)
        assertEquals("Chuyển khoản đến 1.500.000 VND từ NGUYEN VAN B", draft.note)
    }

    @Test
    fun spacedThousandsAmountIsParsedAndBalanceIsIgnored() {
        val draft = BankNotificationParser.parse(
            packageName = "com.mservice.momotransfer",
            appName = "MoMo",
            title = "MoMo",
            text = "Bạn đã chuyển khoản 50 000 thành công. Số dư còn lại 1 000 000",
            date = fixedDate,
        )

        assertNotNull(draft)
        draft!!
        assertEquals(50_000L, draft.amount)
        assertEquals("expense", draft.type)
    }

    @Test
    fun shorthandKAmountIsParsed() {
        val draft = BankNotificationParser.parse(
            packageName = "com.mservice.momotransfer",
            appName = "MoMo",
            title = "MoMo",
            text = "Bạn đã thanh toán 50k tại quán cà phê. Số dư 200k",
            date = fixedDate,
        )

        assertNotNull(draft)
        assertEquals(50_000L, draft!!.amount)
        assertEquals("expense", draft.type)
    }

    @Test
    fun balanceOnlyNotificationIsIgnored() {
        val draft = BankNotificationParser.parse(
            packageName = "com.vietcombank.mobilebanking",
            appName = "VCB Digibank",
            title = "VCB Digibank",
            text = "Số dư hiện tại: 2.000.000đ",
            date = fixedDate,
        )

        assertNull(draft)
    }

    @Test
    fun promotionalNotificationIsIgnored() {
        val draft = BankNotificationParser.parse(
            packageName = "com.mservice.momotransfer",
            appName = "MoMo",
            title = "MoMo",
            text = "Ưu đãi: Nhận ngay voucher 100.000đ khi thanh toán tại MoMo",
            date = fixedDate,
        )

        assertNull(draft)
    }

    @Test
    fun otpAndCardDigitsAreNotChosenAsAmount() {
        val draft = BankNotificationParser.parse(
            packageName = "com.vietcombank.mobilebanking",
            appName = "VCB Digibank",
            title = "VCB Digibank",
            text = "Ma OTP 654321. Thẻ 4111 1111 1111 1111 vừa thanh toán 99.000đ. Số dư khả dụng 5.000.000đ.",
            date = fixedDate,
        )

        assertNotNull(draft)
        draft!!
        assertEquals(99_000L, draft.amount)
        assertEquals("expense", draft.type)
        assertFalse(draft.note.contains("5.000.000"))
    }

    @Test
    fun financeAppDetectionUsesPackageAndLabelHeuristics() {
        assertTrue(BankNotificationParser.isFinanceNotificationApp("com.mservice.momotransfer", "MoMo"))
        assertTrue(BankNotificationParser.isFinanceNotificationApp("vn.com.techcombank.bb.app", "Techcombank"))
        assertTrue(BankNotificationParser.isFinanceNotificationApp("com.example.mybanking", "My Banking"))
        assertTrue(BankNotificationParser.isFinanceNotificationApp("com.example.notes", "Techcombank"))
        assertFalse(BankNotificationParser.isFinanceNotificationApp("com.example.notes", "Ghi chú"))
    }

    @Test
    fun labelledBalanceIsNotChosenAsTransactionAmount() {
        val draft = BankNotificationParser.parse(
            packageName = "com.mservice.momotransfer",
            appName = "MoMo",
            title = "MoMo",
            text = "Bạn đã thanh toán 100.000đ tại Circle K. Số dư tài khoản: 2.500.000đ",
            date = fixedDate,
        )

        assertNotNull(draft)
        assertEquals(100_000L, draft!!.amount)
        assertEquals("expense", draft.type)
        assertFalse(draft.note.contains("2.500.000"))
    }

    @Test
    fun emptyNotificationReturnsNull() {
        assertNull(
            BankNotificationParser.parse(
                packageName = "com.mservice.momotransfer",
                appName = "MoMo",
                title = "",
                text = "   ",
                date = fixedDate,
            )
        )
    }
}
