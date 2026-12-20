import { api } from "./api";

import type { StoreContent } from "../types/storeContent";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function getStoreContent() {
  const response = await api.get<ApiResponse<StoreContent>>("/store-content");

  return response.data.data;
}

export async function updateStoreContent(
  content: StoreContent,
  heroImages: Array<File | null>
) {
  const formData = new FormData();

  formData.append("heroSlides", JSON.stringify(content.heroSlides));
  formData.append("homeSectionEyebrow", content.homeSectionEyebrow);
  formData.append("homeSectionTitle", content.homeSectionTitle);
  formData.append("homeSectionDescription", content.homeSectionDescription);

  heroImages.forEach((file, index) => {
    if (file) {
      formData.append(`heroImage_${index}`, file);
    }
  });

  const response = await api.put<ApiResponse<StoreContent>>(
    "/store-content",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data.data;
}
