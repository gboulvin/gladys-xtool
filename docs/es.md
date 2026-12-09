# xTool

Supervisa tu grabador láser xTool desde Gladys, solo por tu red local (sin nube ni cuenta).

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **xTool** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abre la pestaña **Configuración** y rellena:

- **Dirección del grabador**: dirección IP o nombre de host (en tu router o en la app de xTool). Asígnale una dirección fija en el router.
- **Familia de modelo**: _Serie D_ (D1, D1 Pro) o _Modelos recientes_ (M1, F1, P2, S1). Elige el puerto local que se lee (8080 u 8087).
- **Intervalo de actualización**: frecuencia de lectura del estado (de 10 s a 1 h, 30 s por defecto).

**Probar la conexión** comprueba que el grabador responde. Debe estar encendido y en la misma red que Gladys.

## Uso

Añade el dispositivo **xTool laser engraver** desde la pestaña de descubrimiento. Tiene tres características: _Connected_, _Job in progress_ y _Status_ (texto).

## Escenas y paneles

- **Disparadores**: _Trabajo iniciado_, _Trabajo terminado_, _Error de la máquina_ y _Grabador sin conexión_. Cada uno aporta la variable `status`.
- **Acción**: _Leer el estado del grabador_ devuelve `status`, `working` y `online` a las siguientes acciones de la escena. No dispara ningún evento.
- **Widget**: _Grabador láser_ muestra el estado y la dirección, con un botón de actualización.

## Límites

La respuesta local de estado de los grabadores xTool no está documentada oficialmente: la integración la lee con tolerancia y muestra _Desconocido_ ante un valor no reconocido. Indica tu modelo y lo que observas en una issue.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-xtool/issues).
