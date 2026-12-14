import {
    Crown,
    Flame,
    Gem,
    Heart,
    Layers,
    Moon,
    Shirt,
    ShoppingBag,
    Sparkles,
    Tag,
    Watch
} from 'lucide-react'

/**
 * Map a category name to an appropriate fashion Lucide icon component.
 */
export function getCategoryIcon(name = '') {
    const lower = name.toLowerCase()
    if (lower.includes('ngủ') || lower.includes('pijama') || lower.includes('loungewear')) return Moon
    if (lower.includes('khoác') || lower.includes('blazer') || lower.includes('vest') || lower.includes('jacket')) return Layers
    if (lower.includes('áo') || lower.includes('sơ mi') || lower.includes('thun') || lower.includes('polo')) return Shirt
    if (lower.includes('váy') || lower.includes('đầm') || lower.includes('nữ')) return Crown
    if (lower.includes('phụ kiện') || lower.includes('đồng hồ') || lower.includes('túi') || lower.includes('kính')) return Watch
    if (lower.includes('quần') || lower.includes('jean') || lower.includes('kaki')) return Tag
    if (lower.includes('mới') || lower.includes('new') || lower.includes('xuân') || lower.includes('hè')) return Sparkles
    if (lower.includes('sale') || lower.includes('giảm') || lower.includes('hot')) return Flame
    if (lower.includes('cao cấp') || lower.includes('limited') || lower.includes('luxury')) return Gem
    if (lower.includes('yêu thích') || lower.includes('best')) return Heart
    return ShoppingBag
}

