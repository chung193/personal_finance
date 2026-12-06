export function getStoredAuthUser() {
    const storedUser = localStorage.getItem("user") || sessionStorage.getItem("user")
    if (!storedUser) return null

    let authData
    try {
        authData = JSON.parse(storedUser)
    } catch {
        return null
    }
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
