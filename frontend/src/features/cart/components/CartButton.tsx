import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined'
import { useNavigate } from 'react-router'

import { AppBadge, AppIconButton } from '@/components/ui'

import { useCart } from '../hooks/useCart'

/** Header cart icon with the number of plans in it. */
export function CartButton() {
  const { count } = useCart()
  const navigate = useNavigate()
  return (
    <AppIconButton
      aria-label={count > 0 ? `Cart, ${count} item${count === 1 ? '' : 's'}` : 'Cart'}
      onClick={() => navigate('/cart')}
      color="inherit"
    >
      <AppBadge badgeContent={count} color="primary" max={9}>
        <ShoppingCartOutlinedIcon />
      </AppBadge>
    </AppIconButton>
  )
}
