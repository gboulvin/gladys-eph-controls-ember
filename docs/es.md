Termostatos EPH Controls Ember: temperatura, consigna, modo y boost.

## Instalación

1. En Gladys, abre **Integraciones** y después la tienda de integraciones externas.
2. Busca **EPH Controls Ember** y pulsa **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Introduce el **correo** y la **contraseña** de tu cuenta de la app móvil EPH Ember y guarda. El botón **Probar la conexión con Ember** comprueba los datos. El intervalo de actualización es de 2 minutos por defecto (mínimo 1 minuto).

Los termostatos se alcanzan por la nube de Ember (Topband): EPH no ofrece API local, así que la integración necesita Internet. Solo se lee la primera casa de la cuenta.

## Uso

Abre la pestaña **Descubrimiento**: cada zona Ember es un termostato con su temperatura, su consigna (ajustable, de 5 a 32 °C), su modo (0 programa, 1 todo el día, 2 encendido, 3 apagado) y el estado de la caldera.

### Escenas y paneles

- Disparadores: **Consigna alcanzada** (una zona acaba de alcanzar su consigna) y **Modo modificado**.
- Acciones de escena: **Forzar la calefacción de una zona** (1 a 3 horas, temperatura opcional), **Cancelar el boost de una zona**, **Actualizar las zonas**.
- Widget **Zonas Ember**: temperatura, modo y caldera de cada zona, con un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-eph-controls-ember/issues).
