import { useQuery } from '@tanstack/react-query';
import { api, ApiError } from './api';
import type { Circle, EventView, Me } from './types';

export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/me'), retry: false, staleTime: 60_000 });

export const useCircles = () => useQuery({ queryKey: ['circles'], queryFn: () => api<Circle[]>('/circles') });
export const useMyEvents = () => useQuery({ queryKey: ['my-events'], queryFn: () => api<EventView[]>('/me/events') });
export const isUnauthed = (e: unknown) => e instanceof ApiError && e.status === 401;
