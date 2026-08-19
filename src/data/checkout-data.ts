/** Payment methods offered on the checkout page. */
export type PaymentMethod = 'cash' | 'card';

/** The two radio values the checkout form uses. */
export const PAYMENT_METHOD = {
  /** Thanh toán khi nhận hàng (COD). */
  cod: 'cash',
  /** Thanh toán bằng thẻ (Stripe). */
  card: 'card',
} as const satisfies Record<string, PaymentMethod>;

/** Recipient details typed into the checkout form. */
export interface ShippingInfo {
  name: string;
  phone: string;
  address: string;
}

/** Recipient used by the checkout test. */
export const SHIPPING_INFO: ShippingInfo = {
  name: 'Hồ Sĩ Tuấn',
  phone: '0385774622',
  address: 'Hải Châu - Đà Nẵng',
};
