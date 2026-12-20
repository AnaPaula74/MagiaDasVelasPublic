import { api } from "./api";

import type {
  Address,
  CreateAddressRequest,
  UpdateAddressRequest,
} from "../types/address";

interface AddressListResponse {
  success: boolean;
  message: string;
  data: Address[];
}

interface AddressResponse {
  success: boolean;
  message: string;
  data: Address;
}

export async function getAddresses(): Promise<Address[]> {
  const response = await api.get<AddressListResponse>("/addresses");

  return response.data.data;
}

export async function createAddress(
  data: CreateAddressRequest
): Promise<Address> {
  const response = await api.post<AddressResponse>("/addresses", data);

  return response.data.data;
}

export async function updateAddress(
  id: number,
  data: UpdateAddressRequest
): Promise<Address> {
  const response = await api.put<AddressResponse>(`/addresses/${id}`, data);

  return response.data.data;
}

export async function deleteAddress(id: number): Promise<void> {
  await api.delete(`/addresses/${id}`);
}