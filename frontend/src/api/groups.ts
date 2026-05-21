import api from "./client";
import type { BalanceOut, Group, GroupWithMembers, MemberOut, Transaction, TransactionCreate, User } from "../types";

export const createGroup = (name: string, description?: string) =>
  api.post<Group>("/groups", { name, description }).then((r) => r.data);

export const listGroups = () =>
  api.get<GroupWithMembers[]>("/groups").then((r) => r.data);

export const getGroup = (id: string) =>
  api.get<GroupWithMembers>(`/groups/${id}`).then((r) => r.data);

export const updateGroup = (id: string, name: string, description?: string) =>
  api.put<Group>(`/groups/${id}`, { name, description: description || null }).then((r) => r.data);

export const deleteGroup = (id: string) =>
  api.delete(`/groups/${id}`);

export const addMember = (groupId: string, userId: string) =>
  api.post<User>(`/groups/${groupId}/members`, { user_id: userId }).then((r) => r.data);

export const removeMember = (groupId: string, userId: string) =>
  api.delete(`/groups/${groupId}/members/${userId}`);

export const listMembers = (groupId: string) =>
  api.get<MemberOut[]>(`/groups/${groupId}/members`).then((r) => r.data);

export const createTransaction = (groupId: string, payload: TransactionCreate) =>
  api.post<Transaction>(`/groups/${groupId}/transactions`, payload).then((r) => r.data);

export const listTransactions = (groupId: string) =>
  api.get<Transaction[]>(`/groups/${groupId}/transactions`).then((r) => r.data);

export const getTransaction = (groupId: string, txId: string) =>
  api.get<Transaction>(`/groups/${groupId}/transactions/${txId}`).then((r) => r.data);

export const updateTransaction = (groupId: string, txId: string, payload: TransactionCreate) =>
  api.put<Transaction>(`/groups/${groupId}/transactions/${txId}`, payload).then((r) => r.data);

export const deleteTransaction = (groupId: string, txId: string) =>
  api.delete(`/groups/${groupId}/transactions/${txId}`);

export const getBalance = (groupId: string) =>
  api.get<BalanceOut>(`/groups/${groupId}/balance`).then((r) => r.data);

export const downloadTransactionReport = (groupId: string, txId: string) =>
  api.get(`/groups/${groupId}/transactions/${txId}/report`, { responseType: "blob" });
