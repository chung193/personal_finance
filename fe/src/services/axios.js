import axios from 'axios'

export const apiUrl = import.meta.env.VITE_APP_API_URL;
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
