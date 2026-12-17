import type { CoffeeProduct, OrderStatus, OrderTracking, PaymentMethod, QuoteItem } from '../types';

export const HERO_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrCFAF-2LiCPnuHLVReefOcXL-yEZFxFsrgKege0GnZTkoGQILUycAe9cmLJlc8yLzrLfwSJQRpdi1hTud5kt7xiaYmUeGo6IRNfNI5xYHjDFDs2wCHl_gSlKJGaGhxwDGDXTx1uZs-YQQZSEu0X6W4OIzwL5bPCqaZz00OeNc3Ak3sRYH4MzZ0fysYDEJhGS9YiKpGDyjyN3DWsURgrb11n-RWZtoK6pDDiFjNgXNRggNXyI6DDp904';

export const CTA_BANNER_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrBgq1paazt4AMdqx9E6hpvnAtX2C9PcDiimiveQLHXomG_N4xGAHe9VDsr6CeZaJDaiC7KRlwnUdG_HSPI4Jv0vun5IE1fs4Ypuqg4lfxZcux8HQ03M8sr5Byxf2snuECII7-wNkEpvEt7WnHPSnQnt7o92tBt-tKBJzpfHJ4kPQgtgcSZkHbYr5jfdRG207GNn91TpfZ33glt1kCTi_ves8uHRqYf4LIuqUMY9_6md8aJD8RGTM3jYyeQ';

export const DEFAULT_COFFEES: CoffeeProduct[] = [
  {
    id: '1',
    name: 'Americano Clásico de Origen',
    price: 8500,
    category: 'clasico',
    badge: 'Origen Único',
    description:
      'Extracción limpia y aterciopelada de granos colombianos de altura, con notas sutiles a cacao oscuro y final prolongado.',
    stock: 42,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrBCKSIN8kCDcXrMCbLHyno1QzGfVbP-hdJ07QLRwFTdJjtomtI3eqW1usI8_W-c5nfagCESeub9rHEYuxjHIdpkejrjcpDAzV8B-ky6ISaF1CBvbpoiMAGhDM0ZipKnyIEZcY5rMZCpIQXJQb7xvKfq6tZmi07Zh509BsfLkGJKyHpeaywx2oLjJu9WpVI0Mv_1Q0Ys6HhY60t-PoUyV6VZiHSI9BuYA0UfEbMq_9anSp-qwl-Olk-bYQ',
  },
  {
    id: '2',
    name: 'Americano Vainilla Bourbon',
    price: 10500,
    category: 'dulce',
    badge: 'Favorito Parisino',
    description:
      'Nuestro americano signature fusionado con infusión natural de vainilla de Madagascar para un aroma cálido y envolvente.',
    stock: 28,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDo3VEeR8hlTJbMm-juCD67Gl8vBhD6c970ggYbtlTokN5aM4pfgMstq2LWxBTfn3q63Q3WQVYopczM2LckPgfzL55HmZqF-3wU5N64iKSp4W7q3HMzpxdBxDZqzN3spS6JbXiRllBTuYWwlxpjzoKIvVxEEcT9zogbBW9cOnf_FlhZDCWIkDA4-ISNlQ2fSNZOGTIXOGAwwPKQDx7JcokoP8uhlw8ZYJ2yccE7Dlntg-mxo6_Nvhe1iCES',
  },
  {
    id: '3',
    name: 'Americano Avellana Tostada',
    price: 11000,
    category: 'dulce',
    badge: 'Aromático',
    description:
      'Delicadas notas de avellana europea recién tostada que abrazan la acidez equilibrada de nuestro espresso largo.',
    stock: 19,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrCFAF-2LiCPnuHLVReefOcXL-yEZFxFsrgKege0GnZTkoGQILUycAe9cmLJlc8yLzrLfwSJQRpdi1hTud5kt7xiaYmUeGo6IRNfNI5xYHjDFDs2wCHl_gSlKJGaGhxwDGDXTx1uZs-YQQZSEu0X6W4OIzwL5bPCqaZz00OeNc3Ak3sRYH4MzZ0fysYDEJhGS9YiKpGDyjyN3DWsURgrb11n-RWZtoK6pDDiFjNgXNRggNXyI6DDp904',
  },
  {
    id: '4',
    name: 'Americano Caramelo Salado',
    price: 11500,
    category: 'dulce',
    badge: 'Edición de Autor',
    description:
      'El contraste perfecto entre el tostado intenso del café americano y un toque aterciopelado de caramelo artesanal a la flor de sal.',
    stock: 6,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrCplGAoP6HcnFepx0nTV0Oqh1u98qt7H-r0CzqaZVPoQ9rVJpfOLgu6AwBHJRbfReN1pLs-NZAKrMXQO6eAy5t-vN7la3BwmPyS8KoKH64P_GmgcCkMdd11HiCoc7--IDa7PDflasZSZceGxomSwzNqmDo5QjlP-fw23KWHQ-2oCKCfYPLftfVu0HNlXSXwzB-A4q7SRkrT4wq16QBnECnKmOw6aykbL-6THQfYnVbJPfhs0hJ4xkA8iFat',
  },
  {
    id: '5',
    name: 'Americano Miel & Canela de Ceilán',
    price: 10000,
    category: 'especiado',
    badge: 'Reconfortante',
    description:
      'Endulzado sutilmente con miel silvestre de montaña y perfumado con astilla de canela de Ceilán recién infusionada.',
    stock: 24,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDXqf72Ztu7I0VVSOQ0IAo7g7Qth2REpuotDnS7t-c0UiZ1q-iz0pEyRx2IRooR5u0KAMaIZXSZtN5y1nCk4JgUPWICTFn3mMxnmGf4x2T-8h9Poq6SlEdKmBDlIFtWG4cxS4w7zVZfVXPX3AGm-Dx3m-zspputp0Ku3dgs-XzSL4G83kfDTQUvyoOcS4a9F-FyypFWnfpjcsObZ3n-XA3VtbXDuSOhZrV4rj1Bs8NdozOlQMS3aGJKOQ',
  },
  {
    id: '6',
    name: 'Americano Naranja & Especias',
    price: 12000,
    category: 'especiado',
    badge: 'Alta Gama',
    description:
      'Una creación cítrica y sofisticada con piel de naranja confitada, clavo y un susurro de cardamomo.',
    stock: 4,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrDRroP8ANicMw999otjh-Isr4tNOwOQdsZUqkcV-4YzhGV35e_pwzhCQ8NLo03uuFjA_RDr5zF4yBuH0qN9oR3rmF4-J9K4_h_aaBDjxvlQRb0QKbDF9ckahxA4wnFAKCaNltkonGV1zxELT_cMoMP4GlX4ifoamc7LYJzvScsZRkMyPZGDJXwv4kgewK5xBgNMgqSfqtNGDFKG85URgDtFKoaAQgxUKQYir2vQDBY7WGwLn4LGLaZLCUgY',
  },
  {
    id: '7',
    name: 'Americano Doble Espresso Intenso',
    price: 9500,
    category: 'clasico',
    badge: 'Extra Cuerpo',
    description:
      'Doble carga de espresso para los verdaderos amantes del carácter fuerte, con crema dorada y energía pura.',
    stock: 35,
    available: true,
    image: CTA_BANNER_IMAGE_URL,
  },
  {
    id: '8',
    name: 'Americano Frío / Iced French Americano',
    price: 12500,
    category: 'especiado',
    badge: 'Refrescante',
    description:
      'Servido sobre hielo cristalino de lenta fusión con un delicado toque de vainilla francesa y cáscara de limón amarillo.',
    stock: 15,
    available: true,
    image:
      'https://lh3.googleusercontent.com/aida/ALJJyrA_TTccfbLlV9DG9QauRo8jkiOH6ltd-KUCsmGWFSv5fE-HjflBPwD6dwji1c1ytm8MG5ei5ZoTCarQSOB12KB1rGK0DYCqhoGqn_mdvDz55qVyOdnmYtNfQQ0hwlwiClV5CBVewnSvWYO-AVIhIN0uHMrHuVfcBBRUUJwdVZMu7eFVsskZboVu4ablNOB-_sVnQk0qCz8OOc37OPagcG0ufWvxIxJh8VEb18E_2QP8iXSeckC3aBBh',
  },
];

export const PARISIAN_QUOTES: QuoteItem[] = [
  {
    text: '“La vida es demasiado corta para beber un café cualquiera; merece ser saboreada sorbo a sorbo, como una tarde en París.”',
    author: '— Manifiesto El Sabor de la Vida',
  },
  {
    text: '“Cada mañana trae una nueva historia, y un Café Americano recién servido es la mejor forma de escribir el primer capítulo.”',
    author: '— Inspiración de la Casa',
  },
  {
    text: '“El verdadero lujo no está en lo que sobra, sino en detener el tiempo para disfrutar un aroma que te llena el alma.”',
    author: '— Filosofía Parisina',
  },
  {
    text: '“Entre el aroma del café tostado y una buena conversación, florecen los recuerdos más hermosos.”',
    author: '— JhonEduar, Francisco Javier & Ares',
  },
];

export const COFFEE_SIZES = [
  { label: 'Pequeño (8 oz)', shortLabel: '8 oz', extra: 0, subLabel: 'Base' },
  { label: 'Mediano (12 oz)', shortLabel: '12 oz', extra: 2000, subLabel: '+$2.000' },
  { label: 'Grande (16 oz)', shortLabel: '16 oz', extra: 3500, subLabel: '+$3.500' },
] as const;

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'Nequi', label: 'Nequi' },
  { value: 'Daviplata', label: 'Daviplata' },
  { value: 'Tarjeta Crédito/Débito', label: 'Tarjeta' },
  { value: 'Efectivo', label: 'Efectivo' },
];

export const SAMPLE_TRACKING_ORDERS: Record<string, OrderTracking> = {
  'ESLV-842190': {
    orderId: 'ESLV-842190',
    date: 'Hoy, 8:24 a.m.',
    customerDisplay: 'Valentina R.',
    deliveryZone: 'El Poblado, Medellín',
    paymentMethod: 'Nequi',
    status: 'En preparación',
    eta: 'Tu barista está extrayendo el espresso · Entrega estimada en 6 minutos.',
    total: 33500,
    items: [
      {
        id: '2',
        qty: 2,
        name: 'Americano Vainilla Bourbon',
        size: 'Mediano (12 oz)',
        notes: '',
        unitPrice: 12500,
        image: DEFAULT_COFFEES[1].image,
      },
      {
        id: '1',
        qty: 1,
        name: 'Americano Clásico de Origen',
        size: 'Pequeño (8 oz)',
        notes: '',
        unitPrice: 8500,
        image: DEFAULT_COFFEES[0].image,
      },
    ],
  },
  'ESLV-842179': {
    orderId: 'ESLV-842179',
    date: 'Hoy, 7:55 a.m.',
    customerDisplay: 'Mariana G.',
    deliveryZone: 'Recoger en Sede El Poblado',
    paymentMethod: 'Daviplata',
    status: 'Listo para entrega',
    eta: '¡Tu café está listo! Puedes recogerlo en la barra de El Poblado.',
    total: 23000,
    items: [
      {
        id: '4',
        qty: 2,
        name: 'Americano Caramelo Salado',
        size: 'Pequeño (8 oz)',
        notes: '',
        unitPrice: 11500,
        image: DEFAULT_COFFEES[3].image,
      },
    ],
  },
  'ESLV-842164': {
    orderId: 'ESLV-842164',
    date: 'Hoy, 7:30 a.m.',
    customerDisplay: 'Andrés Felipe L.',
    deliveryZone: 'Laureles, Medellín',
    paymentMethod: 'Efectivo',
    status: 'Entregado',
    eta: 'Pedido entregado con éxito. ¡Disfruta El Sabor de la Vida!',
    total: 24500,
    items: [
      {
        id: '8',
        qty: 1,
        name: 'Americano Frío / Iced French Americano',
        size: 'Grande (16 oz)',
        notes: '',
        unitPrice: 16000,
        image: DEFAULT_COFFEES[7].image,
      },
      {
        id: '1',
        qty: 1,
        name: 'Americano Clásico de Origen',
        size: 'Pequeño (8 oz)',
        notes: '',
        unitPrice: 8500,
        image: DEFAULT_COFFEES[0].image,
      },
    ],
  },
};

export function formatCOP(value: number): string {
  return '$' + Number(value || 0).toLocaleString('es-CO') + ' COP';
}

export function getEtaForStatus(status: OrderStatus): string {
  switch (status) {
    case 'Recibido':
      return 'Orden confirmada en barra · Iniciando molienda en segundos.';
    case 'En preparación':
      return 'Tu barista está extrayendo el espresso · Entrega estimada en 6 minutos.';
    case 'Listo para entrega':
      return '¡Tu café está listo! En camino o disponible en barra.';
    case 'Entregado':
      return 'Pedido entregado con éxito. ¡Disfruta El Sabor de la Vida!';
  }
}

export function safeGetStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function safeSetStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}
