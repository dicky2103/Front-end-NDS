import { post } from '@/common/api'
import { LoginRequest, LoginResponse } from '@/models/auth'
import { authClient } from '@/lib/auth/client';

const LoginUsecase = async (request: LoginRequest) => {
  const response = await post<LoginRequest, LoginResponse>('login', { data: request });
  if (response.valid) {
    const timeoutId = setTimeout(() => authClient.signOut(), 3 * 60 * 60 * 1000)
    localStorage.setItem('token', response.data?.token as string);
    localStorage.setItem('timeoutId', `${timeoutId}`);
    localStorage.setItem('username', response.data?.username as string);
    localStorage.setItem('role', response.data?.role as string);
  }
  return response;
};



export { LoginUsecase }
