# Nexo 2.2.0

Aplicación para macOS Apple Silicon que reúne cuentas web en sesiones independientes.

## Funciones

- Una sola instancia por carpeta de datos; al abrir otra copia actualizada se enfoca la ventana existente.
- Cinco cuentas iniciales: WhatsApp, Telegram, Gmail y dos Outlook. Las instalaciones existentes conservan su lista.
- Contadores específicos para indicadores accesibles de los cuatro servicios y respaldo por título. Un guion indica cifra desconocida. Dependen de la interfaz web, no son una API oficial ni garantizan el total de todos los chats o carpetas. Los avisos alternativos comunican aumentos de contador sin leer el texto de los mensajes; se limita la repetición de avisos por cuenta.
- Sonido y avisos por cuenta, No molestar manual o por horario semanal. Los horarios cruzan medianoche y siguen la hora local del Mac. No se reciben avisos con una cuenta suspendida. Las notificaciones de service workers no están integradas.
- Orden por arrastre; sin nuevos atajos de teclado.
- Panel de memoria por proceso y suspensión manual o automática. Las cifras son aproximadas y los procesos pueden compartirse entre cuentas.
- Exportar/importar configuración con esquema validado. No exporta cookies, sesiones, identificadores de partición ni contraseñas. En el mismo Mac se reutilizan las sesiones de cuentas coincidentes por nombre y URL. Antes de importar se conserva una copia de ajustes en la carpeta backups de la aplicación.
- Bloqueo visual con contraseña propia, sin cifrado de las sesiones del disco.
- Actualizaciones desde GitHub Releases con progreso, descarga de una versión fija y verificación SHA-256 y firma local. El instalador guarda la versión anterior; requiere una confirmación de interfaz operativa en 60 segundos. Si falla, intenta restaurar y abrir la versión anterior, conservando la copia fallida para diagnóstico. Las copias anteriores se guardan junto a Nexo.app con sufijo previous y fecha.

La firma es ad hoc, sin notarización de Apple. Las cuentas y sesiones permanecen en el equipo, no en este repositorio. Microsoft decide qué métodos de acceso están permitidos; el ajuste local cancela las claves de acceso no implementadas para ofrecer otras alternativas autorizadas.

## Desarrollo

`npm ci` y `npm start`. `npm test` comprueba horarios, importación, adaptadores y recuperación del instalador con aplicaciones simuladas. Los archivos integration-test se ejecutan con Electron y una carpeta NEXO_TEST_DATA separada de las cuentas reales.

## Publicación gratuita

El flujo de GitHub Actions construye una versión arm64 y publica el ZIP y su SHA-256. Incrementa package.json y package-lock.json para publicar una nueva versión. Se utilizan ejecutores estándar en un repositorio público.

## Corrección de adjuntos 2.1.1

Se permite lectura de archivos elegidos con el selector moderno de Gmail y Outlook, incluidos los permisos FileSystem sin WebContents cuando existe una página del mismo origen en la misma sesión. Se rechazan escritura, carpetas, rutas relativas y peticiones sin una página de correo correspondiente. Comprobado con el selector nativo: la política anterior producía NotAllowedError en getFile(); la nueva permite leer el archivo ficticio seleccionado.

## Ventanas nuevas 2.1.2

Los enlaces web que solicitan una nueva ventana se abren explícitamente en Google Chrome. No se crean ventanas secundarias de Nexo. El botón de apertura externa también usa Chrome, sin cambiar el navegador predeterminado del Mac. Chrome usa sus propias sesiones: un acceso o una ventana de autenticación no comparte cookies con Nexo. Se bloquean esquemas locales, código y URL con credenciales. Las ventanas vacías y documentos blob generados por la página no son enlaces web transferibles a Chrome y se bloquean.

## Novedades 2.2.0

- Vista dividida: abre una cuenta, pulsa ◫ y elige una segunda. Sus sesiones siguen aisladas. Los rótulos superiores permiten elegir a qué cuenta se aplican los controles. Ambas permanecen activas mientras se muestran.
- Búsqueda: pulsa ⌕, escribe y recorre las coincidencias con los botones. No se añaden atajos.
- Estados de página visibles: carga, conexión, inicio de sesión conocido, error y suspensión. «Página conectada» describe la carga de la web, no garantiza que el servicio haya autenticado la cuenta.
- Reconexión de páginas fallidas al volver la red o despertar el Mac, hasta dos intentos. Evita recargar si detecta edición, campos con texto, audio o pantallas conocidas de autenticación. No puede detectar todos los borradores internos de servicios ajenos.
- Descargas: progreso, pausa, reanudación si el servidor la permite, cancelación, historial local y mostrar en Finder. Limpiar el historial conserva los archivos. Al reiniciar no se reanudan descargas interrumpidas. Las ventanas enviadas a Chrome usan el gestor de Chrome.
- Tema claro, oscuro o del sistema y escala de interfaz 90–120 %. El zoom del servicio sigue siendo independiente.
- Diagnóstico JSON local: entorno, versión y eventos técnicos limitados. Excluye nombres de cuentas, URL, texto, nombres de archivo y contraseñas; no se transmite automáticamente.
- Comprobación automática diaria de nuevas versiones, con un aviso discreto y novedades antes de descargar. Descarga e instalación requieren confirmación. Se puede desactivar en Ajustes. Se consulta GitHub por HTTPS.

La prueba `workspace-integration-test.cjs` utiliza exclusivamente cuentas y páginas ficticias y verifica dos vistas reales, sesiones separadas, búsqueda, temas, reconexión con protección de borrador, diagnóstico, una descarga HTTP local y bloqueo.
