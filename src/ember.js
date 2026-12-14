// -----------------------------------------------------------------------------
// Client of the EPH Ember cloud (Topband), after the `pyephember` library the
// Home Assistant integration relies on. There is no local API: zones are read
// over HTTPS, and commands are published on the Topband MQTT broker.
//
// The network layers are injectable (`fetchImpl`, `mqttConnect`) so the tests
// never touch the network. Never log the password or the tokens.
// -----------------------------------------------------------------------------

import mqtt from 'mqtt';

const API_URL = 'https://eu-https.topband-cloud.com/ember-back/';
const MQTT_URL = 'mqtts://eu-base-mqtt.topband-cloud.com:18883';

// The token lasts 30 minutes: renew it a little before.
const TOKEN_LIFETIME_MS = 1800 * 1000;
const TOKEN_MARGIN_MS = 60 * 1000;
const MQTT_TIMEOUT_MS = 10_000;

// Position of each value in a zone `pointDataList`.
export const POINT = {
  ADVANCE_ACTIVE: 4,
  CURRENT_TEMP: 5,
  TARGET_TEMP: 6,
  MODE: 7,
  BOOST_HOURS: 8,
  BOOST_TIME: 9,
  BOILER_STATE: 10,
  BOOST_TEMP: 14,
};

// Mode of a zone (point MODE).
export const MODE = { AUTO: 0, ALL_DAY: 1, ON: 2, OFF: 3 };

// Type ids of the point data binary format.
const TYPE = { SMALL_INT: 1, TEMPERATURE: 4, TIMESTAMP: 5 };
const BOILER_ON = 2;

export class EmberError extends Error {}

// One point command: [0, index, typeId, ...value big-endian].
function encodePoint(index, type, value) {
  if (type === TYPE.SMALL_INT) {
    return [0, index, type, value & 0xff];
  }
  const size = type === TYPE.TEMPERATURE ? 2 : 4;
  const number = type === TYPE.TEMPERATURE ? Math.round(value * 10) : value;
  const bytes = [];
  for (let shift = (size - 1) * 8; shift >= 0; shift -= 8) {
    bytes.push(Math.floor(number / 2 ** shift) & 0xff);
  }
  return [0, index, type, ...bytes];
}

export class EmberClient {
  constructor({ email, password, fetchImpl = globalThis.fetch, mqttConnect = mqtt.connectAsync }) {
    this.email = email;
    this.password = password;
    this.fetch = fetchImpl;
    this.mqttConnect = mqttConnect;
    this.token = null;
    this.refreshToken = null;
    this.expiresAt = 0;
    this.home = null;
    this.userId = null;
    this.mqttClient = null;
  }

  async http(path, { method = 'GET', body, token } = {}) {
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (token) {
      headers.Authorization = token;
    }
    const response = await this.fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      throw new EmberError(`Ember API answered HTTP ${response.status} on ${path}`);
    }
    return response.json();
  }

  async login() {
    const answer = await this.http('appLogin/login', {
      method: 'POST',
      body: { userName: this.email, password: this.password },
    });
    if (answer.status !== 0 || !answer.data?.token) {
      throw new EmberError('Ember login refused: check the e-mail and the password');
    }
    this.token = answer.data.token;
    this.refreshToken = answer.data.refresh_token ?? null;
    this.expiresAt = Date.now() + TOKEN_LIFETIME_MS;
    this.home = null;
  }

  // A valid token, renewed (or the login redone) when about to expire.
  async ensureToken() {
    if (this.token && Date.now() < this.expiresAt - TOKEN_MARGIN_MS) {
      return this.token;
    }
    if (this.token && this.refreshToken) {
      try {
        const answer = await this.http('appLogin/refreshAccessToken', {
          token: this.refreshToken,
        });
        if (answer.data?.token) {
          this.token = answer.data.token;
          this.refreshToken = answer.data.refresh_token ?? this.refreshToken;
          this.expiresAt = Date.now() + TOKEN_LIFETIME_MS;
          return this.token;
        }
      } catch {
        // Fall through to a full login.
      }
    }
    await this.login();
    return this.token;
  }

  async call(path, method, body) {
    const token = await this.ensureToken();
    const answer = await this.http(path, { method, body, token });
    if (answer.status !== 0) {
      throw new EmberError(`Ember API refused ${path} (status ${answer.status})`);
    }
    return answer.data;
  }

  // The first home of the account: gateway id, product id and user uid.
  async getHome() {
    if (this.home) {
      return this.home;
    }
    const homes = await this.call('homes/list', 'GET');
    const gatewayId = homes?.[0]?.gatewayid;
    if (!gatewayId) {
      throw new EmberError('No Ember home found on this account');
    }
    const detail = await this.call('homes/detail', 'POST', { gateWayId: gatewayId });
    this.userId = (await this.call('user/selectUser', 'GET'))?.id;
    this.home = {
      gatewayId,
      productId: detail?.homes?.productId,
      uid: detail?.homes?.uid,
    };
    return this.home;
  }

  // The zones of the home, as plain objects (temperatures in degrees).
  async getZones() {
    const { gatewayId } = await this.getHome();
    const zones = await this.call('homesVT/zoneProgram', 'POST', { gateWayId: gatewayId });
    return (zones ?? []).map(parseZone);
  }

  async publishPoints(mac, points) {
    const home = await this.getHome();
    const token = await this.ensureToken();
    if (!this.mqttClient) {
      this.mqttClient = await this.mqttConnect(MQTT_URL, {
        username: `app/${token}`,
        password: token,
        clientId: `${this.userId}${Date.now()}`,
        connectTimeout: MQTT_TIMEOUT_MS,
        reconnectPeriod: 0,
      });
    }
    const bytes = points.flatMap(([index, type, value]) => encodePoint(index, type, value));
    const message = {
      common: {
        serial: 7870,
        productId: home.productId,
        uid: home.uid,
        timestamp: String(Date.now()),
      },
      data: { mac, pointData: Buffer.from(bytes).toString('base64') },
    };
    try {
      await this.mqttClient.publishAsync(
        `${home.productId}/${home.uid}/download/pointdata`,
        JSON.stringify(message),
        { qos: 0 },
      );
    } catch (err) {
      // The token embedded in the connection may be stale: reconnect next time.
      await this.close();
      throw err;
    }
  }

  setTargetTemperature(mac, celsius) {
    return this.publishPoints(mac, [[POINT.TARGET_TEMP, TYPE.TEMPERATURE, celsius]]);
  }

  setMode(mac, mode) {
    return this.publishPoints(mac, [[POINT.MODE, TYPE.SMALL_INT, mode]]);
  }

  // Boost for `hours` (1 to 3), optionally at a temperature. 0 hours cancels it.
  setBoost(mac, hours, celsius) {
    const points = [[POINT.BOOST_HOURS, TYPE.SMALL_INT, hours]];
    if (hours > 0) {
      if (celsius !== undefined) {
        points.push([POINT.BOOST_TEMP, TYPE.TEMPERATURE, celsius]);
      }
      points.push([POINT.BOOST_TIME, TYPE.TIMESTAMP, 0]); // 0 = now
    }
    return this.publishPoints(mac, points);
  }

  async close() {
    const client = this.mqttClient;
    this.mqttClient = null;
    await client?.endAsync(true).catch(() => {});
  }
}

export function parseZone(raw) {
  const points = new Map((raw.pointDataList ?? []).map((p) => [p.pointIndex, Number(p.value)]));
  return {
    mac: raw.mac,
    name: raw.name || raw.mac,
    currentTemperature: (points.get(POINT.CURRENT_TEMP) ?? 0) / 10,
    targetTemperature: (points.get(POINT.TARGET_TEMP) ?? 0) / 10,
    mode: points.get(POINT.MODE) ?? MODE.AUTO,
    boilerOn: points.get(POINT.BOILER_STATE) === BOILER_ON,
    boostHours: points.get(POINT.BOOST_HOURS) ?? 0,
  };
}
