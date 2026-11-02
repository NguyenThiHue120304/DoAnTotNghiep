import axiosClient from '../../api/axiosClient'

export const getCart = () => axiosClient.get('/cart')
export const addToCart = (productId, quantity, variantId = null) =>
    axiosClient.post('/cart/items', { product_id: productId, quantity, variant_id: variantId })
export const updateCartItem = (itemId, quantity) =>
    axiosClient.put(`/cart/items/${itemId}`, { quantity })
export const removeCartItem = (itemId) =>
    axiosClient.delete(`/cart/items/${itemId}`)