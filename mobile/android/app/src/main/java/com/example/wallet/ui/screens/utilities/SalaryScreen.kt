package com.example.wallet.ui.screens.utilities

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.RestartAlt
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import com.example.wallet.ui.i18n.tr
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.wallet.core.formatMoney
import com.example.wallet.data.model.SalaryInput
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.AnimatedMoneyText
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.components.MinimalTopBar
import com.example.wallet.ui.theme.WalletThemeTokens

@Composable
fun SalaryScreen(
    state: WalletUiState,
    onBack: () -> Unit,
    onUpdateInput: ((SalaryInput) -> SalaryInput) -> Unit,
    onReset: () -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val input = state.salaryInput
    val result = state.salaryResult
    val allocatedDays = input.normalDays + input.holidayWorkPay + input.holidayOffWorkPay

    var expandBase by remember { mutableStateOf(true) }
    var expandAllowances by remember { mutableStateOf(false) }
    var expandTax by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize()) {
        MinimalTopBar(
            title = "Tính lương hàng tháng",
            subtitle = "Ước tính thu nhập & thuế",
            onBack = onBack,
            actions = {
                IconButton(onClick = onReset) {
                    Icon(Icons.Rounded.RestartAlt, contentDescription = tr("Khôi phục mặc định"))
                }
            },
        )

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 96.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = semantic.heroCardBg,
                    contentColor = semantic.heroCardContent,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            "Thực lĩnh ước tính",
                            style = MaterialTheme.typography.labelLarge,
                            color = semantic.heroCardContent.copy(alpha = 0.72f),
                        )
                        Spacer(Modifier.height(6.dp))
                        AnimatedMoneyText(
                            amount = result.netSalary.toDouble(),
                            style = MaterialTheme.typography.displaySmall.copy(fontWeight = FontWeight.Bold),
                            color = semantic.heroCardContent,
                        )
                        Spacer(Modifier.height(14.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    "Tổng lương & phụ cấp",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = semantic.heroCardContent.copy(alpha = 0.68f),
                                )
                                Text(
                                    formatMoney(result.totalMonthMoney),
                                    style = MaterialTheme.typography.titleSmall.copy(
                                        fontWeight = FontWeight.SemiBold,
                                        fontFeatureSettings = "tnum",
                                    ),
                                    color = semantic.heroCardContent,
                                )
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    "Thuế & bảo hiểm",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = semantic.heroCardContent.copy(alpha = 0.68f),
                                )
                                Text(
                                    formatMoney(result.totalTaxMoney),
                                    style = MaterialTheme.typography.titleSmall.copy(
                                        fontWeight = FontWeight.SemiBold,
                                        fontFeatureSettings = "tnum",
                                    ),
                                    color = semantic.heroCardContent,
                                )
                            }
                        }
                    }
                }
            }

            if (allocatedDays > input.totalDay) {
                item {
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = semantic.expenseSoft,
                        border = BorderStroke(1.dp, semantic.expense.copy(alpha = 0.35f)),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(Icons.Rounded.WarningAmber, contentDescription = null, tint = semantic.expense)
                            Text(
                                "Tổng ngày công thường, lễ đi làm và lễ nghỉ đang vượt quá ngày công chuẩn (${input.totalDay}).",
                                style = MaterialTheme.typography.bodySmall,
                                color = semantic.expense,
                            )
                        }
                    }
                }
            }

            item {
                CollapsibleSalarySection(
                    title = "Lương cơ bản & ngày công",
                    expanded = expandBase,
                    onToggle = { expandBase = !expandBase },
                ) {
                    LongField("Lương cơ bản (₫)", input.salary) { v ->
                        onUpdateInput { it.copy(salary = v) }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        DoubleField("Công chuẩn", input.totalDay, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(totalDay = v) }
                        }
                        DoubleField("Công thường", input.normalDays, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(normalDays = v) }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        DoubleField("Công thử việc", input.trialDays, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(trialDays = v) }
                        }
                        DoubleField("Nghỉ phép", input.annualLeave, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(annualLeave = v) }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        DoubleField("Lễ đi làm (x4)", input.holidayWorkPay, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(holidayWorkPay = v) }
                        }
                        DoubleField("Lễ đi làm (TV)", input.trialHolidayWorkDays, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(trialHolidayWorkDays = v) }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        DoubleField("Giờ công chuẩn", input.standardHours, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(standardHours = v) }
                        }
                        DoubleField("Giờ làm/ngày lễ", input.holidayHoursPerDay, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(holidayHoursPerDay = v) }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        DoubleField("Lễ nghỉ hưởng lương", input.holidayOffWorkPay, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(holidayOffWorkPay = v) }
                        }
                        DoubleField("Lễ nghỉ (TV)", input.trialHolidayOffDays, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(trialHolidayOffDays = v) }
                        }
                    }
                }
            }

            item {
                CollapsibleSalarySection(
                    title = "Ca đêm & phụ cấp",
                    expanded = expandAllowances,
                    onToggle = { expandAllowances = !expandAllowances },
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        DoubleField("Số ca đêm", input.nightPay, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(nightPay = v) }
                        }
                        LongField("Phụ cấp ca đêm (₫)", input.nightAllowance, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(nightAllowance = v) }
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        LongField("Tiền ăn ca / ca (₫)", input.mealAllowance, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(mealAllowance = v) }
                        }
                        LongField("Gửi xe (₫)", input.parkingAllowance, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(parkingAllowance = v) }
                        }
                    }
                    LongField("Phụ cấp độc hại (₫)", input.hazardousAllowance) { v ->
                        onUpdateInput { it.copy(hazardousAllowance = v) }
                    }
                }
            }

            item {
                CollapsibleSalarySection(
                    title = "Bảo hiểm, thuế & điều chỉnh",
                    expanded = expandTax,
                    onToggle = { expandTax = !expandTax },
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        LongField("Lương đóng BH (₫)", input.insuranceSalaryBase, Modifier.weight(1.2f)) { v ->
                            onUpdateInput { it.copy(insuranceSalaryBase = v) }
                        }
                        DoubleField("Tỷ lệ BH (%)", input.healthInsuranceContribution, Modifier.weight(0.8f)) { v ->
                            onUpdateInput { it.copy(healthInsuranceContribution = v) }
                        }
                    }
                    LongField("Giảm trừ thuế TNCN (₫)", input.totalPersonalIncomeTaxDeductions) { v ->
                        onUpdateInput { it.copy(totalPersonalIncomeTaxDeductions = v) }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        LongField("Cộng thêm khác (₫)", input.otherAdditions, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(otherAdditions = v) }
                        }
                        LongField("Khấu trừ khác (₫)", input.otherDeductions, Modifier.weight(1f)) { v ->
                            onUpdateInput { it.copy(otherDeductions = v) }
                        }
                    }
                }
            }

            item {
                MinimalCard {
                    Text("Chi tiết bảng lương", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(10.dp))
                    BreakdownLine("Lương ngày công thường (${result.officialNormalDays} công)", formatMoney(result.normalSalary))
                    if (result.probationSalary > 0L) {
                        BreakdownLine("Lương thử việc (85%)", formatMoney(result.probationSalary))
                    }
                    if (result.holidayWorkSalary > 0L) {
                        BreakdownLine("Lương lễ đi làm", formatMoney(result.holidayWorkSalary))
                    }
                    if (result.holidayOffSalary > 0L) {
                        BreakdownLine("Lương nghỉ lễ", formatMoney(result.holidayOffSalary))
                    }
                    BreakdownLine("Phụ cấp ca đêm", formatMoney(result.nightMoney))
                    BreakdownLine("Tiền ăn ca", formatMoney(result.mealMoney))
                    BreakdownLine("Phụ cấp độc hại", formatMoney(result.hazardousMoney))
                    BreakdownLine("Phụ cấp gửi xe", formatMoney(result.parkingMoney))
                    HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp), color = semantic.border)
                    BreakdownLine("Tổng thu nhập gộp", formatMoney(result.totalMonthMoney), bold = true)
                    BreakdownLine("Thu nhập chịu thuế", formatMoney(result.taxableIncome))
                    BreakdownLine("Bảo hiểm (${input.healthInsuranceContribution}%)", "-${formatMoney(result.healthInsuranceContributionMoney)}", color = semantic.expense)
                    BreakdownLine("Thuế TNCN ước tính (5%)", "-${formatMoney(result.tax)}", color = semantic.expense)
                    if (input.otherAdditions > 0L) {
                        BreakdownLine("Cộng thêm khác", "+${formatMoney(input.otherAdditions)}", color = semantic.income)
                    }
                    if (input.otherDeductions > 0L) {
                        BreakdownLine("Khấu trừ khác", "-${formatMoney(input.otherDeductions)}", color = semantic.expense)
                    }
                    HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp), color = semantic.border)
                    BreakdownLine("Thực lĩnh ước tính", formatMoney(result.netSalary), bold = true, color = MaterialTheme.colorScheme.primary)
                }
            }

            item {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = semantic.warningSoft,
                ) {
                    Text(
                        "Kết quả mang tính ước tính: thuế đang tính cố định 5%, vui lòng đối chiếu bảng lương thực tế.",
                        style = MaterialTheme.typography.bodySmall,
                        color = semantic.warning,
                        modifier = Modifier.padding(12.dp),
                    )
                }
            }
        }
    }
}

@Composable
private fun CollapsibleSalarySection(
    title: String,
    expanded: Boolean,
    onToggle: () -> Unit,
    content: @Composable () -> Unit,
) {
    MinimalCard {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onToggle),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Icon(
                if (expanded) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        AnimatedVisibility(visible = expanded) {
            Column(
                modifier = Modifier.padding(top = 12.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                content()
            }
        }
    }
}

@Composable
private fun LongField(
    label: String,
    value: Long,
    modifier: Modifier = Modifier,
    onChange: (Long) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    var text by remember(value) { mutableStateOf(value.toString()) }

    OutlinedTextField(
        value = text,
        onValueChange = { next ->
            if (next.all { it.isDigit() } && next.length <= 15) {
                text = next
                onChange(next.toLongOrNull() ?: 0L)
            }
        },
        label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        shape = RoundedCornerShape(12.dp),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = MaterialTheme.colorScheme.primary,
            unfocusedBorderColor = semantic.border,
        ),
        modifier = modifier.fillMaxWidth(),
    )
}

@Composable
private fun DoubleField(
    label: String,
    value: Double,
    modifier: Modifier = Modifier,
    onChange: (Double) -> Unit,
) {
    val semantic = WalletThemeTokens.colors
    val formatted = if (value % 1.0 == 0.0) value.toLong().toString() else value.toString()
    var text by remember(formatted) { mutableStateOf(formatted) }

    OutlinedTextField(
        value = text,
        onValueChange = { next ->
            if (next.isEmpty() || next.matches(Regex("^\\d*\\.?\\d*$"))) {
                text = next
                onChange(next.toDoubleOrNull() ?: 0.0)
            }
        },
        label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        shape = RoundedCornerShape(12.dp),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = MaterialTheme.colorScheme.primary,
            unfocusedBorderColor = semantic.border,
        ),
        modifier = modifier.fillMaxWidth(),
    )
}

@Composable
private fun BreakdownLine(
    label: String,
    value: String,
    bold: Boolean = false,
    color: Color = MaterialTheme.colorScheme.onSurface,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            label,
            style = if (bold) MaterialTheme.typography.titleSmall else MaterialTheme.typography.bodyMedium,
            color = if (bold) color else MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.weight(1f),
        )
        Text(
            value,
            style = (if (bold) MaterialTheme.typography.titleSmall else MaterialTheme.typography.bodyMedium).copy(
                fontWeight = if (bold) FontWeight.Bold else FontWeight.Medium,
                fontFeatureSettings = "tnum",
            ),
            color = color,
        )
    }
}
