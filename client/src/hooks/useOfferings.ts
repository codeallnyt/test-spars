import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { offeringsApi } from '../api/offerings';
import type { CreateOfferingDto, OfferingQueryParams } from '../types/offering';

export function useOfferings(params?: OfferingQueryParams) {
  return useQuery({
    queryKey: ['offerings', params],
    queryFn: () => offeringsApi.list(params).then((r) => r.data),
    staleTime: 30_000,
  });
}

export function useMyOfferings(params?: OfferingQueryParams) {
  return useQuery({
    queryKey: ['offerings', 'my', params],
    queryFn: () => offeringsApi.listMine(params).then((r) => r.data),
    staleTime: 30_000,
  });
}

export function useOffering(id: string) {
  return useQuery({
    queryKey: ['offerings', id],
    queryFn: () => offeringsApi.get(id).then((r) => r.data),
    enabled: !!id,
  });
}

export function useCreateOffering() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateOfferingDto) => offeringsApi.create(body).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['offerings'] });
    },
  });
}
