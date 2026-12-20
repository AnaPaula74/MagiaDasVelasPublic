export interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin" | "cashier";
  phone?: string | null;
  created_at?: string;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
  phone?: string;
}