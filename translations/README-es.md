<p align="center">
  <img src="../assets/cuyax-icon.svg" width="128" alt="CUYAX black and pink icon">
</p>

<h1 align="center">CUYAX</h1>

<p align="center"><strong>Descarga lo que quieras, desde donde quieras.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/Versión-1.0.0-ff4fa3?style=flat-square" alt="Versión 1.0.0">
  <img src="https://img.shields.io/badge/Android-Downloader-17121a?style=flat-square" alt="Descargador Android">
  <a href="https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d"><img src="https://img.shields.io/badge/WhatsApp-ITSME.CUYA-25D366?style=flat-square&logo=whatsapp&logoColor=white" alt="Canal ITSME.CUYA"></a>
</p>

CUYAX es una aplicación Android para guardar videos, fotos y audio de plataformas compatibles directamente en tu dispositivo. Incluye gestión de descargas y utilidades multimedia con una interfaz oscura y acentos rosas.

## Capturas de pantalla

<p align="center">
  <img src="../assets/1.webp" width="24%" alt="CUYAX 1">
  <img src="../assets/2.webp" width="24%" alt="CUYAX 2">
  <img src="../assets/3.webp" width="24%" alt="CUYAX 3">
  <img src="../assets/4.webp" width="24%" alt="CUYAX 4">
</p>

## Instalación

La versión pública está en preparación. Todavía no hay un paquete oficial de instalación publicado.

Cuando esté disponible, los APK verificados se publicarán en [CUYAX Releases](https://github.com/itsme-cuya/CUYAX/releases).

## Información del proyecto

- Producto: **CUYAX**
- Versión actual: **1.0.0**
- ID de aplicación Android: `com.cuyax.app`
- Página pública: [itsme-cuya/CUYAX](https://github.com/itsme-cuya/CUYAX)
- Noticias y actualizaciones: [Canal de WhatsApp ITSME.CUYA](https://whatsapp.com/channel/0029Vb9lh6PC6Zvq7Mq3H40d)
- Informes de errores: [Soporte por WhatsApp](https://wa.me/628172300004)

## Compilar desde el código fuente

Requisitos: Node.js 22, JDK 21, Android SDK y herramientas de compilación de Android.

```bash
npm ci
npm test
npx cap sync android
cd android
./gradlew assembleDebug
```

El APK de depuración se genera en `android/app/build/outputs/apk/debug/`.

## Licencia

Esta distribución incluye componentes sujetos a GNU General Public License versión 3.0. Consulta [LICENSE](../LICENSE) y los avisos aplicables de componentes de terceros.
