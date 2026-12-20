import { createContext, useContext } from "react";
import type { Category } from "../types/category";

export const Categories = createContext<Category[]>([]);
export const useCategories = () => useContext(Categories);
