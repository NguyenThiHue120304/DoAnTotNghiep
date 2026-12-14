import axiosClient from '../../api/axiosClient'

export const getProducts = () => axiosClient.get('/products')
export const getCategories = () => axiosClient.get('/categories')
export const getProductById = (id) => axiosClient.get(`/products/${id}`)
export const getRecommendations = () => axiosClient.get('/recommendations')
export const getProductReviews = (id) => axiosClient.get(`/products/${id}/reviews`)
export const getReviewEligibility = (id) => axiosClient.get(`/products/${id}/review-eligibility`)
export const createProductReview = (id, data) => axiosClient.post(`/products/${id}/reviews`, data)
