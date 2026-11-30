# Catálogo V2 desde el cron existente de Productos Web II

## Flujo verificado y propiedad de la escritura

Antes de esta etapa, `api.js` iniciaba `startReportScheduler()` y este receptor
guardaba el Excel de URLs en `/Productos Nimat Urls.xlsx`. No generaba JSON.
Otro flujo (`jobs.js`, cron configurado en PostgreSQL, y el endpoint manual de
`api.js`) ejecutaba `sincronizarCompletoV2()`: descargaba Importar_AgileWorks_M2,
categorías y URLs de Dropbox y escribía OUTPUT_JSON_V2 local. V1 y V3 también
pueden escribir salidas locales si se invocan. El código de esos generadores no
sube JSON por API; un cliente Dropbox/rclone externo podría sincronizar la salida.
`watcher.js` sólo maneja cotizaciones y no escribe el catálogo.

Con PRODUCTOS_WEB_CATALOG_ENABLED=true, el mismo `startReportScheduler()` crea
CatalogReportService en lugar de ReportService: NO hay un segundo cron. Los tres
generadores antiguos se abstienen de escribir cuando esa variable está activa.
Hay que desplegar esta protección también en cualquier proceso/host que invoque
los generadores, e inventariar sincronizadores externos antes de confirmar la
propiedad exclusiva. No se cambia el cron de AgileCommerce, correo, destinatarios
ni regla de Exchange. El usuario confirmó que modificó el SQL dentro del reporte
Productos Web II: el adjunto conserva Reporte2.xlsx y la hoja Productos Web II,
pero ahora contiene las columnas de Productos web completo.

Actualización AgileCommerce del 27/11: se acepta también el asunto EXACTO
`Productos Web II` y el adjunto `Productos Web II_YYYY-MM-DD.xlsx`, con fecha de
calendario válida, prefijo literal y extensión final .xlsx. No se acepta un regex
arbitrario ni cualquier Excel. El nombre y asunto originales siguen aceptados para
la transición; remitente, carpeta, encabezados completos y ExportadoUtc siguen
siendo obligatorios. El cuerpo HTML del correo no se usa como fuente de datos.
El worker devuelve el asunto y nombre REALES y los comprueba otra vez al descargar.

Conservar PRODUCTOS_WEB_SUBJECT=Reporte2, PRODUCTOS_WEB_ATTACHMENT=Reporte2.xlsx y
PRODUCTOS_WEB_COMPLETE_ATTACHMENT=Reporte2.xlsx si éstos eran los valores de la
instalación vigente. No renombrarlos para seguir la etiqueta nueva: forman parte
del binding existente. Los alias se añaden sin cambiar binding, watermark,
processed, revisiones ni intenciones pendientes. PRODUCTOS_WEB_COMPLETE_DATED_PREFIX
permite configurar el prefijo literal (por defecto `Productos Web II_`).

La primera ejecución con selectores nuevos hace un único reescaneo de lectura
desde el comienzo de la carpeta, porque el worker anterior pudo haber avanzado
el cursor ignorando los nombres nuevos. Se conservan cursor anterior hasta terminar,
deduplicación, fechas y revisión. Tras un recorrido exitoso se persiste el cursor
nuevo con su firma de selectores. Un dry-run no guarda esa firma ni cambia estado.
No borrar filas SQL ni editar el SyncState a mano. Comprobar también la regla
Exchange: el asunto nuevo debe seguir entrando en Bandeja de entrada/Reportes.

La captura nueva indica envío `30 6-17/2 * * 1-5`: 06:30, 08:30, 10:30, 12:30,
14:30 y 16:30, lunes a viernes. El cron del backend NO se cambia: revisar cada
hora a :45 incluye esos envíos y deja chequeos adicionales sin novedades.

Producción conserva `45 6-17 * * 1-5`, zona America/Argentina/Buenos_Aires. La
ejecución del receptor es a :45 después del envío a :30, lunes a viernes. Sólo
NODE_APP_INSTANCE=0 o un proceso único inicia el cron; el lock PostgreSQL existente
1948271610 protege contra instancias/ejecuciones manuales concurrentes.

## Entrada, contrato y validaciones

- Se conserva la verificación EWS de remitente, asunto, nombre no-inline, ID y
  pertenencia a la carpeta. PRODUCTOS_WEB_COMPLETE_ATTACHMENT selecciona el
  adjunto completo si el correo trae dos nombres diferentes. El nombre por sí
  solo nunca basta: se verifican los encabezados completos independientemente de
  cómo se llame la hoja. Dos adjuntos con el mismo nombre se rechazan por ambiguos.
- Antes de parsear el libro se verifican ZIP, CRC, tamaños y límites. El reporte
  completo debe incluir ProductId, Sku, ExportadoUtc, url, imageUrl, Atributos,
  DescuentosDirectos y las columnas de publicación/comerciales. Un reporte antiguo
  de exactamente siete columnas se reconoce y se ignora; uno completo con columnas
  faltantes falla sin publicar. No se inventan URLs desde ProductName.
- ExportadoUtc debe ser la misma fecha UTC en todas las filas, no futura. Se
  aceptan seriales Excel UTC o strings con zona explícita. Se ordena por esta
  fecha, nunca por recepción ni por la fecha de reenvío. Se elige el reporte más
  reciente validado del lote, sin publicar estados intermedios.
- La salida sigue siendo un array `{id,content,metadata}`. SKU textuales conservan
  ceros. ProductId y SKU deben coincidir con la línea anterior. Duplicados idénticos
  de la línea anterior se consolidan y se auditan; discrepancias de ID/SKU,
  documentos o SKU publicados bloquean la publicación. Duplicados de SKU sólo
  inactivos se registran y no se publican. Publicados sin SKU se excluyen y auditan.
- Se preservan campos adicionales previos, etiquetas, fichas y manuales. Categoría,
  jerarquía, URL de categoría, marca y tokens reutilizan helpers del generador V2 y
  el Excel de categorías existente. Se valida que los datos anidados pertenezcan
  al mismo ProductId. Categorías con ciclos o padres faltantes fallan cerrado.
- Published/VisibleIndividually/Deleted, restricciones de tienda/ACL y vigencia de
  disponibilidad se respetan. Un registro con baja explícita sale de la salida.
  Si desaparece un ProductId anterior sin registro de baja, se conserva el archivo
  vigente y se requiere revisar la integridad del reporte. Además del mínimo
  configurable de 6.000 filas, después de la primera carga se conservan todos los
  ProductId del reporte para detectar cortes posteriores, incluso en inactivos.
- JSON de DescuentosDirectos se conserva íntegro como lista de objetos. UC-M2 usa
  únicamente TextPrompt del mismo producto, positivo, único y numérico inequívoco.
  Ausencias, duplicados y formatos ambiguos se representan por null.
- `catalog_export_policy.py` es copia íntegra de
  `nimat-chatbot-production/scripts/exportar-productos-chatbot.py`, SHA256
  b02b8ac4daef9c5f8e4f6eb077a1091847d67fb0958560bf3603355510c24959.
  Se reutilizan producto/precio_outlet con Decimal y ROUND_HALF_UP; no requiere
  openpyxl/pyodbc porque Node ya leyó el XLSX. El adaptador agrega comprobación de
  ProductId en UC-M2, formato inequívoco, tope de descuento fijo y rechazos
  conservadores de límites/estado temporal/cantidad mínima no resueltos. Las
  fechas/cupones/reglas múltiples/cliente/carrito no generan precio final público.
- `metadata.precio` sigue siendo el precio base por caja informado por el reporte,
  nunca se le aplica de nuevo el descuento; CallForPrice lo deja null. Outlet
  utiliza exclusivamente precio_final_outlet para calcular precio_por_m2; regular
  utiliza el precio informado. El precio final se redondea primero a centavos y
  luego se divide por UC-M2 y redondea a dos decimales, como el exportador probado.
  exportado_utc conserva la fecha del reporte. Sin foto explícita se deja null.

## Estado, publicación y otros escritores

`state.catalog` vive en la misma fila JSONB de productos_web_report_state y bajo
el mismo lock que el receptor anterior. La raíz del estado viejo NO se modifica
ni elimina. La primera ejecución enumera la carpeta con cursor propio para no
perder adjuntos ya observados por el receptor Excel. Guarda cursor, hashes de
origen/contenido, fecha, revisión, IDs de origen e intención pendiente durables.
No borrar la fila ni reiniciar fechas para resolver conflictos.

Desde el cambio del 30/11, antes de escribir se guarda la intención y se respalda
la versión anterior, verificada, EN DISCO LOCAL del backend. Ya no se crean
copias en `/NIMAT/V2/history`. El destino actual de Dropbox sigue siendo
`/NIMAT/V2/productos.json`. La copia exacta se escribe primero a un temporal
privado, se sincroniza a disco y se instala mediante un enlace duro exclusivo,
sin sobrescribir otra copia de la misma revisión. Se vuelve a leer y comparar
byte por byte; Linux también sincroniza el directorio. Luego se usa ReportDropbox:
update(rev), strict_conflict, hash y reintentos temporales. Un error al respaldar
impide sustituir el destino. Se registran revisión anterior, nueva y ruta del
respaldo. Una respuesta perdida se reconcilia por hash; no duplica cargas.
Un escritor externo o categorías cambiadas durante la preparación detienen la
publicación. Si una caída deja intención pendiente, se recupera antes de pasar a
una exportación nueva. state.catalog.previousBackupPath guarda la ruta local.

La retención local conserva las últimas PRODUCTOS_WEB_CATALOG_BACKUP_KEEP copias
(20 por defecto), siempre protegiendo la copia inmediatamente anterior al archivo
recién publicado. Sólo elimina archivos propios `productos.REVISION.json`, después
de confirmar subida y estado PostgreSQL; ignora temporales, enlaces simbólicos,
subdirectorios y archivos ajenos. Si esa limpieza falla, registra
REPORT_CATALOG_BACKUP_RETENTION_FAILED, pero la publicación ya exitosa sigue
informándose como stored. Un fallo al CREAR/VERIFICAR el respaldo sí bloquea la
subida. El dry-run no crea ni elimina respaldos. El cambio no altera binding,
cursor, fechas, revisión ni deduplicación y admite recuperar intenciones existentes.

Configuración Linux, fuera de cualquier carpeta sincronizada por Dropbox:

```dotenv
PRODUCTOS_WEB_CATALOG_BACKUP_DIR=/Disco-2/consultasoperativas/backups/productos-web-report
PRODUCTOS_WEB_CATALOG_BACKUP_KEEP=20
```

Sin BACKUP_DIR se usa `storage/productos-web-report/backups` relativo al cwd del
backend. En producción conviene una ruta absoluta que persista entre despliegues.
La configuración rechaza ubicaciones dentro de URL_DROPBOX cuando esa raíz está
definida. Evitar también cualquier otra carpeta sincronizada por rclone/Dropbox.

Crear la carpeta con el MISMO usuario que ejecuta Api (en la instalación revisada,
root). Si se utiliza otra cuenta, asignarle propiedad y permisos:

```bash
install -d -m 700 /Disco-2/consultasoperativas/backups/productos-web-report
npm run catalog:backup-check
```

backup-check comprueba escritura, lectura y persistencia en la carpeta real con un
archivo de prueba único que luego elimina. No consulta Dropbox, EWS o PostgreSQL,
ni poda copias existentes. Es la comprobación necesaria del filesystem Linux:
las pruebas de desarrollo se ejecutaron en Windows, donde fsync de directorios y
la prueba de symlinks Linux no son aplicables. No se crea otro cron.

Después de desplegar el módulo y package.json y configurar el .env Linux:

```bash
pm2 restart Api --update-env
pm2 save
pm2 logs Api --lines 100
```

Actualizar también BACKUP_DIR/KEEP en el ecosystem o entorno PM2 si allí estaban
definidos (dotenv no pisa el entorno del proceso). scheduler_started muestra
backupLocation=local, backupDir y backupKeep. El próximo stored mostrará backupPath
como ruta Linux, previousRevision y backupRetention. El horario del cron y los
destinatarios no cambian. El código no escribe archivos históricos de Dropbox.

Los respaldos remotos YA existentes quedan intactos. Para liberar esa cuota,
copiarlos primero a Linux y verificar su integridad; después se pueden eliminar
manualmente de Dropbox. Este cambio no descarga ni borra automáticamente ese
historial ni modifica la retención de versiones propia del servicio Dropbox.

Si un escritor anterior quitó exportado_utc de TODOS los documentos, el dry-run
puede preparar la reparación y devuelve bootstrapRequired=true, baselineRevision
y sourceHash. Sólo para esa inicialización sin fecha, publicar requiere además
PRODUCTOS_WEB_CATALOG_INITIAL_SOURCE_HASH con el sourceHash exacto del XLSX
revisado. INITIAL_REV debe coincidir con baselineRevision actual. Si llegó otro
reporte después, falla y debe revisarse otro dry-run. No se usa la fecha de subida
como fecha de origen. Primero detener el escritor que causó la pérdida.

El adaptador Fetch admite tanto Response.buffer() de SDK Dropbox antiguos como
arrayBuffer() de versiones recientes. No requiere parchear node_modules ni
desactivar TLS. Los límites y la validación de revisión/hash se mantienen.

## Prueba manual offline y compatibilidad real

`catalog:prepare` no crea clientes EWS/Dropbox ni se conecta a PostgreSQL o
Typesense. Lee archivos de entrada y escribe únicamente la salida de prueba y
su auditoría. Se rechaza usar una entrada o OUTPUT_JSON_V2 como salida.

```bash
npm run catalog:prepare -- --file /ruta/Reporte2.xlsx \
  --baseline /ruta/actual-dropbox.json --categories /ruta/categorias.xlsx \
  --python /ruta/venv/bin/python --out /ruta/pruebas/productos.test.json
node /ruta/chatbot/scripts/catalog-validate.mjs \
  --file /ruta/pruebas/productos.test.json --out /ruta/pruebas/validacion-chatbot
```

Prueba del 26/11/2026 en Windows: Reporte2.xlsx real, 6.241 filas, fecha de origen
2026-11-26T15:30:14.526Z, SHA256
85476939e1baea236e7cf412ca913e84371d2c21f96a71dc1ccefdf4d9184d2b.
Referencia Dropbox leída sin modificar: rev 016612f7c578c8700000001d8d4c150,
2.898 documentos/2.885 SKU únicos; 13 copias repetidas eran idénticas y 22 registros
no tenían fecha ni campos comerciales de la carga manual. En la inicialización
se permite completar esos ausentes sólo bajo la revisión inicial revisada; la
fecha presente en los demás debe ser única. Después de publicar, todos los
documentos deben llevar fecha de origen. La salida
tiene 2.895 documentos únicos. El validador/importador del repositorio local del
chatbot aceptó 2.895, cero rechazados y cero enlaces de ficha ausentes. Los cinco
casos del pedido mantienen sus valores. Hay 24 publicados sin SKU, un SKU
repetido sólo entre inactivos y una foto explícita ausente, registrados en la
auditoría. Los valores de esos cinco productos están en tests, no en producción.
El paquete local del chatbot declara 3.0.4; la versión DMZ 3.0.5 fue informada por
el usuario y debe verificarse allí. No se alteró código del chatbot ni Typesense.

## Despliegue en el backend Linux

1. Inventariar `pm2 jlist` (sólo nombre/script/cwd/instancia), crontab, timers y
   clientes Dropbox/rclone. Pausar escritores antiguos que puedan tocar el destino.
   En esta PC no hay sesión OpenSSH confiable/configurada hacia 192.168.0.54;
   no se ha desplegado ni observado la ejecución programada desde aquí.
2. Desplegar todo este módulo, package.json y los tres sync-productos*.js con la
   protección de propietario. No desplegar storage/catalog-review ni credenciales.
   No hay nuevas dependencias npm/Python ni migración SQL para esta etapa.
3. Obtener una revisión RECIENTE del destino (sólo lectura):

   ```bash
   npm run catalog:dropbox-info
   ```

4. Configurar en privado conservando las claves EWS/Dropbox ya operativas y el cron:

   ```dotenv
   PRODUCTOS_WEB_ENABLED=false
   PRODUCTOS_WEB_DRY_RUN=true
   PRODUCTOS_WEB_CRON="45 6-17 * * 1-5"
   PRODUCTOS_WEB_CATALOG_ENABLED=true
   PRODUCTOS_WEB_COMPLETE_ATTACHMENT=Reporte2.xlsx
   PRODUCTOS_WEB_COMPLETE_MIN_ROWS=6000
   PRODUCTOS_WEB_CATALOG_PATH=/NIMAT/V2/productos.json
   PRODUCTOS_WEB_CATALOG_INITIAL_REV=REVISION_RECIENTE
   PRODUCTOS_WEB_CATALOG_WRITER_CONFIRMED=false
   ```

   No usar el .env privado de Windows en Linux. PYTHON debe seguir apuntando al
   venv Linux. Las variables de baseline/columnas del receptor antiguo se conservan:
   pertenecen al flujo previo y no se usan para interpretar el reporte completo.

5. `npm run report:receive -- --dry-run` usa el EWS real y lee el catálogo y las
   categorías por revisiones fijas. No respalda, no sube ni guarda estado. A
   diferencia del dry-run del receptor antiguo, requiere lectura de Dropbox.
6. Sólo después de resolver otros escritores: WRITER_CONFIRMED=true y
   `npm run report:receive -- --publish`. Exige la revisión actual del destino y
   un ExportadoUtc estrictamente posterior. No autorizar un adjunto viejo ajustando
   fechas. La publicación queda registrada en state.catalog; siguientes ejecuciones
   usan su revisión persistida, no vuelven a inicializar desde INITIAL_REV.
7. Dejar ENABLED=true y DRY_RUN=false y actualizar todas las instancias Api:

   ```bash
   PRODUCTOS_WEB_CATALOG_ENABLED=true PRODUCTOS_WEB_CATALOG_WRITER_CONFIRMED=true \
     PRODUCTOS_WEB_ENABLED=true PRODUCTOS_WEB_DRY_RUN=false \
     PRODUCTOS_WEB_CRON='45 6-17 * * 1-5' pm2 restart Api --update-env
   pm2 save
   pm2 logs Api --lines 100
   ```

   Si PM2 ya tenía otras claves PRODUCTOS_WEB_* exportadas, actualizar las nuevas
   explícitamente o su ecosystem; dotenv no pisa valores ya presentes en el proceso.
   No iniciar otro cron/proceso para catalog.service.js. Las demás instancias no
   deben registrar scheduler_started ni catalog_validated. Confirmar event,
   instance, expresión, timezone y dryRun en scheduler_started y esperar :45.

## Verificación DMZ y reversión

La publicación de Dropbox no demuestra que la DMZ la haya importado. En la DMZ:

```bash
sudo systemctl status nimat-catalog-sync --no-pager
sudo journalctl -u nimat-catalog-sync -n 100 --no-pager
sudo -u nimat-chatbot cat /var/lib/nimat-chatbot/catalog-sync/sync-status.json
```

Correlacionar la revisión del log del backend y `catalog:dropbox-info` con el
estado/log del sincronizador DMZ, el conteo importado y la revisión remota aceptada
(dropbox-source.json bajo el directorio configurado). No imprimir entornos/tokens.
Consultar el chatbot por los cinco SKU, uno sin UC-M2 y uno con descuento
condicionado: precio base/caja, precio final Outlet cuando aplica, m², descuento,
URL y foto. No forzar precios finales cuando la política devuelve null. Registrar
por separado publicación manual y primera ejecución a :45 con su revisión.

Para volver al archivo anterior: pausar primero la recepción en TODAS las
instancias (`PRODUCTOS_WEB_ENABLED=false pm2 restart Api --update-env`, y .env),
conservar la fila PostgreSQL y anotar rev actual/previousRev. Restaurar la revisión
anterior desde el historial de versiones de Dropbox, o cargar el archivo local
indicado por previousBackupPath/backupPath con su contenido exacto (sin borrar el
destino). Los respaldos remotos previos al cambio siguen sirviendo. Si se pierde
el disco Linux también se pierden sus copias: respaldar esa carpeta en el sistema
de copias del servidor. La restauración genera otra revisión;
el receptor detectará conflicto y NO la pisará si se reactiva inadvertidamente.
Confirmar importación DMZ y consultas. No reactivar ni borrar el estado hasta
reconciliar la revisión/fecha/intención y resolver el origen del fallo. Volver al
receptor Excel requiere CATALOG_ENABLED=false; eso vuelve a habilitar generadores
antiguos, por lo que debe revisarse el inventario de escritores antes de hacerlo.

Para una restauración manual desde Linux, copiar el respaldo a un directorio
temporal y nombrar ESA COPIA `productos.json`; cargarla reemplazando únicamente
`/NIMAT/V2/productos.json` con el receptor pausado. Conservar el archivo original
`productos.REVISION.json` local. Subirlo con su nombre de respaldo no reemplaza el
destino. Verificar después la DMZ y reconciliar el estado antes de reactivar.

```bash
npm run test:catalog-export
npm run test:productos-web-report
python3 -B -m unittest discover -s src/modules/productos-web-report -p 'test_*.py' -v
npm run build
```
