import type { Store } from "@/lib/store"

export type StoreSubscriber = () => void

export interface IDataStore<TStore = Store> {
  subscribe(listener: StoreSubscriber): () => void
  notify(): void
  getStore(): TStore
}
