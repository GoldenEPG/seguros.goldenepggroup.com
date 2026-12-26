# Piloto GA4 — Golden EPG Group (26 de diciembre de 2026)

**No fusionar ni publicar todavía.** Esta rama prepara la medición de dos páginas en el subdominio `seguros.goldenepggroup.com`.

## Alcance
- `index.html` y `general-liability/index.html`: se añade un script diferido, una llamada al confirmar una solicitud aceptada por HubSpot y una llamada para el botón de teléfono del asistente.
- `assets/epg-analytics-pilot.js`: inicia el contenedor existente `GTM-MSNJ78XQ` solo después de consentimiento explícito. El contenedor publicado usa GA4 `G-3MTJFL8LXY`.
- `hubspot_form_submit` llega a la etiqueta existente `generate_lead`; se emite solo desde la rama exitosa del envío ya existente. `phone_click` registra clics en los dos teléfonos corporativos y el botón telefónico del asistente. La etiqueta existente registra `page_view`.
- Los objetos de evento nuevos solo contienen la propiedad `event`. No se leen ni se envían valores de los formularios, números de teléfono, ZIP, tipo de cobertura ni identificadores de clientes como parámetros personalizados.
- No se modifican títulos, descripciones, canonical, hreflang, schema, textos SEO, ubicación de formularios ni API de cotización. No se envía IndexNow ni se modifica el sitemap. Se añade únicamente la interfaz de privacidad y la activación explícita del mapa; el Pixel de Meta y sus llamadas Lead quedan inactivos en las dos páginas del piloto, conservados en el código para revisión separada.

## Bloqueos antes de publicar
El aviso bilingüe incorpora dos opciones equivalentes (permitir o rechazar analítica), enlace a la política existente y acceso permanente a Privacidad. Guarda únicamente la versión, preferencia, idioma y fecha en localStorage del subdominio durante 180 días; sin almacenamiento o ante una preferencia inválida/caducada, la analítica vuelve a quedar desactivada por defecto. La revocación desactiva la medición del piloto y recarga la página si se ha guardado la nueva decisión; no borra cookies previamente instaladas. Se sincronizan cambios de preferencia entre pestañas y al recuperar el foco. Al cargar un mapa externo, se solicita una acción independiente, no vinculada al consentimiento analítico. El Pixel de Meta está en pausa incluso tras aceptar Analytics; su reactivación requiere aprobación y revisión específica. No se modifica el consentimiento de los formularios ni se presenta el aviso como una CMP certificada o garantía de cumplimiento. Política, tratamiento de cookies previas, otros recursos externos y requisitos aplicables requieren revisión antes de publicar.

El modo conservador solo admite las dos rutas y HTTPS del dominio oficial, y bloquea consultas arbitrarias en la URL/referrer, además de GPC/DNT. Por el momento bloquea también enlaces con UTM, salvo un indicador numérico de depuración de Tag Assistant. Esto limita la atribución en el piloto; revisar redacción de URLs y referidores antes de permitir campañas. Los parámetros de URL, la medición mejorada, Google Signals, las etiquetas actuales y futuras y los ajustes de privacidad/consentimiento de GA4 y GTM deben verificarse en Tag Assistant con los datos de prueba antes de publicar. Implementar la plantilla CMP/consentimiento correspondiente en GTM; confirmar que publicidad, personalización y Google Signals permanezcan desactivados en páginas del piloto. No enviar información identificable ni médica en ninguna medición.

## Pruebas
Ejecutar desde la raíz del repositorio:
```sh
node .github/analytics-pilot-test.cjs
# Prueba de lógica de privacidad (DOM simulado):
node .github/consent-pilot-test.cjs
# Prueba de interfaz en navegador (requiere Playwright y Chromium):
node .github/consent-pilot-browser-test.cjs
```
Pruebas unitarias simuladas: sin red ni envíos reales a GA4/HubSpot. Comprueban el bloqueo sin consentimiento, la carga única del contenedor, los tres eventos esperados en la capa de datos, el filtrado de teléfonos, la revocación y el bloqueo de URLs y preferencias de privacidad. `page_view` depende de la etiqueta GA4 existente y solo puede confirmarse en un navegador conectado. 
La prueba adicional en navegador, pendiente de ejecutar con Chromium disponible, intercepta todas las solicitudes y simula respuestas; no carga etiquetas remotas ni envía datos a Analytics, Meta, Maps o HubSpot. Comprueba localStorage, revocación, caducidad, idioma y activación independiente del mapa. Las pruebas reales se realizarán únicamente en una versión aprobada y controlada, con Tag Assistant, tras verificar el consentimiento: comprobar que una solicitud aceptada produzca un solo `generate_lead`; un clic válido produzca un solo `phone_click`; que no haya medición previa al consentimiento; y que los eventos aparezcan en GA4 Realtime/DebugView. No enviar cotizaciones de prueba a producción sin autorización.

Referencias: [Consent mode overview](https://developers.google.com/tag-platform/security/concepts/consent-mode) · [Consent setup](https://developers.google.com/tag-platform/security/guides/consent).
