export type UserListItem = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN";
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
};