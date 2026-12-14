export const products = [
  {
    id: 1,
    title: 'Everyday Backpack',
    description: 'A practical, lightweight backpack for work, school, and everyday trips.',
    price: 48,
    stock: 18,
    active: true,
  },
  {
    id: 2,
    title: 'Ceramic Coffee Mug',
    description: 'A simple ceramic mug with a comfortable handle and a 350 ml capacity.',
    price: 16,
    stock: 42,
    active: true,
  },
  {
    id: 3,
    title: 'Cotton Throw',
    description: 'A soft woven cotton throw for the sofa, bedroom, or a quiet afternoon.',
    price: 64,
    stock: 9,
    active: true,
  },
  {
    id: 4,
    title: 'Desk Notebook',
    description: 'A durable, lined notebook with 160 pages for notes and lists.',
    price: 12,
    stock: 0,
    active: true,
  },
  {
    id: 5,
    title: 'Reusable Water Bottle',
    description: 'A stainless steel bottle designed for daily use and easy cleaning.',
    price: 25,
    stock: 27,
    active: true,
  },
  {
    id: 6,
    title: 'Canvas Tote Bag',
    description: 'A sturdy canvas tote for errands, books, and everyday essentials.',
    price: 22,
    stock: 14,
    active: false,
  },
]

export const orders = [
  {
    id: 'ORD-1042',
    customer: 'Jordan Lee',
    email: 'jordan@example.com',
    date: 'Dec 10, 2026',
    total: 64,
    status: 'Processing',
    items: [{ productId: 3, title: 'Cotton Throw', price: 64, quantity: 1 }],
  },
  {
    id: 'ORD-1038',
    customer: 'Sam Rivera',
    email: 'sam@example.com',
    date: 'Dec 04, 2026',
    total: 64,
    status: 'Delivered',
    items: [
      { productId: 1, title: 'Everyday Backpack', price: 48, quantity: 1 },
      { productId: 2, title: 'Ceramic Coffee Mug', price: 16, quantity: 1 },
    ],
  },
]

export const cartItems = [
  { productId: 1, quantity: 1 },
  { productId: 2, quantity: 2 },
]

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount)
}
