import { useQuery } from '@tanstack/react-query';
import { getStoreManifest } from '@/services/productService';
import { StoreManifestResponse } from '@/types/encripta';

const FALLBACK_MANIFEST: StoreManifestResponse = {
  connected: false,
  source: 'local',
  currency: 'BRL',
  locale: 'pt-BR',
  sync_mode: 'hybrid',
  checkout_mode: 'native_checkout',
  shipping_origin_zip: '76200000',
  cache_ttl_seconds: 120,
  catalog_version: null,
  last_pulled_at: null,
};

export function useStoreManifest() {
  const query = useQuery({
    queryKey: ['store-manifest'],
    queryFn: getStoreManifest,
    staleTime: 60_000,
    retry: 1,
  });

  return {
    manifest: query.data || FALLBACK_MANIFEST,
    isLoading: query.isLoading,
  };
}
