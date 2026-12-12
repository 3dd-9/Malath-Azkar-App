export type RuntimeEnvironment = Record<string, string | undefined>;

let activeBindings: RuntimeEnvironment = {};

export function configureRuntimeEnvironment(bindings: RuntimeEnvironment) {
  activeBindings = bindings;
}

export function getRuntimeValue(name: string): string {
  return activeBindings[name] ?? process.env[name] ?? "";
}
