import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import apiService from "@/services/common";
import { bi } from "@/lib/bilingual";

const emptyForm = { name: "", email: "", password: "" };

export default function UserManagementPage() {
    const [users, setUsers] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const loadUsers = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiService.get("admin/users", search ? { search } : {});
            setUsers(response.data.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Không thể tải danh sách user.");
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => { const timer = setTimeout(() => { void loadUsers(); }, 250); return () => clearTimeout(timer); }, [loadUsers]);

    const resetForm = () => { setEditingId(null); setForm(emptyForm); setError(""); };
    const editUser = (user) => {
        setEditingId(user.id);
        setForm({ name: user.name, email: user.email, password: "" });
        setError("");
    };

    const saveUser = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        const payload = { name: form.name, email: form.email };
        if (form.password) payload.password = form.password;
        try {
            if (editingId) await apiService.put(`admin/users/${editingId}`, payload);
            else await apiService.post("admin/users", payload);
            resetForm();
            await loadUsers();
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Không thể lưu tài khoản.");
        } finally {
            setSaving(false);
        }
    };

    const deleteUser = async (user) => {
        if (!window.confirm(`Xoá tài khoản ${user.name} (${user.email})? Dữ liệu gắn với tài khoản cũng sẽ bị xoá.`)) return;
        setError("");
        try {
            await apiService.delete(`admin/users/${user.id}`);
            await loadUsers();
            if (editingId === user.id) resetForm();
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Không thể xoá tài khoản.");
        }
    };

    return (
        <section className="mx-auto max-w-5xl space-y-6">
            <div>
                <h1 className="flex items-center gap-2 text-2xl font-bold"><Users size={24} /> {bi("Quản lý người dùng", "User management")}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{bi("Thêm, sửa, đổi mật khẩu hoặc xoá tài khoản user thường.", "Add, edit, reset passwords or delete standard user accounts.")}</p>
            </div>

            <form onSubmit={saveUser} className="grid gap-4 rounded-xl border bg-card p-5 md:grid-cols-2">
                <h2 className="font-semibold md:col-span-2">{editingId ? bi("Chỉnh sửa tài khoản", "Edit account") : bi("Thêm user", "Add user")}</h2>
                <Input aria-label="Họ tên" placeholder="Họ tên" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                <Input aria-label="Email" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                <Input aria-label="Mật khẩu" type="password" placeholder={editingId ? "Mật khẩu mới (để trống nếu không đổi)" : "Mật khẩu (ít nhất 8 ký tự)"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={8} required={!editingId} />
                <div className="flex items-center gap-2">
                    <Button type="submit" disabled={saving}>{editingId ? <Pencil /> : <Plus />}{saving ? bi("Đang lưu...", "Saving...") : editingId ? bi("Lưu thay đổi", "Save changes") : bi("Tạo tài khoản", "Create account")}</Button>
                    {editingId && <Button type="button" variant="outline" onClick={resetForm}>{bi("Huỷ sửa", "Cancel edit")}</Button>}
                </div>
                {error && <p role="alert" className="text-sm text-destructive md:col-span-2">{error}</p>}
            </form>

            <div className="overflow-hidden rounded-xl border bg-card">
                <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><span className="font-semibold">{bi(`Danh sách user (${users.length})`, `User list (${users.length})`)}</span><Input aria-label={bi("Tìm user", "Search users")} placeholder={bi("Tìm theo tên hoặc email", "Search by name or email")} value={search} onChange={(event) => setSearch(event.target.value)} className="sm:max-w-xs" /></div>
                {loading ? <p className="p-5 text-sm text-muted-foreground">Đang tải...</p> : users.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Chưa có tài khoản user nào.</p> : (
                    <div className="divide-y">
                        {users.map((user) => (
                            <div key={user.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                                <div><p className="font-medium">{user.name}</p><p className="text-sm text-muted-foreground">{user.email}</p></div>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => editUser(user)}><Pencil /> {bi("Sửa", "Edit")}</Button>
                                    <Button variant="destructive" size="sm" onClick={() => deleteUser(user)}><Trash2 /> {bi("Xoá", "Delete")}</Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
