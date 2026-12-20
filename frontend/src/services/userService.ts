import { api } from "./api";

import type {
  UpdateProfileRequest,
  UserProfile,
} from "../types/user";

interface UserProfileResponse {
  success: boolean;
  message: string;
  data: UserProfile;
}

interface UpdateProfileResponse {
  success: boolean;
  message: string;
}

export async function getProfile(): Promise<UserProfile> {
  const response = await api.get<UserProfileResponse>("/users/profile");

  return response.data.data;
}

export async function updateProfile(
  data: UpdateProfileRequest
): Promise<void> {
  await api.put<UpdateProfileResponse>("/users/profile", data);
}