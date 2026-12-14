// Manifest `actions`: buttons of the Configuration screen.

export const ACTIONS = {
  // Log in to the Ember cloud and count the zones.
  async test_connection(zones) {
    if (!zones.configured) {
      return {
        en: 'Fill in your Ember e-mail and password first.',
        fr: "Renseignez d'abord l'e-mail et le mot de passe Ember.",
        de: 'Tragen Sie zuerst E-Mail und Passwort von Ember ein.',
        es: 'Introduce primero el correo y la contraseña de Ember.',
      };
    }
    const list = await zones.refresh();
    return {
      en: `Ember connection OK: ${list.length} zone(s) found.`,
      fr: `Connexion Ember OK : ${list.length} zone(s) trouvée(s).`,
      de: `Ember-Verbindung OK: ${list.length} Zone(n) gefunden.`,
      es: `Conexión con Ember correcta: ${list.length} zona(s) encontrada(s).`,
    };
  },
};
