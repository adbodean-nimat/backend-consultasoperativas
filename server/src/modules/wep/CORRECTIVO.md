# Aviso correctivo de entrega

1. Ejecutar `server/database/20261211_wep_avisos_correctivos.sql` en dbWep de Testing.
2. Crear y aprobar la plantilla de WhatsApp de utilidad. Usar el encabezado fijo «No pudimos entregar», el pie «El equipo de NIMAT» y una sola variable posicional en el cuerpo. Texto sugerido: «Hola. No pudimos completar la entrega de tu pedido {{1}}. Si coordinamos un nuevo intento de entrega, te avisaremos. Gracias por tu comprensión». Ejemplo de la variable: 123456.
3. Configurar `WEP_WHATSAPP_TEMPLATE_CORRECTIVO` con el nombre aprobado y `WEP_WHATSAPP_TEMPLATE_CORRECTIVO_LANG` con su idioma (por defecto es_AR). La misma configuración habilita la cola y su procesamiento en el proceso de API.
4. Activar el modo de prueba de WEP, enviar un nuevo aviso «En camino» a un número de prueba y marcar las órdenes afectadas como «No entregado». Verificar el registro de la cola y el resultado de Meta. El aviso usa el destinatario del envío original y muestra un solo pedido, el de menor número entre los afectados. La cola conserva la lista completa para auditoría. Los avisos previos a este cambio no tienen los datos necesarios para generar una corrección.
5. Verificar que una entrega sin aviso «En camino» confirmado no genere una corrección y que la acción de la siguiente parada siga disponible.

`PENDIENTE` admite hasta cinco intentos para pausas de configuración o rechazos HTTP 429. Un error definitivo queda como `ERROR`. Un resultado ambiguo queda como `INCIERTO` para verificar en Meta antes de reenviar. Un identificador de mensaje en estado `ENVIADO` indica que Meta aceptó el envío. La cola no aplica una reprogramación.
