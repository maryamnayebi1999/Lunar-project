import type { Product } from '../store'
import ProductArt from '../ProductArt'
import { kindOfProduct } from './beautyDeskLayout'
import { useProduct3DThumb } from './productThumb3D'

interface Product3DThumbProps {
  product: Pick<Product, 'name' | 'brand' | 'cat' | 'actives' | 'img'>
  size?: number
  className?: string
}

export default function Product3DThumb({ product, size = 124, className = '' }: Product3DThumbProps) {
  const thumbUrl = useProduct3DThumb(product)
  const height = Math.round(size * 1.2)
  const kind = kindOfProduct(product)

  return (
    <div
      className={`b-3d-thumb${className ? ' ' + className : ''}`}
      style={{ width: size, height }}
      data-has-3d={thumbUrl ? '1' : '0'}
    >
      {thumbUrl ? (
        <img
          src={thumbUrl}
          alt={product.name}
          className="b-3d-thumb-img"
          width={size}
          height={height}
          loading="lazy"
        />
      ) : (
        <div className="b-3d-thumb-fallback">
          <ProductArt kind={kind} size={Math.round(size * 0.78)} />
        </div>
      )}
    </div>
  )
}
