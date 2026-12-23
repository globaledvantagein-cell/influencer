// The one react-dom function the kit uses (FitBox.tsx); saves adding @types/react-dom for it.
declare module "react-dom" {
  export function flushSync(update: () => void): void;
}
