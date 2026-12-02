import CryptoJS from "crypto-js"

export function encryptApiKey(key: string, masterKey: string): { encrypted: string; iv: string } {
  const iv = CryptoJS.lib.WordArray.random(128 / 8)
  const encrypted = CryptoJS.AES.encrypt(key, CryptoJS.enc.Utf8.parse(masterKey), {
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
  const decrypted = CryptoJS.AES.decrypt(encrypted, CryptoJS.enc.Utf8.parse(masterKey), {
    iv: CryptoJS.enc.Base64.parse(iv),
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  }).toString(CryptoJS.enc.Utf8)

  return decrypted
}
