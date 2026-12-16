import AddShoppingCartOutlinedIcon from '@mui/icons-material/AddShoppingCartOutlined'
import RemoveShoppingCartOutlinedIcon from '@mui/icons-material/RemoveShoppingCartOutlined'
import { useNavigate } from 'react-router'

import { AppButton, notify, type AppButtonProps } from '@/components/ui'
import { useRequireLogin } from '@/features/auth'

import { useCart } from '../hooks/useCart'

export type AddToCartButtonProps = Omit<AppButtonProps, 'onClick' | 'children'> & {
  priceId: string
  productId: string
}

/**
 * Adds the chosen plan to the cart (replacing another plan of the same course). When this exact
 * plan is already in the cart, the button opens the cart instead. Visitors go to log in first.
 */
export function AddToCartButton({ priceId, productId, ...rest }: AddToCartButtonProps) {
  const cart = useCart()
  const navigate = useNavigate()
  const { guard } = useRequireLogin()
  const inCart = cart.has(priceId)
  const replacing = !inCart && cart.hasProduct(productId)
  return (
    <AppButton
      variant="outlined"
      startIcon={inCart ? <RemoveShoppingCartOutlinedIcon /> : <AddShoppingCartOutlinedIcon />}
      {...rest}
      onClick={guard(() => {
        if (inCart) return void navigate('/cart')
        cart.add(priceId, productId)
        notify.success(replacing ? 'Plan changed in your cart.' : 'Added to your cart.')
      })}
    >
      {inCart ? 'In cart — view cart' : replacing ? 'Switch plan in cart' : 'Add to cart'}
    </AppButton>
  )
}
