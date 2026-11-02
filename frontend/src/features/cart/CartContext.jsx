import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { getCart } from './api'

const CartContext = createContext(null)

export function CartProvider({ children }) {
    const { user } = useAuth()
    const [cartCount, setCartCount] = useState(0)

    const refreshCartCount = useCallback(async () => {
        if (!user) {
            setCartCount(0)
            return
        }
        try {
            const res = await getCart()
            setCartCount(res.data.items.length)
        } catch {
            setCartCount(0)
        }
    }, [user])

    useEffect(() => {
        refreshCartCount()
    }, [user, refreshCartCount])

    return (
        <CartContext.Provider value={{ cartCount, refreshCartCount }}>
            {children}
        </CartContext.Provider>
    )
}

export function useCart() {
    return useContext(CartContext)
}