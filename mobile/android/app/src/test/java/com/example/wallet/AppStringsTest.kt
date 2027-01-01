package com.example.wallet

import com.example.wallet.data.model.AppLanguage
import com.example.wallet.core.formatGroupDate
import java.util.Locale
import com.example.wallet.ui.i18n.AppStrings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AppStringsTest {
    @Test
    fun reportsAndRemindersUseSpecificTemplates() {
        fun en(text: String) = AppStrings.translate(text, AppLanguage.EN)
        assertEquals("Expenses", en("Chi"))
        assertEquals("Income 500 ₫ · Expenses 100 ₫ · Savings 80%", en("Thu 500 ₫ · Chi 100 ₫ · Tiết kiệm 80%"))
        assertEquals("An · Income 500 ₫ · Expenses 100 ₫", en("An · Thu 500 ₫ · Chi 100 ₫"))
        assertEquals("Due 01/01/2027 · Monthly", en("Hạn 01/01/2027 · Mỗi 1 tháng"))
        assertEquals("1 day left", en("Còn 1 ngày"))
        assertEquals("Selected 2 transactions", en("Đã chọn 2 giao dịch"))
        assertEquals("Friday, 1 January 2027", formatGroupDate("2027-01-01", Locale.ENGLISH))
    }

    @Test
    fun serverNotificationsKeepAmountsAndDates() {
        fun en(text: String) = AppStrings.translate(text, AppLanguage.EN)
        assertEquals("Budget exceeded", en("Vượt ngân sách"))
        assertEquals("Food is over budget by 2.500 ₫.", en("Food đã vượt ngân sách 2.500 đ."))
        assertEquals("Reminder · Credit card payment", en("Nhắc hạn · Trả thẻ tín dụng"))
        assertEquals("Visa · 100.000 đ · Due 01/01/2027", en("Visa · 100.000 đ · Hạn 01/01/2027"))
    }

    @Test
    fun vietnameseReturnsSourceText() {
        assertEquals("Tổng quan", AppStrings.translate("Tổng quan", AppLanguage.VI))
        assertEquals("Hạn 01/01/2027 · Mỗi 3 tháng", AppStrings.translate("Hạn 01/01/2027 · Mỗi 3 tháng", AppLanguage.VI))
    }

    @Test
    fun exactCatalogEntryIsTranslated() {
        assertEquals("Overview", AppStrings.translate("Tổng quan", AppLanguage.EN))
        assertEquals("Transactions", AppStrings.translate("Giao dịch", AppLanguage.EN))
        assertEquals("Deficit", AppStrings.translate("Vượt thu", AppLanguage.EN))
    }

    @Test
    fun templateInterpolatesMultiplePlaceholders() {
        assertEquals(
            "Due 01/01/2027 · Every 3 months",
            AppStrings.translate("Hạn 01/01/2027 · Mỗi 3 tháng", AppLanguage.EN),
        )
        assertEquals(
            "12 transactions",
            AppStrings.translate("12 giao dịch", AppLanguage.EN),
        )
    }

    @Test
    fun templateRecursivelyTranslatesCapturedValues() {
        assertEquals(
            "Wallet: Food & Dining",
            AppStrings.translate("Ví: Ăn uống", AppLanguage.EN),
        )
        assertEquals(
            "Wallet owner · Food & Dining",
            AppStrings.translate("Chủ ví · Ăn uống", AppLanguage.EN),
        )
    }

    @Test
    fun catalogLoadsExpectedEntries() {
        assertTrue(AppStrings.exactCount > 0)
        assertTrue(AppStrings.templateCount > 0)
    }

    @Test
    fun unknownOrEmptyTextFallsBackToSource() {
        assertEquals("", AppStrings.translate("", AppLanguage.EN))
        assertEquals("Không có trong từ điển", AppStrings.translate("Không có trong từ điển", AppLanguage.EN))
    }

    @Test
    fun placeholdersArePreservedForNumericValues() {
        assertEquals(
            "Item 2/5 · Check categories and wallets before saving.",
            AppStrings.translate("Khoản 2/5 · Kiểm tra danh mục và ví trước khi lưu.", AppLanguage.EN),
        )
        assertEquals(
            "2 days left",
            AppStrings.translate("Còn 2 ngày", AppLanguage.EN),
        )
    }
}
