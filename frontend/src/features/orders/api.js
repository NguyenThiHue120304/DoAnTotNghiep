import axiosClient from '../../api/axiosClient'

export const createOrder = (itemIds, paymentMethod = 'COD') =>
    axiosClient.post('/orders', { item_ids: itemIds, payment_method: paymentMethod })

export const processMockPayment = (orderId, status, transactionCode = null) =>
    axiosClient.post(`/orders/${orderId}/mock-payment`, {
        status,
        transaction_code: transactionCode,
    })

export const getMyOrders = () => axiosClient.get('/orders')
export const getOrderById = (id) => axiosClient.get(`/orders/${id}`)
