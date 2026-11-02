import axiosClient from '../../api/axiosClient'

export const getProducts = () => axiosClient.get('/products')
export const getCategories = () => axiosClient.get('/categories')
export const getProductById = (id) => axiosClient.get(`/products/${id}`)
export const getRecommendations = () => axiosClient.get('/recommendations')