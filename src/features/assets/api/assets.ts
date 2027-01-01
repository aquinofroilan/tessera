import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/src/lib/axios';

export const assetStatuses = ['ACTIVE', 'FULLY_DEPRECIATED', 'DISPOSED'] as const;
export type AssetStatus = (typeof assetStatuses)[number];
type DepreciationMethod = 'STRAIGHT_LINE';

type AssetDetails = Readonly<{
  name: string;
  description: string;
  categoryId?: string;
  location: string;
  serialNumber: string;
  assetAccountId?: string;
  accumulatedDepreciationAccountId?: string;
  depreciationExpenseAccountId?: string;
}>;

export type CreateAsset = AssetDetails &
  Readonly<{
    acquisitionDate: string;
    acquisitionCost: number;
    salvageValue: number;
    usefulLifeMonths: number;
    depreciationMethod: DepreciationMethod;
  }>;

export type FixedAsset = Omit<CreateAsset, keyof AssetDetails> &
  Readonly<{
    id: string;
    assetNumber: string;
    name: string;
    description: string | null;
    categoryId: string | null;
    location: string | null;
    serialNumber: string | null;
    assetAccountId: string | null;
    accumulatedDepreciationAccountId: string | null;
    depreciationExpenseAccountId: string | null;
    status: AssetStatus;
    accumulatedDepreciation: number;
    netBookValue: number;
  }>;

type CategoryChanges = Readonly<{
  name: string;
  description: string;
  defaultUsefulLifeMonths?: number;
  defaultDepreciationMethod: DepreciationMethod;
  defaultSalvageValue: number;
  isActive?: boolean;
}>;

export type AssetCategory = Omit<
  CategoryChanges,
  'description' | 'defaultUsefulLifeMonths' | 'isActive'
> &
  Readonly<{
    id: string;
    code: string;
    description: string | null;
    defaultUsefulLifeMonths: number | null;
    isActive: boolean;
  }>;

const endpoint = '/api/v1/assets';
const categoryEndpoint = `${endpoint}/categories`;
export const assetsKey = ['assets', 'register'] as const;
const categoriesKey = ['assets', 'categories'] as const;
type CategoryPayload = Omit<AssetCategory, 'isActive'> &
  Readonly<{ isActive?: boolean; active?: boolean }>;

const readCategory = (response: CategoryPayload): AssetCategory => {
  const isActive = response.isActive ?? response.active;
  if (typeof isActive !== 'boolean') throw new Error('Asset category response has no status');
  return { ...response, isActive };
};

export const useAssets = (status?: AssetStatus) =>
  useQuery({
    queryKey: [...assetsKey, { status }],
    queryFn: (): Promise<FixedAsset[]> => axios.get(endpoint, { params: { status } }),
    retry: false,
  });

export const useAsset = (id: string) =>
  useQuery({
    queryKey: [...assetsKey, id],
    queryFn: (): Promise<FixedAsset> => axios.get(`${endpoint}/${encodeURIComponent(id)}`),
    retry: false,
  });

export const useAssetCategories = () =>
  useQuery({
    queryKey: categoriesKey,
    queryFn: async () => {
      const categories: CategoryPayload[] = await axios.get(categoryEndpoint);
      return categories.map(readCategory);
    },
    retry: false,
  });

export const useAssetCategory = (id: string) =>
  useQuery({
    queryKey: [...categoriesKey, id],
    queryFn: async () => {
      const response: CategoryPayload = await axios.get(
        `${categoryEndpoint}/${encodeURIComponent(id)}`,
      );
      return readCategory(response);
    },
    retry: false,
  });

export const useSaveAsset = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (
      request: Readonly<{ id: string; body: AssetDetails }> | Readonly<{ body: CreateAsset }>,
    ): Promise<FixedAsset> => {
      if ('id' in request)
        return axios.patch(`${endpoint}/${encodeURIComponent(request.id)}`, request.body);
      return axios.post(endpoint, request.body);
    },
    onSuccess: (asset) => {
      client.setQueryData([...assetsKey, asset.id], asset);
      void client.invalidateQueries({ queryKey: assetsKey });
    },
  });
};

export const useSaveAssetCategory = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      request:
        | Readonly<{ id: string; body: CategoryChanges }>
        | Readonly<{ body: CategoryChanges & { code: string } }>,
    ) => {
      let response: CategoryPayload;
      if ('id' in request) {
        response = await axios.patch(
          `${categoryEndpoint}/${encodeURIComponent(request.id)}`,
          request.body,
        );
      } else {
        response = await axios.post(categoryEndpoint, request.body);
      }
      return readCategory(response);
    },
    onSuccess: (category) => {
      client.setQueryData([...categoriesKey, category.id], category);
      void client.invalidateQueries({ queryKey: categoriesKey });
    },
  });
};
