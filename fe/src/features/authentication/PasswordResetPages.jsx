import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import apiService from "@/services/common";

function ErrorText({ children }) { return children ? <p role="alert" className="text-sm text-destructive">{children}</p> : null; }

export function ForgotPasswordPage() {
    const [email, setEmail] = useState(""); const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
    const submit = async (event) => { event.preventDefault(); setError(""); setMessage(""); setSaving(true); try { const response = await apiService.postNoAuth("forgot-password", { email }); setMessage(response.data.message || "Nếu email tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi."); } catch (e) { setError(e.response?.data?.message || "Không thể gửi yêu cầu. Vui lòng thử lại."); } finally { setSaving(false); } };
    return <form onSubmit={submit} className="space-y-4"><h2 className="text-2xl font-bold">Quên mật khẩu</h2><p className="text-sm text-muted-foreground">Nhập email để nhận liên kết đặt lại mật khẩu.</p><label className="block space-y-2 text-sm">Email<Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><ErrorText>{error}</ErrorText>{message && <p role="status" className="text-sm text-green-600">{message}</p>}<Button className="w-full" disabled={saving}>{saving ? "Đang gửi..." : "Gửi liên kết"}</Button><p className="text-center text-sm"><Link className="text-primary hover:underline" to="/login">Quay lại đăng nhập</Link></p></form>;
}

export function ResetPasswordPage() {
    const location = useLocation(); const navigate = useNavigate(); const params = new URLSearchParams(location.search);
    const [form, setForm] = useState({ token: params.get("token") || "", email: params.get("email") || "", password: "", password_confirmation: "" }); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
    const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
    const submit = async (event) => { event.preventDefault(); setError(""); setSaving(true); try { await apiService.postNoAuth("reset-password", form); navigate("/login", { replace: true, state: { message: "Mật khẩu đã đổi. Hãy đăng nhập bằng mật khẩu mới." } }); } catch (e) { const errors = e.response?.data?.errors; setError(errors ? Object.values(errors).flat().join(" ") : e.response?.data?.message || "Liên kết không hợp lệ hoặc đã hết hạn."); } finally { setSaving(false); } };
    return <form onSubmit={submit} className="space-y-4"><h2 className="text-2xl font-bold">Đặt mật khẩu mới</h2><label className="block space-y-2 text-sm">Email<Input type="email" value={form.email} onChange={update("email")} required /></label><label className="block space-y-2 text-sm">Mật khẩu mới<Input type="password" autoComplete="new-password" value={form.password} onChange={update("password")} required minLength={8} /></label><label className="block space-y-2 text-sm">Nhập lại mật khẩu<Input type="password" autoComplete="new-password" value={form.password_confirmation} onChange={update("password_confirmation")} required minLength={8} /></label><ErrorText>{error}</ErrorText><Button className="w-full" disabled={saving || !form.token}>{saving ? "Đang cập nhật..." : "Lưu mật khẩu mới"}</Button></form>;
}
