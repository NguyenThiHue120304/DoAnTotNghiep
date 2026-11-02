import { API_BASE_URL } from './axiosClient'

export function getImageUrl(path) {
    if (!path) return null
    return `${API_BASE_URL}${path}`
}