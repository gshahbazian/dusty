export type Viewer = { readonly kind: 'owner'; readonly email: string }

export interface AuthProvider {
  readonly identify: (request: Request) => Promise<Viewer | null>
  readonly logoutUrl: string
}
