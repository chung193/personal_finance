package com.example.wallet.ui.screens.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import com.example.wallet.ui.i18n.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.example.wallet.data.model.AppLanguage
import com.example.wallet.ui.WalletUiState
import com.example.wallet.ui.components.FinanceLogo
import com.example.wallet.ui.components.MinimalCard
import com.example.wallet.ui.i18n.LanguageSelector
import com.example.wallet.ui.theme.WalletThemeTokens

private enum class AuthMode { LOGIN, REGISTER, FORGOT_PASSWORD }

@Composable
fun AuthFlowScreen(
    state: WalletUiState,
    onLogin: (String, String) -> Unit,
    onGoogleLogin: (String, String?) -> Unit,
    onRegister: (String, String, String, String, () -> Unit) -> Unit,
    onForgotPassword: (String) -> Unit,
    onClearFeedback: () -> Unit,
    onLanguageChange: (AppLanguage) -> Unit,
) {
    var mode by rememberSaveable { mutableStateOf(AuthMode.LOGIN) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .systemBarsPadding()
            .imePadding(),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
            ) {
                LanguageSelector(
                    current = state.language,
                    onSelect = onLanguageChange,
                )
            }
            Spacer(Modifier.height(8.dp))
            FinanceLogo(
                contentDescription = "Personal Finance",
                modifier = Modifier.width(184.dp),
            )
            Spacer(Modifier.height(10.dp))
            Text("Personal Finance", style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(4.dp))
            Text(
                when (mode) {
                    AuthMode.LOGIN -> "Quản lý thu chi tối giản và rõ ràng"
                    AuthMode.REGISTER -> "Tạo tài khoản mới để bắt đầu"
                    AuthMode.FORGOT_PASSWORD -> "Khôi phục quyền truy cập tài khoản"
                },
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(24.dp))

            MinimalCard(modifier = Modifier.fillMaxWidth(), contentPadding = 20.dp) {
                AnimatedContent(
                    targetState = mode,
                    transitionSpec = {
                        (fadeIn() + slideInHorizontally { it / 6 }) togetherWith
                            (fadeOut() + slideOutHorizontally { -it / 6 })
                    },
                    label = "authMode",
                ) { currentMode ->
                    when (currentMode) {
                        AuthMode.LOGIN -> LoginForm(
                            busy = state.authBusy,
                            error = state.authError,
                            notice = state.authNotice,
                            onLogin = onLogin,
                            googleButton = { GoogleSignInButton(state, onGoogleLogin, onClearFeedback) },
                            onGoRegister = {
                                onClearFeedback()
                                mode = AuthMode.REGISTER
                            },
                            onGoForgot = {
                                onClearFeedback()
                                mode = AuthMode.FORGOT_PASSWORD
                            },
                        )

                        AuthMode.REGISTER -> RegisterForm(
                            busy = state.authBusy,
                            error = state.authError,
                            onRegister = { name, email, pass, confirm ->
                                onRegister(name, email, pass, confirm) {
                                    mode = AuthMode.LOGIN
                                }
                            },
                            onGoLogin = {
                                onClearFeedback()
                                mode = AuthMode.LOGIN
                            },
                        )

                        AuthMode.FORGOT_PASSWORD -> ForgotPasswordForm(
                            busy = state.authBusy,
                            error = state.authError,
                            notice = state.authNotice,
                            onSubmit = onForgotPassword,
                            onGoLogin = {
                                onClearFeedback()
                                mode = AuthMode.LOGIN
                            },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun LoginForm(
    googleButton: @Composable () -> Unit,
    busy: Boolean,
    error: String?,
    notice: String?,
    onLogin: (String, String) -> Unit,
    onGoRegister: () -> Unit,
    onGoForgot: () -> Unit,
) {
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var showPassword by rememberSaveable { mutableStateOf(false) }

    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("Đăng nhập", style = MaterialTheme.typography.titleLarge)

        FeedbackBanners(error = error, notice = notice)

        AuthInputField(
            value = email,
            onValueChange = { email = it },
            label = "Email",
            keyboardType = KeyboardType.Email,
        )

        OutlinedTextField(
            value = password,
            onValueChange = { password = it },
            label = { Text("Mật khẩu") },
            singleLine = true,
            visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
            trailingIcon = {
                IconButton(onClick = { showPassword = !showPassword }) {
                    Icon(
                        if (showPassword) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                        contentDescription = null,
                    )
                }
            },
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
            shape = RoundedCornerShape(14.dp),
            colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = WalletThemeTokens.colors.border),
            modifier = Modifier.fillMaxWidth(),
        )

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
            TextButton(onClick = onGoForgot) {
                Text("Quên mật khẩu?")
            }
        }

        Button(
            onClick = { onLogin(email, password) },
            enabled = !busy && email.isNotBlank() && password.isNotBlank(),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth().height(48.dp),
        ) {
            if (busy) {
                CircularProgressIndicator(
                    modifier = Modifier.size(20.dp),
                    strokeWidth = 2.dp,
                    color = MaterialTheme.colorScheme.onPrimary,
                )
            } else {
                Text("Đăng nhập", fontWeight = FontWeight.SemiBold)
            }
        }
        googleButton()

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                "Chưa có tài khoản?",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            TextButton(onClick = onGoRegister) {
                Text("Đăng ký ngay")
            }
        }
    }
}

@Composable
private fun RegisterForm(
    busy: Boolean,
    error: String?,
    onRegister: (String, String, String, String) -> Unit,
    onGoLogin: () -> Unit,
) {
    var name by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var confirmPassword by rememberSaveable { mutableStateOf("") }
    var localError by rememberSaveable { mutableStateOf<String?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Tạo tài khoản", style = MaterialTheme.typography.titleLarge)

        FeedbackBanners(error = localError ?: error, notice = null)

        AuthInputField(value = name, onValueChange = { name = it }, label = "Họ tên")
        AuthInputField(
            value = email,
            onValueChange = { email = it },
            label = "Email",
            keyboardType = KeyboardType.Email,
        )
        AuthInputField(
            value = password,
            onValueChange = { password = it },
            label = "Mật khẩu (tối thiểu 8 ký tự)",
            keyboardType = KeyboardType.Password,
            isPassword = true,
        )
        AuthInputField(
            value = confirmPassword,
            onValueChange = { confirmPassword = it },
            label = "Nhập lại mật khẩu",
            keyboardType = KeyboardType.Password,
            isPassword = true,
        )

        Spacer(Modifier.height(4.dp))

        Button(
            onClick = {
                localError = when {
                    name.isBlank() -> "Vui lòng nhập họ tên."
                    email.isBlank() -> "Vui lòng nhập email."
                    password.length < 8 -> "Mật khẩu cần ít nhất 8 ký tự."
                    password != confirmPassword -> "Mật khẩu xác nhận không khớp."
                    else -> null
                }
                if (localError == null) {
                    onRegister(name, email, password, confirmPassword)
                }
            },
            enabled = !busy,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth().height(48.dp),
        ) {
            if (busy) {
                CircularProgressIndicator(
                    modifier = Modifier.size(20.dp),
                    strokeWidth = 2.dp,
                    color = MaterialTheme.colorScheme.onPrimary,
                )
            } else {
                Text("Đăng ký", fontWeight = FontWeight.SemiBold)
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                "Đã có tài khoản?",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            TextButton(onClick = onGoLogin) {
                Text("Đăng nhập")
            }
        }
    }
}

@Composable
private fun ForgotPasswordForm(
    busy: Boolean,
    error: String?,
    notice: String?,
    onSubmit: (String) -> Unit,
    onGoLogin: () -> Unit,
) {
    var email by rememberSaveable { mutableStateOf("") }

    Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("Quên mật khẩu", style = MaterialTheme.typography.titleLarge)
        Text(
            "Nhập email tài khoản để nhận hướng dẫn đặt lại mật khẩu.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        FeedbackBanners(error = error, notice = notice)

        AuthInputField(
            value = email,
            onValueChange = { email = it },
            label = "Email",
            keyboardType = KeyboardType.Email,
        )

        Button(
            onClick = { onSubmit(email) },
            enabled = !busy && email.isNotBlank(),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth().height(48.dp),
        ) {
            if (busy) {
                CircularProgressIndicator(
                    modifier = Modifier.size(20.dp),
                    strokeWidth = 2.dp,
                    color = MaterialTheme.colorScheme.onPrimary,
                )
            } else {
                Text("Gửi liên kết đặt lại", fontWeight = FontWeight.SemiBold)
            }
        }

        TextButton(
            onClick = onGoLogin,
            modifier = Modifier.align(Alignment.CenterHorizontally),
        ) {
            Text("Quay lại đăng nhập")
        }
    }
}

@Composable
private fun AuthInputField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    keyboardType: KeyboardType = KeyboardType.Text,
    isPassword: Boolean = false,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        singleLine = true,
        visualTransformation = if (isPassword) PasswordVisualTransformation() else VisualTransformation.None,
        keyboardOptions = KeyboardOptions(keyboardType = keyboardType),
        shape = RoundedCornerShape(14.dp),
        colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = WalletThemeTokens.colors.border),
        modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
private fun FeedbackBanners(error: String?, notice: String?) {
    val semantic = WalletThemeTokens.colors
    if (!error.isNullOrBlank()) {
        Surface(
            shape = RoundedCornerShape(12.dp),
            color = semantic.expenseSoft,
            border = BorderStroke(1.dp, semantic.expense.copy(alpha = 0.35f)),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(
                text = error,
                color = semantic.expense,
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.padding(12.dp),
            )
        }
    }
    if (!notice.isNullOrBlank()) {
        Surface(
            shape = RoundedCornerShape(12.dp),
            color = semantic.incomeSoft,
            border = BorderStroke(1.dp, semantic.income.copy(alpha = 0.35f)),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(
                text = notice,
                color = semantic.income,
                style = MaterialTheme.typography.bodySmall,
                modifier = Modifier.padding(12.dp),
            )
        }
    }
}
