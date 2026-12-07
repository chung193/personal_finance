import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import apiService from "@/services/common";
import { useLanguage } from "@/providers/LanguageProvider";

export default function RegisterPage() {
    const [form, setForm] = useState({ name: "", email: "", password: "", password_confirmation: "" });
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const navigate = useNavigate();
    const { t } = useLanguage();
    const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

    const submit = async (event) => {
        event.preventDefault(); setError(""); setSaving(true);
        try {
            await apiService.postNoAuth("register", form);
            navigate("/login", { replace: true, state: { message: t("accountCreated") } });
        } catch (requestError) {
            const errors = requestError.response?.data?.errors;
            setError(errors ? Object.values(errors).flat().join(" ") : requestError.response?.data?.message || t("registerFailed"));
        } finally { setSaving(false); }
    };

    return <form onSubmit={submit} className="space-y-4">
        <h2 className="text-2xl font-bold">{t("createAccount")}</h2>
        <label className="block space-y-2 text-sm">{t("fullName")}<Input autoComplete="name" value={form.name} onChange={update("name")} required maxLength={255} /></label>
        <label className="block space-y-2 text-sm">{t("email")}<Input type="email" autoComplete="email" value={form.email} onChange={update("email")} required /></label>
        <label className="block space-y-2 text-sm">{t("password")}<Input type="password" autoComplete="new-password" value={form.password} onChange={update("password")} required minLength={8} /></label>
        <label className="block space-y-2 text-sm">{t("confirmPassword")}<Input type="password" autoComplete="new-password" value={form.password_confirmation} onChange={update("password_confirmation")} required minLength={8} /></label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button className="w-full" disabled={saving}>{saving ? t("creating") : t("register")}</Button>
        <p className="text-center text-sm text-muted-foreground">{t("loginPrompt")} <Link className="text-primary hover:underline" to="/login">{t("login")}</Link></p>
    </form>;
}
