export function getStoredAuthUser() {
    const storedUser = localStorage.getItem("user") || sessionStorage.getItem("user")
    if (!storedUser) return null

    const authData = JSON.parse(storedUser)
    if (!authData || typeof authData !== "object") return null

    const profile = authData.user && typeof authData.user === "object"
        ? authData.user
        : authData

    return {
        ...profile,
        token: authData.token ?? profile.token,
        token_type: authData.token_type ?? profile.token_type,
    }
}
