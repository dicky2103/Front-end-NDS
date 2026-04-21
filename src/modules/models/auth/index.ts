export interface LoginRequest {
  pernr: string
  password: string
}

export interface LoginResponse {
  // refreshToken: string
  token: string
  username: string
  role: string
}
