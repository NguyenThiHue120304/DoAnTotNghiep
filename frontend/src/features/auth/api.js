import axiosClient from '../../api/axiosClient'

export const registerUser = (data) => axiosClient.post('/register', data)
export const loginUser = (data) => axiosClient.post('/login', data)
export const googleLogin = (data) => axiosClient.post('/auth/google', data)
export const facebookLogin = (data) => axiosClient.post('/auth/facebook', data)