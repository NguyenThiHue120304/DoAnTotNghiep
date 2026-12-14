import axiosClient from '../../api/axiosClient'

export const registerUser = (data) => axiosClient.post('/register', data)
export const loginUser = (data) => axiosClient.post('/login', data)
export const googleLogin = (data) => axiosClient.post('/auth/google', data)
export const facebookLogin = (data) => axiosClient.post('/auth/facebook', data)

export const getProfile = () => axiosClient.get('/me')
export const updateProfile = (data) => axiosClient.put('/me/profile', data)
export const uploadAvatar = (formData) => axiosClient.post('/me/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
})
export const changePassword = (data) => axiosClient.put('/me/password', data)
