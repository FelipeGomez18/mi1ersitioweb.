'use strict';
// Perfiles ficticios del navegador. No sustituye autorización en un servidor.
class GestorCredencialesLocales {
  #iteraciones = 210000;
  #aHexadecimal(bytes) {
    return Array.from(bytes, valor => valor.toString(16).padStart(2, '0')).join('');
  }
  #desdeHexadecimal(texto) {
    return Uint8Array.from(texto.match(/.{2}/g) || [], valor => parseInt(valor, 16));
  }
  async #derivar(clave, sal, iteraciones = this.#iteraciones) {
    if (!globalThis.crypto?.subtle) {
      throw new Error('Abra el sitio mediante HTTPS para crear una cuenta local.');
    }
    const base = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2', salt: this.#desdeHexadecimal(sal),
      iterations: iteraciones, hash: 'SHA-256'
    }, base, 256);
    return this.#aHexadecimal(new Uint8Array(bits));
  }
  async create(clave) {
    const salt = this.#aHexadecimal(crypto.getRandomValues(new Uint8Array(16)));
    return {
      salt, hash: await this.#derivar(clave, salt), iterations: this.#iteraciones
    };
  }
  async verify(clave, cuenta) {
    return cuenta.hash === await this.#derivar(clave, cuenta.salt, cuenta.iterations);
  }
}
globalThis.MoviCredentials = new GestorCredencialesLocales();
