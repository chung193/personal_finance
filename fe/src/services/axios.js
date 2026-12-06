import axios from 'axios'

function resolveApiUrl(configuredUrl) {
    if (!configuredUrl) return configuredUrl;

    try {
        const api = new URL(configuredUrl, window.location.origin);
        const loopbackHosts = new Set(["localhost", "127.0.0.1", "0.0.0.0"]);
        const pageHost = window.location.hostname;

        // In a phone WebView, localhost points at the phone itself. Reuse the host serving the frontend.
        if (loopbackHosts.has(api.hostname) && !loopbackHosts.has(pageHost)) {
            api.hostname = pageHost;
            if (window.location.protocol === "https:") {
                api.protocol = "https:";
                if (api.port === "80") api.port = "";
            }
        }

        return api.toString();
    } catch {
        return configuredUrl;
    }
}

export const apiUrl = resolveApiUrl(import.meta.env.VITE_APP_API_URL);
export const backendUrl = import.meta.env.VITE_APP_BACKEND_URL;
export const uploadUrl = import.meta.env.VITE_APP_BACKEND_UPLOAD_URL;

export const authInstance = axios.create({
    baseURL: apiUrl,
})

export const instance = axios.create({
    baseURL: apiUrl,
})

authInstance.interceptors.request.use(
    (config) => {
        const storedUser = localStorage.getItem('user') || sessionStorage.getItem('user')
        if (storedUser) {
            const user = JSON.parse(storedUser)
            if (user?.token && user?.token_type) {
                config.headers.Authorization = `${user.token_type} ${user.token}`
            }
        }
        return config
    },
    (error) => {
        return Promise.reject(error)
    }
)

authInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('user')
            sessionStorage.removeItem('user')
            if (window.location.pathname !== '/login') window.location.assign('/login')
        }
        return Promise.reject(error)
    }
)
