import { useMutation, useQueryClient, type MutationFunction, type QueryKey } from "@tanstack/react-query";

export interface MutationOptions<TData, TVariables> {
  mutationFn: MutationFunction<TData, TVariables>;
  invalidateQueries: readonly QueryKey[];
  onSuccess?: (data: TData, variables: TVariables) => void | Promise<void>;
}

export function useMutationWithInvalidation<TData, TVariables>({
  mutationFn,
  invalidateQueries,
  onSuccess,
}: MutationOptions<TData, TVariables>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: async (data, variables) => {
      await Promise.all(
        invalidateQueries.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      await onSuccess?.(data, variables);
    },
  });
}
