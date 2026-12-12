export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  displayName: string;
  username: string;
  password: string;
  phone: string;
  email: string;
}

export interface AdminUser {
  id: number;
  username: string;
  displayName: string;
  role: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
}

export interface UpdateProfileRequest {
  displayName: string;
  email: string;
  phone: string;
  address?: string | null;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: AdminUser;
}
