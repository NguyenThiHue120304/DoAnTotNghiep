import axiosClient from '../../api/axiosClient'

// Sản phẩm
export const createProduct = (data) => axiosClient.post('/products', data)
export const updateProduct = (id, data) => axiosClient.put(`/products/${id}`, data)
export const deleteProduct = (id) => axiosClient.delete(`/products/${id}`)

// Danh mục
export const createCategory = (data) => axiosClient.post('/categories', data)
export const updateCategory = (id, data) => axiosClient.put(`/categories/${id}`, data)
export const deleteCategory = (id) => axiosClient.delete(`/categories/${id}`)

// Đơn hàng
export const getAllOrders = () => axiosClient.get('/admin/orders')
export const updateOrderStatus = (id, status) =>
    axiosClient.put(`/admin/orders/${id}/status`, { status })

export const uploadProductImages = (productId, files) => {
    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))

    return axiosClient.post(`/products/${productId}/images`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    })
}

export const deleteProductImage = (productId, imageId) =>
    axiosClient.delete(`/products/${productId}/images/${imageId}`)

export const createVariant = (productId, data) =>
    axiosClient.post(`/products/${productId}/variants`, data)

export const updateVariant = (productId, variantId, data) =>
    axiosClient.put(`/products/${productId}/variants/${variantId}`, data)

export const deleteVariant = (productId, variantId) =>
    axiosClient.delete(`/products/${productId}/variants/${variantId}`)

export const uploadVariantImage = (productId, variantId, file) => {
    const formData = new FormData()
    formData.append('file', file)

    return axiosClient.post(
        `/products/${productId}/variants/${variantId}/image`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
    )
}

// User
export const getAllUsers = () => axiosClient.get('/admin/users')
export const createUser = (data) => axiosClient.post('/admin/users', data)
export const updateUser = (id, data) =>
    axiosClient.put(`/admin/users/${id}`, data)
export const deleteUser = (id) => axiosClient.delete(`/admin/users/${id}`)

export const getAllAppeals = () => axiosClient.get('/admin/appeals')
export const getAdminStats = (days = 30) =>
    axiosClient.get(`/admin/stats?days=${days}`)

// Live Chat
export const getLiveChats = () => axiosClient.get('/admin/live-chats')
export const deleteLiveChat = (id) =>
    axiosClient.delete(`/admin/live-chats/${id}`)
