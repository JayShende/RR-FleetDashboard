import "server-only";

import { authenticateFleetx } from "./auth";

export type FleetxTokenLoader = () => Promise<string>;

/**
 * Process-local token cache with single-flight authentication.
 *
 * Fleetx has no verified token-expiry contract, so tokens remain cached until
 * an authenticated request explicitly invalidates the token after a 401.
 */
export class FleetxTokenCache {
  private token: string | undefined;
  private inFlight: Promise<string> | undefined;

  constructor(private readonly loadToken: FleetxTokenLoader) {}

  getToken(): Promise<string> {
    if (this.token !== undefined) {
      return Promise.resolve(this.token);
    }

    if (this.inFlight !== undefined) {
      return this.inFlight;
    }

    const request = this.loadToken()
      .then((token) => {
        this.token = token;
        return token;
      })
      .finally(() => {
        if (this.inFlight === request) {
          this.inFlight = undefined;
        }
      });

    this.inFlight = request;
    return request;
  }

  /**
   * Invalidates the current token. Supplying the rejected token prevents an
   * older 401 response from clearing a newer token acquired by another request.
   */
  invalidate(token?: string): void {
    if (token === undefined || this.token === token) {
      this.token = undefined;
    }
  }
}

const fleetxTokenCache = new FleetxTokenCache(authenticateFleetx);

export function getFleetxAccessToken(): Promise<string> {
  return fleetxTokenCache.getToken();
}

export function invalidateFleetxAccessToken(token?: string): void {
  fleetxTokenCache.invalidate(token);
}
