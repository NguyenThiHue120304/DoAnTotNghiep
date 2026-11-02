import axiosClient from '../../api/axiosClient'

export const sendChatMessage = (question, history) =>
    axiosClient.post('/chat', { question, history })