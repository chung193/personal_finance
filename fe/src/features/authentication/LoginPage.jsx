import GoogleSignIn from './GoogleSignIn'
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import {
    Eye,
    EyeOff,
    ArrowRight,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import apiService from "@/services/common";
import { useLanguage } from "@/providers/languageContext";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { t, language } = useLanguage();
    const [linkCredential, setLinkCredential] = useState("");
    const en = language === "en";

    const login = async (credential = "") => {
        if (isSubmitting) return;
        setErrorMessage("");
        setIsSubmitting(true);

        try {
            const response = credential
                ? await apiService.postNoAuth("login/google", { credential, ...(linkCredential && { password }) })
                : await apiService.postNoAuth("login", { email, password });
            const { token, token_type, user, show_tour } = response.data.data;
            const authenticatedUser = { ...user, token, token_type };
            const storage = rememberMe ? localStorage : sessionStorage;
            const otherStorage = rememberMe ? sessionStorage : localStorage;

            storage.setItem("user", JSON.stringify(authenticatedUser));
            otherStorage.removeItem("user");
            if (show_tour) sessionStorage.setItem("finance:welcome", String(user.id));
            const destination = location.state?.from;
            navigate(destination ? `${destination.pathname}${destination.search || ""}` : "/", { replace: true });
        } catch (error) {
            if (credential && error.response?.status === 409) {
                setLinkCredential(credential);
                setPassword("");
            } else if (credential) setLinkCredential("");
            setErrorMessage(
                error.response?.data?.message || t("loginFailed")
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={event => { event.preventDefault(); void login(linkCredential); }} className="space-y-6">
            {location.state?.message && <p role="status" className="text-sm text-green-600">{location.state.message}</p>}

            {/* Email */}
            {!linkCredential && <div className="space-y-2">
                <label
                    htmlFor="email"
                    className="text-sm font-medium text-foreground"
                >
                    {t("email")}
                </label>

                <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 rounded-xl border-input bg-background text-foreground focus-visible:ring-indigo-500"
                    required
                />
            </div>}

            {/* Password */}
            <div className="space-y-2">
                <div className="flex justify-between items-center">
                    <label
                        htmlFor="password"
                        className="text-sm font-medium text-foreground"
                    >
                        {t("password")}
                    </label>

                    <Link
                        to="/forgot-password"
                        className="text-sm font-medium text-primary hover:underline"
                    >
                        {t("forgot")}
                    </Link>
                </div>

                <div className="relative">
                    <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder={t("enterPassword")}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 rounded-xl border-input bg-background pr-12 text-foreground focus-visible:ring-indigo-500"
                        required
                    />

                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        aria-label={showPassword ? t("hidePassword") : t("showPassword")}
                    >
                        {showPassword ? (
                            <EyeOff size={19} />
                        ) : (
                            <Eye size={19} />
                        )}
                    </button>
                </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-input accent-indigo-600"
                    />

                    <span className="text-sm text-muted-foreground">
                        {t("remember")}
                    </span>
                </label>
            </div>

            {errorMessage && (
                <p className="text-sm text-destructive" role="alert">
                    {errorMessage}
                </p>
            )}

            {/* Submit */}
            <Button
                type="submit"
                disabled={isSubmitting}
                className="h-12 w-full rounded-xl font-semibold shadow-lg shadow-primary/20"
            >
                {isSubmitting ? t("signingIn") : linkCredential ? (en ? "Link Google account" : "Liên kết Google") : t("signIn")}
                <ArrowRight size={18} className="ml-2" />
            </Button>
            {linkCredential ? <Button type="button" variant="outline" className="w-full" onClick={() => {
                setLinkCredential(""); setPassword(""); setErrorMessage("");
            }}>{en ? "Cancel" : "Hủy liên kết"}</Button> : <GoogleSignIn login={login} setErrorMessage={setErrorMessage}/>}
        </form>
    );
}
