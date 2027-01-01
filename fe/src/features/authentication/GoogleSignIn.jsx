import { useEffect, useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import apiService from "@/services/common";
import { useLanguage } from "@/providers/languageContext";
export default function GoogleSignIn({ login, setErrorMessage }) {
  const { t, language } = useLanguage();
  const [googleId, setGoogleId] = useState(null);
  const en = language === "en";

  useEffect(() => {
    let active = true;
    apiService
      .getNoAuth("login/google")
      .then((response) => {
        if (active) setGoogleId(response.data.data.client_id || "");
      })
      .catch(() => {
        if (active) setGoogleId("");
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="space-y-3 text-center">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {en ? "or" : "hoặc"}
        <span className="h-px flex-1 bg-border" />
      </div>
      {googleId ? (
        <GoogleOAuthProvider clientId={googleId} onScriptLoadError={() => setGoogleId("")}>
          <div className="flex justify-center">
            <GoogleLogin
              locale={language}
              text="continue_with"
              shape="pill"
              onSuccess={({ credential }) => credential && login(credential)}
              onError={() => setErrorMessage(t("loginFailed"))}
            />
          </div>
        </GoogleOAuthProvider>
      ) : (
        <Button type="button" variant="outline" disabled className="w-full">
          {googleId === null
            ? "Google…"
            : en
              ? "Google sign-in unavailable"
              : "Đăng nhập Google chưa khả dụng"}
        </Button>
      )}
    </div>
  );
}
