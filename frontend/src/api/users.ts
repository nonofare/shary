import api from "./client";
import type { User } from "../types";

export const createUser = (name: string, email?: string) =>
  api.post<User>("/users", { name, email: email || null }).then((r) => r.data);

export const listUsers = () =>
  api.get<User[]>("/users").then((r) => r.data);

export const getUser = (id: string) =>
  api.get<User>(`/users/${id}`).then((r) => r.data);

export const deleteUser = (id: string) =>
  api.delete(`/users/${id}`);
