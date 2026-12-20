export interface Address {
  id: number;
  user_id: number;
  street: string;
  city: string;
  state: string;
  zip: string;
  created_at?: string;
}

export interface CreateAddressRequest {
  street: string;
  city: string;
  state: string;
  zip: string;
}

export interface UpdateAddressRequest {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
}