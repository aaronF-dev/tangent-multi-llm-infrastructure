import CryptoJS from "crypto-js"

export interface EncryptedData {
  encrypted: string
  iv: string
}

export function encryptApiKey(key: string, masterKey: string): EncryptedData {
  // Pad or trim master key to exactly 32 bytes
  const paddedMasterKey = (masterKey + "0".repeat(32)).substring(0, 32)

  const iv = CryptoJS.lib.WordArray.random(128 / 8)
  const encrypted = CryptoJS.AES.encrypt(key, CryptoJS.enc.Utf8.parse(paddedMasterKey), {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  }).toString()

  return {
    encrypted,
    iv: CryptoJS.enc.Base64.stringify(iv),
  }
}

export function decryptApiKey(encrypted: string, masterKey: string, iv: string): string {
  const paddedMasterKey = (masterKey + "0".repeat(32)).substring(0, 32)

  const decrypted = CryptoJS.AES.decrypt(encrypted, CryptoJS.enc.Utf8.parse(paddedMasterKey), {
    iv: CryptoJS.enc.Base64.parse(iv),
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  }).toString(CryptoJS.enc.Utf8)

  return decrypted
}

// Redact API keys in logs
export function redactSecret(secret: string, visible = 4): string {
  if (!secret) return "[redacted]"
  return secret.slice(0, visible) + "[redacted]" + secret.slice(-visible)
}
