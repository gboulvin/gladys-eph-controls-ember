EPH Controls Ember thermostats: temperature, setpoint, mode and boost.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **EPH Controls Ember** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Enter the **e-mail** and **password** of your EPH Ember mobile app account, then save. Use **Test the Ember connection** to check them. The refresh interval is 2 minutes by default (1 minute minimum).

The thermostats are reached through the Ember (Topband) cloud: EPH offers no local API, so the integration needs an internet connection. Only the first home of the account is read.

## Usage

Open the **Discovery** tab: each Ember zone is a thermostat device with its temperature, its setpoint (adjustable, 5 to 32 °C), its mode (0 schedule, 1 all day, 2 on, 3 off) and the boiler state.

### Scenes and dashboards

- Triggers: **Setpoint reached** (a zone just reached its setpoint) and **Mode changed**.
- Scene actions: **Boost a zone** (1 to 3 hours, optional temperature), **Cancel the boost of a zone**, **Refresh the zones**.
- Widget **Ember zones**: temperature, mode and boiler state of each zone, with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-eph-controls-ember/issues).
