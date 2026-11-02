import axiosClient from '../../api/axiosClient'

export const createOrder = (itemIds) => axiosClient.post('/orders', { item_ids: itemIds })
export const getMyOrders = () => axiosClient.get('/orders')
export const getOrderById = (id) => axiosClient.get(`/orders/${id}`)