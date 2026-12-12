export interface OpeningHourEntry {
  day: string;
  hours: string;
}

export interface ShopInfo {
  brandName: string;
  tagline: string;
  address: string;
  phone: string;
  whatsAppNumber: string;
  email: string;
  currencySymbol: string;
  mapUrl: string;
  openingHours: OpeningHourEntry[];
}
