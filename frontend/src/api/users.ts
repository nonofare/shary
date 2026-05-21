import api from "./client";
import type { User, UserGroupSummary } from "../types";

export const createUser = (name: string, email?: string) =>
  api.post<User>("/users", { name, email: email || null }).then((r) => r.data);

export const listUsers = () =>
  api.get<User[]>("/users").then((r) => r.data);

export const getUser = (id: string) =>
  api.get<User>(`/users/${id}`).then((r) => r.data);

export const updateUser = (id: string, name: string, email?: string) =>
  api.put<User>(`/users/${id}`, { name, email: email || null }).then((r) => r.data);

export const deleteUser = (id: string) =>
  api.delete(`/users/${id}`);

export const getUserGroups = (id: string) =>
  api.get<UserGroupSummary[]>(`/users/${id}/groups`).then((r) => r.data);

export const downloadUserReport = (id: string) =>
  api.get(`/users/${id}/report`, { responseType: "blob" });
