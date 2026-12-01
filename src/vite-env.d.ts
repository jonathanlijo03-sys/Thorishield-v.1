/// <reference types="vite/client" />

declare const __THORISHIELD_DEV__: boolean;

declare module 'virtual:dev-selftest' {
  import type { ComponentType } from 'react';
  const Comp: ComponentType;
  export default Comp;
}

declare module 'virtual:dev-compare' {
  import type { ComponentType } from 'react';
  const Comp: ComponentType;
  export default Comp;
}
