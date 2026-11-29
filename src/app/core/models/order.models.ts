export interface OrderItemInput {
  itemId: string;
  quantity: number;
  selectedAddons: string[];
}

export interface CartItem {
  itemId: string;
  itemType: 'Product' | 'Offer';
  name: string;
  price: number;
  imageBase64: string;
  quantity: number;
  selectedAddons: string[];
  complementaryItems?: string[];
}

export interface CreateOrderRequest {
  customerName: string;
  customerPhone: string;
  orderType: 'pickup' | 'delivery';
  deliveryAddress?: string | null;
  specialNote?: string | null;
  items: OrderItemInput[];
}

export interface OrderItemDto {
  itemId: string;
  itemType: string;
  itemName: string;
  unitPrice: number;
  addonsUnitPrice: number;
  quantity: number;
  lineTotal: number;
  selectedAddons: string[];
  complementaryItems: string[];
}

export interface CartQuoteResponse {
  items: OrderItemDto[];
  totalAmount: number;
  totalQuantity: number;
}

export interface OrderDto {
  id: number;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  orderType: 'pickup' | 'delivery';
  deliveryAddress?: string | null;
  specialNote?: string | null;
  status: string;
  createdAt: string;
  items: OrderItemDto[];
  whatsAppMessage: string;
  whatsAppUrl: string;
}
