package com.example.wallet.ui.screens.auth

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.example.wallet.data.remote.ApiClient
import com.example.wallet.ui.WalletUiState
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable
fun GoogleSignInButton(state: WalletUiState, signIn: (String, String?) -> Unit, clear: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var credential by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    OutlinedButton(
        modifier = Modifier.fillMaxWidth(), enabled = !state.authBusy && !busy,
        onClick = {
            busy = true
            clear()
            error = null
            scope.launch {
                try {
                    val id = ApiClient.googleClientId()
                    if (id.isBlank()) {
                        error = "Máy chủ chưa cấu hình đăng nhập Google."
                        return@launch
                    }
                    val request = GetCredentialRequest.Builder()
                        .addCredentialOption(GetSignInWithGoogleOption.Builder(id).build()).build()
                    val response = CredentialManager.create(context).getCredential(context, request)
                    credential = GoogleIdTokenCredential.createFrom(response.credential.data).idToken
                    signIn(credential, null)
                } catch (_: GetCredentialCancellationException) {
                    // The account chooser was dismissed.
                } catch (e: CancellationException) {
                    throw e
                } catch (_: Exception) {
                    error = "Không mở được đăng nhập Google. Kiểm tra kết nối và tài khoản Google trên thiết bị."
                } finally {
                    busy = false
                }
            }
        },
    ) { Text(if (busy) "Đang mở Google…" else "Tiếp tục với Google") }
    error?.let { Text(it) }
    if (state.confirmGoogleLink && credential.isNotEmpty()) {
        fun cancel() {
            password = ""
            credential = ""
            clear()
        }
        AlertDialog(
            onDismissRequest = { if (!state.authBusy) cancel() },
            title = { Text("Liên kết tài khoản Google") },
            text = {
                OutlinedTextField(
                    value = password, onValueChange = { password = it }, singleLine = true,
                    label = { Text("Mật khẩu ứng dụng") },
                    supportingText = { Text(state.authError.orEmpty()) },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                    visualTransformation = PasswordVisualTransformation(),
                )
            },
            confirmButton = {
                TextButton(enabled = password.isNotBlank() && !state.authBusy, onClick = {
                    signIn(credential, password)
                    password = ""
                }) { Text("Liên kết") }
            },
            dismissButton = { TextButton(enabled = !state.authBusy, onClick = { cancel() }) { Text("Hủy") } },
        )
    }
}
