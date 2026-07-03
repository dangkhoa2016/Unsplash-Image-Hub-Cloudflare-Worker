import { argon2id, argon2Verify } from 'hash-wasm';

export async function hashUserPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return argon2id({
    password,
    salt,
    parallelism: 1,
    iterations: 2,
    memorySize: 512,
    hashLength: 32,
    outputType: 'encoded',
  });
}

export async function verifyUserPassword(password: string, phcHash: string): Promise<boolean> {
  try {
    return await argon2Verify({ password, hash: phcHash });
  } catch {
    return false;
  }
}
