import { useQuery, type QueryFunction, type QueryKey, type UseQueryOptions } from "@tanstack/react-query";

type FetchDataOptions<TQueryFnData, TData = TQueryFnData> = Omit<
  UseQueryOptions<TQueryFnData, Error, TData>,
  "queryKey" | "queryFn"
> & {
  queryKey: QueryKey;
  queryFn: QueryFunction<TQueryFnData, QueryKey>;
};

export function useFetchData<TQueryFnData, TData = TQueryFnData>(
  options: FetchDataOptions<TQueryFnData, TData>,
) {
  return useQuery(options);
}
