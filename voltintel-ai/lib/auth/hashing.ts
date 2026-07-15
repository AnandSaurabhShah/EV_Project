import { hash, verify } from "@node-rs/argon2";

export function hashPassword(password: string) {
  return hash(password);
}

export function verifyPassword(hashValue: string, password: string) {
  return verify(hashValue, password);
}
