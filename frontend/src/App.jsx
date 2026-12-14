import { GoogleOAuthProvider } from '@react-oauth/google'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './features/auth/Login'
import Register from './features/auth/Register'
import Cart from './features/cart/Cart'
import Home from './features/home/Home'
import Checkout from './features/orders/Checkout'
import MockPayment from './features/orders/MockPayment'
import OrderDetail from './features/orders/OrderDetail'
import OrderHistory from './features/orders/OrderHistory'
import ProductDetail from './features/products/ProductDetail'
import ProductList from './features/products/ProductList'

import RedirectAdminAway from './components/RedirectAdminAway'
import AdminAppeals from './features/admin/AdminAppeals'
import AdminCategories from './features/admin/AdminCategories'
import AdminChat from './features/admin/AdminChat'
import AdminLayout from './features/admin/AdminLayout'
import AdminOrders from './features/admin/AdminOrders'
import AdminProductForm from './features/admin/AdminProductForm'
import AdminProducts from './features/admin/AdminProducts'
import AdminStats from './features/admin/AdminStats'
import AdminUsers from './features/admin/AdminUsers'
import RequireAdmin from './features/admin/RequireAdmin'
import Appeal from './features/auth/Appeal'
import Profile from './features/auth/Profile'

function App() {
  return (
    <GoogleOAuthProvider clientId="1071855246510-beq0d0ni2dkcujn7bub5mlr5acneveiv.apps.googleusercontent.com">
      <Routes>
        <Route path="/appeal" element={<Appeal />} />
        <Route element={<RedirectAdminAway><Layout /></RedirectAdminAway>}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<ProductList />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/payment/:id" element={<MockPayment />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/orders" element={<OrderHistory />} />
        </Route>

        <Route path="/admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index element={<AdminProducts />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/new" element={<AdminProductForm />} />
          <Route path="products/:id/edit" element={<AdminProductForm />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="appeals" element={<AdminAppeals />} />
          <Route path="stats" element={<AdminStats />} />
          <Route path="chat" element={<AdminChat />} />
        </Route>
      </Routes>
    </GoogleOAuthProvider>
  )
}

export default App